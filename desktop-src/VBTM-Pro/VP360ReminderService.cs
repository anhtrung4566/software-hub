using System;
using System.Collections;
using System.Collections.Generic;
using System.Drawing;
using System.Web.Script.Serialization;
using System.Windows.Forms;

namespace VBTMProSuite
{
    /// <summary>
    /// VP360 Smart Office 4.1.0-rc.1 — Desktop Reminder &amp; System Tray Notification Engine (REM-01).
    /// Hoạt động cục bộ 100% (không gửi push ra ngoài), hỗ trợ:
    ///  - Thu nhỏ xuống System Tray (NotifyIcon)
    ///  - Kiểm tra lịch nhắc định kỳ từ SQLite (/api/v4/reminders?due=1)
    ///  - Pop-up nhắc việc có nút: Mở nhiệm vụ / Đánh dấu hoàn thành / Hoãn 5p, 15p, 30p, 1h, Ngày mai / Đóng
    ///  - Chế độ bảo mật thông báo ("Bạn có nhiệm vụ cần xử lý.") &amp; Giờ không làm phiền
    /// </summary>
    public class Vp360ReminderService : IDisposable
    {
        private readonly Form _hostForm;
        private readonly Action<string> _onOpenTaskView;
        private readonly NotifyIcon _trayIcon;
        private readonly Timer _pollTimer;
        private readonly JavaScriptSerializer _json = new JavaScriptSerializer();
        private readonly HashSet<string> _shownReminderIds = new HashSet<string>();
        public bool QuietMode { get; set; }

        public Vp360ReminderService(Form hostForm, Action<string> onOpenTaskView)
        {
            _hostForm = hostForm;
            _onOpenTaskView = onOpenTaskView;

            _trayIcon = new NotifyIcon
            {
                Text = "VP360 – Hệ sinh thái văn phòng thông minh (Nhắc việc cục bộ)",
                Visible = true
            };
            try { _trayIcon.Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); }
            catch { _trayIcon.Icon = SystemIcons.Information; }

            var menu = new ContextMenuStrip();
            menu.Items.Add("🏠 Mở VP360", null, (s, e) => RestoreWindow());
            menu.Items.Add("🔔 Kiểm tra nhắc việc ngay", null, (s, e) => PollDueReminders());
            var mQuiet = new ToolStripMenuItem("🔕 Chế độ im lặng (Không làm phiền)") { CheckOnClick = true };
            mQuiet.CheckedChanged += (s, e) => { QuietMode = mQuiet.Checked; };
            menu.Items.Add(mQuiet);
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add("✕ Thoát VP360", null, (s, e) => _hostForm.Close());
            _trayIcon.ContextMenuStrip = menu;
            _trayIcon.DoubleClick += (s, e) => RestoreWindow();

            _pollTimer = new Timer { Interval = 30000 }; // Check every 30s locally
            _pollTimer.Tick += (s, e) => PollDueReminders();
            _pollTimer.Start();
        }

        private void RestoreWindow()
        {
            if (_hostForm.WindowState == FormWindowState.Minimized)
                _hostForm.WindowState = FormWindowState.Normal;
            _hostForm.Show();
            _hostForm.Activate();
        }

        public void PollDueReminders()
        {
            if (QuietMode) return;
            try
            {
                string raw = VbtmLocalServiceManager.HttpRequestJson("GET", VbtmLocalServiceManager.ActiveBackendUrl + "/api/v4/reminders?due=1", null, 1500);
                var obj = _json.Deserialize<Dictionary<string, object>>(raw);
                var list = obj != null && obj.ContainsKey("reminders") ? obj["reminders"] as ArrayList : null;
                if (list == null || list.Count == 0) return;

                foreach (Dictionary<string, object> rem in list)
                {
                    string id = Convert.ToString(rem["id"]);
                    if (_shownReminderIds.Contains(id)) continue;
                    _shownReminderIds.Add(id);
                    string title = Convert.ToString(rem["title"]);
                    string taskId = rem.ContainsKey("taskId") && rem["taskId"] != null ? Convert.ToString(rem["taskId"]) : "";
                    bool privacy = rem.ContainsKey("privacyMode") && Convert.ToInt32(rem["privacyMode"]) == 1;
                    ShowReminderPopup(id, taskId, privacy ? "Bạn có nhiệm vụ cần xử lý. (Chế độ ẩn nội dung nhạy cảm)" : title);
                    break; // Show one popup at a time to avoid notification spam
                }
            }
            catch { }
        }

        public void ShowReminderPopup(string reminderId, string taskId, string displayMsg)
        {
            var popup = CreateReminderPopupForm(reminderId, taskId, displayMsg);
            popup.Show();
        }

        public Form CreateReminderPopupForm(string reminderId, string taskId, string displayMsg)
        {
            var popup = new Form
            {
                Text = "🔔 VP360 Reminder — Nhắc việc cục bộ",
                Size = new Size(430, 210),
                FormBorderStyle = FormBorderStyle.FixedToolWindow,
                StartPosition = FormStartPosition.Manual,
                TopMost = true,
                BackColor = Color.FromArgb(101, 11, 11),
                ForeColor = Color.White,
                Font = new Font("Segoe UI", 9.2f)
            };
            var wa = Screen.PrimaryScreen.WorkingArea;
            popup.Location = new Point(wa.Right - popup.Width - 16, wa.Bottom - popup.Height - 16);

            var lbl = new Label { Text = displayMsg, Left = 14, Top = 14, Width = 388, Height = 58, ForeColor = Color.FromArgb(224, 242, 254), Font = new Font("Segoe UI", 9.5f, FontStyle.Bold) };
            popup.Controls.Add(lbl);

            var btnOpen = new Button { Text = "📂 Mở nhiệm vụ", Left = 14, Top = 82, Width = 120, Height = 30, BackColor = Color.FromArgb(185, 28, 28), ForeColor = Color.White, FlatStyle = FlatStyle.Flat };
            btnOpen.Click += (s, e) => { RestoreWindow(); if (_onOpenTaskView != null) _onOpenTaskView(taskId); popup.Close(); };

            var btnDone = new Button { Text = "✅ Hoàn thành", Left = 142, Top = 82, Width = 120, Height = 30, BackColor = Color.FromArgb(5, 150, 105), ForeColor = Color.White, FlatStyle = FlatStyle.Flat };
            btnDone.Click += (s, e) =>
            {
                try { VbtmLocalServiceManager.HttpRequestJson("POST", VbtmLocalServiceManager.ActiveBackendUrl + "/api/v4/reminders/" + Uri.EscapeDataString(reminderId) + "/complete", new { }); } catch { }
                popup.Close();
            };

            var btnClose = new Button { Text = "✕ Đóng", Left = 270, Top = 82, Width = 120, Height = 30, BackColor = Color.FromArgb(71, 85, 105), ForeColor = Color.White, FlatStyle = FlatStyle.Flat };
            btnClose.Click += (s, e) => popup.Close(); // Never marks task completed on close!

            var cboSnooze = new ComboBox { Left = 14, Top = 124, Width = 180, DropDownStyle = ComboBoxStyle.DropDownList };
            cboSnooze.Items.AddRange(new object[] { "Hoãn 5 phút", "Hoãn 15 phút", "Hoãn 30 phút", "Hoãn 1 giờ", "Hoãn đến ngày mai" });
            cboSnooze.SelectedIndex = 1;
            var btnSnooze = new Button { Text = "⏰ Hoãn nhắc", Left = 202, Top = 122, Width = 188, Height = 28, BackColor = Color.FromArgb(30, 58, 138), ForeColor = Color.White, FlatStyle = FlatStyle.Flat };
            btnSnooze.Click += (s, e) =>
            {
                int[] mins = new[] { 5, 15, 30, 60, 1440 };
                int m = mins[Math.Max(0, cboSnooze.SelectedIndex)];
                try { VbtmLocalServiceManager.HttpRequestJson("POST", VbtmLocalServiceManager.ActiveBackendUrl + "/api/v4/reminders/" + Uri.EscapeDataString(reminderId) + "/snooze", new { minutes = m }); } catch { }
                _shownReminderIds.Remove(reminderId);
                popup.Close();
            };

            popup.Controls.AddRange(new Control[] { btnOpen, btnDone, btnClose, cboSnooze, btnSnooze });
            return popup;
        }

        public void Dispose()
        {
            try { _pollTimer.Stop(); _pollTimer.Dispose(); } catch { }
            try { _trayIcon.Visible = false; _trayIcon.Dispose(); } catch { }
        }
    }
}

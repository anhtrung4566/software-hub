using System;
using System.Drawing;
using System.IO;
using System.Windows.Forms;

namespace VBTMProSuite
{
    /// <summary>
    /// VP360 Smart Office 4.1.0-rc.5 — First Run Experience (Fluent Red & Gold).
    /// Cho phép chọn giao diện Sáng/Tối, kiểm tra dịch vụ cục bộ, phát hiện dữ liệu VBTM Pro cũ,
    /// bỏ qua mọi bước tùy chọn (không bắt buộc đăng nhập, không bắt buộc API Key).
    /// </summary>
    public class Vp360FirstRunDialog : Form
    {
        public bool SelectedDarkMode { get; private set; }
        private RadioButton _rbLight;
        private RadioButton _rbDark;
        private Label _lblChecks;

        public Vp360FirstRunDialog()
        {
            this.Text = "Chào mừng đến với VP360 Smart Office 4.1.0-rc.5";
            this.Size = new Size(560, 410);
            this.FormBorderStyle = FormBorderStyle.FixedDialog;
            this.MaximizeBox = false;
            this.MinimizeBox = false;
            this.StartPosition = FormStartPosition.CenterScreen;
            this.BackColor = Color.FromArgb(248, 247, 244); // #F8F7F4
            this.ForeColor = Color.FromArgb(36, 36, 36);    // #242424
            this.Font = new Font("Segoe UI", 9.5f);

            BuildUi();
        }

        private void BuildUi()
        {
            Panel header = new Panel
            {
                Dock = DockStyle.Top,
                Height = 72,
                BackColor = Color.FromArgb(130, 13, 22), // #820D16
                Padding = new Padding(20, 12, 20, 10)
            };
            Panel goldBar = new Panel
            {
                Dock = DockStyle.Bottom,
                Height = 3,
                BackColor = Color.FromArgb(201, 162, 77) // #C9A24D
            };
            header.Controls.Add(goldBar);

            Label lblTitle = new Label
            {
                Text = "VP360 Smart Office — Thiết lập lần đầu",
                ForeColor = Color.White,
                Font = new Font("Segoe UI", 13f, FontStyle.Bold),
                AutoSize = true,
                Location = new Point(20, 14)
            };
            Label lblSub = new Label
            {
                Text = "Không cần đăng nhập · Không bắt buộc API Key · Dữ liệu lưu cục bộ trên máy",
                ForeColor = Color.FromArgb(245, 232, 210),
                Font = new Font("Segoe UI", 8.5f),
                AutoSize = true,
                Location = new Point(21, 42)
            };
            header.Controls.Add(lblTitle);
            header.Controls.Add(lblSub);
            this.Controls.Add(header);

            Panel body = new Panel
            {
                Dock = DockStyle.Fill,
                Padding = new Padding(22, 16, 22, 14),
                BackColor = Color.FromArgb(248, 247, 244)
            };

            GroupBox grpTheme = new GroupBox
            {
                Text = "1. Chọn giao diện làm việc",
                Location = new Point(20, 14),
                Size = new Size(502, 68),
                Font = new Font("Segoe UI", 9f, FontStyle.Bold),
                ForeColor = Color.FromArgb(130, 13, 22)
            };
            _rbLight = new RadioButton
            {
                Text = "Giao diện Sáng văn phòng (Khuyên dùng · Nền trắng kem)",
                Checked = true,
                AutoSize = true,
                Location = new Point(16, 28),
                Font = new Font("Segoe UI", 9f, FontStyle.Regular),
                ForeColor = Color.FromArgb(36, 36, 36)
            };
            _rbDark = new RadioButton
            {
                Text = "Giao diện Tối",
                AutoSize = true,
                Location = new Point(385, 28),
                Font = new Font("Segoe UI", 9f, FontStyle.Regular),
                ForeColor = Color.FromArgb(36, 36, 36)
            };
            grpTheme.Controls.Add(_rbLight);
            grpTheme.Controls.Add(_rbDark);
            body.Controls.Add(grpTheme);

            GroupBox grpCheck = new GroupBox
            {
                Text = "2. Trạng thái hệ thống & dữ liệu cục bộ",
                Location = new Point(20, 94),
                Size = new Size(502, 148),
                Font = new Font("Segoe UI", 9f, FontStyle.Bold),
                ForeColor = Color.FromArgb(130, 13, 22)
            };
            string legacyDb = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "VBTMPro", "vbtm_v4.sqlite3");
            string vpDb = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "VP360", "vp360_v4.sqlite3");
            string dataMsg = File.Exists(vpDb)
                ? "Dữ liệu VP360 SQLite đã sẵn sàng (tự động giữ nguyên)."
                : (File.Exists(legacyDb)
                    ? "Phát hiện dữ liệu VBTM Pro cũ — tự động nâng cấp không mất dữ liệu."
                    : "Khởi tạo cơ sở dữ liệu SQLite cục bộ mới khi bắt đầu.");

            _lblChecks = new Label
            {
                Text = "• " + dataMsg + "\n"
                     + "• Chế độ bảo mật mặc định: LOCAL_ONLY (ngoại tuyến 100%, không gửi dữ liệu ra ngoài).\n"
                     + "• Tích hợp Microsoft Office (Word, Excel, PowerPoint): tùy chọn trong mục Cài đặt.\n"
                     + "• AI cục bộ (Ollama): tùy chọn, có thể thiết lập sau bất cứ lúc nào.",
                Location = new Point(16, 26),
                Size = new Size(472, 112),
                Font = new Font("Segoe UI", 8.8f, FontStyle.Regular),
                ForeColor = Color.FromArgb(64, 58, 54)
            };
            grpCheck.Controls.Add(_lblChecks);
            body.Controls.Add(grpCheck);

            Button btnSkip = new Button
            {
                Text = "Bỏ qua",
                Size = new Size(100, 34),
                Location = new Point(278, 256),
                BackColor = Color.White,
                ForeColor = Color.FromArgb(36, 36, 36),
                FlatStyle = FlatStyle.Flat,
                DialogResult = DialogResult.Cancel
            };
            btnSkip.FlatAppearance.BorderColor = Color.FromArgb(231, 224, 214);

            Button btnStart = new Button
            {
                Text = "Bắt đầu sử dụng",
                Size = new Size(134, 34),
                Location = new Point(388, 256),
                BackColor = Color.FromArgb(130, 13, 22),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Font = new Font("Segoe UI", 9f, FontStyle.Bold),
                DialogResult = DialogResult.OK
            };
            btnStart.FlatAppearance.BorderColor = Color.FromArgb(85, 8, 16);
            btnStart.Click += (s, e) => { SelectedDarkMode = _rbDark.Checked; };

            body.Controls.Add(btnSkip);
            body.Controls.Add(btnStart);
            this.Controls.Add(body);
            this.AcceptButton = btnStart;
        }

        public static bool ShowIfFirstRun(out bool darkMode)
        {
            darkMode = false;
            try
            {
                string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "VP360");
                string flag = Path.Combine(dir, "first_run_415.flag");
                if (File.Exists(flag)) return false;
                Directory.CreateDirectory(dir);
                using (var dlg = new Vp360FirstRunDialog())
                {
                    dlg.ShowDialog();
                    darkMode = dlg.SelectedDarkMode;
                }
                File.WriteAllText(flag, DateTime.Now.ToString("o"));
                return true;
            }
            catch
            {
                return false;
            }
        }
    }
}

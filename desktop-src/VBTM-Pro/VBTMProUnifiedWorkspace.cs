using System;
using System.Collections;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Text;
using System.Web.Script.Serialization;
using System.Windows.Forms;

namespace VBTMProSuite
{
    /// <summary>
    /// VBTM Pro 4.0.0-rc.8 — Unified 15-Module Desktop Workspace Host.
    /// Gắn trực tiếp vào MainStudioForm (Left Navigation Rail + Full-Space Content Panel + Live Service Status Bar).
    /// Kết nối trực tiếp với Local Backend SQLite (/api/v4/*) — dùng chung 1 CSDL duy nhất với Web Local &amp; Office Add-ins.
    /// </summary>
    public class VbtmUnifiedWorkspaceController
    {
        private readonly Form _hostForm;
        private readonly Control _nativeEditorArea;
        private readonly Action _onSpellAction;
        private readonly Action _onFormatAction;
        private readonly Action _onAiSettingsAction;
        private readonly JavaScriptSerializer _json = new JavaScriptSerializer { MaxJsonLength = 10 * 1024 * 1024 };

        private Panel _sidebarPanel;
        private Panel _topServiceBar;
        private Panel _moduleHostPanel;
        private Label _lblTopServiceStatus;
        private Button _btnThemeToggle;
        private bool _darkMode = false;
        private string _activeView = "overview";
        private VbtmServiceStatus _lastStatus;
        private Vp360ReminderService _reminderService;

        private readonly Dictionary<string, Button> _navButtons = new Dictionary<string, Button>();
        private readonly Dictionary<string, Panel> _viewPanels = new Dictionary<string, Panel>();

        // Live controls for real SQLite sync
        private Label _lblStatDocs, _lblStatTasks, _lblStatEvents, _lblStatKb;
        private TextBox _txtServiceDetails;
        private DataGridView _gridDocs, _gridTasks, _gridEvents;
        private TextBox _txtDocNum, _txtDocTitle, _txtDocParty, _txtTaskTitle, _txtTaskOwner, _txtTaskDue, _txtEvtTitle, _txtEvtDate, _txtEvtTime, _txtEvtLoc;
        private ComboBox _cboDocDir, _cboTaskPrio;
        private TextBox _txtKbTitle, _txtKbContent, _txtKbQuery, _txtKbOut;
        private Label _lblKbCount;
        private ComboBox _cboSecMode, _cboSecClass;
        private CheckBox _chkOfflineLockdown;
        private Label _lblSecGate;
        private TextBox _txtStorageInfo, _txtBackupLog, _txtReportOut;

        public VbtmUnifiedWorkspaceController(
            Form hostForm,
            Control nativeEditorArea,
            Action onSpellAction,
            Action onFormatAction,
            Action onAiSettingsAction)
        {
            _hostForm = hostForm;
            _nativeEditorArea = nativeEditorArea;
            _onSpellAction = onSpellAction;
            _onFormatAction = onFormatAction;
            _onAiSettingsAction = onAiSettingsAction;
        }

        public void AttachToMainStudio()
        {
            // Top Live Local Service Status Bar
            _topServiceBar = new Panel
            {
                Dock = DockStyle.Top,
                Height = 36,
                BackColor = Color.FromArgb(248, 247, 244),
                Padding = new Padding(10, 4, 10, 4)
            };

            _lblTopServiceStatus = new Label
            {
                Text = "⏳ Đang kiểm tra dịch vụ cục bộ (Local Backend · SQLite · Knowledge · Ollama)...",
                AutoSize = true,
                ForeColor = Color.FromArgb(250, 204, 21),
                Font = new Font("Segoe UI", 8.5f, FontStyle.Bold),
                Location = new Point(10, 9)
            };
            _topServiceBar.Controls.Add(_lblTopServiceStatus);

            Button btnRestartSvc = new Button
            {
                Text = "↻ Kiểm tra / Khởi động dịch vụ",
                Dock = DockStyle.Right,
                Width = 195,
                BackColor = Color.FromArgb(130, 13, 22),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Font = new Font("Segoe UI", 8.2f, FontStyle.Bold)
            };
            btnRestartSvc.Click += (s, e) => RefreshServicesAndCurrentView(true);
            _topServiceBar.Controls.Add(btnRestartSvc);

            _btnThemeToggle = new Button
            {
                Text = "☀️ Sáng / Tối",
                Dock = DockStyle.Right,
                Width = 96,
                BackColor = Color.FromArgb(130, 13, 22),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Font = new Font("Segoe UI", 8.2f, FontStyle.Bold)
            };
            _btnThemeToggle.Click += (s, e) => ToggleTheme();
            _topServiceBar.Controls.Add(_btnThemeToggle);

            // Left Unified Navigation Sidebar (15 modules)
            _sidebarPanel = new Panel
            {
                Dock = DockStyle.Left,
                Width = 225,
                BackColor = Color.FromArgb(248, 247, 244),
                AutoScroll = true,
                Padding = new Padding(8, 8, 8, 12)
            };
            BuildSidebarButtons();

            // Full-space host for Unified Desktop Modules
            _moduleHostPanel = new Panel
            {
                Dock = DockStyle.Fill,
                BackColor = Color.FromArgb(248, 247, 244),
                Visible = false,
                AutoScroll = true
            };
            BuildAllUnifiedPanels();

            // Attach to MainStudioForm cleanly (preserve existing toolbars & native editor!)
            _hostForm.Controls.Add(_moduleHostPanel);
            _hostForm.Controls.Add(_sidebarPanel);
            _hostForm.Controls.Add(_topServiceBar);
            _moduleHostPanel.BringToFront();

            _reminderService = new Vp360ReminderService(_hostForm, (tid) => NavigateTo("tasks"));
            _hostForm.FormClosing += (s, e) => { try { if (_reminderService != null) _reminderService.Dispose(); } catch { } VbtmLocalServiceManager.ShutdownOwnedProcessesOnly(); };
            _hostForm.Shown += (s, e) =>
            {
                RefreshServicesAndCurrentView(true);
                NavigateTo(_activeView);
            };
        }

        private void BuildSidebarButtons()
        {
            int y = 6;
            Action<string> addGroupHeader = (title) =>
            {
                var lbl = new Label
                {
                    Text = title,
                    Left = 6,
                    Top = y,
                    Width = 198,
                    Height = 20,
                    ForeColor = Color.FromArgb(148, 163, 184),
                    Font = new Font("Segoe UI", 7.8f, FontStyle.Bold)
                };
                _sidebarPanel.Controls.Add(lbl);
                y += 22;
            };
            Action<string, string> addNavBtn = (id, text) =>
            {
                var btn = new Button
                {
                    Text = text,
                    Left = 6,
                    Top = y,
                    Width = 198,
                    Height = 30,
                    TextAlign = ContentAlignment.MiddleLeft,
                    BackColor = Color.FromArgb(130, 13, 22),
                    ForeColor = Color.White,
                    FlatStyle = FlatStyle.Flat,
                    Font = new Font("Segoe UI", 8.6f, FontStyle.Regular),
                    Padding = new Padding(6, 0, 0, 0)
                };
                btn.FlatAppearance.BorderColor = Color.FromArgb(130, 13, 22);
                btn.Click += (s, e) => NavigateTo(id);
                _sidebarPanel.Controls.Add(btn);
                _navButtons[id] = btn;
                y += 33;
            };

            addGroupHeader("1. VP360 OFFICE");
            addNavBtn("overview", "🏠 VP360 Office (Tổng quan)");

            addGroupHeader("2. VP360 DOCUMENT");
            addNavBtn("editor", "📝 Soạn thảo && 84 mẫu");
            addNavBtn("spell", "✅ Chính tả AI");
            addNavBtn("format", "⚖️ Kiểm tra thể thức");
            addNavBtn("docpro", "📄 Document Pro (DOCX)");
            addNavBtn("pdfocr", "📑 VP360 PDF && OCR");

            addGroupHeader("3. NGHIỆP VỤ VĂN PHÒNG");
            addNavBtn("report", "📊 VP360 Report (Báo cáo)");
            addNavBtn("docs", "📥 Sổ công văn Đến/Đi");
            addNavBtn("tasks", "✅ VP360 Task (Nhiệm vụ)");
            addNavBtn("schedule", "📅 VP360 Calendar (.ICS)");

            addGroupHeader("4. VP360 AI && KNOWLEDGE");
            addNavBtn("knowledge", "📚 VP360 Knowledge (RAG)");
            addNavBtn("ai", "🤖 VP360 AI (Cài đặt AI)");

            addGroupHeader("5. VP360 SECURITY");
            addNavBtn("security", "🔒 VP360 Security (Offline)");
            addNavBtn("storage", "💾 Quản lý SQLite");
            addNavBtn("backup", "🛡️ Backup && Restore");
        }

        public void NavigateTo(string viewId)
        {
            if (string.IsNullOrEmpty(viewId)) viewId = "overview";
            _activeView = viewId;

            foreach (var kv in _navButtons)
            {
                bool active = kv.Key == viewId;
                kv.Value.BackColor = active ? Color.FromArgb(130, 13, 22) : (_darkMode ? Color.FromArgb(130, 13, 22) : Color.FromArgb(253, 230, 138));
                kv.Value.ForeColor = active ? Color.White : (_darkMode ? Color.White : Color.FromArgb(248, 247, 244));
            }

            bool isLegacyEditor = (viewId == "editor" || viewId == "spell" || viewId == "format" || viewId == "ai");
            foreach (Control c in _hostForm.Controls)
            {
                if (c == _topServiceBar || c == _sidebarPanel || c == _moduleHostPanel) continue;
                if (c is Label && c.Dock == DockStyle.Bottom) continue;
                c.Visible = isLegacyEditor;
            }

            if (isLegacyEditor)
            {
                _moduleHostPanel.Visible = false;
                if (_nativeEditorArea != null) _nativeEditorArea.Visible = true;
                if (viewId == "spell" && _onSpellAction != null) _onSpellAction();
                else if (viewId == "format" && _onFormatAction != null) _onFormatAction();
                else if (viewId == "ai" && _onAiSettingsAction != null) _onAiSettingsAction();
                return;
            }

            _moduleHostPanel.Visible = true;
            _moduleHostPanel.BringToFront();
            foreach (var kv in _viewPanels)
                kv.Value.Visible = (kv.Key == viewId);

            if (viewId == "overview") LoadOverviewData();
            else if (viewId == "docs") LoadDocsGrid();
            else if (viewId == "tasks") LoadTasksGrid();
            else if (viewId == "schedule") LoadEventsGrid();
            else if (viewId == "knowledge") LoadKnowledgeList();
            else if (viewId == "security") LoadSecurityPolicy();
            else if (viewId == "storage") LoadStorageInfo();
        }

        public void ToggleTheme()
        {
            _darkMode = !_darkMode;
            Color bg = _darkMode ? Color.FromArgb(248, 247, 244) : Color.FromArgb(255, 249, 239);
            Color fg = _darkMode ? Color.White : Color.FromArgb(248, 247, 244);
            _sidebarPanel.BackColor = _darkMode ? Color.FromArgb(248, 247, 244) : Color.FromArgb(255, 249, 239);
            _moduleHostPanel.BackColor = bg;
            foreach (var p in _viewPanels.Values)
            {
                p.BackColor = bg;
                p.ForeColor = fg;
            }
            NavigateTo(_activeView);
        }

        public void RefreshServicesAndCurrentView(bool allowAutoStart)
        {
            _lastStatus = VbtmLocalServiceManager.EnsureServicesAndProbe(allowAutoStart);
            if (_lastStatus.BackendOnline)
            {
                string ollamaTxt = _lastStatus.OllamaRunning ? ("Ollama: OK (" + _lastStatus.OllamaModels.Count + " model)") : "Ollama: Chưa bật";
                string managedTxt = _lastStatus.ManagedByDesktop ? "Desktop tự quản lý" : "Dùng chung tiến trình sẵn có";
                _lblTopServiceStatus.Text = string.Format("🟢 SQLite Cục bộ OK ({0} · {1}) | Knowledge: {2} | {3}",
                    _lastStatus.BackendUrl, managedTxt, _lastStatus.KnowledgeOk ? "OK" : "Thiếu Python", ollamaTxt);
                _lblTopServiceStatus.ForeColor = Color.FromArgb(134, 239, 172);
            }
            else
            {
                _lblTopServiceStatus.Text = "🔴 Local Backend NGOẠI TUYẾN: " + (_lastStatus.LastError ?? "Không kết nối được") + " — Các công cụ DOCX Pro & Soạn thảo vẫn chạy Offline 100%!";
                _lblTopServiceStatus.ForeColor = Color.FromArgb(252, 165, 165);
            }
            if (_activeView == "overview") LoadOverviewData();
        }

        private void BuildAllUnifiedPanels()
        {
            _viewPanels["overview"] = BuildOverviewPanel();
            _viewPanels["docpro"] = BuildEmbeddedDocProPanel();
            _viewPanels["pdfocr"] = BuildPdfOcrPanel();
            _viewPanels["report"] = BuildReportPanel();
            _viewPanels["docs"] = BuildDocsPanel();
            _viewPanels["tasks"] = BuildTasksPanel();
            _viewPanels["schedule"] = BuildSchedulePanel();
            _viewPanels["knowledge"] = BuildKnowledgePanel();
            _viewPanels["security"] = BuildSecurityPanel();
            _viewPanels["storage"] = BuildStoragePanel();
            _viewPanels["backup"] = BuildBackupPanel();

            foreach (var p in _viewPanels.Values)
            {
                p.Dock = DockStyle.Fill;
                p.Visible = false;
                p.AutoScroll = true;
                p.Padding = new Padding(16);
                _moduleHostPanel.Controls.Add(p);
            }
        }

        private Panel BuildOverviewPanel()
        {
            var p = new Panel { BackColor = Color.FromArgb(248, 247, 244), ForeColor = Color.White };
            p.Controls.Add(MakeHeading("🏠 VP360 OFFICE — HỆ SINH THÁI VĂN PHÒNG THÔNG MINH (4.1.0-RC.5)", 16, 12));

            _lblStatDocs = MakeStatCard(p, "Công văn Đến / Đi (SQLite)", "—", 16, 52, Color.FromArgb(201, 162, 77));
            _lblStatTasks = MakeStatCard(p, "Nhiệm vụ (Tổng / Quá hạn)", "—", 242, 52, Color.FromArgb(74, 222, 128));
            _lblStatEvents = MakeStatCard(p, "Lịch công tác Tuần", "—", 468, 52, Color.FromArgb(192, 132, 252));
            _lblStatKb = MakeStatCard(p, "Kho Tri thức (Tài liệu RAG)", "—", 694, 52, Color.FromArgb(250, 204, 21));

            var lblSvc = new Label { Text = "Trạng thái dịch vụ cục bộ & Runtime (kiểm tra thực tế):", Left = 16, Top = 148, AutoSize = true, ForeColor = Color.FromArgb(148, 163, 184), Font = new Font("Segoe UI", 9.5f, FontStyle.Bold) };
            p.Controls.Add(lblSvc);

            _txtServiceDetails = new TextBox
            {
                Left = 16, Top = 174, Width = 895, Height = 250, Multiline = true, ReadOnly = true, ScrollBars = ScrollBars.Vertical,
                BackColor = Color.FromArgb(2, 6, 23), ForeColor = Color.FromArgb(187, 247, 208), Font = new Font("Consolas", 9.5f)
            };
            p.Controls.Add(_txtServiceDetails);

            Button btnWeb = MakeActionBtn("🌐 Mở VP360 Web Studio", 16, 438, 220, Color.FromArgb(130, 13, 22));
            btnWeb.Click += (s, e) => { try { Process.Start(new ProcessStartInfo(VbtmLocalServiceManager.ActiveBackendUrl + "/products/vp360.html") { UseShellExecute = true }); } catch { } };
            p.Controls.Add(btnWeb);

            Button btnRef = MakeActionBtn("↻ Làm mới số liệu SQLite", 248, 438, 200, Color.FromArgb(5, 150, 105));
            btnRef.Click += (s, e) => RefreshServicesAndCurrentView(false);
            p.Controls.Add(btnRef);

            return p;
        }

        private void LoadOverviewData()
        {
            var sb = new StringBuilder();
            if (_lastStatus != null)
            {
                sb.AppendLine("1. Local Backend API : " + (_lastStatus.BackendOnline ? ("ONLINE (" + _lastStatus.BackendUrl + ")") : "OFFLINE") + (_lastStatus.PortConflictResolved ? " [Đã tự động xử lý xung đột cổng]" : ""));
                sb.AppendLine("2. SQLite Database   : " + (_lastStatus.SqliteOk ? ("OK — " + _lastStatus.DbPath) : "CHƯA KẾT NỐI"));
                sb.AppendLine("3. Knowledge Engine  : " + (_lastStatus.KnowledgeOk ? "OK (Python SQLite FTS5 sẵn sàng)" : "THIẾU PYTHON / SCRIPT"));
                sb.AppendLine("4. Ollama Local AI   : " + (_lastStatus.OllamaRunning ? ("ONLINE — Models: " + string.Join(", ", _lastStatus.OllamaModels)) : "CHƯA CHẠY (tùy chọn, không tự tải model lớn)"));
                sb.AppendLine("5. Runtime trên máy  : Node.js=" + (_lastStatus.NodeFound ? _lastStatus.NodePath : "KHÔNG TÌM THẤY") + " | WebView2=" + (_lastStatus.WebView2Found ? "ĐÃ CÀI" : "CHƯA CÀI"));
                if (!string.IsNullOrEmpty(_lastStatus.LastError)) sb.AppendLine("⚠ Lỗi: " + _lastStatus.LastError);
                if (!string.IsNullOrEmpty(_lastStatus.RemediationHint)) sb.AppendLine("💡 Hướng dẫn xử lý: " + _lastStatus.RemediationHint);
            }
            _txtServiceDetails.Text = sb.ToString();

            if (_lastStatus == null || !_lastStatus.BackendOnline)
            {
                _lblStatDocs.Text = "Offline"; _lblStatTasks.Text = "Offline"; _lblStatEvents.Text = "Offline"; _lblStatKb.Text = "Offline";
                return;
            }
            try
            {
                var dObj = _json.Deserialize<Dictionary<string, object>>(VbtmLocalServiceManager.HttpRequestJson("GET", VbtmLocalServiceManager.ActiveBackendUrl + "/api/v4/admin/docs", null));
                var tObj = _json.Deserialize<Dictionary<string, object>>(VbtmLocalServiceManager.HttpRequestJson("GET", VbtmLocalServiceManager.ActiveBackendUrl + "/api/v4/admin/tasks", null));
                var eObj = _json.Deserialize<Dictionary<string, object>>(VbtmLocalServiceManager.HttpRequestJson("GET", VbtmLocalServiceManager.ActiveBackendUrl + "/api/v4/admin/events", null));
                var kObj = _json.Deserialize<Dictionary<string, object>>(VbtmLocalServiceManager.HttpRequestJson("GET", VbtmLocalServiceManager.ActiveBackendUrl + "/api/v4/knowledge/docs", null));

                var docs = dObj["docs"] as ArrayList;
                var tasks = tObj["tasks"] as ArrayList;
                var evs = eObj["events"] as ArrayList;
                var kbs = kObj.ContainsKey("docs") ? kObj["docs"] as ArrayList : null;

                string today = DateTime.Now.ToString("yyyy-MM-dd");
                int overdue = 0;
                if (tasks != null)
                {
                    foreach (Dictionary<string, object> t in tasks)
                    {
                        string st = t.ContainsKey("status") && t["status"] != null ? t["status"].ToString() : "";
                        string due = t.ContainsKey("dueDate") && t["dueDate"] != null ? t["dueDate"].ToString() : "";
                        if (st != "Hoàn thành" && !string.IsNullOrEmpty(due) && string.CompareOrdinal(due, today) < 0) overdue++;
                    }
                }
                _lblStatDocs.Text = (docs != null ? docs.Count : 0).ToString();
                _lblStatTasks.Text = string.Format("{0} ({1} quá hạn)", tasks != null ? tasks.Count : 0, overdue);
                _lblStatEvents.Text = (evs != null ? evs.Count : 0).ToString();
                _lblStatKb.Text = (kbs != null ? kbs.Count : 0).ToString();
            }
            catch { }
        }

        private Panel BuildEmbeddedDocProPanel()
        {
            var p = new Panel { BackColor = Color.FromArgb(248, 247, 244), ForeColor = Color.White };
            p.Controls.Add(MakeHeading("📄 DOCUMENT PRO — 5 CÔNG CỤ XỬ LÝ DOCX NATIVE C# (100% OFFLINE)", 16, 12));
            // Embed the 5-tab native DOCX Pro control directly inside the panel (not a detached popup!)
            var hubHost = new VbtmDocxProHubForm { TopLevel = false, FormBorderStyle = FormBorderStyle.None, Dock = DockStyle.Fill, Visible = true };
            var inner = new Panel { Left = 12, Top = 48, Width = 910, Height = 540, Anchor = AnchorStyles.Top | AnchorStyles.Bottom | AnchorStyles.Left | AnchorStyles.Right };
            inner.Controls.Add(hubHost);
            p.Controls.Add(inner);
            return p;
        }

        private Panel BuildDocsPanel()
        {
            var p = new Panel { BackColor = Color.FromArgb(248, 247, 244), ForeColor = Color.White };
            p.Controls.Add(MakeHeading("📥 SỔ CÔNG VĂN ĐẾN / ĐI (ĐỒNG BỘ TRỰC TIẾP SQLITE CỤC BỘ)", 16, 12));
            _cboDocDir = new ComboBox { Left = 16, Top = 48, Width = 95, DropDownStyle = ComboBoxStyle.DropDownList };
            _cboDocDir.Items.AddRange(new object[] { "IN", "OUT" }); _cboDocDir.SelectedIndex = 0;
            _txtDocNum = MakeInput(118, 48, 150, "Số hiệu");
            _txtDocTitle = MakeInput(276, 48, 280, "Trích yếu nội dung");
            _txtDocParty = MakeInput(564, 48, 160, "Nơi gửi/nhận");
            Button btnAdd = MakeActionBtn("+ Ghi sổ SQLite", 732, 46, 145, Color.FromArgb(37, 99, 235));
            btnAdd.Click += (s, e) =>
            {
                try
                {
                    VbtmLocalServiceManager.HttpRequestJson("POST", VbtmLocalServiceManager.ActiveBackendUrl + "/api/v4/admin/docs", new
                    {
                        direction = _cboDocDir.Text,
                        docNumber = _txtDocNum.Text.Trim(),
                        title = string.IsNullOrWhiteSpace(_txtDocTitle.Text) ? "Công văn mới từ Desktop" : _txtDocTitle.Text.Trim(),
                        senderOrReceiver = _txtDocParty.Text.Trim()
                    });
                    _txtDocNum.Text = ""; _txtDocTitle.Text = ""; LoadDocsGrid();
                }
                catch (Exception ex) { MessageBox.Show("Lỗi ghi SQLite: " + ex.Message, "VBTM Pro 4.0"); }
            };
            Button btnDone = MakeActionBtn("✓ Đánh dấu Hoàn thành", 16, 84, 175, Color.FromArgb(5, 150, 105));
            btnDone.Click += (s, e) =>
            {
                if (_gridDocs.CurrentRow == null) return;
                string id = Convert.ToString(_gridDocs.CurrentRow.Cells["ID"].Value);
                string dir = Convert.ToString(_gridDocs.CurrentRow.Cells["Loại"].Value);
                try { VbtmLocalServiceManager.HttpRequestJson("PUT", VbtmLocalServiceManager.ActiveBackendUrl + "/api/v4/admin/docs/" + Uri.EscapeDataString(id), new { direction = dir, status = "Hoàn thành" }); LoadDocsGrid(); }
                catch (Exception ex) { MessageBox.Show("Lỗi cập nhật: " + ex.Message); }
            };
            Button btnDel = MakeActionBtn("✕ Xóa dòng chọn", 200, 84, 135, Color.FromArgb(130, 13, 22));
            btnDel.Click += (s, e) =>
            {
                if (_gridDocs.CurrentRow == null) return;
                string id = Convert.ToString(_gridDocs.CurrentRow.Cells["ID"].Value);
                string dir = Convert.ToString(_gridDocs.CurrentRow.Cells["Loại"].Value);
                try { VbtmLocalServiceManager.HttpRequestJson("DELETE", VbtmLocalServiceManager.ActiveBackendUrl + "/api/v4/admin/docs/" + Uri.EscapeDataString(id) + "?direction=" + dir, null); LoadDocsGrid(); }
                catch (Exception ex) { MessageBox.Show("Lỗi xóa: " + ex.Message); }
            };
            Button btnRef = MakeActionBtn("↻ Tải lại từ SQLite", 344, 84, 145, Color.FromArgb(130, 13, 22));
            btnRef.Click += (s, e) => LoadDocsGrid();

            _gridDocs = MakeGrid(16, 124, 895, 420);
            _gridDocs.Columns.Add("ID", "ID"); _gridDocs.Columns.Add("Loại", "Loại"); _gridDocs.Columns.Add("Số hiệu", "Số hiệu");
            _gridDocs.Columns.Add("Trích yếu", "Trích yếu"); _gridDocs.Columns.Add("Trạng thái", "Trạng thái");
            p.Controls.AddRange(new Control[] { _cboDocDir, _txtDocNum, _txtDocTitle, _txtDocParty, btnAdd, btnDone, btnDel, btnRef, _gridDocs });
            return p;
        }

        private void LoadDocsGrid()
        {
            _gridDocs.Rows.Clear();
            try
            {
                var res = _json.Deserialize<Dictionary<string, object>>(VbtmLocalServiceManager.HttpRequestJson("GET", VbtmLocalServiceManager.ActiveBackendUrl + "/api/v4/admin/docs", null));
                var docs = res["docs"] as ArrayList;
                if (docs != null)
                {
                    foreach (Dictionary<string, object> d in docs)
                        _gridDocs.Rows.Add(GetStr(d, "id"), GetStr(d, "direction"), GetStr(d, "docNumber"), GetStr(d, "title"), GetStr(d, "status"));
                }
            }
            catch { }
        }

        private Panel BuildTasksPanel()
        {
            var p = new Panel { BackColor = Color.FromArgb(248, 247, 244), ForeColor = Color.White };
            p.Controls.Add(MakeHeading("✅ VP360 TASK — THEO DÕI NHIỆM VỤ & TIẾN ĐỘ (SQLITE CỤC BỘ)", 16, 12));
            _txtTaskTitle = MakeInput(16, 48, 280, "Tên nhiệm vụ");
            _txtTaskOwner = MakeInput(304, 48, 150, "Người phụ trách");
            _txtTaskDue = MakeInput(462, 48, 115, DateTime.Now.AddDays(7).ToString("yyyy-MM-dd"));
            _cboTaskPrio = new ComboBox { Left = 585, Top = 48, Width = 95, DropDownStyle = ComboBoxStyle.DropDownList };
            _cboTaskPrio.Items.AddRange(new object[] { "Thường", "Cao", "Khẩn" }); _cboTaskPrio.SelectedIndex = 0;
            Button btnAdd = MakeActionBtn("+ Giao nhiệm vụ", 688, 46, 150, Color.FromArgb(5, 150, 105));
            btnAdd.Click += (s, e) =>
            {
                try
                {
                    VbtmLocalServiceManager.HttpRequestJson("POST", VbtmLocalServiceManager.ActiveBackendUrl + "/api/v4/admin/tasks", new
                    {
                        title = string.IsNullOrWhiteSpace(_txtTaskTitle.Text) ? "Nhiệm vụ mới" : _txtTaskTitle.Text.Trim(),
                        owner = _txtTaskOwner.Text.Trim(),
                        dueDate = _txtTaskDue.Text.Trim(),
                        priority = _cboTaskPrio.Text
                    });
                    _txtTaskTitle.Text = ""; LoadTasksGrid();
                }
                catch (Exception ex) { MessageBox.Show("Lỗi: " + ex.Message); }
            };
            Button btnDone = MakeActionBtn("✓ Hoàn thành nhiệm vụ", 16, 84, 175, Color.FromArgb(130, 13, 22));
            btnDone.Click += (s, e) =>
            {
                if (_gridTasks.CurrentRow == null) return;
                string id = Convert.ToString(_gridTasks.CurrentRow.Cells["ID"].Value);
                try { VbtmLocalServiceManager.HttpRequestJson("PUT", VbtmLocalServiceManager.ActiveBackendUrl + "/api/v4/admin/tasks/" + Uri.EscapeDataString(id), new { status = "Hoàn thành" }); LoadTasksGrid(); }
                catch (Exception ex) { MessageBox.Show("Lỗi: " + ex.Message); }
            };
            Button btnDel = MakeActionBtn("✕ Xóa", 200, 84, 90, Color.FromArgb(130, 13, 22));
            btnDel.Click += (s, e) =>
            {
                if (_gridTasks.CurrentRow == null) return;
                string id = Convert.ToString(_gridTasks.CurrentRow.Cells["ID"].Value);
                try { VbtmLocalServiceManager.HttpRequestJson("DELETE", VbtmLocalServiceManager.ActiveBackendUrl + "/api/v4/admin/tasks/" + Uri.EscapeDataString(id), null); LoadTasksGrid(); }
                catch (Exception ex) { MessageBox.Show("Lỗi: " + ex.Message); }
            };
            Button btnRef = MakeActionBtn("↻ Tải lại", 298, 84, 100, Color.FromArgb(130, 13, 22));
            btnRef.Click += (s, e) => LoadTasksGrid();

            _gridTasks = MakeGrid(16, 124, 895, 420);
            _gridTasks.Columns.Add("ID", "ID"); _gridTasks.Columns.Add("Nhiệm vụ", "Nhiệm vụ"); _gridTasks.Columns.Add("Phụ trách", "Phụ trách");
            _gridTasks.Columns.Add("Hạn", "Hạn"); _gridTasks.Columns.Add("Ưu tiên", "Ưu tiên"); _gridTasks.Columns.Add("Trạng thái", "Trạng thái");
            p.Controls.AddRange(new Control[] { _txtTaskTitle, _txtTaskOwner, _txtTaskDue, _cboTaskPrio, btnAdd, btnDone, btnDel, btnRef, _gridTasks });
            return p;
        }

        private void LoadTasksGrid()
        {
            _gridTasks.Rows.Clear();
            try
            {
                var res = _json.Deserialize<Dictionary<string, object>>(VbtmLocalServiceManager.HttpRequestJson("GET", VbtmLocalServiceManager.ActiveBackendUrl + "/api/v4/admin/tasks", null));
                var tasks = res["tasks"] as ArrayList;
                if (tasks != null)
                {
                    foreach (Dictionary<string, object> t in tasks)
                        _gridTasks.Rows.Add(GetStr(t, "id"), GetStr(t, "title"), GetStr(t, "owner"), GetStr(t, "dueDate"), GetStr(t, "priority"), GetStr(t, "status"));
                }
            }
            catch { }
        }

        private Panel BuildSchedulePanel()
        {
            var p = new Panel { BackColor = Color.FromArgb(248, 247, 244), ForeColor = Color.White };
            p.Controls.Add(MakeHeading("📅 VP360 CALENDAR — LỊCH CÔNG TÁC TUẦN & XUẤT iCALENDAR (.ICS)", 16, 12));
            _txtEvtTitle = MakeInput(16, 48, 280, "Nội dung họp / công tác");
            _txtEvtDate = MakeInput(304, 48, 110, DateTime.Now.ToString("yyyy-MM-dd"));
            _txtEvtTime = MakeInput(422, 48, 70, "08:00");
            _txtEvtLoc = MakeInput(500, 48, 160, "Phòng họp A");
            Button btnAdd = MakeActionBtn("+ Thêm lịch", 668, 46, 115, Color.FromArgb(124, 58, 237));
            btnAdd.Click += (s, e) =>
            {
                try
                {
                    VbtmLocalServiceManager.HttpRequestJson("POST", VbtmLocalServiceManager.ActiveBackendUrl + "/api/v4/admin/events", new
                    {
                        title = string.IsNullOrWhiteSpace(_txtEvtTitle.Text) ? "Họp giao ban" : _txtEvtTitle.Text.Trim(),
                        date = _txtEvtDate.Text.Trim(),
                        time = _txtEvtTime.Text.Trim(),
                        location = _txtEvtLoc.Text.Trim()
                    });
                    _txtEvtTitle.Text = ""; LoadEventsGrid();
                }
                catch (Exception ex) { MessageBox.Show("Lỗi: " + ex.Message); }
            };
            Button btnIcs = MakeActionBtn("⬇ Xuất .ICS", 790, 46, 110, Color.FromArgb(130, 13, 22));
            btnIcs.Click += (s, e) =>
            {
                using (var dlg = new SaveFileDialog { Filter = "iCalendar (*.ics)|*.ics", FileName = "vbtm-lich-tuan.ics" })
                {
                    if (dlg.ShowDialog() != DialogResult.OK) return;
                    var sb = new StringBuilder();
                    sb.AppendLine("BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//VBTM Pro 4.0//VN");
                    foreach (DataGridViewRow r in _gridEvents.Rows)
                    {
                        if (r.IsNewRow) continue;
                        string dt = Convert.ToString(r.Cells["Ngày"].Value).Replace("-", "") + "T" + Convert.ToString(r.Cells["Giờ"].Value).Replace(":", "") + "00";
                        sb.AppendLine("BEGIN:VEVENT\r\nDTSTART:" + dt + "\r\nSUMMARY:" + Convert.ToString(r.Cells["Nội dung"].Value) + "\r\nLOCATION:" + Convert.ToString(r.Cells["Địa điểm"].Value) + "\r\nEND:VEVENT");
                    }
                    sb.AppendLine("END:VCALENDAR");
                    File.WriteAllText(dlg.FileName, sb.ToString(), new UTF8Encoding(false));
                    MessageBox.Show("Đã xuất lịch công tác .ICS tại: " + dlg.FileName, "VBTM Pro 4.0");
                }
            };

            _gridEvents = MakeGrid(16, 90, 895, 450);
            _gridEvents.Columns.Add("ID", "ID"); _gridEvents.Columns.Add("Ngày", "Ngày"); _gridEvents.Columns.Add("Giờ", "Giờ");
            _gridEvents.Columns.Add("Nội dung", "Nội dung"); _gridEvents.Columns.Add("Địa điểm", "Địa điểm");
            p.Controls.AddRange(new Control[] { _txtEvtTitle, _txtEvtDate, _txtEvtTime, _txtEvtLoc, btnAdd, btnIcs, _gridEvents });
            return p;
        }

        private void LoadEventsGrid()
        {
            _gridEvents.Rows.Clear();
            try
            {
                var res = _json.Deserialize<Dictionary<string, object>>(VbtmLocalServiceManager.HttpRequestJson("GET", VbtmLocalServiceManager.ActiveBackendUrl + "/api/v4/admin/events", null));
                var evs = res["events"] as ArrayList;
                if (evs != null)
                {
                    foreach (Dictionary<string, object> ev in evs)
                        _gridEvents.Rows.Add(GetStr(ev, "id"), GetStr(ev, "date"), GetStr(ev, "time"), GetStr(ev, "title"), GetStr(ev, "location"));
                }
            }
            catch { }
        }

        private Panel BuildKnowledgePanel()
        {
            var p = new Panel { BackColor = Color.FromArgb(248, 247, 244), ForeColor = Color.White };
            p.Controls.Add(MakeHeading("📚 VP360 KNOWLEDGE — KHO TRI THỨC HYBRID RAG (SQLITE FTS5 + OLLAMA)", 16, 12));
            _lblKbCount = new Label { Left = 16, Top = 42, AutoSize = true, ForeColor = Color.FromArgb(148, 163, 184), Text = "Đang tải danh sách tài liệu..." };
            _txtKbTitle = MakeInput(16, 68, 320, "Tên tài liệu (VD: quy_dinh_noi_bo.txt)");
            _txtKbContent = new TextBox { Left = 16, Top = 98, Width = 430, Height = 130, Multiline = true, BackColor = Color.FromArgb(130, 13, 22), ForeColor = Color.White, BorderStyle = BorderStyle.FixedSingle };
            Button btnIngest = MakeActionBtn("+ Nạp tài liệu vào SQLite RAG", 16, 236, 230, Color.FromArgb(5, 150, 105));
            btnIngest.Click += (s, e) =>
            {
                try
                {
                    string resp = VbtmLocalServiceManager.HttpRequestJson("POST", VbtmLocalServiceManager.ActiveBackendUrl + "/api/v4/knowledge/docs", new
                    {
                        title = string.IsNullOrWhiteSpace(_txtKbTitle.Text) ? "desktop_doc.txt" : _txtKbTitle.Text.Trim(),
                        content = _txtKbContent.Text
                    }, 20000);
                    _txtKbOut.Text = "✅ Đã nạp vào Kho Tri thức dùng chung:\r\n" + resp;
                    LoadKnowledgeList();
                }
                catch (Exception ex) { _txtKbOut.Text = "Lỗi nạp tài liệu: " + ex.Message; }
            };

            _txtKbQuery = MakeInput(462, 68, 445, "Nhập câu hỏi / từ khóa tra cứu...");
            Button btnSearch = MakeActionBtn("🔍 Tìm kiếm FTS5", 462, 98, 165, Color.FromArgb(37, 99, 235));
            btnSearch.Click += (s, e) =>
            {
                try { _txtKbOut.Text = VbtmLocalServiceManager.HttpRequestJson("POST", VbtmLocalServiceManager.ActiveBackendUrl + "/api/v4/knowledge/search", new { query = _txtKbQuery.Text.Trim() }, 15000); }
                catch (Exception ex) { _txtKbOut.Text = "Lỗi tra cứu: " + ex.Message; }
            };
            Button btnAsk = MakeActionBtn("🤖 Hỏi AI RAG (Ollama)", 636, 98, 190, Color.FromArgb(124, 58, 237));
            btnAsk.Click += (s, e) =>
            {
                try { _txtKbOut.Text = VbtmLocalServiceManager.HttpRequestJson("POST", VbtmLocalServiceManager.ActiveBackendUrl + "/api/v4/knowledge/ask", new { question = _txtKbQuery.Text.Trim() }, 30000); }
                catch (Exception ex) { _txtKbOut.Text = "Lỗi RAG: " + ex.Message; }
            };

            _txtKbOut = new TextBox { Left = 16, Top = 280, Width = 895, Height = 260, Multiline = true, ReadOnly = true, ScrollBars = ScrollBars.Both, BackColor = Color.FromArgb(2, 6, 23), ForeColor = Color.FromArgb(187, 247, 208), Font = new Font("Consolas", 9.2f) };
            p.Controls.AddRange(new Control[] { _lblKbCount, _txtKbTitle, _txtKbContent, btnIngest, _txtKbQuery, btnSearch, btnAsk, _txtKbOut });
            return p;
        }

        private void LoadKnowledgeList()
        {
            try
            {
                var res = _json.Deserialize<Dictionary<string, object>>(VbtmLocalServiceManager.HttpRequestJson("GET", VbtmLocalServiceManager.ActiveBackendUrl + "/api/v4/knowledge/docs", null));
                var docs = res.ContainsKey("docs") ? res["docs"] as ArrayList : null;
                _lblKbCount.Text = "Tài liệu đang có trong Kho Tri thức SQLite dùng chung: " + (docs != null ? docs.Count : 0);
            }
            catch { _lblKbCount.Text = "Chưa kết nối được Kho Tri thức Local."; }
        }

        private Panel BuildSecurityPanel()
        {
            var p = new Panel { BackColor = Color.FromArgb(248, 247, 244), ForeColor = Color.White };
            p.Controls.Add(MakeHeading("🔒 VP360 SECURITY — CHÍNH SÁCH BẢO MẬT OFFLINE THỐNG NHẤT (SHARED SQLITE)", 16, 12));
            p.Controls.Add(new Label { Left = 16, Top = 52, AutoSize = true, Text = "Chế độ triển khai AI:" });
            _cboSecMode = new ComboBox { Left = 180, Top = 48, Width = 260, DropDownStyle = ComboBoxStyle.DropDownList };
            _cboSecMode.Items.AddRange(new object[] { "LOCAL_ONLY", "HYBRID", "CLOUD" });

            p.Controls.Add(new Label { Left = 16, Top = 90, AutoSize = true, Text = "Phân loại mức mật:" });
            _cboSecClass = new ComboBox { Left = 180, Top = 86, Width = 260, DropDownStyle = ComboBoxStyle.DropDownList };
            _cboSecClass.Items.AddRange(new object[] { "public", "internal", "sensitive", "restricted", "state_secret_review" });

            _chkOfflineLockdown = new CheckBox { Left = 180, Top = 124, AutoSize = true, Text = "Bật Khóa Ngoại Tuyến (Offline Lockdown — Chặn mọi gọi Cloud trên cả 2 Backend)" };
            Button btnSave = MakeActionBtn("💾 Lưu chính sách vào SQLite (áp dụng ngay Web + Desktop + Office)", 16, 162, 460, Color.FromArgb(37, 99, 235));
            btnSave.Click += (s, e) =>
            {
                try
                {
                    VbtmLocalServiceManager.HttpRequestJson("PUT", VbtmLocalServiceManager.ActiveBackendUrl + "/api/v4/security", new
                    {
                        mode = _cboSecMode.Text,
                        offlineLockdown = _chkOfflineLockdown.Checked,
                        classification = _cboSecClass.Text
                    });
                    LoadSecurityPolicy();
                    MessageBox.Show("Đã cập nhật chính sách bảo mật vào SQLite dùng chung! Cả server.js và VBTM.Backend đều cưỡng chế ngay lập tức.", "VBTM Pro 4.0");
                }
                catch (Exception ex) { MessageBox.Show("Lỗi lưu chính sách: " + ex.Message); }
            };
            _lblSecGate = new Label { Left = 16, Top = 212, AutoSize = true, Font = new Font("Segoe UI", 10f, FontStyle.Bold), ForeColor = Color.FromArgb(250, 204, 21) };
            p.Controls.AddRange(new Control[] { _cboSecMode, _cboSecClass, _chkOfflineLockdown, btnSave, _lblSecGate });
            return p;
        }

        private void LoadSecurityPolicy()
        {
            try
            {
                var res = _json.Deserialize<Dictionary<string, object>>(VbtmLocalServiceManager.HttpRequestJson("GET", VbtmLocalServiceManager.ActiveBackendUrl + "/api/v4/security", null));
                var pol = res["policy"] as Dictionary<string, object>;
                var gate = res["cloudGate"] as Dictionary<string, object>;
                if (pol != null)
                {
                    _cboSecMode.SelectedItem = GetStr(pol, "mode");
                    _cboSecClass.SelectedItem = GetStr(pol, "classification");
                    _chkOfflineLockdown.Checked = Convert.ToBoolean(pol["offlineLockdown"]);
                }
                if (gate != null)
                {
                    bool allowed = Convert.ToBoolean(gate["allowed"]);
                    _lblSecGate.Text = allowed ? "✅ Cổng Cloud AI: ĐƯỢC PHÉP (theo yêu cầu chủ động)" : ("🛡️ Cổng Cloud AI: ĐÃ CHẶN — " + GetStr(gate, "reason"));
                    _lblSecGate.ForeColor = allowed ? Color.FromArgb(134, 239, 172) : Color.FromArgb(252, 165, 165);
                }
            }
            catch { _lblSecGate.Text = "⚠️ Chưa đọc được chính sách từ Local Backend (SQLite)."; }
        }

        private Panel BuildReportPanel()
        {
            var p = new Panel { BackColor = Color.FromArgb(248, 247, 244), ForeColor = Color.White };
            p.Controls.Add(MakeHeading("📊 TỔNG HỢP BÁO CÁO ĐA ĐƠN VỊ (KHÔNG GÁN THIẾU = 0)", 16, 12));
            Button btnCsv = MakeActionBtn("📂 Chọn các tệp CSV đơn vị để tổng hợp", 16, 52, 280, Color.FromArgb(37, 99, 235));
            btnCsv.Click += (s, e) =>
            {
                using (var dlg = new OpenFileDialog { Filter = "CSV (*.csv)|*.csv", Multiselect = true })
                {
                    if (dlg.ShowDialog() != DialogResult.OK) return;
                    var sb = new StringBuilder();
                    int totalRows = 0, missingCells = 0;
                    foreach (string f in dlg.FileNames)
                    {
                        string[] lines = File.ReadAllLines(f, Encoding.UTF8);
                        sb.AppendLine("Nguồn: " + Path.GetFileName(f) + " (" + Math.Max(0, lines.Length - 1) + " dòng chỉ tiêu)");
                        for (int i = 1; i < lines.Length; i++)
                        {
                            totalRows++;
                            if (lines[i].Contains(",,") || lines[i].EndsWith(",")) missingCells++;
                        }
                    }
                    sb.AppendLine(string.Format("\r\nTổng cộng: {0} đơn vị | {1} dòng chỉ tiêu | {2} dòng thiếu số liệu (được giữ nguyên trạng thái THIẾU, không gán = 0).", dlg.FileNames.Length, totalRows, missingCells));
                    _txtReportOut.Text = sb.ToString();
                }
            };
            Button btnWebRep = MakeActionBtn("🌐 Mở bảng tổng hợp chi tiết trên Web Local", 308, 52, 290, Color.FromArgb(5, 150, 105));
            btnWebRep.Click += (s, e) => { try { Process.Start(new ProcessStartInfo(VbtmLocalServiceManager.ActiveBackendUrl + "/products/vbtm-pro.html") { UseShellExecute = true }); } catch { } };
            _txtReportOut = new TextBox { Left = 16, Top = 96, Width = 895, Height = 430, Multiline = true, ReadOnly = true, ScrollBars = ScrollBars.Both, BackColor = Color.FromArgb(2, 6, 23), ForeColor = Color.FromArgb(187, 247, 208), Font = new Font("Consolas", 9.5f) };
            p.Controls.AddRange(new Control[] { btnCsv, btnWebRep, _txtReportOut });
            return p;
        }

        private Panel BuildPdfOcrPanel()
        {
            var p = new Panel { BackColor = Color.FromArgb(248, 247, 244), ForeColor = Color.White };
            p.Controls.Add(MakeHeading("📑 PDF & OCR CỤC BỘ (BẢO TOÀN VIETNAMOCR PRO)", 16, 12));
            p.Controls.Add(new Label { Left = 16, Top = 56, Width = 860, Height = 50, Text = "Mở phân hệ PDF & OCR (PDF.js 6.5.438 cục bộ, không gọi CDN ngoài) trực tiếp trên máy chủ cục bộ VBTM Pro:" });
            Button btnOcr = MakeActionBtn("🚀 Mở PDF & OCR Cục bộ (VietNamOCR)", 16, 110, 290, Color.FromArgb(130, 13, 22));
            btnOcr.Click += (s, e) => { try { Process.Start(new ProcessStartInfo(VbtmLocalServiceManager.ActiveBackendUrl + "/products/vietnam-ocr.html") { UseShellExecute = true }); } catch { } };
            p.Controls.Add(btnOcr);
            return p;
        }

        private Panel BuildStoragePanel()
        {
            var p = new Panel { BackColor = Color.FromArgb(248, 247, 244), ForeColor = Color.White };
            p.Controls.Add(MakeHeading("💾 QUẢN LÝ DỮ LIỆU SQLITE & DI CHUYỂN CÓ KIỂM SOÁT", 16, 12));
            _txtStorageInfo = new TextBox { Left = 16, Top = 52, Width = 895, Height = 180, Multiline = true, ReadOnly = true, BackColor = Color.FromArgb(2, 6, 23), ForeColor = Color.FromArgb(253, 230, 138), Font = new Font("Consolas", 9.5f) };
            Button btnMig = MakeActionBtn("📥 Nhập gói Migration JSON từ trình duyệt (Atomic Transaction)", 16, 246, 400, Color.FromArgb(37, 99, 235));
            btnMig.Click += (s, e) =>
            {
                using (var dlg = new OpenFileDialog { Filter = "JSON (*.json)|*.json" })
                {
                    if (dlg.ShowDialog() != DialogResult.OK) return;
                    try
                    {
                        var payload = _json.Deserialize<object>(File.ReadAllText(dlg.FileName, Encoding.UTF8));
                        string res = VbtmLocalServiceManager.HttpRequestJson("POST", VbtmLocalServiceManager.ActiveBackendUrl + "/api/v4/admin/migrate", payload);
                        _txtStorageInfo.Text += "\r\n\r\n✅ Kết quả Migration:\r\n" + res;
                    }
                    catch (Exception ex) { MessageBox.Show("Lỗi Migration (đã rollback): " + ex.Message); }
                }
            };
            p.Controls.AddRange(new Control[] { _txtStorageInfo, btnMig });
            return p;
        }

        private void LoadStorageInfo()
        {
            if (_lastStatus != null && _lastStatus.BackendOnline)
                _txtStorageInfo.Text = "Single Source of Truth: SQLite3 (WAL Mode)\r\nĐường dẫn CSDL: " + _lastStatus.DbPath + "\r\nBackend URL: " + _lastStatus.BackendUrl;
            else
                _txtStorageInfo.Text = "Local Backend đang ngoại tuyến — chưa đọc được đường dẫn SQLite.";
        }

        private Panel BuildBackupPanel()
        {
            var p = new Panel { BackColor = Color.FromArgb(248, 247, 244), ForeColor = Color.White };
            p.Controls.Add(MakeHeading("🛡️ SAO LƯU & KHÔI PHỤC SQLITE (SHA-256 VERIFIED · LOẠI TRỪ API KEY)", 16, 12));
            Button btnExp = MakeActionBtn("⬇ Xuất Backup SQLite JSON (SHA-256)", 16, 54, 270, Color.FromArgb(5, 150, 105));
            btnExp.Click += (s, e) =>
            {
                try
                {
                    string json = VbtmLocalServiceManager.HttpRequestJson("GET", VbtmLocalServiceManager.ActiveBackendUrl + "/api/v4/backup/export", null);
                    using (var dlg = new SaveFileDialog { Filter = "JSON (*.json)|*.json", FileName = "vbtm-sqlite-backup.json" })
                    {
                        if (dlg.ShowDialog() == DialogResult.OK)
                        {
                            File.WriteAllText(dlg.FileName, json, new UTF8Encoding(false));
                            _txtBackupLog.Text = "✅ Đã xuất sao lưu SQLite SHA-256 tại: " + dlg.FileName + "\r\n" + json.Substring(0, Math.Min(600, json.Length));
                        }
                    }
                }
                catch (Exception ex) { _txtBackupLog.Text = "Lỗi xuất Backup: " + ex.Message; }
            };
            Button btnRes = MakeActionBtn("⬆ Khôi phục từ tệp Backup (Kiểm tra SHA-256)", 300, 54, 310, Color.FromArgb(37, 99, 235));
            btnRes.Click += (s, e) =>
            {
                using (var dlg = new OpenFileDialog { Filter = "JSON (*.json)|*.json" })
                {
                    if (dlg.ShowDialog() != DialogResult.OK) return;
                    try
                    {
                        var payload = _json.Deserialize<object>(File.ReadAllText(dlg.FileName, Encoding.UTF8));
                        string res = VbtmLocalServiceManager.HttpRequestJson("POST", VbtmLocalServiceManager.ActiveBackendUrl + "/api/v4/backup/restore", payload);
                        _txtBackupLog.Text = "✅ Khôi phục thành công:\r\n" + res;
                    }
                    catch (Exception ex) { _txtBackupLog.Text = "❌ Từ chối khôi phục (tệp hỏng hoặc sai SHA-256): " + ex.Message; }
                }
            };
            _txtBackupLog = new TextBox { Left = 16, Top = 100, Width = 895, Height = 420, Multiline = true, ReadOnly = true, ScrollBars = ScrollBars.Both, BackColor = Color.FromArgb(2, 6, 23), ForeColor = Color.FromArgb(165, 243, 252), Font = new Font("Consolas", 9.5f) };
            p.Controls.AddRange(new Control[] { btnExp, btnRes, _txtBackupLog });
            return p;
        }

        private Label MakeHeading(string text, int x, int y)
        {
            return new Label { Text = text, Left = x, Top = y, AutoSize = true, ForeColor = Color.FromArgb(201, 162, 77), Font = new Font("Segoe UI", 11f, FontStyle.Bold) };
        }

        private Label MakeStatCard(Panel parent, string title, string val, int x, int y, Color valColor)
        {
            var card = new Panel { Left = x, Top = y, Width = 214, Height = 82, BackColor = Color.FromArgb(130, 13, 22), BorderStyle = BorderStyle.FixedSingle };
            card.Controls.Add(new Label { Text = title, Left = 10, Top = 10, AutoSize = true, ForeColor = Color.FromArgb(148, 163, 184), Font = new Font("Segoe UI", 8.2f) });
            var lblVal = new Label { Text = val, Left = 10, Top = 36, AutoSize = true, ForeColor = valColor, Font = new Font("Segoe UI", 16f, FontStyle.Bold) };
            card.Controls.Add(lblVal);
            parent.Controls.Add(card);
            return lblVal;
        }

        private TextBox MakeInput(int x, int y, int w, string initial)
        {
            return new TextBox { Left = x, Top = y, Width = w, Text = initial, BackColor = Color.FromArgb(130, 13, 22), ForeColor = Color.White, BorderStyle = BorderStyle.FixedSingle };
        }

        private Button MakeActionBtn(string text, int x, int y, int w, Color bg)
        {
            return new Button { Text = text, Left = x, Top = y, Width = w, Height = 30, BackColor = bg, ForeColor = Color.White, FlatStyle = FlatStyle.Flat, Font = new Font("Segoe UI", 8.6f, FontStyle.Bold) };
        }

        private DataGridView MakeGrid(int x, int y, int w, int h)
        {
            return new DataGridView
            {
                Left = x, Top = y, Width = w, Height = h, ReadOnly = true, AllowUserToAddRows = false,
                SelectionMode = DataGridViewSelectionMode.FullRowSelect, AutoSizeColumnsMode = DataGridViewAutoSizeColumnsMode.Fill,
                BackgroundColor = Color.FromArgb(2, 6, 23), ForeColor = Color.Black
            };
        }

        private static string GetStr(Dictionary<string, object> d, string k)
        {
            return (d != null && d.ContainsKey(k) && d[k] != null) ? d[k].ToString() : "";
        }
    }
}

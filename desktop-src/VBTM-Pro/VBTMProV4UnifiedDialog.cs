using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Text;
using System.Web.Script.Serialization;
using System.Windows.Forms;

namespace VBTMProSuite
{
    /// <summary>
    /// VBTM Pro 4.0.0-rc.7 — Trung Tâm Hợp Nhất Desktop GUI (Không cần dùng dòng lệnh CLI).
    /// Gọi trực tiếp VbtmDocxStructuralAuditor &amp; VbtmDocxProTools (Kiểm toán, Chuẩn hóa + Dry-Run + Backup,
    /// Chuẩn hóa hàng loạt, So sánh 2 DOCX, Mail Merge DOCX+CSV) và kiểm tra thực trạng Local Backend SQLite.
    /// </summary>
    public class VbtmDocxProHubForm : Form
    {
        private readonly JavaScriptSerializer _json = new JavaScriptSerializer { MaxJsonLength = 10 * 1024 * 1024 };
        private Label _lblBackendStatus;
        private Button _btnOpenWebLocal;
        private bool _backendOnline = false;
        private string _localBaseUrl = "http://127.0.0.1:8080";

        public VbtmDocxProHubForm()
        {
            Text = "VBTM Pro 4.0.0-rc.7 — Trung Tâm Nghiệp Vụ & DOCX Pro (Desktop GUI)";
            Size = new Size(980, 680);
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.FromArgb(15, 23, 42);
            ForeColor = Color.White;
            Font = new Font("Segoe UI", 9.5f);

            Panel topBar = new Panel
            {
                Dock = DockStyle.Top,
                Height = 56,
                BackColor = Color.FromArgb(30, 41, 59),
                Padding = new Padding(12, 8, 12, 8)
            };

            _lblBackendStatus = new Label
            {
                Text = "Đang kiểm tra kết nối Local Backend (SQLite + RAG)...",
                AutoSize = true,
                ForeColor = Color.FromArgb(250, 204, 21),
                Location = new Point(12, 18),
                Font = new Font("Segoe UI", 9f, FontStyle.Bold)
            };
            topBar.Controls.Add(_lblBackendStatus);

            Button btnRetry = new Button
            {
                Text = "↻ Kiểm tra Backend",
                Width = 140,
                Height = 32,
                Location = new Point(620, 11),
                BackColor = Color.FromArgb(51, 65, 85),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat
            };
            btnRetry.Click += (s, e) => CheckLocalBackendLive();
            topBar.Controls.Add(btnRetry);

            _btnOpenWebLocal = new Button
            {
                Text = "🌐 Mở Trung Tâm SQLite · RAG · Công văn",
                Width = 280,
                Height = 32,
                Location = new Point(770, 11),
                BackColor = Color.FromArgb(2, 132, 199),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Enabled = false
            };
            _btnOpenWebLocal.Click += (s, e) =>
            {
                if (!_backendOnline)
                {
                    MessageBox.Show("Local Backend chưa chạy tại " + _localBaseUrl + ". Không thể mở kho SQLite/RAG khi Backend ngoại tuyến.", "VBTM Pro 4.0", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                    return;
                }
                try { Process.Start(new ProcessStartInfo(_localBaseUrl + "/products/vbtm-pro.html") { UseShellExecute = true }); }
                catch (Exception ex) { MessageBox.Show("Không mở được trình duyệt: " + ex.Message, "VBTM Pro 4.0"); }
            };
            topBar.Controls.Add(_btnOpenWebLocal);

            TabControl tabs = new TabControl { Dock = DockStyle.Fill };
            tabs.TabPages.Add(BuildAuditTab());
            tabs.TabPages.Add(BuildNormalizeTab());
            tabs.TabPages.Add(BuildBatchTab());
            tabs.TabPages.Add(BuildCompareTab());
            tabs.TabPages.Add(BuildMailMergeTab());

            Controls.Add(tabs);
            Controls.Add(topBar);

            Shown += (s, e) => CheckLocalBackendLive();
        }

        private void CheckLocalBackendLive()
        {
            try
            {
                HttpWebRequest req = (HttpWebRequest)WebRequest.Create(_localBaseUrl + "/api/v4/health");
                req.Method = "GET";
                req.Timeout = 1500;
                req.ReadWriteTimeout = 1500;
                using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
                using (StreamReader sr = new StreamReader(resp.GetResponseStream(), Encoding.UTF8))
                {
                    string body = sr.ReadToEnd();
                    _backendOnline = resp.StatusCode == HttpStatusCode.OK && body.IndexOf("\"sqliteOk\":true", StringComparison.OrdinalIgnoreCase) >= 0;
                }
            }
            catch
            {
                _backendOnline = false;
            }

            if (_backendOnline)
            {
                _lblBackendStatus.Text = "🟢 Local Backend & SQLite ĐANG HOẠT ĐỘNG (" + _localBaseUrl + ") — Đồng bộ Web · Desktop · Office";
                _lblBackendStatus.ForeColor = Color.FromArgb(134, 239, 172);
                _btnOpenWebLocal.Enabled = true;
            }
            else
            {
                _lblBackendStatus.Text = "🔴 Local Backend NGOẠI TUYẾN — Các công cụ DOCX Pro bên dưới vẫn hoạt động 100% Offline!";
                _lblBackendStatus.ForeColor = Color.FromArgb(252, 165, 165);
                _btnOpenWebLocal.Enabled = false;
            }
        }

        private TabPage BuildAuditTab()
        {
            TabPage page = new TabPage("1. Kiểm toán DOCX");
            page.BackColor = Color.FromArgb(15, 23, 42);
            page.Padding = new Padding(12);

            TextBox txtFile = MakeInput(12, 14, 620, "Chọn tệp .docx cần kiểm toán thể thức (05-HD/VPTW hoặc NĐ 30/2020)...");
            Button btnPick = MakeBtn("📂 Chọn DOCX", 640, 12, 115, Color.FromArgb(51, 65, 85));
            ComboBox cboMode = new ComboBox { Left = 762, Top = 14, Width = 165, DropDownStyle = ComboBoxStyle.DropDownList };
            cboMode.Items.AddRange(new object[] { "auto", "HD05_VPTW", "ND30_2020" });
            cboMode.SelectedIndex = 0;

            Button btnRun = MakeBtn("⚖️ Kiểm toán Thể thức DOCX Ngay", 12, 52, 260, Color.FromArgb(37, 99, 235));
            TextBox txtOut = MakeOutput(12, 94, 920, 440);

            btnPick.Click += (s, e) => { string p = PickDocxFile(); if (p != null) txtFile.Text = p; };
            btnRun.Click += (s, e) =>
            {
                try
                {
                    var rep = VbtmDocxStructuralAuditor.AuditDocx(txtFile.Text.Trim(), cboMode.Text);
                    var sb = new StringBuilder();
                    sb.AppendLine("=== KẾT QUẢ KIỂM TOÁN THỂ THỨC DOCX (VBTM PRO 4.0) ===");
                    sb.AppendLine("Tệp: " + rep.fileName + " | Chuẩn: " + rep.standardName);
                    sb.AppendLine("Điểm tuân thủ: " + rep.score + "/100 | Khóa chỉnh sửa (chữ ký số): " + rep.blockedAutoModify);
                    sb.AppendLine(string.Format("Khổ giấy: {0:0.0}x{1:0.0}mm | Lề (T/D/Tr/P): {2:0.0}/{3:0.0}/{4:0.0}/{5:0.0}mm | Font: {6}",
                        rep.metrics.widthMm, rep.metrics.heightMm, rep.metrics.topMm, rep.metrics.bottomMm, rep.metrics.leftMm, rep.metrics.rightMm,
                        string.Join(", ", rep.metrics.fontsFound)));
                    sb.AppendLine("--- CHI TIẾT PHÁT HIỆN (" + (rep.findings != null ? rep.findings.Count : 0) + ") ---");
                    if (rep.findings != null)
                    {
                        foreach (var f in rep.findings)
                            sb.AppendLine(string.Format("[{0} | {1} | AutoFix={2}] {3}: {4} -> {5} ({6})",
                                f.ruleId, f.severity, f.autoFixable, f.component, f.currentVal, f.suggestedVal, f.legalBasis));
                    }
                    txtOut.Text = sb.ToString();
                }
                catch (Exception ex) { txtOut.Text = "Lỗi kiểm toán: " + ex.Message; }
            };

            page.Controls.AddRange(new Control[] { txtFile, btnPick, cboMode, btnRun, txtOut });
            return page;
        }

        private TabPage BuildNormalizeTab()
        {
            TabPage page = new TabPage("2. Chuẩn hóa DOCX");
            page.BackColor = Color.FromArgb(15, 23, 42);
            page.Padding = new Padding(12);

            TextBox txtIn = MakeInput(12, 14, 720, "Tệp nguồn .docx...");
            Button btnIn = MakeBtn("📂 Tệp nguồn", 740, 12, 120, Color.FromArgb(51, 65, 85));
            TextBox txtOutPath = MakeInput(12, 50, 720, "Tệp đầu ra .docx (để trống sẽ tự tạo *_normalized.docx, không ghi đè bản gốc)...");
            Button btnOpenDir = MakeBtn("📁 Mở thư mục", 740, 48, 120, Color.FromArgb(15, 118, 110));

            Button btnDry = MakeBtn("👁 Xem trước (Dry-Run)", 12, 88, 190, Color.FromArgb(71, 85, 105));
            Button btnApply = MakeBtn("✨ Chuẩn hóa & Tạo Backup", 212, 88, 220, Color.FromArgb(5, 150, 105));
            TextBox txtOut = MakeOutput(12, 130, 920, 405);

            btnIn.Click += (s, e) => { string p = PickDocxFile(); if (p != null) { txtIn.Text = p; txtOutPath.Text = Path.Combine(Path.GetDirectoryName(p), Path.GetFileNameWithoutExtension(p) + "_normalized.docx"); } };
            btnOpenDir.Click += (s, e) => OpenFolderForPath(string.IsNullOrWhiteSpace(txtOutPath.Text) ? txtIn.Text : txtOutPath.Text);
            btnDry.Click += (s, e) => RunNormalize(txtIn.Text.Trim(), txtOutPath.Text.Trim(), true, txtOut);
            btnApply.Click += (s, e) => RunNormalize(txtIn.Text.Trim(), txtOutPath.Text.Trim(), false, txtOut);

            page.Controls.AddRange(new Control[] { txtIn, btnIn, txtOutPath, btnOpenDir, btnDry, btnApply, txtOut });
            return page;
        }

        private void RunNormalize(string inPath, string outPath, bool dryRun, TextBox txtOut)
        {
            try
            {
                string backupDir = string.IsNullOrWhiteSpace(inPath) ? "" : Path.Combine(Path.GetDirectoryName(Path.GetFullPath(inPath)), "_vbtm_backups");
                var res = VbtmDocxProTools.NormalizeDocx(inPath, outPath, dryRun, backupDir);
                txtOut.Text = FormatPrettyJson(res);
            }
            catch (Exception ex) { txtOut.Text = "Lỗi chuẩn hóa DOCX: " + ex.Message; }
        }

        private TabPage BuildBatchTab()
        {
            TabPage page = new TabPage("3. Chuẩn hóa hàng loạt");
            page.BackColor = Color.FromArgb(15, 23, 42);
            page.Padding = new Padding(12);

            TextBox txtInDir = MakeInput(12, 14, 720, "Thư mục chứa các tệp .docx nguồn...");
            Button btnInDir = MakeBtn("📂 Thư mục nguồn", 740, 12, 140, Color.FromArgb(51, 65, 85));
            TextBox txtOutDir = MakeInput(12, 50, 720, "Thư mục xuất kết quả...");
            Button btnOutDir = MakeBtn("📂 Thư mục đích", 740, 48, 140, Color.FromArgb(51, 65, 85));

            Button btnDry = MakeBtn("👁 Xem trước hàng loạt (Dry-Run)", 12, 88, 230, Color.FromArgb(71, 85, 105));
            Button btnRun = MakeBtn("🚀 Chuẩn hóa Toàn bộ Thư mục", 252, 88, 230, Color.FromArgb(5, 150, 105));
            Button btnOpen = MakeBtn("📁 Mở thư mục đích", 492, 88, 150, Color.FromArgb(15, 118, 110));
            TextBox txtOut = MakeOutput(12, 130, 920, 405);

            btnInDir.Click += (s, e) => { string d = PickFolder(); if (d != null) { txtInDir.Text = d; if (string.IsNullOrWhiteSpace(txtOutDir.Text)) txtOutDir.Text = Path.Combine(d, "vbtm_normalized"); } };
            btnOutDir.Click += (s, e) => { string d = PickFolder(); if (d != null) txtOutDir.Text = d; };
            btnOpen.Click += (s, e) => OpenFolderForPath(txtOutDir.Text);
            btnDry.Click += (s, e) => { try { txtOut.Text = FormatPrettyJson(VbtmDocxProTools.BatchNormalizeDirectory(txtInDir.Text.Trim(), txtOutDir.Text.Trim(), true)); } catch (Exception ex) { txtOut.Text = "Lỗi: " + ex.Message; } };
            btnRun.Click += (s, e) => { try { txtOut.Text = FormatPrettyJson(VbtmDocxProTools.BatchNormalizeDirectory(txtInDir.Text.Trim(), txtOutDir.Text.Trim(), false)); } catch (Exception ex) { txtOut.Text = "Lỗi: " + ex.Message; } };

            page.Controls.AddRange(new Control[] { txtInDir, btnInDir, txtOutDir, btnOutDir, btnDry, btnRun, btnOpen, txtOut });
            return page;
        }

        private TabPage BuildCompareTab()
        {
            TabPage page = new TabPage("4. So sánh 2 DOCX");
            page.BackColor = Color.FromArgb(15, 23, 42);
            page.Padding = new Padding(12);

            TextBox txtA = MakeInput(12, 14, 720, "Tệp DOCX A (Bản gốc)...");
            Button btnA = MakeBtn("📂 Chọn bản A", 740, 12, 125, Color.FromArgb(51, 65, 85));
            TextBox txtB = MakeInput(12, 50, 720, "Tệp DOCX B (Bản sửa đổi)...");
            Button btnB = MakeBtn("📂 Chọn bản B", 740, 48, 125, Color.FromArgb(51, 65, 85));
            Button btnCmp = MakeBtn("🔍 So sánh A vs B Ngay", 12, 88, 210, Color.FromArgb(2, 132, 199));
            TextBox txtOut = MakeOutput(12, 130, 920, 405);

            btnA.Click += (s, e) => { string p = PickDocxFile(); if (p != null) txtA.Text = p; };
            btnB.Click += (s, e) => { string p = PickDocxFile(); if (p != null) txtB.Text = p; };
            btnCmp.Click += (s, e) => { try { txtOut.Text = FormatPrettyJson(VbtmDocxProTools.CompareDocx(txtA.Text.Trim(), txtB.Text.Trim())); } catch (Exception ex) { txtOut.Text = "Lỗi so sánh: " + ex.Message; } };

            page.Controls.AddRange(new Control[] { txtA, btnA, txtB, btnB, btnCmp, txtOut });
            return page;
        }

        private TabPage BuildMailMergeTab()
        {
            TabPage page = new TabPage("5. Mail Merge (DOCX + CSV)");
            page.BackColor = Color.FromArgb(15, 23, 42);
            page.Padding = new Padding(12);

            TextBox txtTpl = MakeInput(12, 14, 720, "Tệp mẫu .docx chứa {{TruongDuLieu}}...");
            Button btnTpl = MakeBtn("📂 Chọn mẫu DOCX", 740, 12, 140, Color.FromArgb(51, 65, 85));
            TextBox txtCsv = MakeInput(12, 50, 720, "Tệp dữ liệu .csv...");
            Button btnCsv = MakeBtn("📂 Chọn file CSV", 740, 48, 140, Color.FromArgb(51, 65, 85));
            TextBox txtOutDir = MakeInput(12, 86, 720, "Thư mục xuất kết quả trộn thư...");
            Button btnDir = MakeBtn("📂 Thư mục đích", 740, 84, 140, Color.FromArgb(51, 65, 85));

            Button btnDry = MakeBtn("👁 Xem trước (Dry-Run)", 12, 124, 190, Color.FromArgb(71, 85, 105));
            Button btnRun = MakeBtn("📨 Trộn Thư Hàng Loạt", 212, 124, 200, Color.FromArgb(5, 150, 105));
            Button btnOpen = MakeBtn("📁 Mở thư mục đích", 422, 124, 160, Color.FromArgb(15, 118, 110));
            TextBox txtOut = MakeOutput(12, 164, 920, 370);

            btnTpl.Click += (s, e) => { string p = PickDocxFile(); if (p != null) txtTpl.Text = p; };
            btnCsv.Click += (s, e) => { using (var d = new OpenFileDialog { Filter = "CSV Files (*.csv)|*.csv|All Files|*.*" }) { if (d.ShowDialog() == DialogResult.OK) txtCsv.Text = d.FileName; } };
            btnDir.Click += (s, e) => { string d = PickFolder(); if (d != null) txtOutDir.Text = d; };
            btnOpen.Click += (s, e) => OpenFolderForPath(txtOutDir.Text);
            btnDry.Click += (s, e) => { try { txtOut.Text = FormatPrettyJson(VbtmDocxProTools.MailMergeDocxCsv(txtTpl.Text.Trim(), txtCsv.Text.Trim(), txtOutDir.Text.Trim(), true)); } catch (Exception ex) { txtOut.Text = "Lỗi: " + ex.Message; } };
            btnRun.Click += (s, e) => { try { txtOut.Text = FormatPrettyJson(VbtmDocxProTools.MailMergeDocxCsv(txtTpl.Text.Trim(), txtCsv.Text.Trim(), txtOutDir.Text.Trim(), false)); } catch (Exception ex) { txtOut.Text = "Lỗi: " + ex.Message; } };

            page.Controls.AddRange(new Control[] { txtTpl, btnTpl, txtCsv, btnCsv, txtOutDir, btnDir, btnDry, btnRun, btnOpen, txtOut });
            return page;
        }

        private TextBox MakeInput(int x, int y, int w, string placeholder)
        {
            return new TextBox
            {
                Left = x,
                Top = y,
                Width = w,
                BackColor = Color.FromArgb(30, 41, 59),
                ForeColor = Color.White,
                BorderStyle = BorderStyle.FixedSingle,
                Text = ""
            };
        }

        private Button MakeBtn(string text, int x, int y, int w, Color bg)
        {
            return new Button
            {
                Text = text,
                Left = x,
                Top = y,
                Width = w,
                Height = 30,
                BackColor = bg,
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Font = new Font("Segoe UI", 8.8f, FontStyle.Bold)
            };
        }

        private TextBox MakeOutput(int x, int y, int w, int h)
        {
            return new TextBox
            {
                Left = x,
                Top = y,
                Width = w,
                Height = h,
                Multiline = true,
                ReadOnly = true,
                ScrollBars = ScrollBars.Both,
                BackColor = Color.FromArgb(2, 6, 23),
                ForeColor = Color.FromArgb(187, 247, 208),
                Font = new Font("Consolas", 9.5f),
                Anchor = AnchorStyles.Top | AnchorStyles.Bottom | AnchorStyles.Left | AnchorStyles.Right
            };
        }

        private string PickDocxFile()
        {
            using (var dlg = new OpenFileDialog { Filter = "Word Document (*.docx)|*.docx" })
                return dlg.ShowDialog() == DialogResult.OK ? dlg.FileName : null;
        }

        private string PickFolder()
        {
            using (var dlg = new FolderBrowserDialog())
                return dlg.ShowDialog() == DialogResult.OK ? dlg.SelectedPath : null;
        }

        private void OpenFolderForPath(string pathOrFile)
        {
            if (string.IsNullOrWhiteSpace(pathOrFile)) return;
            string dir = Directory.Exists(pathOrFile) ? pathOrFile : Path.GetDirectoryName(pathOrFile);
            if (!string.IsNullOrEmpty(dir) && Directory.Exists(dir))
                Process.Start("explorer.exe", dir);
        }

        private string FormatPrettyJson(object obj)
        {
            return _json.Serialize(obj).Replace("{\"", "{\r\n  \"").Replace(",\"", ",\r\n  \"").Replace("}", "\r\n}");
        }
    }
}

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using Microsoft.Win32;

namespace VBTMProSuite
{
    public sealed class VbtmServiceStatus
    {
        public bool BackendOnline { get; set; }
        public string BackendUrl { get; set; }
        public bool ManagedByDesktop { get; set; }
        public bool PortConflictResolved { get; set; }
        public bool SqliteOk { get; set; }
        public string DbPath { get; set; }
        public bool KnowledgeOk { get; set; }
        public bool OllamaRunning { get; set; }
        public List<string> OllamaModels { get; set; }
        public bool NodeFound { get; set; }
        public string NodePath { get; set; }
        public bool PythonFound { get; set; }
        public string PythonPath { get; set; }
        public bool WebView2Found { get; set; }
        public string ServerScriptPath { get; set; }
        public string LastError { get; set; }
        public string RemediationHint { get; set; }
    }

    /// <summary>
    /// VBTM Pro 4.0.0-rc.8 — Automatic Local Service Manager for Desktop EXE.
    /// Tự động phát hiện/khởi chạy Local Backend (server.js), kiểm tra SQLite, Knowledge Engine,
    /// Ollama Local, WebView2 &amp; xử lý xung đột cổng; KHÔNG bao giờ tắt tiến trình bên ngoài.
    /// </summary>
    public static class VbtmLocalServiceManager
    {
        private static readonly JavaScriptSerializer Json = new JavaScriptSerializer { MaxJsonLength = 10 * 1024 * 1024 };
        private static Process _ownedBackendProcess = null;
        private static string _activeBackendUrl = "http://127.0.0.1:8080";
        private static bool _portConflictResolved = false;

        public static string ActiveBackendUrl { get { return _activeBackendUrl; } }

        public static VbtmServiceStatus EnsureServicesAndProbe(bool allowAutoStart)
        {
            var st = new VbtmServiceStatus
            {
                BackendUrl = _activeBackendUrl,
                OllamaModels = new List<string>()
            };

            st.NodePath = FindNodeExecutable();
            st.NodeFound = !string.IsNullOrEmpty(st.NodePath);
            st.PythonPath = FindPythonExecutable();
            st.PythonFound = !string.IsNullOrEmpty(st.PythonPath);
            st.WebView2Found = IsWebView2Installed();
            st.ServerScriptPath = FindServerScript();

            // 1. Check if VBTM Local Backend is already alive at current URL
            if (ProbeBackendHealth(_activeBackendUrl, st))
            {
                st.BackendOnline = true;
            }
            else if (allowAutoStart && st.NodeFound && !string.IsNullOrEmpty(st.ServerScriptPath))
            {
                TryStartOwnedBackend(st);
            }
            else if (!st.NodeFound)
            {
                st.LastError = "Chưa tìm thấy Node.js (v22+ có node:sqlite).";
                st.RemediationHint = "Cài đặt Node.js LTS (hoặc giải nén gói VBTM Pro Portable kèm runtime) rồi bấm 'Khởi động lại dịch vụ'.";
            }
            else if (string.IsNullOrEmpty(st.ServerScriptPath))
            {
                st.LastError = "Không tìm thấy server.js đi kèm thư mục ứng dụng.";
                st.RemediationHint = "Hãy chạy VBTM Pro từ thư mục giải nén đầy đủ (VBTM-Pro-Portable-4.0.0-rc.8.zip).";
            }

            // 2. Check Knowledge Engine script
            if (!string.IsNullOrEmpty(st.ServerScriptPath))
            {
                string kbScript = Path.Combine(Path.GetDirectoryName(st.ServerScriptPath), "tools", "vbtm_knowledge_sqlite.py");
                st.KnowledgeOk = st.PythonFound && File.Exists(kbScript);
            }

            // 3. Check Ollama Local (READ-ONLY probe — never auto-downloads models!)
            ProbeOllama(st);

            st.ManagedByDesktop = (_ownedBackendProcess != null && !_ownedBackendProcess.HasExited);
            st.PortConflictResolved = _portConflictResolved;
            return st;
        }

        public static void ShutdownOwnedProcessesOnly()
        {
            try
            {
                if (_ownedBackendProcess != null && !_ownedBackendProcess.HasExited)
                {
                    _ownedBackendProcess.Kill();
                    _ownedBackendProcess.WaitForExit(1500);
                }
            }
            catch { }
            finally { _ownedBackendProcess = null; }
        }

        private static void TryStartOwnedBackend(VbtmServiceStatus st)
        {
            int port = 8080;
            if (IsPortInUse(port))
            {
                // Port 8080 occupied by another non-VBTM app -> pick free loopback port
                port = FindFreeLoopbackPort(8081, 8099);
                _portConflictResolved = true;
            }
            string url = "http://127.0.0.1:" + port;
            try
            {
                var psi = new ProcessStartInfo
                {
                    FileName = st.NodePath,
                    Arguments = "\"" + st.ServerScriptPath + "\"",
                    WorkingDirectory = Path.GetDirectoryName(st.ServerScriptPath),
                    UseShellExecute = false,
                    CreateNoWindow = true,
                    WindowStyle = ProcessWindowStyle.Hidden
                };
                psi.EnvironmentVariables["HOST"] = "127.0.0.1";
                psi.EnvironmentVariables["PORT"] = port.ToString();
                _ownedBackendProcess = Process.Start(psi);

                for (int i = 0; i < 16; i++)
                {
                    Thread.Sleep(250);
                    if (ProbeBackendHealth(url, st))
                    {
                        _activeBackendUrl = url;
                        st.BackendUrl = url;
                        st.BackendOnline = true;
                        st.LastError = "";
                        return;
                    }
                }
                st.LastError = "Đã khởi chạy Local Backend trên cổng " + port + " nhưng chưa nhận được phản hồi /api/v4/health.";
                st.RemediationHint = "Kiểm tra tường lửa nội bộ hoặc phiên bản Node.js (cần Node >= 22 hỗ trợ node:sqlite).";
            }
            catch (Exception ex)
            {
                st.LastError = "Lỗi khởi chạy Local Backend: " + ex.Message;
                st.RemediationHint = "Kiểm tra quyền thực thi node.exe và tệp server.js.";
            }
        }

        private static bool ProbeBackendHealth(string baseUrl, VbtmServiceStatus st)
        {
            try
            {
                string raw = HttpRequestJson("GET", baseUrl + "/api/v4/health", null, 1500);
                var obj = Json.Deserialize<Dictionary<string, object>>(raw);
                if (obj != null && obj.ContainsKey("sqliteOk"))
                {
                    st.SqliteOk = Convert.ToBoolean(obj["sqliteOk"]);
                    st.DbPath = obj.ContainsKey("dbPath") && obj["dbPath"] != null ? obj["dbPath"].ToString() : "";
                    st.BackendUrl = baseUrl;
                    return st.SqliteOk;
                }
            }
            catch { }
            return false;
        }

        private static void ProbeOllama(VbtmServiceStatus st)
        {
            try
            {
                string raw = HttpRequestJson("GET", "http://127.0.0.1:11434/api/tags", null, 1200);
                var obj = Json.Deserialize<Dictionary<string, object>>(raw);
                if (obj != null && obj.ContainsKey("models"))
                {
                    st.OllamaRunning = true;
                    var list = obj["models"] as System.Collections.ArrayList;
                    if (list != null)
                    {
                        foreach (var item in list)
                        {
                            var m = item as Dictionary<string, object>;
                            if (m != null && m.ContainsKey("name") && m["name"] != null)
                                st.OllamaModels.Add(m["name"].ToString());
                        }
                    }
                }
            }
            catch
            {
                st.OllamaRunning = false;
            }
        }

        public static string HttpRequestJson(string method, string url, object bodyObj, int timeoutMs = 8000)
        {
            HttpWebRequest req = (HttpWebRequest)WebRequest.Create(url);
            req.Method = method;
            req.Timeout = timeoutMs;
            req.ReadWriteTimeout = timeoutMs;
            req.Headers["X-VBTM-Client"] = "VBTM-Desktop-4.0.0-rc.8";
            if (bodyObj != null)
            {
                string json = Json.Serialize(bodyObj);
                byte[] bytes = Encoding.UTF8.GetBytes(json);
                req.ContentType = "application/json; charset=utf-8";
                req.ContentLength = bytes.Length;
                using (Stream s = req.GetRequestStream()) s.Write(bytes, 0, bytes.Length);
            }
            using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
            using (StreamReader sr = new StreamReader(resp.GetResponseStream(), Encoding.UTF8))
            {
                return sr.ReadToEnd();
            }
        }

        private static string FindServerScript()
        {
            string baseDir = AppDomain.CurrentDomain.BaseDirectory;
            string[] candidates = new[]
            {
                Path.Combine(baseDir, "server.js"),
                Path.GetFullPath(Path.Combine(baseDir, "..", "server.js")),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "VBTMPro", "server.js")
            };
            foreach (var c in candidates)
                if (File.Exists(c)) return c;
            return null;
        }

        private static string FindNodeExecutable()
        {
            string baseDir = AppDomain.CurrentDomain.BaseDirectory;
            string[] candidates = new[]
            {
                Path.Combine(baseDir, "runtime", "node", "node.exe"),
                @"C:\Program Files\nodejs\node.exe",
                @"C:\Program Files (x86)\nodejs\node.exe"
            };
            foreach (var c in candidates)
                if (File.Exists(c)) return c;
            return FindInPath("node.exe");
        }

        private static string FindPythonExecutable()
        {
            string baseDir = AppDomain.CurrentDomain.BaseDirectory;
            string localApp = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            string[] candidates = new[]
            {
                Path.Combine(baseDir, "runtime", "python", "python.exe"),
                Path.Combine(localApp, @"Programs\Python\Python311\python.exe"),
                Path.Combine(localApp, @"Programs\Python\Python312\python.exe"),
                Path.Combine(localApp, @"Programs\Python\Python313\python.exe")
            };
            foreach (var c in candidates)
                if (File.Exists(c)) return c;
            return FindInPath("python.exe");
        }

        private static string FindInPath(string exeName)
        {
            try
            {
                string pathEnv = Environment.GetEnvironmentVariable("PATH") ?? "";
                foreach (string dir in pathEnv.Split(Path.PathSeparator))
                {
                    if (string.IsNullOrWhiteSpace(dir)) continue;
                    string full = Path.Combine(dir.Trim(), exeName);
                    if (File.Exists(full)) return full;
                }
            }
            catch { }
            return null;
        }

        private static bool IsWebView2Installed()
        {
            string[] keys = new[]
            {
                @"SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}",
                @"SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}"
            };
            foreach (var k in keys)
            {
                try
                {
                    using (var rk = Registry.LocalMachine.OpenSubKey(k))
                        if (rk != null && rk.GetValue("pv") != null) return true;
                    using (var rk = Registry.CurrentUser.OpenSubKey(k))
                        if (rk != null && rk.GetValue("pv") != null) return true;
                }
                catch { }
            }
            return false;
        }

        private static bool IsPortInUse(int port)
        {
            try
            {
                using (var client = new TcpClient())
                {
                    var ar = client.BeginConnect("127.0.0.1", port, null, null);
                    bool ok = ar.AsyncWaitHandle.WaitOne(200);
                    if (ok && client.Connected) { client.EndConnect(ar); return true; }
                }
            }
            catch { }
            return false;
        }

        private static int FindFreeLoopbackPort(int startPort, int endPort)
        {
            for (int p = startPort; p <= endPort; p++)
                if (!IsPortInUse(p)) return p;
            return startPort;
        }
    }
}

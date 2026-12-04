# SECURITY VERIFICATION REPORT — VBTM PRO `4.0.0-rc.2`

- **Ngày kiểm định**: `2026-12-04`
- **Phương pháp**: Kiểm định thực thi trực tiếp (live HTTP requests trên Node `v26.13.1` + kiểm thử mã nguồn + kiểm thử SHA-256 + kiểm thử XML/ZIP C#).

## 1. Kết quả kiểm thử bảo mật trực tiếp (Live Verification)

| ID | Hạng mục kiểm định | Công cụ thực thi | Kết quả | Bằng chứng thực tế |
| :--- | :--- | :--- | :---: | :--- |
| `V4-NET-SEC-01` | `server.js` chặn DNS Rebinding (`Host: evil-attacker.com`) | `test_vbtm_v4_node.js` | **PASS** | Trả `HTTP 403` |
| `V4-NET-SEC-01` | `server.js` chặn CORS Origin ngoài allowlist (`OPTIONS` & `POST`) | `test_vbtm_v4_node.js` | **PASS** | Trả `HTTP 403`, không còn `*` |
| `V4-NET-SEC-01` | `server.js` chống Path Traversal (`/..%2f..%2fWindows/win.ini`) | `test_vbtm_v4_node.js` | **PASS** | Trả `HTTP 403` |
| `V4-NET-SEC-02` | `office-addins/VBTM.Backend/server.js` chặn DNS Rebinding, Evil Origin, và `VBTM_OFFLINE_LOCKDOWN=1` | `test_vbtm_v4_node.js` | **PASS** | Trả `HTTP 403` cả 3 kịch bản |
| `V4-SEC-01` | `VbtmSecurity`: Chặn Cloud ở `LOCAL_ONLY`, `Offline Lockdown`, và phân loại `SECRET`/`state_secret_review` + `<DOCUMENT_DATA>` Prompt Injection Guard | `test_vbtm_v4_node.js` | **PASS** | Chặn 100% trước mọi lệnh Cloud |
| `V4-SEC-02` | Backup/Restore kiểm chứng `SHA-256` & lọc bỏ hoàn toàn `API key` | `test_vbtm_v4_node.js` | **PASS** | Từ chối file bị sửa đổi, không rò rỉ key |
| `SEC-XXE-ZIP` | Bộ đọc & kiểm toán DOCX C# (`VBTMProSpellTaskPane.cs`, `VBTMProDocxAuditor.cs`) + Python (`vbtm_knowledge_sqlite.py`) | Code + `--audit-docx` | **PASS** | `DtdProcessing.Prohibit`, `XmlResolver = null`, giới hạn `<= 500` entries & `<= 50 MB` |
| `SEC-SECRET-SCAN` | Quét toàn bộ `office-addins/` đảm bảo `0` Gemini API Key cứng | `verify_office_addins.js` | **PASS** | `0` khóa cứng |

## 2. Những rủi ro còn tồn tại & phạm vi chưa kiểm thử (`HONEST DISCLOSURE`)
- **Chữ ký số tệp `.exe` (Authenticode)**: Chưa có chứng thư Code Signing trả phí — `VBTM-Pro-Setup-4.0.0-rc.2.exe` hiện ở trạng thái **UNSIGNED**; người dùng bắt buộc đối chiếu `SHA256SUMS.txt`.
- **Clean Windows VM & Defender SmartScreen**: Chưa chạy kiểm thử cài đặt thực trên máy ảo Windows sạch (không có môi trường VM).
- **Wireshark / OS-level Packet Capture**: Đã xác minh ở mức ứng dụng + live HTTP loopback; chưa chụp gói tin tầng OS khi ngắt hoàn toàn card mạng vật lý.

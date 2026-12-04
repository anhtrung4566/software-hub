# INDEPENDENT AUDIT OF VBTM PRO 4.0.0-RC.1

- **Ngày kiểm toán độc lập**: 2026-12-04
- **Mục đích**: Kiểm chứng trung thực toàn bộ những gì RC.1 đã làm được, phát hiện các lỗ hổng/thiếu sót thực tế và lập kế hoạch khắc phục triệt để cho `4.0.0-rc.2`.

## 1. Sai sót trong báo cáo môi trường của RC.1
| Công cụ | RC.1 báo cáo | Thực tế phát hiện khi dò đường dẫn chuẩn |
|---|---|---|
| `node.exe` | `NOT AVAILABLE` | **CÓ SẴN** tại `C:\Program Files\nodejs\node.exe` (chỉ thiếu trong sandboxed PATH) |
| `dotnet.exe` | Không kiểm tra | **CÓ SẴN** tại `C:\Program Files\dotnet\dotnet.exe` |
| `python.exe` | Không kiểm tra | **CÓ SẴN** tại `C:\Users\User\AppData\Local\Programs\Python\Python311\python.exe` (có sẵn `sqlite3` + `FTS5`!) |
| Microsoft Office | `PARTIAL` | **CÓ ĐỦ 4 ỨNG DỤNG** (Word, Excel, PowerPoint, Outlook Office 16.0 64-bit) + WebView2 `158.0.4370.45` |
| `git.exe` | `NOT FOUND` | **ĐÚNG — KHÔNG CÓ** trên máy |

## 2. Phát hiện lỗi & lỗ hổng thực tế trong RC.1
1. **`GAP-RC1-01` (Module JS chưa nối giao diện người dùng)**:
   - Trong RC.1, `js/vbtm-security.js`, `js/vbtm-rule-engine.js`, và `js/vbtm-document-pro.js` chỉ mới được gắn thẻ `<script>` vào `products/vbtm-pro.html`, **chưa có bảng điều khiển UI tương tác thực tế** (người dùng không có nút bấm để chạy Rule Engine v4, LCS Diff, Rà soát nhất quán, Chuyển mã TCVN3/VNI, Mail Merge CSV, chuyển chế độ `LOCAL_ONLY/HYBRID/CLOUD`, Offline Lockdown, hay Backup/Restore SHA-256).
   - **Khắc phục trong RC.2**: Xây dựng `js/vbtm-v4-workspace.js` gắn trực tiếp vào `products/vbtm-pro.html` với đầy đủ các tab chức năng thật, thao tác trực tiếp trên văn bản & file nhập, có bằng chứng kiểm thử.
2. **`GAP-RC1-02` (Legal Rule Engine mới chỉ kiểm tra text, chưa kiểm tra cấu trúc XML `.docx` thật & mới có 9 rule)**:
   - Chưa đọc trực tiếp `<w:pgSz>`, `<w:pgMar>`, `<w:rFonts>`, `<w:sz>`, `<w:titlePg>`, `_xmlsignatures/` bên trong tệp `.docx`.
   - **Khắc phục trong RC.2**: Mở rộng `data/legal-rules-v4.json` lên **20 quy tắc** (05-HD/VPTW, 399-QĐ/TW, NĐ 30/2020/NĐ-CP) + viết **Desktop C# Real DOCX Structural Auditor (`--audit-docx` & `--batch-audit-dir`)** + xuất `docs/audit/LEGAL_COMPLIANCE_MATRIX.md`.
3. **`GAP-RC1-03` (Bộ cài RC.1 `VBTM-Pro-Setup-4.0.0.exe` dung lượng 595.968 bytes thực chất là bản sao từ `3.6.0` chưa đổi AssemblyVersion & chưa có gói Office Add-ins riêng)**:
   - Bản chất tệp `595,968 bytes` là **Full Per-User Desktop Installer + Application (.NET 4.x single-file WinForms EXE)**, KHÔNG phải bootstrapper tải mạng, nhưng **chưa nhúng** Ollama, model LLM hay gói CTranslate2 (~150 MB).
   - **Khắc phục trong RC.2**: Gắn `[assembly: AssemblyVersion("4.0.0.2")]` & `[assembly: AssemblyInformationalVersion("4.0.0-rc.2")]`, build mới `VBTM-Pro-Setup-4.0.0-rc.2.exe`, `VBTM-Pro-Setup-4.0.0-rc.2.zip`, `VBTM-Pro-Portable-4.0.0-rc.2.zip`, và `VBTM-Pro-Office-Addins-4.0.0-rc.2.zip`, công bố minh bạch phân loại dependency.
4. **`GAP-RC1-04` (Bảo mật Local API còn thiếu DNS Rebinding Host check, Zip Bomb check & kiểm thử HTTP thực tế)**:
   - `server.js` chưa kiểm tra `Host` header chống DNS Rebinding; chưa có kiểm thử gửi HTTP request thật với `Origin: https://evil.example`, `Host: evil.example`, `VBTM_OFFLINE_LOCKDOWN=1`.
   - **Khắc phục trong RC.2**: Bổ sung `ALLOWED_HOSTS` check trong `server.js` & `VBTM.Backend/server.js`, thêm giới hạn chống Zip Bomb (max entries / max uncompressed size) trong C# DOCX reader, chạy bộ kiểm thử HTTP bảo mật thật bằng Node.js và lập `docs/audit/SECURITY_VERIFICATION_REPORT.md`.
5. **`GAP-RC1-05` (Các phân hệ Phase 6–8 còn thiếu backend hoạt động thực tế)**:
   - `VBTM.Knowledge` (SQLite FTS5), `VBTM.Report` (tổng hợp số liệu xác định có truy xuất nguồn), `VBTM.Administration` (Sổ công văn đến/đi, Nhiệm vụ, Lịch công tác, Hồ sơ) chưa có backend/module vận hành thực tế.
   - **Khắc phục trong RC.2**: Triển khai `tools/vbtm_knowledge_sqlite.py` (SQLite3 FTS5 thật trên Python 3.11 — nạp DOCX/TXT/CSV, chunking, tìm kiếm BM25, trích dẫn nguồn, xóa sạch chỉ mục), `js/vbtm-report-admin.js` (Report Engine + Administration Suite thực tế có kiểm thử Node.js), và giữ trạng thái trung thực `BLOCKED/EXPERIMENTAL` cho `VBTM.Meeting` (chưa cài binary `faster-whisper`/`whisper.cpp` trên máy).
6. **`GAP-RC1-06` (Kiểm thử chính tả 27/27 ở RC.1 dùng lại cùng tập dữ liệu tinh chỉnh)**:
   - Cần kiểm thử trên **tập dữ liệu tiếng Việt độc lập hoàn toàn mới** chưa từng dùng để tinh chỉnh thuật toán để đo trung thực **Precision, Recall, F1, FP, FN**.

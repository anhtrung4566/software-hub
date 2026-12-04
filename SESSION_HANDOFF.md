# SESSION HANDOFF — VBTM PRO `4.0.0-rc.8` (COMPLETE DESKTOP INTEGRATION & PACKAGE VERIFICATION)

- **Thời điểm bàn giao**: `2026-12-04`
- **Phiên bản hiện tại**: `4.0.0-rc.8` (`FileVer=4.0.0.8`, nhánh cục bộ `release/vbtm-pro-4.0.0` — bảo toàn 100% `3.6.0`, `4.0.0-rc.6`, `4.0.0-rc.7` và `VietNamOCR Pro`).
- **Quyết định hiện tại**: **`NO-GO` đối với Stable / `READY FOR OWNER UAT`** (chưa merge `main`, chưa push GitHub production; chờ Chủ sở hữu & Cán bộ văn thư hoàn tất 4 Gate bắt buộc `D, E, K, M`).

## 1. Ma Trận Chức Năng Thống Nhất (Web · Desktop EXE · 4 Office Add-ins)

| # | Phân hệ nghiệp vụ | Web Local Unified | Desktop EXE (`MainStudioForm` + Sidebar 15 mục) | 4 Office Add-ins | Trạng thái |
| :-: | :--- | :---: | :---: | :---: | :---: |
| 1 | Trang chủ Tổng quan (số liệu SQLite thực) | Có | Có trực tiếp + Live Service Bar | — | **VERIFIED** |
| 2 | Soạn thảo & 84 mẫu văn bản | Có | Có trực tiếp (Native C# + Word) | Word Add-in | **VERIFIED** |
| 3 | Chính tả AI (1.000 câu benchmark) | Có | Có trực tiếp | Word Add-in | **VERIFIED** |
| 4 | Kiểm tra thể thức (05-HD & NĐ 30) | Có | Có trực tiếp | Word Add-in (`shared/vbtm-rule-engine.js`) | **VERIFIED** |
| 5 | Document Pro (DOCX Audit/Normalize/Batch/Compare/MailMerge) | Có (Web Diff/Consist/Encoding) | Có trực tiếp (5 tab Native C# OpenXML) | — | **VERIFIED** |
| 6 | Tổng hợp báo cáo (multi-CSV, thiếu ≠ 0) | Có | Có trực tiếp | Excel Add-in | **VERIFIED** |
| 7 | Sổ công văn Đến & Đi (SQLite CRUD) | Có (`/api/v4/admin/docs`) | Có trực tiếp (`DataGridView` SQLite) | — | **VERIFIED** (Web→Desktop live sync) |
| 8 | Theo dõi nhiệm vụ & quá hạn (SQLite CRUD) | Có (`/api/v4/admin/tasks`) | Có trực tiếp (`DataGridView` SQLite) | Outlook Add-in (xác nhận lưu) | **VERIFIED** |
| 9 | Lịch công tác Tuần (.ICS) | Có (`/api/v4/admin/events`) | Có trực tiếp (`DataGridView` + xuất `.ics`) | — | **VERIFIED** |
| 10 | Kho tri thức Hybrid RAG (SQLite FTS5 + Ollama) | Có (`/api/v4/knowledge/*`) | Có trực tiếp (Nạp / FTS5 / Hỏi Ollama) | — | **VERIFIED** |
| 11 | PDF & OCR (PDF.js `6.5.438` cục bộ) | Có | Có trực tiếp + mở VietNamOCR Local | — | **VERIFIED** |
| 12 | Bảo mật Offline (Shared SQLite SSOT) | Có (`/api/v4/security`) | Có trực tiếp (áp dụng cả 2 Backend) | Cả 4 Add-ins (`shared/vbtm-security.js`) | **VERIFIED** |
| 13 | Quản lý dữ liệu & Migration có kiểm soát | Có | Có trực tiếp (Atomic Transaction) | — | **VERIFIED** |
| 14 | Backup & Restore (SHA-256, không lưu Key) | Có | Có trực tiếp (Save/Open JSON) | — | **VERIFIED** |
| 15 | Cài đặt AI (Ollama Local / Gemini) | Có | Có trực tiếp (Native AI Dock) | Cả 4 Add-ins | **VERIFIED** |

## 2. Package Inventory (`4.0.0-rc.8`) & Phân Loại Dependency

| Tên tệp artifact | Dung lượng | Phiên bản | SHA-256 | Loại gói & Chức năng | Dependency đóng gói | Cần Internet / Cài riêng |
| :--- | :---: | :---: | :--- | :--- | :--- | :--- |
| `VBTM-Pro-Setup-4.0.0-rc.8.exe` | `691,200 B` | `4.0.0.8` | `1beb5f8e64129ced1b43b475455df6bed29e60371d30d2c75a8902939815579f` | Desktop Unified App & Installer (15 phân hệ + `VbtmLocalServiceManager`) | .NET Framework 4.x (có sẵn trên Windows 10/11) | Không cần Internet; cần Node.js 22+ cho Local SQLite Backend (nếu chưa có gói Portable) |
| `VBTM-Pro-Setup-4.0.0-rc.8.zip` | `221,924 B` | `4.0.0-rc.8` | `ab6e6c091500fec79e66430f717cc0c7ee6f58eef8249882ffae2b76dd7abe2a` | Bản nén ZIP của Setup EXE | Chứa `VBTM-Pro-Setup-4.0.0-rc.8.exe` | Như trên |
| `VBTM-Pro-Portable-4.0.0-rc.8.zip` | `1,314,933 B` | `4.0.0-rc.8` | `77c93477e68cbcde8ab82bfec002b964fadcff332698474bc5fe60e032d135bb` | **Portable tự chủ đầy đủ** (Desktop EXE + `START_VBTM_PRO.bat` + `server.js` + toàn bộ Web Studio `products/js/css/assets/data` + `PDF.js 6.5.438` + `Mammoth 1.13.0` + `QRCode 1.4.4` + Từ điển + `tools/` + 4 Office Add-ins, `0` `__pycache__`) | Đóng gói 100% mã nguồn Web Studio, Vendor, Từ điển, Mẫu, SQLite schema, Add-ins; Node.js (`>=22` có `node:sqlite`), Python 3.11+ (cho RAG), Ollama (tùy chọn AI) cài riêng hoặc đặt trong `.\runtime\` | Không cần Internet khi chạy; chạy độc lập ngoài dev workspace (**VERIFIED**) |
| `VBTM-Pro-Office-Addins-4.0.0-rc.8.zip` | `86,058 B` | `4.0.0-rc.8` | `94a92a52f8a5d451f0b59e228d0c50f62a4e80a932f67211f018d4a1e75e1761` | **Gói 4 Office Add-ins độc lập** (Word, Excel, PowerPoint, Outlook + `VBTM.AICore` + `VBTM.Backend`) | Đã đóng gói `VBTM.AICore/shared/vbtm-security.js`, `vbtm-rule-engine.js`, `VBTM-Pro-logo.png` (khớp SHA-256 gốc; `0` đường dẫn gãy khi giải nén độc lập) | Cần Microsoft Office 2016+/M365 & WebView2 Runtime |

## 3. Giới Hạn Còn Lại (Báo Cáo Trung Thực)
- **Clean Windows VM (không có Node.js/Python cài sẵn)**: `NOT RUN` (**GATE K**) — đã kiểm chứng giải nén Portable độc lập ngoài thư mục source trên máy Windows hiện tại (`PASS`), nhưng cần chạy trên Clean VM không có Node.js/Python trên PATH để nghiệm thu kịch bản máy trắng.
- **Runtime phân phối Offline**: Bộ cài chính không nhúng binary `node.exe` (~80MB), `python.exe` (~30MB) và model Ollama (`qwen2.5:3b` ~1.9GB) để giữ dung lượng nhẹ; `VbtmLocalServiceManager` hỗ trợ sẵn thư mục `.\runtime\node\` và `.\runtime\python\` nếu cơ quan muốn đóng gói kèm bản phân phối Offline Full Dependencies.
- **Live Office Host Sideload (GATE E)**, **Văn thư ký thể thức trên Word (GATE D)** và **Owner Acceptance (GATE M)**: `NOT RUN` (chờ Chủ sở hữu & Cán bộ văn thư thực hiện).
- **Authenticode Code Signing**: `UNSIGNED` (chỉ phục vụ nghiệm thu nội bộ).

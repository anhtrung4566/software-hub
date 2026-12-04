# BASELINE AUDIT — VBTM PRO 3.6.0 → 4.0.0

- **Thời điểm kiểm toán**: 2026-12-04
- **Workspace cục bộ**: `C:\Users\User\.gemini\antigravity\scratch\software-hub`
- **Repository gốc**: `https://github.com/anhtrung4566/software-hub`
- **Phiên bản nền**: `3.6.0` (Web + Desktop C#/.NET 4.x + Office Add-ins)
- **Phiên bản mục tiêu**: `4.0.0-rc.1` (Release Candidate — chỉ gắn nhãn `4.0.0 Stable` sau khi chủ sở hữu phê duyệt và hoàn tất kiểm thử trên Windows VM sạch + Office host thật).

## 1. Trạng thái Git & Môi trường Build
| Thành phần | Trạng thái thực tế | Ghi chú |
|---|---|---|
| Local `.git` / `git.exe` | **BLOCKED** (`HAS_DOT_GIT=False`, `git` không có trong PATH) | Không thể tạo local git branch `feature/vbtm-pro-4.0` bằng CLI; thực hiện sao lưu cấu hình/artifact và giữ nguyên nhánh `main` (không tự đẩy production theo Nguyên tắc #17). |
| `.NET Framework 4.x csc.exe` | **AVAILABLE** (`C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe`) | Biên dịch thật `VBTM-Pro-Setup-4.0.0.exe` và bộ cài Desktop. |
| PowerShell 5.1 | **AVAILABLE** | Chạy kiểm định tự động, tạo/kiểm tra OOXML `.docx`, tính SHA256 thật. |
| Node.js (`node`) | **NOT AVAILABLE** trong PATH | Các bài test `server.js` bằng Node CLI đánh dấu `NOT RUN` nếu không có runtime; kiểm thử qua PowerShell HTTP & trình duyệt thật. |
| Microsoft Office Host thật (Word/Excel/PPT/Outlook) | **PARTIAL** (Word COM có trên máy chủ phát triển; Excel/PPT/Outlook Add-in sideload chưa kiểm thử trên Clean VM) | Ghi nhận trung thực trong `COMPATIBILITY_MATRIX.md`. |

## 2. Entry Points & Kiến trúc Hiện tại
- **Web Software Hub**: `index.html`, `products/vbtm-pro.html`, `products/vietnam-ocr.html`, `admin.html`
- **Web JS Modules**: `js/vbtm-app.js`, `js/vbtm-format-standards.js`, `js/vbtm-spell-engine.js`, `js/vbtm-docx-engine.js`, `js/vbtm-find-replace.js`, `js/vbtm-ai-service.js`, `js/vbtm-pro30.js`, `js/vbtm-ecosystem-sync.js`, `js/ocr-*.js`
- **Desktop Windows (C#/.NET 4.x WinForms + Word COM/Ribbon)**: `desktop-src/VBTM-Pro/VBTMSetupAndApp.cs`, `VBTMProDialogs.cs`, `VBTMProSpellTaskPane.cs`, `VBTMProKnowledgeAndTemplates.cs`, `VBTM_Word_Addin.bas`
- **Office Web Add-ins**: `office-addins/VBTM.WordAddin/`, `VBTM.ExcelAddin/`, `VBTM.PowerPointAddin/`, `VBTM.OutlookAddin/`, `VBTM.AICore/`, `VBTM.Backend/`
- **Local Server**: `server.js` (Node.js), `Start-LocalServer.ps1` (PowerShell)
- **Test Suites**: `tests/run_tests.ps1`, `tests/test_docx_vietnamese_font.ps1`, `tests/test_vbtm_spell_benchmark.ps1`, `tests/ocr-benchmark.html`

## 3. Baseline Artifacts & SHA256 (Trước khi nâng cấp 4.0)
| Artifact | Size (bytes) | SHA256 |
|---|---:|---|
| `downloads/VBTM-Setup-3.6.0.exe` | 595,456 | `1b3a2ef46cf98f7ac2969a4fd2899bcc90e621f3afa39f9968d0e45ed2e2d128` |
| `downloads/VBTM-Setup-3.6.0.zip` | 187,874 | `2baf2ab7eec7fe53b7502225e6e1fb0b4154e25498d23cbb9a93cbaa71640172` |
| `downloads/VBTM-3.6.0-Offline-Portable.zip` | 187,874 | `2baf2ab7eec7fe53b7502225e6e1fb0b4154e25498d23cbb9a93cbaa71640172` |
| `downloads/VBTM-Pro-Unified-Setup.exe` | 38,400 | `4965ea35dfb3babdc79fa74bf62a5ef1448831758d43247cd3b08aba154bc234` |
| `downloads/VietNamOCR-Setup-3.5.0-x64.exe` | 65,536 | `918a136c9ebed1d044009a7f9642ed27a9372f67cce7ecb4360978d74af8b61b` |
| `downloads/VietNamOCR-Setup-3.5.0-x64.zip` | 23,274 | `c89e12593b050b556f6a77a631e977fde7a631e977fde7a631e977fde7a631e9` *(xem `SHA256SUMS.txt` thực tế)* |

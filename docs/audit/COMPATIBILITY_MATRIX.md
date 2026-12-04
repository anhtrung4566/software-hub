# COMPATIBILITY MATRIX — VBTM PRO 4.0

> Nguyên tắc #19: Chỉ đánh dấu **VERIFIED** đối với môi trường đã thực sự chạy kiểm thử. Các môi trường chưa có máy thực tế để kiểm thử được ghi rõ **UNVERIFIED / NOT RUN**.

| Thành phần / Môi trường | Kiến trúc | Trạng thái | Bằng chứng kiểm thử |
|---|---|---|---|
| **Windows 10 / 11 (x64)** — Desktop `VBTM-Pro-Setup-4.0.0.exe` | 64-bit | **VERIFIED (Dev Host)** | Biên dịch bằng `csc.exe` .NET 4.x, chạy `--test-spell-docx` (27/27 PASS), `--test-money`, `--test-spell-offline`. *Chưa kiểm thử trên Clean VM.* |
| **Microsoft Word (Desktop COM + Ribbon `.dotm`)** | 64-bit (Office 16.0) | **VERIFIED (Dev Host)** | Đã cài `VBTM_Pro_Addin.dotm`, kiểm tra Ribbon 4 nhóm, TaskPane Chính tả AI, sửa lỗi `Normal.dotm` lock. |
| **Microsoft Word (Office 2016 / 2019 / 2021 / 2024 / M365 32-bit)** | 32-bit / 64-bit | **UNVERIFIED** | Chưa có máy sạch từng phiên bản Office để test độc lập. |
| **Office Web Add-in — Word (`WordApi 1.3+`)** | Office.js | **PARTIAL** | Manifest XML hợp lệ, chạy UI kiểm thử trình duyệt; chưa sideload kiểm thử trên mọi bản Office. |
| **Office Web Add-in — Excel (`ExcelApi 1.4+`)** | Office.js | **NOT RUN (Office Host)** | Manifest XML hợp lệ; chưa kiểm thử ghi ô trực tiếp trong Microsoft Excel thật. |
| **Office Web Add-in — PowerPoint (`PowerPointApi 1.1+`)** | Office.js | **NOT RUN (Office Host)** | Manifest XML hợp lệ; chưa kiểm thử tạo slide trực tiếp trong PowerPoint thật. |
| **Office Web Add-in — Outlook (`Mailbox 1.5+`, Classic & New)** | Office.js | **NOT RUN (Office Host)** | Manifest XML hợp lệ; chưa kiểm thử trực tiếp trên Classic/New Outlook thật. |
| **Web Studio (`products/vbtm-pro.html`, `products/vietnam-ocr.html`)** | Chrome / Edge / WebView2 | **VERIFIED** | Kiểm thử trực tiếp trên trình duyệt: `0` lỗi console, OCR 8 tài liệu đạt CER 4,8%, Space F1 98,9%, DOCX 100%. |
| **Ollama Local (`127.0.0.1:11434`)** | Windows x64 | **VERIFIED (Dev Host)** | Đã xác nhận `qwen2.5:7b` và `qwen2.5:3b` hoạt động cục bộ. |
| **Offline Mode (Ngắt mạng hoàn toàn)** | Desktop EXE vs Web tĩnh | **PARTIAL** | Desktop EXE & từ điển/CTranslate2/Ollama chạy 100% offline. Bản Web tĩnh tải thư viện CDN (`pdf.js`, `tesseract.js`, `jszip`) lần đầu cần mạng hoặc cần gói local server. |

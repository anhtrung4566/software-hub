# SESSION HANDOFF — VP360 SMART OFFICE `4.1.0-rc.2` (FINAL UAT & SECURITY AUDIT)

- **Phiên bản**: `VP360 Smart Office 4.1.0-rc.2` (`FileVer=4.1.0.2`, nhánh `feature/vp360-4.1-smart-office`, bảo toàn 100% `4.1.0-rc.1`, `4.0.0-rc.6/7/8/9`, `3.6.0` và `VietNamOCR Pro`; **chưa merge `main`, chưa phát hành Stable**).
- **Authenticode**: **`UNSIGNED`** (chỉ phục vụ nghiệm thu nội bộ; SHA-256 chỉ xác minh toàn vẹn tệp, không thay thế chữ ký số nhà phát hành).
- **Quyết định hiện tại**: **`NO-GO` đối với Stable / `READY FOR OWNER UAT`** (chờ Chủ sở hữu & Cán bộ văn thư hoàn tất các Gate phụ thuộc Host thật & Clean Windows VM).

## 1. Ma Trận Trạng Thái Chi Tiết Theo 6 Cấp Độ (KHÔNG gộp thành VERIFIED)

| Feature ID | Phân hệ | Cấp độ xác minh thực tế | Ghi chú trung thực & Giới hạn |
| :--- | :--- | :---: | :--- |
| **TASK-01** | Kanban 5 cột & SQLite (`task_history`) | **INTEGRATION VERIFIED** | Đã kiểm thử 20 nhiệm vụ qua 5 cột + persist sau restart + Chrome CDP `1366×768` (`0` lỗi Console) |
| **REM-01** | Pop-up nhắc việc Desktop & System Tray | **INTEGRATION VERIFIED** | Đã chụp Pop-up thật (`vp360_41_reminder_popup_live.png`) + test snooze/complete SQLite; kịch bản Sleep/Resume & đổi giờ Windows **NOT RUN** |
| **TASK-02** | Nhiệm vụ lặp định kỳ (RRULE subset) | **INTEGRATION VERIFIED** | Đã test 2 tiến trình gọi đồng thời (`0` trùng lặp), 29/02, cuối tháng, dời ngày lễ; hỗ trợ tập quy tắc lặp xác định (không tuyên bố 100% RFC 5545) |
| **KPI-01** | KPI & Xuất tệp thật (`DOCX`, `XLSX`, `PDF`, `CSV`) | **INTEGRATION VERIFIED** | Đã xuất 4 tệp thật vào `UAT_SAMPLE_DATA/vp360_41_kpi_outputs/` khớp 100% SQLite (`8/20 = 40%`), `N/A` khi mẫu số = 0; mở kiểm tra thị giác trên Word/Excel thật chờ Owner (**NOT RUN**) |
| **SPELL-XLS-01** | Chính tả tiếng Việt trong Excel | **UNIT VERIFIED** | Đã test 10.000 ô (`43.06 ms`), bảo vệ công thức/số/ô khóa; sideload trực tiếp trong Microsoft Excel thật (**LIVE HOST**) **NOT RUN** |
| **DOC-SIGN-01** | Signature Guard (Khóa bố cục chữ ký) | **UNIT VERIFIED** | Nhận diện `TM./KT./TUQ./TL./Q.` & chặn chỉnh sửa file ký số; kiểm tra bố cục trực tiếp trên Word thật **NOT RUN** |
| **CAL-01** | Lịch âm Việt Nam (UTC+7) & Ngày lễ | **UNIT VERIFIED** | Đối chiếu khớp 10/10 mốc lịch Việt Nam độc lập (Tết 2020–2027, tháng 2 nhuận 2023, tháng 6 nhuận 2025, Giỗ Tổ 2026); lịch nghỉ bù từng năm cần cập nhật theo Thông báo Chính phủ |
| **TOOL-01** | Đọc số tiền thành chữ (`BigInt`) | **UNIT VERIFIED** | Khớp 16/16 nhóm biên gồm số `> Number.MAX_SAFE_INTEGER`, âm, linh/mốt/lăm (`4.75 ms / 1.000 lượt`); chèn trực tiếp vào Word/Excel thật **NOT RUN** |
| **TOOL-02** | AI Text Cleaner (Anti-Bypass XSS) | **UNIT VERIFIED** | Trung hòa 12/12 vector bypass XSS (nested, SVG, MathML, `srcdoc`, `data:text/html`, entities, unclosed), giữ số liệu/số hiệu, lũy đẳng 100% |
| **WPS-01** | WPS Office Compatibility | **NOT RUN** (Live Host) | OpenXML `.docx/.xlsx/.pptx` độc lập host: **INTEGRATION VERIFIED**; WPS Writer/Spreadsheets/Presentation live: **NOT TESTED** (máy chưa cài WPS) |
| **SEC-01** | Local API & Offline Security | **INTEGRATION VERIFIED** | Chặn DNS Rebinding (`403`), Public Website CORS/Origin (`403`), `Sec-Fetch-Site: cross-site` (`403`), form CSRF (`415`), `externalRequests=0` |
| **MIG-01** | Migration SQLite v1 (4.0) → v2 (4.1) | **INTEGRATION VERIFIED** | Kiểm chứng trên bản sao độc lập database 4.0 (0 mất dữ liệu, `PRAGMA integrity_check=ok`) |

## 2. Package Audit Trung Thực (`4.1.0-rc.2`)
- `VP360-Setup-4.1.0-rc.2.exe` (`701,952 B`, `FileVer=4.1.0.2`) & `.zip` (`228,792 B`)
- `VP360-Portable-4.1.0-rc.2.zip` (`1,407,895 B` — Web Studio, Desktop EXE, 3 Office Add-ins Word/Excel/PowerPoint, `0` Outlook, `0` `__pycache__`)
- `VP360-Office-Addins-4.1.0-rc.2.zip` (`103,848 B` — Word/Excel/PowerPoint + Shared Core, `0` Outlook, `0` đường dẫn gãy)
- `VP360-WPS-Integration-4.1.0-rc.2.zip` (`10,929 B` — OpenXML Adapter + `WPS_COMPATIBILITY_MATRIX.md`)
- `VP360-Offline-Dependencies-4.1.0-rc.2.zip` (`661,516 B` — **Chỉ chứa Application Vendor Libraries: PDF.js 6.5.438, PDF Worker, Mammoth 1.13.0, QRCode 1.4.4**; **KHÔNG** đóng gói binary Node.js, Python, WebView2 hay Ollama — không gọi là Full Offline Runtime).

## 3. Tệp KPI Xuất Thực Tế Cho Chủ Sở Hữu Kiểm Tra
- `UAT_SAMPLE_DATA/vp360_41_kpi_outputs/vp360-kpi-uat.docx` (`1,657 B`)
- `UAT_SAMPLE_DATA/vp360_41_kpi_outputs/vp360-kpi-uat.xlsx` (`2,161 B`)
- `UAT_SAMPLE_DATA/vp360_41_kpi_outputs/vp360-kpi-uat.pdf` (`1,634 B`)
- `UAT_SAMPLE_DATA/vp360_41_kpi_outputs/vp360-kpi-uat.csv` (`751 B`)

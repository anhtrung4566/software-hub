# Software Hub — VP360 Smart Office & VietNamOCR Pro

Hệ sinh thái phần mềm văn phòng thông minh & số hóa tài liệu tiếng Việt chuẩn **Đỏ – Vàng** (`#8B0000`, `#B91C1C`, `#650B0B`, `#D4A017`, `#FFD700`), phục vụ công tác văn thư, tham mưu, tổng hợp và lưu trữ hồ sơ hành chính theo **Hướng dẫn 05-HD/VPTW** và **Nghị định 30/2020/NĐ-CP**.

- **Website (GitHub Pages):** https://anhtrung4566.github.io/software-hub/
- **Single Source of Truth Manifest:** [`data/software-hub-manifest.json`](./data/software-hub-manifest.json)
- **Trung tâm Tải xuống (SHA-256):** [`downloads.html`](./downloads.html)

---

## Hai Sản Phẩm Cốt Lõi

### 1. VP360 Smart Office — `4.1.0-rc.3` (Release Candidate, kế thừa VBTM Pro)
- **Trang sản phẩm & Web Studio:** [`products/vp360.html`](./products/vp360.html) (giữ tương thích URL cũ [`products/vbtm-pro.html`](./products/vbtm-pro.html))
- **Bản ổn định lịch sử (Stable Legacy):** `VBTM Pro 3.6.0` (được bảo toàn nguyên vẹn trong `downloads/`)
- **Tính năng chính:**
  - Chuẩn hóa thể thức **05-HD/VPTW** & **Nghị định 30/2020/NĐ-CP**, kho **84 mẫu văn bản**, tạo mã QR **ISO/IEC 18004**.
  - Kiểm tra chính tả tiếng Việt **6 tầng Offline** (Unicode NFC, Từ điển âm tiết/từ ghép, Ngữ cảnh thống kê, Bảo vệ thực thể & Ollama AI nội bộ).
  - Cơ sở dữ liệu **SQLite v2 dùng chung** (nâng cấp không mất dữ liệu từ VBTM Pro 4.0 sang VP360).
  - Bảng **Kanban**, **Lịch âm dương UTC+7**, **Tác vụ định kỳ**, **KPI & Xuất báo cáo thật (DOCX / XLSX / PDF / CSV)**, **Kiểm tra chính tả Excel**, **Đọc số tiền tiếng Việt BigInt**, **Bảo vệ chữ ký số**, **Chuyển tài liệu từ VietNamOCR Pro**.
  - **3 Microsoft Office Add-ins (38 tác vụ):** `VP360 for Word` (19 tác vụ), `VP360 for Excel` (11 tác vụ), `VP360 for PowerPoint` (8 tác vụ). Không bao gồm Outlook Add-in trong các bản phát hành VP360 mới.

### 2. VietNamOCR Pro — `3.5.0` (Stable)
- **Trang sản phẩm & Web Studio:** [`products/vietnam-ocr.html`](./products/vietnam-ocr.html)
- **Tính năng chính:**
  - Chuyển đổi PDF & ảnh scan tiếng Việt (`PNG`, `JPG`, `WEBP`, `BMP`, `TIF`, `PDF`) sang **Word (`.doc`)**, **Excel (`.xls`)** và **PDF 2 lớp (Searchable PDF)** giữ nguyên thể thức **1:1**.
  - AI Neural OCR đa tầng (Tesseract v5 LSTM `tessdata_best`), tự động nối dòng, bóc tách bảng biểu đa trang.
  - Kết nối trực tiếp sang **VP360 Smart Office** qua **Document Exchange Contract v1.0** (`/api/v4/exchange/*`) để soát lỗi, kiểm tra thể thức và vào Sổ công văn mà không cần cài đặt thêm công cụ trung gian.

---

## Cấu Trúc Dự Án

- `index.html` — Trang chủ Software Hub (Đỏ – Vàng, đồng bộ từ manifest)
- `downloads.html` — Trung tâm Tải xuống chính thức kèm mã kiểm tra SHA-256
- `data/software-hub-manifest.json` — Nguồn sự thật duy nhất (Single Source of Truth) về phiên bản & bộ cài
- `products/vp360.html` — VP360 Smart Office Web Studio
- `products/vietnam-ocr.html` — VietNamOCR Pro 3.5.0 Web Studio
- `css/vp360-theme.css` — Hệ thống thiết kế Đỏ – Vàng thống nhất (Light/Dark Mode)
- `desktop-src/VBTM-Pro/` — Mã nguồn C# Windows Forms Desktop & Setup cho VP360 Smart Office
- `desktop-src/VietNamOCR-Pro/` — Mã nguồn C# Windows Forms Desktop & Setup cho VietNamOCR Pro
- `office-addins/` — 3 Office Add-ins (Word, Excel, PowerPoint) & Local AI Gateway (`VBTM.Backend`)
- `tools/` — Lõi SQLite v2, API cục bộ `/api/v4/*`, Engines 4.1 & KPI Exporter
- `tests/` — Bộ kiểm thử tự động & Cổng kiểm soát đồng bộ phiên bản (`test_version_consistency_gate.js`)

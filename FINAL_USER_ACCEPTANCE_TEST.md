# FINAL USER ACCEPTANCE TEST (UAT-01 → UAT-30) — VBTM PRO `4.0.0-rc.5`

> **Nguyên tắc**: Cột *Kết quả tự động / CDP* ghi đúng kết quả đã chạy thực tế trên `UAT_SAMPLE_DATA/` (`15` tệp). Cột *Xác nhận Chủ sở hữu* để trống — Agent **KHÔNG** tự ký thay chủ sở hữu hoặc cán bộ văn thư.

| Mã UAT | Hạng mục nghiệm thu | Bằng chứng chạy thực tế trên `4.0.0-rc.5` | Trạng thái Agent | Xác nhận Chủ sở hữu |
| :---: | :--- | :--- | :---: | :---: |
| UAT-01 | Khởi động Desktop (`rc.5.exe`) | Chạy thực 6 lệnh CLI trên `UAT_SAMPLE_DATA/` | **PASS (CLI)** | [ ] Đạt / [ ] Lỗi |
| UAT-02 | Mở Word có lỗi thể thức | `02` (`39/100`), `04` (`17/100`), `12` (`6/100`, `signedBlock=True`) | **PASS** | [ ] Đạt / [ ] Lỗi |
| UAT-03 | Chuẩn hóa văn bản Đảng (`05-HD`) | `01` đạt `100/100`; `02` cải thiện `39 → 75` | **PASS (Kỹ thuật)** | [ ] Văn thư duyệt |
| UAT-04 | Chuẩn hóa hành chính (`NĐ 30`) | `03` đạt `100/100`; `04` cải thiện `17 → 53` | **PASS (Kỹ thuật)** | [ ] Văn thư duyệt |
| UAT-05 | Soát chính tả tiếng Việt | `05_Word_LoiChinhTa`: bắt `8/8` lỗi (`86ms`), `0` báo nhầm tên riêng/số liệu | **PASS** | [ ] Đạt / [ ] Lỗi |
| UAT-06 | Bảo toàn định dạng & chặn ký số | `12_VanBan_KySo`: `blocked=True`, không tạo tệp sửa | **PASS** | [ ] Đạt / [ ] Lỗi |
| UAT-07 | Xử lý Word hàng loạt | `--batch-audit-dir UAT_SAMPLE_DATA`: `9/9` tệp (`218ms`, `0` lỗi) | **PASS** | [ ] Đạt / [ ] Lỗi |
| UAT-08 | So sánh hai văn bản (Myers Diff) | `06A vs 06B` (`--compare-docx` + Tab 3 CDP `MYERS_EXACT_OND`) | **PASS** | [ ] Đạt / [ ] Lỗi |
| UAT-09 | Mail Merge CSV → DOCX | `10_MailMerge`: tạo `3` tệp `.docx` thật (`34ms`) | **PASS** | [ ] Đạt / [ ] Lỗi |
| UAT-10 | Word Add-in (19 actions) | `VBTM.Backend` đang chạy `127.0.0.1:8443`; chờ sideload live Word | **`NOT RUN`** | [ ] Đạt / [ ] Lỗi |
| UAT-11 | Excel Add-in (11 actions) | Chờ sideload live Excel (`08_Excel_Mau_BaoCao.xlsx`) | **`NOT RUN`** | [ ] Đạt / [ ] Lỗi |
| UAT-12 | PowerPoint Add-in (8 actions) | Chờ sideload live PowerPoint | **`NOT RUN`** | [ ] Đạt / [ ] Lỗi |
| UAT-13 | Outlook Add-in (8 actions) | Chờ sideload live Outlook | **`NOT RUN`** | [ ] Đạt / [ ] Lỗi |
| UAT-14 | Knowledge Hybrid RAG + Ollama | Hybrid FTS5+Vector trên `01/08/09`: **PASS**; Ollama `0.40.16` trên máy báo lỗi init Windows (`BLOCKED`) | **PARTIAL (`Ollama BLOCKED`)** | [ ] Đạt / [ ] Lỗi |
| UAT-15 | Meeting Offline (Experimental) | Model Manager + SRT/DOCX **PASS**; phiên âm audio thực **BLOCKED** | **EXPERIMENTAL** | [ ] Giữ Optional / [ ] Hoãn |
| UAT-16 | PDF Offline Tools & PDF.js `6.5.438` | `09_PDF_Mau_NhieuTrang.pdf`: `vbtm_pdf_tools.py` + Live Chrome CDP `pdfUploadOk=true` | **PASS** | [ ] Đạt / [ ] Lỗi |
| UAT-17 | VietNamOCR Pro (0 hồi quy) | Live Chrome CDP `products/vietnam-ocr.html`: `vietNamOcrOk=true`, `0` lỗi Console | **PASS** | [ ] Đạt / [ ] Lỗi |
| UAT-18 | Tổng hợp báo cáo (CSV + nguồn) | Live Chrome CDP Tab 4: `t4HasMissingAlert=true`, `t4HasCsvHeader=true` | **PASS** | [ ] Đạt / [ ] Lỗi |
| UAT-19 | Sổ công văn đến/đi (CRUD + F5) | Live Chrome CDP Tab 5: thêm `UAT-88/UBND` + **`persistedAfterF5=true`** | **PASS** | [ ] Đạt / [ ] Lỗi |
| UAT-20 | Quản lý nhiệm vụ & quá hạn | `test_rc3_redteam_node.js` + `11_CongVan_NhiemVu_Admin_Mau.json` | **PASS** | [ ] Đạt / [ ] Lỗi |
| UAT-21 | Lịch công tác & xuất `.ics` | `test_vbtm_v4_node.js` (`BEGIN:VCALENDAR`) | **PASS** | [ ] Đạt / [ ] Lỗi |
| UAT-22 | Offline Lockdown & 0 rò rỉ mạng | Live Chrome CDP sau vá `css/style.css`: **`vbtmExternalRequestsCount=0`** | **PASS** | [ ] Đạt / [ ] Lỗi |
| UAT-23 | Backup SHA-256 (lọc API key) | Live Chrome CDP Tab 1: `t1HasSha=true` + `V4-SEC-02` PASS | **PASS** | [ ] Đạt / [ ] Lỗi |
| UAT-24 | Restore & chống sửa file backup | `V4-SEC-02` từ chối file sửa đổi | **PASS** | [ ] Đạt / [ ] Lỗi |
| UAT-25 | Migration 3.6.0 → 4.0.0 | Chờ chạy thực trên máy thử/VM có dữ liệu 3.6.0 | **`NOT RUN`** | [ ] Đạt / [ ] Lỗi |
| UAT-26 | Installer (Standard User) | Chờ chạy `Cai_Dat_Ngoai_Tuyen.bat` trên máy thử/VM | **`NOT RUN`** | [ ] Đạt / [ ] Lỗi |
| UAT-27 | Portable ZIP | Đóng gói `VBTM-Pro-Portable-4.0.0-rc.5.zip` + CLI PASS | **PASS (CLI)** | [ ] Đạt / [ ] Lỗi |
| UAT-28 | Uninstall sạch | Chờ chạy `Go_Cai_Dat_VBTM.bat` trên máy thử/VM | **`NOT RUN`** | [ ] Đạt / [ ] Lỗi |
| UAT-29 | Đối chiếu SHA-256 & 3.6.0 nguyên vẹn | `SHA256SUMS.txt` khớp 100%, `3.6.0` nguyên vẹn | **PASS** | [ ] Đạt / [ ] Lỗi |
| UAT-30 | Website staging & hiển thị `RT-011` | `wsPos=relative, wsZ=10, wsVisible=true, consoleErrorCount=0`; chờ chủ sở hữu xem mắt thường | **PASS (DOM)** | [ ] Đạt / [ ] Lỗi |

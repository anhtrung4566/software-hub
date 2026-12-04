# CHANGELOG — VBTM PRO

## [4.0.0-rc.1] — 2026-12-04 (Release Candidate — Chờ phê duyệt phát hành chính thức)
### Bảo mật & Ổn định (Phase 1 & Phase 4)
- **Local API Hardening (`SEC-01`)**: Khóa bind mặc định `127.0.0.1`, thay thế CORS wildcard `*` bằng CORS allowlist (`localhost`/`127.0.0.1`/`github.io`), bổ sung kiểm tra `Origin` và chế độ `VBTM_OFFLINE_LOCKDOWN=1` trong `server.js` và `office-addins/VBTM.Backend/server.js`.
- **Offline First & Zero Unauthorized Data Transfer (`js/vbtm-security.js`)**: Thiết lập 3 chế độ (`LOCAL_ONLY` mặc định, `HYBRID`, `CLOUD`), công tắc `Offline Lockdown`, 5 nhãn phân loại dữ liệu (tự chặn Cloud khi gắn nhãn Nhạy cảm/Hạn chế/Bí mật nhà nước), chống Prompt Injection (`wrapUntrustedDocumentForAi`), Migration 3.6.0 → 4.0.0 có rollback, và Backup/Restore có kiểm tra `SHA-256`.
- **Chặn Cloud OCR trái phép (`SEC-02`)**: Đưa `api.ocr.space` trong `js/ocr-app.js` qua cổng kiểm soát `VbtmSecurity.canCallCloud`.
- **Chống XXE khi đọc DOCX (`SEC-05`)**: Áp dụng `DtdProcessing.Prohibit` và `XmlResolver = null` trong `ExtractSegmentsFromDocx`.

### Bộ máy Chuẩn hóa Thể thức & Xử lý Văn bản (Phase 2 & Phase 3)
- **Legal Rule Engine v4 (`data/legal-rules-v4.json`, `js/vbtm-rule-engine.js`)**: Tách bộ quy tắc dạng JSON có phiên bản, ngày hiệu lực, URL nguồn chính thức (**Hướng dẫn 05-HD/VPTW 27/5/2026**, **Quy định 399-QĐ/TW 09/01/2026**, **Nghị định 30/2020/NĐ-CP**), phân loại 5 mức (`ERROR`, `WARNING`, `SUGGESTION`, `REVIEW_REQUIRED`, `INFO`) và chặn tự sửa tài liệu đã ký số.
- **VBTM Document Pro (`js/vbtm-document-pro.js`)**: Triển khai thực thuật toán LCS Diff (so sánh 2 tài liệu + thay đổi số liệu/ngày/căn cứ pháp lý), Rà soát tính nhất quán (nhảy/trùng số Điều, ngày sai, tổng % > 100%, dấu câu), Chuyển mã tiếng Việt (TCVN3 / VNI-Windows / Unicode NFC) và Mail Merge từ CSV.

### Rà soát Chính tả & VietNamOCR Pro
- **VBTM Pro Spell Engine**: Quét toàn diện 5 vùng Word (Đoạn văn + từng ô Bảng + Header + Footer + Footnote + TextFrame), bắt từ dính chữ/lặp từ/dấu câu/viết hoa, bảo vệ tên riêng & mã hiệu, đạt **27/27 (100% Recall, 0% FP)** trên `.docx` kiểm thử thật.
- **VietNamOCR Pro**: Nâng cấp tiền xử lý thích ứng, OCR riêng từng ô bảng, sửa khoảng trắng theo bbox ký tự + bằng chứng ảnh, giao diện kiểm tra đối chiếu ảnh gốc, đạt **CER 4,8%**, **Space F1 98,9%**, **DOCX cấu trúc bảng 100%** trên bộ 8 tài liệu chuẩn.

### Tài liệu & Release Integrity
- Bổ sung trọn bộ báo cáo kiểm toán `docs/audit/*`, `docs/ROADMAP_V4.md`, `THIRD_PARTY_NOTICES.md`, `SHA256SUMS.txt`, `release-manifest.json`, `RELEASE_NOTES_4.0.0.md`, `FINAL_IMPLEMENTATION_REPORT.md`.

## [3.6.0] — 2026-11-26
- Phát hành VBTM Pro 3.6.0 Desktop + Word Ribbon + TaskPane Chính tả AI Offline + Kho 84 mẫu văn bản chuẩn.

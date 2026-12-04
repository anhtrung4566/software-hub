# ROADMAP NÂNG CẤP VBTM PRO 3.6.0 → 4.0.0

| Phase | Mục tiêu | Trạng thái triển khai |
|---|---|---|
| **Phase 0 — Baseline Audit** | Kiểm toán toàn bộ repo, tạo 6 tài liệu trong `docs/audit/` và `ROADMAP_V4.md` | **HOÀN TẤT** |
| **Phase 1 — Stabilization & Security** | Vá lỗ hổng CORS/loopback/Origin/CSRF ở `server.js` & `VBTM.Backend/server.js`, chặn Cloud OCR trái phép (`api.ocr.space`), tạo `js/vbtm-security.js` (3 chế độ `LOCAL_ONLY`/`HYBRID`/`CLOUD`, Offline Lockdown, Phân loại dữ liệu, Backup/Restore SHA-256, Migration 3.6→4.0) | **TIẾP THEO** |
| **Phase 2 — Core & Legal Compliance** | Xây dựng `data/legal-rules-v4.json` + `js/vbtm-rule-engine.js` độc lập với AI (05-HD/VPTW, Quy định 399-QĐ/TW, NĐ 30/2020/NĐ-CP) với Rule ID, mức độ lỗi, URL chính thức, xem trước & bảo toàn định dạng | **KẾ HOẠCH** |
| **Phase 3 — Document Pro** | Xây dựng `js/vbtm-document-pro.js`: So sánh 2 tài liệu (LCS diff + số liệu/ngày/căn cứ), Rà soát nhất quán, Chuyển mã TCVN3/VNI/Unicode (xem trước + hoàn tác), Mail Merge từ CSV, Xử lý hàng loạt nhiều file | **KẾ HOẠCH** |
| **Phase 4 — AI Core & Security Integration** | Tích hợp `VbtmSecurity` vào `vbtm-ai-service.js`, `ocr-app.js`, `office-addins/VBTM.AICore/vbtm-ai-core.js` để khóa mặc định `LOCAL_ONLY` và chặn rò rỉ dữ liệu | **KẾ HOẠCH** |
| **Phase 5-8 — Office, Knowledge, Report, Admin** | Đồng bộ phiên bản 4.0, ghi nhãn trạng thái trung thực (`Stable`/`Beta`/`Experimental`), tăng cường bảo vệ prompt injection | **KẾ HOẠCH** |
| **Phase 9-10 — Testing, Installer, Docs & RC** | Build `VBTM-Pro-Setup-4.0.0.exe`, `VBTM-Pro-Setup-4.0.0.zip`, `VBTM-Pro-Portable-4.0.0.zip`, `SHA256SUMS.txt`, `release-manifest.json`, `THIRD_PARTY_NOTICES.md`, bộ tài liệu `docs/`, `FINAL_IMPLEMENTATION_REPORT.md` và chờ chủ sở hữu phê duyệt trước khi đẩy `main` | **KẾ HOẠCH** |

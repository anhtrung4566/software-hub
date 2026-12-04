# FINAL RELEASE CHECKLIST & 13 QUALITY GATES — VBTM PRO `4.0.0-rc.8`

- **Quyết định hiện tại**: **`NO-GO` đối với Stable (`READY FOR OWNER UAT` — chờ hoàn tất 4 Gate bắt buộc `D, E, K, M` bởi Chủ sở hữu / Cán bộ văn thư)**.
- **Phạm vi đã chốt**: Duy trì **FEATURE FREEZE**; `VBTM Meeting` giữ **Experimental / Optional (4.1)**; `UNSIGNED` chỉ dùng nội bộ; bảo toàn 100% `3.6.0`, `4.0.0-rc.6`, `4.0.0-rc.7` và `VietNamOCR Pro`.

| Gate | Tên Quality Gate | Trạng thái | Bằng chứng / Điều kiện đóng |
| :---: | :--- | :---: | :--- |
| **GATE A** | Source integrity | **PASS** | `PortableGit 2.56.1` đồng bộ & commit sạch cục bộ trên `release/vbtm-pro-4.0.0` tại `software-hub-git-staging` (0 secret, không push `main`, `3.6.0`/`rc.6`/`rc.7` nguyên vẹn 100%) |
| **GATE B** | Build & Standalone Packaging | **PASS** | 4 gói `4.0.0-rc.8` build thật (`FileVer=4.0.0.8`); giải nén độc lập Portable (`1.31 MB`) & Office Add-ins (`86 KB`) ngoài dev workspace đạt **18/18 PASS** (`0` đường dẫn gãy, `0` `__pycache__`) |
| **GATE C** | Regression & Cross-Platform | **PASS** | Toàn bộ **15 bộ tự động (`150/150` ca PASS, `0` FAIL)** + ảnh chụp Desktop thật tại `1366×768` (Dark + Light mode + đồng bộ trực tiếp SQLite Web→Desktop) |
| **GATE D** | Legal compliance | **NOT RUN** | Đã có cặp tệp `BEFORE_*.docx`/`AFTER_*.docx` tại `UAT_SAMPLE_DATA/normalized_preview/`; chờ cán bộ văn thư đối chiếu trên Word & ký `FINAL_LEGAL_COMPLIANCE_REPORT.md` |
| **GATE E** | Office host integration | **NOT RUN** | 4 Add-ins đã đóng gói độc lập (`0` broken refs) + đồng bộ Shared Security Policy (`10/10` tự động PASS); chờ sideload live 46 actions trên Word/Excel/PowerPoint/Outlook |
| **GATE F** | Offline security & Local API | **PASS** | Chặn DNS Rebinding (`Host` lạ → `403`), chặn Website công khai (`https://anhtrung4566.github.io`, `evil.com` → `403`), chặn `Sec-Fetch-Site: cross-site` (`403`), chặn form CSRF (`415`); Shared SQLite Security Policy cưỡng chế trên cả 2 Backend (`403`) |
| **GATE G** | Knowledge RAG | **PASS** | Tích hợp trực tiếp trên cả Web Local và Desktop EXE (`/api/v4/knowledge/*`, SQLite FTS5 + Ollama Local `0.40.16`) |
| **GATE H** | Meeting | **DEFERRED TO 4.1** | Giữ **Experimental / Optional**, loại khỏi cam kết `4.0 Stable` |
| **GATE I** | OCR/PDF | **PASS** | `PDF.js 6.5.438` & `vietnam-ocr.html` đóng gói đầy đủ trong Portable ZIP, `0` CDN ngoài |
| **GATE J** | Backup & migration (SQLite) | **PASS** | Controlled `localStorage → SQLite` atomic migration + SHA-256 Backup/Restore chạy trên cả Web Local & Desktop EXE + kiểm chứng bền vững sau khởi động lại |
| **GATE K** | Installer verification | **NOT RUN** | Đã kiểm chứng Portable giải nén ngoài workspace trên máy dev; chờ chạy trên Clean Windows 10/11 VM không có Node/Python (`UNSIGNED` chỉ dùng nội bộ) |
| **GATE L** | Documentation & release integrity | **PASS** | `SHA256SUMS.txt`, `release-manifest.json`, `SESSION_HANDOFF.md`, `FINAL_TEST_RESULTS.json` khớp 100% với `4.0.0-rc.8` |
| **GATE M** | Owner acceptance | **NOT RUN** | Chờ Chủ sở hữu nghiệm thu trực tiếp và ký `OWNER_APPROVAL_FORM.md` |

# FINAL RELEASE CHECKLIST & 13 QUALITY GATES — VBTM PRO `4.0.0-rc.7`

- **Quyết định hiện tại**: **`NO-GO` đối với Stable (chuyển trạng thái `READY FOR OWNER UAT` — chờ hoàn tất 4 Gate bắt buộc `D, E, K, M` bởi Chủ sở hữu / Cán bộ văn thư)**.
- **Phạm vi đã chốt**: Duy trì **FEATURE FREEZE**; `VBTM Meeting` giữ trong phạm vi **Experimental / Optional (4.1)**; `UNSIGNED` chỉ phục vụ kiểm thử nội bộ; bảo toàn nguyên vẹn `3.6.0`, `4.0.0-rc.6` và `VietNamOCR Pro`.

| Gate | Tên Quality Gate | Trạng thái chính thức | Bằng chứng / Điều kiện đóng |
| :---: | :--- | :---: | :--- |
| **GATE A** | Source integrity | **PASS** | `PortableGit 2.56.1` đồng bộ & commit sạch cục bộ trên `release/vbtm-pro-4.0.0` tại `software-hub-git-staging` (0 secret, không push `main`, `3.6.0` SHA-256 `f9b2fd83...` & `4.0.0-rc.6` nguyên vẹn 100%) |
| **GATE B** | Build | **PASS** | 4 gói `4.0.0-rc.7` build thật (`FileVer=4.0.0.7`, `VBTM-Pro-Setup-4.0.0-rc.7.exe` `640,512 B`, Setup ZIP, Portable ZIP, Office-Addins ZIP) |
| **GATE C** | Regression & Unified Integration | **PASS** | Toàn bộ **14 bộ tự động (`132/132` ca PASS, `0` FAIL)** bao gồm `test_rc7_unified_integration.js` (`27/27`), `run_tests.ps1` (`14/14`), `test_vbtm_spell_1000.ps1` (`TP=400/400, FP=0/600`) |
| **GATE D** | Legal compliance | **NOT RUN** | Đã xuất cặp tệp `BEFORE_*.docx` & `AFTER_*.docx` tại `UAT_SAMPLE_DATA/normalized_preview/` (`02`: `39→82`, `04`: `17→60`, lũy đẳng 3 lượt); chờ cán bộ văn thư đối chiếu trực tiếp trên Word & ký `FINAL_LEGAL_COMPLIANCE_REPORT.md` |
| **GATE E** | Office host integration | **NOT RUN** | Đã đồng bộ 4 Add-ins với Shared Security Policy + `vbtm-rule-engine.js` + Outlook→SQLite task API (`10/10` test tự động PASS); chờ sideload live 46 actions trên Word/Excel/PowerPoint/Outlook |
| **GATE F** | Offline security | **PASS** | Shared SQLite Security Policy cưỡng chế đồng thời trên `server.js`, `VBTM.Backend`, Web & 4 Add-ins (`HTTP 403` khi `LOCAL_ONLY`/`sensitive`); PDF.js `6.5.438`, Mammoth `1.13.0`, Chrome CDP **`externalRequestsCount=0`** |
| **GATE G** | Knowledge RAG | **PASS** | Đưa trực tiếp lên giao diện Web Local (`/api/v4/knowledge/*`, không cần terminal) + SQLite FTS5 + Ollama Local `0.40.16` |
| **GATE H** | Meeting | **DEFERRED TO 4.1** | Giữ **Experimental / Optional**, loại khỏi cam kết `4.0 Stable` theo quyết định Chủ sở hữu |
| **GATE I** | OCR/PDF | **PASS** | `PDF.js 6.5.438` & `vietnam-ocr.html` không bị ảnh hưởng (`0` lỗi Console) |
| **GATE J** | Backup & migration (SQLite) | **PASS** | Controlled `localStorage → SQLite` atomic migration (idempotent + rollback khi lỗi) & SHA-256 SQLite Backup/Restore PASS (`test_rc7_unified_integration.js`) |
| **GATE K** | Installer verification | **NOT RUN** | Build & CLI trên máy dev PASS; chờ chạy thực tế trên Clean Windows 10/11 VM (`UNSIGNED` chỉ dùng nội bộ) |
| **GATE L** | Documentation & release integrity | **PASS** | `SHA256SUMS.txt`, `release-manifest.json`, `SESSION_HANDOFF.md`, `FINAL_TEST_RESULTS.json` khớp 100% với `4.0.0-rc.7` |
| **GATE M** | Owner acceptance | **NOT RUN** | Chờ Chủ sở hữu nghiệm thu trực tiếp giao diện hợp nhất và ký `OWNER_APPROVAL_FORM.md` |

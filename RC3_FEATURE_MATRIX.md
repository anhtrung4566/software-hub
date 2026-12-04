# RC.3 FEATURE MATRIX — VBTM PRO `4.0.0-rc.3`

| Phân hệ | Tính năng | Trạng thái triển khai | Bằng chứng kiểm thử |
| :--- | :--- | :---: | :--- |
| **Core & Legal** | 18 quy tắc pháp quy (`05-HD/VPTW`, `399-QĐ/TW`, `NĐ 30/2020`) + Đa section + Kế thừa style | **IMPLEMENTED** | `test_vbtm_v4_node.js` (`V4-RULE-01/02`), `test_vbtm_spell_1000.ps1` |
| **Document Pro CLI** | `--audit-docx`, `--batch-audit-dir`, `--normalize-docx` (backup/dry-run/chặn ký số), `--batch-normalize-dir`, `--compare-docx`, `--mailmerge` (CSV→DOCX) | **IMPLEMENTED** | `test_vbtm_spell_1000.ps1` (`64→100`, chặn ký số, `26ms`, `29ms`, batch 100 tệp `2021ms`) |
| **Document Pro Web** | **Myers O(ND) Exact Diff** (11 edge cases) + chế độ cửa sổ có cảnh báo rõ + TCVN3/VNI + Nhất quán | **IMPLEMENTED** | `test_rc3_redteam_node.js` (`RT-DIFF-11` PASS `113ms`) |
| **Chính tả Tiếng Việt** | Quét toàn bộ Word (đoạn/bảng/header/footer/footnote) + bảo vệ thực thể | **IMPLEMENTED** | Tập 1.000 câu độc lập: **100% P/R/F1, 0% FP (`3093ms`)** + `27/27` benchmark cũ |
| **VBTM Knowledge** | Hybrid Search (**SQLite3 FTS5 BM25 + Local Vector Cosine + RRF**), `.docx/.xlsx/.pdf/.txt/.md/.csv`, versioning, xóa nguyên tử, Ollama Local QA | **IMPLEMENTED** | `tools/vbtm_knowledge_sqlite.py self-test` (**7/7 PASS**); Ollama QA: `OLLAMA_NOT_AVAILABLE` trên máy không bật Ollama |
| **VBTM Meeting** | Module tùy chọn (`tools/vbtm_meeting_engine.py`): Model Manager (SHA-256/import/delete), SRT/TXT/DOCX biên bản & trích xuất nhiệm vụ | **PARTIAL / OPTIONAL** | Model Manager + xuất biên bản: **PASS**; Phiên âm giọng nói thực với model Whisper: **`BLOCKED`** (chưa tải model audio) |
| **VBTM Report** | Nhập nhiều CSV đơn vị, so sánh kỳ trước, phát hiện thiếu/trùng đơn vị, **không gán thiếu=0**, truy vết nguồn, xuất CSV | **IMPLEMENTED** | `test_rc3_redteam_node.js` (`RT-REPORT-RC3` + 5.000 dòng `8ms`); Word/PDF export native: cơ bản |
| **VBTM Administration** | Full CRUD Công văn đến/đi, Nhiệm vụ quá hạn, Lịch tuần `.ics`, Hồ sơ, Tìm/Lọc, cảnh báo trùng số, Backup/Restore JSON, đo quota `localStorage` | **IMPLEMENTED** | `test_rc3_redteam_node.js` (`RT-ADMIN-RC3`) + Live Browser Tab 5 |
| **PDF Offline Tools** | Tạo PDF 1.4 có watermark & số trang, kiểm tra & trích xuất text stream (`tools/vbtm_pdf_tools.py`) | **PARTIAL** | `tools/vbtm_pdf_tools.py self-test` (**PASS**); Gộp/tách PDF mã hóa phức tạp: cần `pypdf`/`pdf-lib` (`NOT IMPLEMENTED` không cần lib ngoài) |
| **Office Add-ins** | Word (19), Excel (11), PowerPoint (8), Outlook (8) + `VBTM.Backend` hardened | **IMPLEMENTED (Code)** | Unit/HTTP `verify_office_addins.js` (**10/10 PASS**); Live Host Sideload: **`NOT RUN`** |
| **Offline Security** | `LOCAL_ONLY`, `Offline Lockdown`, 5 mức mật, chặn Cloud ở mọi điểm (`vbtm-app`, `ocr-app`, `vbtm-ai-service`), DNS Rebinding/CORS/Traversal/XXE/Zip Bomb | **IMPLEMENTED** | `test_rc3_redteam_node.js` + `test_vbtm_v4_node.js` (**PASS**) |

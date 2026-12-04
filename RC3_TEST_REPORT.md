# RC.3 TEST REPORT — VBTM PRO `4.0.0-rc.3`

- **Ngày thực thi**: `2026-12-04`

## 1. Bảng kết quả kiểm thử tự động đã chạy thực tế

| Bộ kiểm thử | Trạng thái | PASS / Tổng | Thời gian / Ghi chú |
| :--- | :---: | :---: | :--- |
| `tests/test_rc3_redteam_node.js` | **PASS** | **5 / 5** | Myers Diff 11 edge cases (`113ms`), Report 5.000 dòng (`8ms`), Admin CRUD, P0 Cloud Gate, Live HTTP attacks (`400/403`) |
| `tests/test_vbtm_v4_node.js` | **PASS** | **9 / 9** | VbtmSecurity, SHA-256 Backup/Tamper, 18 Legal Rules, 300-page diff (`139ms`), Live HTTP security (`server.js` & `VBTM.Backend`) |
| `tests/test_vbtm_spell_1000.ps1` | **PASS** | **100%** | **1.000 câu độc lập** (`TP=400/400, FP=0/600, P/R/F1=100%, 3093ms`) + `--normalize-docx` (`64→100`) + chặn ký số + `--compare-docx` (`26ms`) + `--mailmerge` (`29ms`) + **Batch 100 `.docx` (`2021ms`)** |
| `tools/vbtm_knowledge_sqlite.py self-test` | **PASS** | **7 / 7** | SQLite `3.45.1` Hybrid FTS5 + Vector Cosine RRF, versioning, xóa sạch, prompt injection |
| `tools/vbtm_meeting_engine.py self-test` | **PASS** | **PASS** | Model Manager SHA-256 + SRT/DOCX minutes/tasks export |
| `tools/vbtm_pdf_tools.py self-test` | **PASS** | **PASS** | PDF 1.4 2 trang có watermark + số trang + inspect + extract text |
| `tests/verify_v30.js` | **PASS** | **6 / 6** | Hồi quy VBTM Pro 3.0 |
| `office-addins/tests/verify_office_addins.js` | **PASS** | **10 / 10** | Manifests, 46 Office actions, 3 Compat Tiers, `VBTM.Backend` |
| `tests/test_vbtm_spell_benchmark.ps1` | **PASS** | **27 / 27** | Recall 100%, FP 0% |
| `tests/test_docx_vietnamese_font.ps1` | **PASS** | **3 / 3** | OOXML 5 XML parts + NFC + bảng gộp ô |
| `tests/run_tests.ps1` | **PASS** | **14 / 14** | Hồi quy toàn hub (`3.6.0` nguyên vẹn, `E2E-01` 0%) |
| Live Browser UI Audit (`http://127.0.0.1:8093`) | **PARTIAL PASS** | **5 / 5 tabs logic**, 0 console errors | Phát hiện & vá lỗi `RT-011` (`z-index:2` che nền `.ambient-mesh`); lượt chụp lại hậu-vá bị giới hạn HUD công cụ trình duyệt (`NOT VERIFIED VISUALLY POST-FIX`) |

## 2. Hạng mục `NOT RUN` / `BLOCKED`
- Clean Windows 10/11 VM install/uninstall (`NOT RUN`).
- Live Microsoft Office Host sideload cho Word/Excel/PowerPoint/Outlook (`NOT RUN`).
- Phiên âm âm thanh tiếng Việt thực với model Whisper (`BLOCKED` — chưa có file model & audio mẫu).
- Authenticode Code Signing & SmartScreen (`BLOCKED` — chưa có chứng thư).
- `git` branch/commit (`BLOCKED` — máy không cài `git.exe`, đã thay bằng `docs/audit/WORKSPACE_SNAPSHOT_RC3.sha256` gồm 137 tệp).

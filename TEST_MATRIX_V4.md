# TEST MATRIX — VBTM PRO `4.0.0-rc.2`

- **Ngày thực thi**: `2026-12-04`
- **Môi trường thực**: Windows 64-bit, Node.js `v26.13.1`, Python `3.11.9` (SQLite `3.45.1` FTS5), .NET `csc.exe` 4.x, PowerShell 5.1.

## 1. Các bộ kiểm thử đã thực thi thật (Executed Suites)

| Suite | Lệnh thực thi | Kết quả | Chi tiết đo được |
| :--- | :--- | :---: | :--- |
| `tests/test_vbtm_v4_node.js` | `node.exe tests/test_vbtm_v4_node.js` | **9/9 PASS** | VbtmSecurity, SHA-256 Backup/Tamper, 18 Legal Rules, DocumentPro, **300-page diff (`157ms`)**, Report/Admin, **Live HTTP Security** (`server.js` + `VBTM.Backend`) |
| `tests/verify_v30.js` | `node.exe tests/verify_v30.js` | **6/6 PASS** | API Key mask, Offline detect, 429/503 retryable, Spell+Entity (`ngân sách`, `ngày 05 tháng 01`), DOCX OpenXML export, 15/7 modes |
| `office-addins/tests/verify_office_addins.js` | `node.exe office-addins/tests/verify_office_addins.js` | **10/10 PASS** | 4 XML Manifests, 0 hardcoded keys, AICore, 19 Word/11 Excel/8 PPT/8 Outlook actions, 3 Office Compat Tiers, Live `VBTM.Backend` HTTP |
| `tools/vbtm_knowledge_sqlite.py` | `python.exe tools/vbtm_knowledge_sqlite.py self-test` | **PASS (5/5)** | SQLite `3.45.1` + FTS5: ingest, BM25 search, exact file/chunk citation, zero-hallucination empty query, atomic delete |
| `tests/test_vbtm_spell_independent.ps1` | `powershell -File tests/test_vbtm_spell_independent.ps1` | **PASS** | Unseen dataset: **`TP=12/12, FP=0, FN=0 (Precision 100%, Recall 100%, F1 100%)`** + real `--audit-docx` (`111ms`, A4 `210x297mm`, left `30mm`, `Times New Roman 14pt`) |
| `tests/test_vbtm_v4_suite.ps1` | `powershell -File tests/test_vbtm_v4_suite.ps1` | **7/7 PASS** | Server hardening, VbtmSecurity, Cloud OCR gate, 18 Legal Rules, DocumentPro, 10 Docs, RC.2 SHA-256 manifest match 100% |
| `tests/test_vbtm_spell_benchmark.ps1` | `powershell -File tests/test_vbtm_spell_benchmark.ps1` | **27/27 PASS** | Recall `100%`, FP `0%`, Protected Entities `0/15` false alarm (`122ms`) |
| `tests/test_docx_vietnamese_font.ps1` | `powershell -File tests/test_docx_vietnamese_font.ps1` | **3/3 PASS** | OOXML 5 XML parts, Unicode NFC 7/7, Table grid/colspan/rowspan |
| `tests/run_tests.ps1` | `powershell -File tests/run_tests.ps1` | **14/14 PASS** | Unit, Integration, E2E-01 (`0%` obsolete guide), SEC-01/02 (`3.6.0` intact), Perf, Responsive |

## 2. Hạng mục chưa thực thi / bị giới hạn môi trường (`NOT RUN` / `BLOCKED`)

| Hạng mục | Trạng thái | Nguyên nhân thực tế |
| :--- | :---: | :--- |
| Cài đặt thử trên Clean Windows 10/11 VM | `NOT RUN` | Không có môi trường VM sạch trên máy hiện tại |
| Sideload trực tiếp Add-in vào Excel / PowerPoint / Outlook live host | `NOT RUN` | Cần thao tác sideload tương tác trên máy người dùng / M365 tenant |
| Kiểm tra chữ ký số Authenticode & Defender SmartScreen | `BLOCKED` | Chưa có chứng thư Code Signing trả phí |
| Kiểm thử `git status` / nhánh Git | `BLOCKED` | Máy hiện tại không cài `git.exe` |
| Kiểm thử chuyển giọng nói thành biên bản (Whisper offline) | `NOT IMPLEMENTED` | Chưa nhúng binary `whisper.cpp` / model nặng vào bộ cài |

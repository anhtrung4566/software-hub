# IMPLEMENTATION TASKS — VBTM PRO `4.0.0-rc.2`

| Phase | Hạng mục | Trạng thái | Ghi chú kiểm chứng |
| :---: | :--- | :---: | :--- |
| P0 | Kiểm toán môi trường thực tế & kiểm toán độc lập RC.1 (`docs/audit/RC1_INDEPENDENT_AUDIT.md`) | **DONE** | Xác nhận Node v26, Python 3.11 FTS5, `csc.exe`, Office 16.0; không có `git`/`.NET SDK` |
| P1 | Sửa 2 lỗi test Node hiện hữu (`verify_v30.js` 6/6, `verify_office_addins.js` 10/10) | **DONE** | Sửa quy tắc `ngân xách` + regex lookahead ngày/tháng + đồng bộ 19 Word actions |
| P2 | Hardening bảo mật máy chủ & DOCX (DNS Rebinding, CORS, `VBTM_OFFLINE_LOCKDOWN`, Zip Bomb) | **DONE** | Kiểm thử HTTP thực 100% PASS (`V4-NET-SEC-01/02`) |
| P3 | Legal Rule Engine v4 (18 quy tắc) + C# DOCX Structural Auditor (`--audit-docx`, `--batch-audit-dir`) | **DONE** | Kiểm toán thực tệp `.docx` (`111ms`), `LEGAL_COMPLIANCE_MATRIX.md` |
| P4 | VBTM Knowledge SQLite3 FTS5 (`tools/vbtm_knowledge_sqlite.py`) | **DONE** | Self-test thực SQLite `3.45.1` FTS5 (ingest/search/citation/delete) PASS |
| P5 | Document Pro (tối ưu diff 300 trang), Report Engine, Admin Suite & Đấu nối UI 5 tab vào `vbtm-pro.html` | **DONE** | 10–300 trang diff trong `157ms`, UI tương tác đầy đủ |
| P6 | Bộ kiểm thử độc lập (`test_vbtm_spell_independent.ps1` unseen dataset) + hồi quy toàn hệ thống | **DONE** | Unseen benchmark: `12/12 TP, 0 FP (100% P/R/F1)` |
| P7 | Đóng gói `4.0.0-rc.2` (EXE/Setup ZIP/Portable ZIP/Office Add-ins ZIP) + `SHA256SUMS.txt` + tài liệu bàn giao | **DONE** | Giữ nguyên `3.6.0`, không push `main` |
| P8 | Cài đặt thử trên Clean Windows VM, Sideload live Office Excel/PPT/Outlook, Code Signing Authenticode | **BLOCKED / PENDING** | Chưa có VM sạch, chứng thư Code Signing và phê duyệt phát hành Stable |

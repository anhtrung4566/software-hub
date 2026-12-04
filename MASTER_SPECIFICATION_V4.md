# MASTER SPECIFICATION — VBTM PRO 4.0 (HỆ SINH THÁI VĂN PHÒNG THÔNG MINH)

- **Phiên bản nền**: `3.6.0` (giữ nguyên toàn vẹn).
- **Phiên bản hiện tại**: `4.0.0-rc.2` (Local Staging — chưa công bố Stable).
- **Đối tượng phục vụ**: Văn phòng Đảng ủy, Văn phòng HĐND & UBND, cán bộ văn thư – lưu trữ, cán bộ tham mưu tổng hợp cấp xã/phường/đặc khu.

## Kiến trúc 6 phân hệ cốt lõi
1. **VBTM Core & Legal Rule Engine v4 (`data/legal-rules-v4.json`, `js/vbtm-rule-engine.js`, `VBTMProDocxAuditor.cs`)**:
   - 18 quy tắc pháp quy xác định (độc lập hoàn toàn với AI) theo **05-HD/VPTW (27/5/2026)**, **399-QĐ/TW (09/01/2026)** và **NĐ 30/2020/NĐ-CP (05/3/2020)**.
   - Kiểm toán cấu trúc OpenXML `.docx` thực (`w:pgSz`, `w:pgMar`, `w:rFonts`, `w:sz`, `w:titlePg`, `_xmlsignatures/`) qua CLI `--audit-docx` và `--batch-audit-dir`.
2. **VBTM Spell & Proofreading Engine (`VBTMProSpellTaskPane.cs`, `js/vbtm-spell-engine.js`)**:
   - Quét toàn bộ cấu trúc Word (đoạn văn, bảng biểu từng ô, header, footer, footnote) bảo vệ tuyệt đối tên riêng, địa danh, số hiệu, số liệu, căn cứ pháp lý.
3. **VBTM Document Pro (`js/vbtm-document-pro.js`)**:
   - Chuyển mã TCVN3/VNI → Unicode NFC, so sánh tài liệu thông minh (LCS chính xác + O(N+M) tuyến tính cho tài liệu 10–300 trang), rà soát nhất quán, Mail Merge CSV.
4. **VBTM Knowledge (`tools/vbtm_knowledge_sqlite.py`)**:
   - Kho tri thức cục bộ dùng **Python 3.11 + SQLite3 FTS5 + BM25** lập chỉ mục `.docx/.txt/.md/.csv`, trích dẫn chính xác tệp & đoạn nguồn, xóa nguyên tử sạch cả chỉ mục FTS5.
5. **VBTM Report & Administration (`js/vbtm-report-admin.js`, `js/vbtm-v4-workspace.js`)**:
   - Tổng hợp báo cáo đa đơn vị có truy vết nguồn + phát hiện bất thường số liệu; sổ Công văn đến/đi, Theo dõi nhiệm vụ quá hạn, Lịch công tác tuần xuất `.ics`.
6. **VBTM Security & Offline-First (`js/vbtm-security.js`, `server.js`, `office-addins/VBTM.Backend/server.js`)**:
   - Mặc định `LOCAL_ONLY`, `Offline Lockdown`, 5 mức phân loại mật, chống Prompt Injection (`<DOCUMENT_DATA>`), Backup/Restore `SHA-256`, chống DNS Rebinding/CORS/Path Traversal/XXE/Zip Bomb.

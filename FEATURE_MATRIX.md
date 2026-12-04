# FEATURE MATRIX — VBTM PRO `3.6.0` vs `4.0.0-rc.2`

| Nhóm tính năng | Tính năng cụ thể | 3.6.0 | 4.0.0-rc.2 | Trạng thái kiểm chứng |
| :--- | :--- | :---: | :---: | :--- |
| **Thể thức pháp quy** | Chuẩn hóa 05-HD/VPTW & NĐ 30/2020 | Cơ bản | **18 quy tắc versioned (`4.0.2`)** | Verified (Node + PS) |
| **Kiểm toán DOCX** | Đọc thực OpenXML (`w:pgSz`, `w:pgMar`, `w:rFonts`, `w:sz`, `w:titlePg`, `_xmlsignatures`) | Chưa có | **Có (`--audit-docx` & `--batch-audit-dir`)** | Verified (`111ms` thực) |
| **Chính tả Tiếng Việt** | Toàn bộ Word (đoạn, bảng, header/footer/footnote) + bảo vệ thực thể | Có | **Nâng cấp + regex ngày/tháng + bộ test unseen** | Verified (`27/27` + `12/12` unseen, `0 FP`) |
| **Document Pro** | So sánh tài liệu dài (10–300 trang), Nhất quán, Chuyển mã TCVN3/VNI, Mail Merge CSV | Chưa có | **Có (O(N+M) diff < 160ms cho 300 trang) + UI** | Verified (`test_vbtm_v4_node.js`) |
| **VBTM Knowledge** | Lập chỉ mục & tra cứu cục bộ có trích dẫn nguồn | Chưa có | **SQLite3 FTS5 + BM25 (`tools/vbtm_knowledge_sqlite.py`)** | Verified (`SQLite 3.45.1 FTS5`) |
| **VBTM Report** | Tổng hợp báo cáo đa đơn vị có truy vết nguồn & phát hiện bất thường | Chưa có | **Có (`VbtmReportEngine`) + UI** | Verified (`test_vbtm_v4_node.js`) |
| **VBTM Administration** | Sổ Công văn đến/đi, Nhiệm vụ quá hạn, Lịch công tác xuất `.ics` | Chưa có | **Có (`VbtmAdminSuite`) + UI** | Verified (`test_vbtm_v4_node.js`) |
| **VBTM Security** | `LOCAL_ONLY`, `Offline Lockdown`, 5 mức mật, DNS-Rebinding/CORS/ZipBomb/XXE, Backup `SHA-256` | Một phần | **Đầy đủ + Live HTTP test + UI** | Verified (`V4-NET-SEC-01/02`) |
| **Office Add-ins** | Word (19 tác vụ), Excel (11), PowerPoint (8), Outlook (8) + `VBTM.Backend` | Có | **Hardened Gateway + ZIP đóng gói RC.2** | Unit/HTTP Verified; Live Host Sideload: `NOT RUN` |
| **Meeting / Audio AI** | Ghi âm & chuyển giọng nói thành biên bản (Whisper offline) | Chưa có | **Chưa tích hợp binary Whisper** | `NOT IMPLEMENTED` (ghi rõ giới hạn) |

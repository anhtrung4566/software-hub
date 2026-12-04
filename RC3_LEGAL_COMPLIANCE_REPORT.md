# RC.3 LEGAL COMPLIANCE REPORT — VBTM PRO `4.0.0-rc.3`

- **Ngày cập nhật**: `2026-12-04`
- **Nguồn quy tắc**: [`data/legal-rules-v4.json`](file:///C:/Users/User/.gemini/antigravity/scratch/software-hub/data/legal-rules-v4.json) (`4.0.2`, 18 quy tắc), [`js/vbtm-rule-engine.js`](file:///C:/Users/User/.gemini/antigravity/scratch/software-hub/js/vbtm-rule-engine.js), [`desktop-src/VBTM-Pro/VBTMProDocxAuditor.cs`](file:///C:/Users/User/.gemini/antigravity/scratch/software-hub/desktop-src/VBTM-Pro/VBTMProDocxAuditor.cs), và [`docs/audit/LEGAL_COMPLIANCE_MATRIX.md`](file:///C:/Users/User/.gemini/antigravity/scratch/software-hub/docs/audit/LEGAL_COMPLIANCE_MATRIX.md).

## 1. Phạm vi kiểm tra thực tế trên OpenXML `.docx` (`RC.3`)
- Kiểm tra **tất cả `w:sectPr`** (hỗ trợ tài liệu đa section), khổ giấy `w:pgSz`, căn lề `w:pgMar` (chuyển đổi chính xác twips → mm), `w:titlePg`, khoảng cách đoạn `w:spacing`.
- Kiểm tra phông chữ & cỡ chữ có xét kế thừa từ `word/styles.xml` (`w:docDefaults` + `w:style[@w:styleId='Normal']`) và các run `w:rFonts` / `w:sz`.
- Kiểm tra bảo vệ văn bản đã ký số (`_xmlsignatures/` — Điều 13 NĐ 30/2020/NĐ-CP) và tự động chặn `--normalize-docx`.
- Phân tách rạch ròi 2 hệ thể thức: **Văn bản Đảng (`05-HD/VPTW` & `399-QĐ/TW`)** vs **Văn bản Hành chính (`NĐ 30/2020/NĐ-CP`)** (cảnh báo lẫn Quốc hiệu, lẫn `TM.`/`T/M`, lẫn `Lưu: VT`/`Lưu Văn phòng`).

## 2. Phân biệt XML vs Hiển thị Word & Tuyên bố trung thực
- Kiểm toán XML phản ánh **thuộc tính khai báo trong OpenXML**; kết quả hiển thị thực tế trong Microsoft Word còn phụ thuộc máy đích có cài phông `Times New Roman`, máy in mặc định và chế độ Compatibility Mode của Word.
- **Thư viện mẫu**: 84 mẫu đang tạo động bằng mã (`VBTMProKnowledgeAndTemplates.cs` + `js/vbtm-docx-engine.js`), chưa có thư mục 84 tệp `.docx` tĩnh riêng trên đĩa.
- **Nghiệm thu nghiệp vụ**: Chưa được cán bộ văn thư/lãnh đạo cơ quan ký nghiệm thu thực tế → **KHÔNG tuyên bố đạt chuẩn pháp lý tuyệt đối 100%** (Gate D: `PARTIAL / PENDING OWNER REVIEW`).

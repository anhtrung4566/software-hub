# LEGAL COMPLIANCE MATRIX — VBTM PRO `4.0.0-rc.2`

- **Ngày cập nhật**: `2026-12-04`
- **Phiên bản Rule Engine**: `4.0.2-legal-2026`
- **Nguồn quy tắc**: [`data/legal-rules-v4.json`](file:///C:/Users/User/.gemini/antigravity/scratch/software-hub/data/legal-rules-v4.json), [`js/vbtm-rule-engine.js`](file:///C:/Users/User/.gemini/antigravity/scratch/software-hub/js/vbtm-rule-engine.js), và C# `VbtmDocxStructuralAuditor` (`--audit-docx` / `--batch-audit-dir`).

## 1. Hệ thống văn bản pháp quy tham chiếu

| Ký hiệu | Tên văn bản | Hiệu lực | Phạm vi áp dụng trong VBTM Pro |
| :--- | :--- | :--- | :--- |
| **NĐ 30/2020/NĐ-CP** | Nghị định về công tác văn thư | 05/03/2020 | Văn bản hành chính nhà nước (UBND, HĐND, Sở, Phòng, cơ quan nhà nước) |
| **05-HD/VPTW** | Hướng dẫn thể thức và kỹ thuật trình bày văn bản của Đảng | 27/05/2026 | Văn bản của Đảng ủy, Chi bộ, cơ quan tham mưu giúp việc cấp ủy |
| **399-QĐ/TW** | Quy định về thể loại, thẩm quyền ban hành và thể thức văn bản của Đảng | 09/01/2026 | Danh mục 22 thể loại văn bản của Đảng & thẩm quyền ban hành |

## 2. Ma trận 18 quy tắc kiểm tra tự động (Độc lập hoàn toàn với AI)

| Rule ID | Thành phần kiểm tra | Hệ văn bản | Mức độ | Tự sửa an toàn | Kiểm tra thực trên Web JS | Kiểm tra thực trên DOCX OpenXML (`--audit-docx`) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| `ND30-PAGE-01` | Khổ A4 (210×297mm) & Lề (Trái 30–35, Phải 15–20, Trên/Dưới 20–25mm) | Chung | `ERROR`/`WARNING` | Có | Metadata | **Có** (`w:pgSz`, `w:pgMar`) |
| `ND30-FONT-01` | Phông chữ `Times New Roman` Unicode NFC (cấm `.VnTime`, `VNI-Times`) | Chung | `ERROR` | Có | Metadata | **Có** (`w:rFonts`) |
| `ND30-SIZE-01` | Cỡ chữ nội dung 13–14pt | Chung | `WARNING` | Có | Metadata | **Có** (`w:sz`) |
| `ND30-HDR-01` | Quốc hiệu & Tiêu ngữ | NĐ 30 | `ERROR` | Có | **Có** | **Có** |
| `ND30-ORG-01` | Tên cơ quan, tổ chức ban hành | NĐ 30 | `WARNING` | Không | **Có** | **Có** |
| `ND30-NUM-01` | Số và ký hiệu `Số: .../KÝ HIỆU` | NĐ 30 | `WARNING` | Không | **Có** | **Có** |
| `ND30-TYPE-01` | Tên loại & Trích yếu (`V/v ...`) | NĐ 30 | `REVIEW_REQUIRED` | Không | **Có** | **Có** |
| `ND30-SIGN-01` | Quyền hạn ký hành chính (`TM.`, `KT.`, `TL.`) — chống lẫn `T/M` Đảng | NĐ 30 | `WARNING` | Có | **Có** | **Có** |
| `ND30-RECIP-01` | Mục `Nơi nhận:` & `Lưu: VT` | NĐ 30 | `REVIEW_REQUIRED` | Không | **Có** | **Có** |
| `HD05-HDR-01` | Tiêu đề `ĐẢNG CỘNG SẢN VIỆT NAM` (chống lẫn Quốc hiệu & căn cứ cũ) | 05-HD | `ERROR` | Có | **Có** | **Có** |
| `HD05-NUM-01` | Số ký hiệu văn bản Đảng `Số ...-LOẠI/CƠ QUAN` (không dấu hai chấm) | 05-HD | `WARNING` | Có | **Có** | **Có** |
| `HD05-SIGN-01` | Quyền hạn ký văn bản Đảng (`T/M`, `K/T`, `T/L`) — chống lẫn `TM.` | 05-HD | `WARNING` | Có | **Có** | **Có** |
| `HD05-RECIP-01` | Mục `Nơi nhận:` & `Lưu Văn phòng ...` (chống lẫn `Lưu: VT`) | 05-HD | `REVIEW_REQUIRED` | Không | **Có** | **Có** |
| `QD399-SCOPE-01` | Thể loại văn bản của Đảng (22 thể loại) | 399-QĐ | `INFO` | Không | **Có** | **Có** |
| `COMMON-DATE-01` | Ngày `01–09` và tháng `01–02` bắt buộc có số 0 đứng trước | Chung | `WARNING` | Có | **Có** | **Có** |
| `COMMON-PAGE-NUM` | Đánh số trang từ trang 2, ẩn số trang 1 (`w:titlePg`) | Chung | `INFO` | Có | Metadata | **Có** (`w:titlePg`) |
| `COMMON-END-MARK` | Dấu kết thúc nội dung `./.` | Chung | `SUGGESTION` | Có | **Có** | **Có** |
| `SEC-DIGSIG-01` | Phát hiện và bảo vệ tài liệu đã ký số (`_xmlsignatures/`) | Chung | `ERROR` | **Cấm sửa** | Metadata | **Có** (`_xmlsignatures/`) |

## 3. Nguyên tắc an toàn pháp lý
1. Rule Engine chạy **100% cục bộ, tất định (deterministic)**, không phụ thuộc AI/LLM.
2. Không bao giờ tự ý sửa tệp có chữ ký số (`SEC-DIGSIG-01`) hoặc tự ý cấp số văn bản chính thức.
3. Mọi đề xuất sửa đều kèm `ruleId`, `severity`, `currentVal`, `suggestedVal` và `legalBasis` để cán bộ văn thư đối chiếu trước khi áp dụng.

# FINAL LEGAL COMPLIANCE REPORT & PHIẾU NGHIỆM THU VĂN THƯ — VBTM PRO `4.0.0-rc.6`

- **Hệ quy tắc áp dụng**: 18 quy tắc xác định trong [`data/legal-rules-v4.json`](file:///C:/Users/User/.gemini/antigravity/scratch/software-hub/data/legal-rules-v4.json) (`05-HD/VPTW`, `399-QĐ/TW`, `NĐ 30/2020/NĐ-CP`) + bộ kiểm toán đa section & kế thừa style [`VBTMProDocxAuditor.cs`](file:///C:/Users/User/.gemini/antigravity/scratch/software-hub/desktop-src/VBTM-Pro/VBTMProDocxAuditor.cs).
- **Tính lũy đẳng chuẩn hóa (Idempotency)**: Đã xác minh chuẩn hóa lặp 3 lần liên tiếp (`pass1 → pass2 → pass3`) cho kết quả bất biến (`diff=+0/-0`, `02`: `82→82→82`, `04`: `60→60→60`).
- **Trạng thái GATE D**: **`NOT RUN`** (đạt kiểm thử kỹ thuật XML, chờ cán bộ văn thư đối chiếu 4 tệp `BEFORE/AFTER` trong `UAT_SAMPLE_DATA/normalized_preview/` trên Microsoft Word và ký xác nhận).

## Phân biệt rạch ròi 3 nhóm thành phần khi chuẩn hóa văn bản
1. **Tự động sửa an toàn 100% (`autoFixable = true`)**: Khổ giấy A4 (`w:pgSz`), lề 30–15–20–20mm (`w:pgMar`), phông `Times New Roman`, ẩn số trang 1 (`w:titlePg`), chuẩn ngày `01–09` / tháng `01–02` (`COMMON-DATE-01`), bỏ dấu `:` sau `Số` văn bản Đảng (`HD05-NUM-01`), chuẩn ký hiệu `T/M` ↔ `TM.` đúng hệ văn bản (`HD05-SIGN-01` / `ND30-SIGN-01`).
2. **Thành phần thể thức cố định có thể đề xuất chèn theo mẫu (chỉ chèn khi người dùng xác nhận)**: `ĐẢNG CỘNG SẢN VIỆT NAM`, `CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM`, `Độc lập - Tự do - Hạnh phúc`, khung dòng `Nơi nhận:`.
3. **Thông tin nghiệp vụ bắt buộc người dùng cung cấp (CẤM tự bịa)**: Tên cơ quan ban hành, số hiệu văn bản chính thức, địa danh, ngày ban hành khi bị thiếu, trích yếu nội dung, chức vụ & họ tên người ký, danh sách nơi nhận cụ thể.

## Phiếu nghiệm thu nghiệp vụ dành cho Cán bộ Văn thư / Lưu trữ
| Hạng mục kiểm thử thực trên Microsoft Word | Kết quả mong đợi | Đạt / Không đạt | Ghi chú cán bộ văn thư |
| :--- | :--- | :---: | :--- |
| 1. Văn bản Đảng (`05-HD/VPTW`) | Tiêu đề `ĐẢNG CỘNG SẢN VIỆT NAM`, `Số ...-BC/ĐU` (không `:`), `T/M`, `Lưu Văn phòng ...` | [ ] | |
| 2. Văn bản Hành chính (`NĐ 30/2020`) | Quốc hiệu + Tiêu ngữ, `Số: .../UBND-VP`, `TM.`, `Lưu: VT` | [ ] | |
| 3. Khổ giấy A4 & Lề (30–35 / 15–20 / 20–25mm) | Đúng khi mở & in thực trên Microsoft Word | [ ] | |
| 4. Phông `Times New Roman` 13–14pt + ẩn số trang 1 (`w:titlePg`) | Không lỗi dấu tiếng Việt Unicode, đánh số từ trang 2 | [ ] | |
| 5. Văn bản đa section / có bảng biểu / trang ngang / chữ ký số | Không vỡ bố cục; tệp ký số bị chặn tự động sửa (`SEC-DIGSIG-01`) | [ ] | |

- **Người nghiệm thu nghiệp vụ**: `_______________________` | **Ngày**: `____/____/2026` | **Chữ ký**: `______________`

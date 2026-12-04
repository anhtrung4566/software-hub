# OFFICE 46 ACTIONS UAT MATRIX — VBTM PRO `4.0.0-rc.5`

- **Trạng thái Live Office Host UAT**: **`NOT RUN`** (`VBTM.Backend` đang chạy sẵn tại `http://127.0.0.1:8443/api/v1/health`, unit/manifest/HTTP `10/10 PASS`; chờ chủ sở hữu sideload vào cửa sổ Office thật để kiểm tra 46 actions).
- **Quy trình Sideload chính thức của Microsoft để chủ sở hữu nghiệm thu**:
  1. Giải nén `downloads/VBTM-Pro-Office-Addins-4.0.0-rc.5.zip`.
  2. Máy chủ `VBTM.Backend` đã được bật sẵn tại `http://127.0.0.1:8443/api/v1/health`.
  3. Chia sẻ thư mục chứa `manifest.xml` qua **Network Share** (Trusted Add-in Catalog trên Word/Excel/PowerPoint: *File → Options → Trust Center → Trust Center Settings → Trusted Add-in Catalogs*) hoặc nạp qua *Outlook → Get Add-ins → My add-ins → Add from file*.
  4. Kiểm tra lần lượt 46 actions dưới đây và điền cột Kết quả thực tế:

## 1. Microsoft Word Add-in — 19 Actions (`VBTM.WordAddin/manifest.xml`)
| STT | Action ID | Tên chức năng | Requirement Set | Live Host UAT |
| :-: | :--- | :--- | :---: | :---: |
| 1 | `draft` | Soạn văn bản bằng AI | WordApi 1.1+ | `NOT RUN` |
| 2 | `spell` | Sửa chính tả | WordApi 1.1+ | `NOT RUN` |
| 3 | `grammar` | Kiểm tra ngữ pháp | WordApi 1.1+ | `NOT RUN` |
| 4 | `format_hd05` | Chuẩn hóa văn bản Đảng (05-HD/VPTW) | WordApi 1.3+ | `NOT RUN` |
| 5 | `format_nd30` | Chuẩn hóa hành chính (NĐ 30/2020) | WordApi 1.3+ | `NOT RUN` |
| 6 | `style` | Nâng cấp văn phong công vụ | WordApi 1.1+ | `NOT RUN` |
| 7 | `summary` | Tóm tắt văn bản | WordApi 1.1+ | `NOT RUN` |
| 8 | `rewrite` | Viết lại đoạn được chọn | WordApi 1.1+ | `NOT RUN` |
| 9 | `legal` | Kiểm tra căn cứ pháp lý | WordApi 1.1+ | `NOT RUN` |
| 10 | `numbers` | Kiểm tra số liệu | WordApi 1.1+ | `NOT RUN` |
| 11–19 | `congvan`, `baocao`, `kehoach`, `totrinh`, `quyetdinh`, `thongbao`, `bienban`, `phatbieu`, `template` | 9 nhóm soạn thảo chuyên sâu | WordApi 1.1+ | `NOT RUN` |

## 2. Microsoft Excel Add-in — 11 Actions (`VBTM.ExcelAddin/manifest.xml`)
- `analyze`, `summary_num`, `formula`, `fix_formula`, `anomaly`, `admin_comment`, `report`, `stats_table`, `chart_advice`, `multisheet`, `task_table` (`ExcelApi 1.1+`): **`NOT RUN`** (an toàn: chỉ đọc range chọn và ghi vùng mới khi xác nhận, không tự ghi đè dữ liệu gốc).

## 3. Microsoft PowerPoint Add-in — 8 Actions (`VBTM.PowerPointAddin/manifest.xml`)
- `from_word`, `from_excel`, `conference`, `year_end`, `summarize_long`, `speaker_notes`, `refine_slide`, `layout_guide` (`PowerPointApi 1.1+`): **`NOT RUN`**.

## 4. Microsoft Outlook Add-in — 8 Actions (`VBTM.OutlookAddin/manifest.xml`)
- `compose`, `rewrite`, `spell`, `summary`, `thread`, `tasks`, `invite`, `to_congvan` (`Mailbox 1.5+`): **`NOT RUN`** (an toàn: chỉ tạo bản nháp/tóm tắt, **không bao giờ** tự gửi, tự chuyển tiếp hoặc tự xóa email).

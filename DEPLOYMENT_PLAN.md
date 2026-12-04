# CONTROLLED DEPLOYMENT PLAN — VBTM PRO `4.0.0 Stable`

> **TRẠNG THÁI**: **CHỈ CHUẨN BỊ QUY TRÌNH — CHƯA THỰC THI.** Chỉ bắt đầu Bước 1 sau khi Chủ sở hữu ký `OWNER_APPROVAL_FORM.md` và quyết định `GO`.

1. **Backup production `3.6.0`**: Sao lưu toàn bộ nhánh `main`, thư mục `downloads/VBTM-Setup-3.6.0.*`, `downloads/VietNamOCR-*`, và trang GitHub Pages hiện hành vào thư mục lưu trữ chỉ đọc.
2. **Ghi nhận commit production**: Lưu lại SHA commit cuối của `main` trước khi chạm vào repo (làm mốc rollback).
3. **Kiểm tra release branch**: Cài `git.exe`, clone repo sạch vào thư mục riêng, tạo nhánh `release/vbtm-pro-4.0.0`, đưa thay đổi đã xác minh sang nhánh mới (loại bỏ 3 bản sao cũ RC.1 mang tên `VBTM-Pro-Setup-4.0.0.*`).
4. **Kiểm tra diff cuối**: Chạy `git status` & `git diff main...release/vbtm-pro-4.0.0` xác nhận không sửa `3.6.0` và `VietNamOCR Pro`.
5. **Xác nhận Quality Gates A–M**: Toàn bộ Gate bắt buộc phải ở trạng thái `PASS` (hoặc có biên bản thu hẹp phạm vi cho module tùy chọn).
6. **Xác nhận UAT (`UAT-01..30`)**: Đủ chữ ký nghiệm thu chủ sở hữu và cán bộ văn thư.
7. **Build bản `4.0.0 Stable` sạch**: Biên dịch mới hoàn toàn với `AssemblyVersion("4.0.0.0")`, `AssemblyInformationalVersion("4.0.0")` (KHÔNG đổi tên file RC).
8. **Kiểm thử lại artifact Stable**: Chạy lại toàn bộ 12 bộ tự động trên artifact Stable + ký số Authenticode (nếu có chứng thư) rồi tính lại `SHA256SUMS.txt`.
9. **Tạo Pull Request**: Mở PR từ `release/vbtm-pro-4.0.0` → `main` đính kèm `FINAL_TEST_REPORT.md` và `SHA256SUMS.txt`.
10. **Chờ chủ sở hữu phê duyệt PR**.
11. **Merge có kiểm soát** (không force push).
12. **Tạo tag `v4.0.0`** trên commit merge chính thức.
13. **Tạo GitHub Release `v4.0.0`** (giữ nguyên toàn bộ Release `v3.6.0` trước đó).
14. **Đính kèm đầy đủ artifacts + `SHA256SUMS.txt` + `release-manifest.json`**.
15. **Cập nhật GitHub Pages production**.
16. **Kiểm tra website production** (`HTTP 200`, `0` lỗi Console, không vỡ giao diện).
17. **Kiểm tra tải xuống thực tế** từng link trên `products/vbtm-pro.html`.
18. **Kiểm tra checksum sau tải** khớp 100% `SHA256SUMS.txt`.
19. **Kiểm tra hồi quy `VietNamOCR Pro`** trên website production.
20. **Ghi Deployment Log** lưu thời điểm, người thực hiện, commit SHA và kết quả hậu kiểm.

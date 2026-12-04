# ROLLBACK PLAN — VBTM PRO `4.0.0` → `3.6.0`

## 1. Tiêu chí kích hoạt Rollback khẩn cấp
Kích hoạt ngay nếu sau triển khai phát hiện bất kỳ sự cố nào:
- Website lỗi không tải được hoặc link tải hỏng.
- Bộ cài `.exe` lỗi không cài đặt được hoặc làm hỏng Word Add-in hiện có.
- Office Add-in gây lỗi nghiêm trọng hoặc mất/hỏng dữ liệu người dùng.
- Phát hiện rò rỉ dữ liệu ra Cloud trái phép trong `LOCAL_ONLY` / `Offline Lockdown`.
- Sai lệch nghiêm trọng thể thức pháp lý `05-HD/VPTW` hoặc `NĐ 30/2020`.
- Hồi quy ảnh hưởng tới `VietNamOCR Pro`.

## 2. Mốc khôi phục (Baseline Production `3.6.0`)
- `downloads/VBTM-Setup-3.6.0.exe` (`SHA-256: f9b2fd8305dc01415883a31daac66b545aec9402fd4b6dc18e5148c3c6207054`)
- `downloads/VBTM-Setup-3.6.0.zip` (`SHA-256: 92d9d8275b51a5e476191a7db6e3f2ddc2d22c23c9620e813ad8634b5ca0741b`)
- `downloads/VietNamOCR-Setup-3.5.0-x64.exe` (`SHA-256: 918a136c9ebed1d044009a7f9642ed27a9372f67cce7ecb4360978d74af8b61b`)

## 3. Quy trình Rollback an toàn (CẤM force push, CẤM xóa lịch sử)
1. Tạo commit đảo ngược trên `main` bằng `git revert -m 1 <merge-commit-sha>` và push lên `main` để GitHub Pages tự khôi phục giao diện `3.6.0`.
2. Trên GitHub Releases, đánh dấu bản `v4.0.0` là **Pre-release / Deprecated** kèm thông báo tạm dừng; giữ nguyên release `v3.6.0` là **Latest**.
3. Khôi phục liên kết tải xuống trỏ về `downloads/VBTM-Setup-3.6.0.zip` và đối chiếu lại `SHA-256`.
4. **Dữ liệu người dùng**: KHÔNG tự động hạ cấp ngược định dạng dữ liệu `4.0` về `3.6.0` nếu chưa xác minh tương thích; khôi phục từ bản sao lưu `vbtm_backup_before_4_0` hoặc tệp Backup JSON đã xuất trước nâng cấp.

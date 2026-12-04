# PRODUCTION 3.6.0 INTEGRITY REPORT (FORENSIC AUDIT)

- **Ngày kiểm toán**: `2026-12-04`
- **Mức ưu tiên**: `P0 — Production Integrity`

## 1. Kết luận pháp y
1. **Bản Production `VBTM-Setup-3.6.0.exe` & `VBTM-Setup-3.6.0.zip` KHÔNG bị ghi đè bởi RC.2 / RC.3**:
   - `downloads/VBTM-Setup-3.6.0.exe`: `595,968 B` | `FileVersion=3.6.0.0` | `ProductVersion=3.6.0.0` | `ProductName=VBTM Pro 3.6.0` | SHA-256: `f9b2fd8305dc01415883a31daac66b545aec9402fd4b6dc18e5148c3c6207054`.
   - `downloads/VBTM-Setup-3.6.0.zip`: `188,052 B` | SHA-256: `92d9d8275b51a5e476191a7db6e3f2ddc2d22c23c9620e813ad8634b5ca0741b`.
2. **Nguyên nhân chính xác của việc trùng SHA-256 với `VBTM-Pro-Setup-4.0.0.exe` ở RC.1**:
   - Vào thời điểm `2026-12-04 08:21:50` (giai đoạn RC.1), tệp `downloads/VBTM-Pro-Setup-4.0.0.exe` (`595,968 B`, `FileVersion=3.6.0.0`, `ProductName=VBTM Pro 3.6.0`) đã được tạo bằng cách **sao chép trực tiếp từ `VBTM-Setup-3.6.0.exe`** thay vì biên dịch mã nguồn mới (tương tự cho `VBTM-Pro-Setup-4.0.0.zip` và `VBTM-Pro-Portable-4.0.0.zip`).
   - Từ `RC.2` trở đi (`4.0.0.2`, `613,888 B`, SHA-256 `7bbd75da...`) và `RC.3` (`4.0.0.3`, `625,664 B`, SHA-256 `18a3c7e7...`), mọi bản Release Candidate đều được biên dịch thực từ mã nguồn C# với `FileVersion` và `ProductVersion` riêng biệt, giữ nguyên tuyệt đối `3.6.0`.
   - **Cảnh báo tồn đọng**: 3 tệp bản sao cũ thời RC.1 mang tên `VBTM-Pro-Setup-4.0.0.exe`, `VBTM-Pro-Setup-4.0.0.zip`, `VBTM-Pro-Portable-4.0.0.zip` vẫn còn trên đĩa (giữ nguyên làm bằng chứng theo quy định không tự xóa); **TUYỆT ĐỐI KHÔNG** sử dụng 3 tệp này để phát hành `4.0.0 Stable`.
3. **Bảo toàn VietNamOCR Pro**:
   - `downloads/VietNamOCR-Setup-3.5.0-x64.exe` (`65,536 B`, sửa lần cuối `2026-11-19 14:14:49`, SHA-256 `918a136c9ebed1d044009a7f9642ed27a9372f67cce7ecb4360978d74af8b61b`) và `.zip` (`23,274 B`, SHA-256 `c89e12593b050b556f6a77a4998b98121d437ba8d18b94053c5c2fdb246701ab`) còn nguyên vẹn 100%.

## 2. Bảng đối chiếu toàn bộ nhị phân trong `downloads/`

| Tệp | Dung lượng | FileVersion | ProductVersion | SHA-256 (16 ký tự đầu) | Trạng thái |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `VBTM-Setup-3.6.0.exe` | `595,968 B` | `3.6.0.0` | `3.6.0.0` | `f9b2fd8305dc0141` | Production 3.6.0 nguyên vẹn |
| `VBTM-Pro-Setup-4.0.0.exe` | `595,968 B` | `3.6.0.0` | `3.6.0.0` | `f9b2fd8305dc0141` | Bản sao RC.1 cũ (KHÔNG phải 4.0.0 Stable) |
| `VBTM-Pro-Setup-4.0.0-rc.2.exe` | `613,888 B` | `4.0.0.2` | `4.0.0-rc.2` | `7bbd75dabc590770` | Build RC.2 thực |
| `VBTM-Pro-Setup-4.0.0-rc.3.exe` | `625,664 B` | `4.0.0.3` | `4.0.0-rc.3` | `18a3c7e74da13aac` | Build RC.3 thực |
| `VietNamOCR-Setup-3.5.0-x64.exe` | `65,536 B` | `3.2.0.0` | `3.2.0.0` | `918a136c9ebed1d0` | Nguyên vẹn từ `2026-11-19` |

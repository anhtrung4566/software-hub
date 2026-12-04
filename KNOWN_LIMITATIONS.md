# KNOWN LIMITATIONS — VBTM PRO `4.0.0-rc.2`

1. **Chưa ký số Authenticode (`UNSIGNED`)**: Tệp `VBTM-Pro-Setup-4.0.0-rc.2.exe` chưa có chứng thư Code Signing nên Windows SmartScreen có thể hiện cảnh báo khi tải từ Internet. Người dùng cần đối chiếu `SHA256SUMS.txt`.
2. **Chưa có công cụ `git` & `.NET SDK` trên máy build hiện tại**: Build Desktop dùng `csc.exe` (.NET Framework 4.x) hoạt động ổn định, nhưng chưa tạo được commit/branch cục bộ bằng `git` và chưa biên dịch dự án `.NET 8` SDK.
3. **Chưa kiểm thử trên Clean Windows VM**: Các bài test hiện chạy trên máy phát triển thực; chưa chạy kiểm thử cài đặt/gỡ cài đặt trên VM Windows sạch hoàn toàn.
4. **Office Add-ins Live Host (Excel / PowerPoint / Outlook)**: Đã xác minh XML Manifest, AICore, Prompts, 3 Compatibility Tiers và live HTTP `VBTM.Backend`, nhưng chưa thực hiện sideload trực tiếp vào cửa sổ Excel/PowerPoint/Outlook đang mở.
5. **Chưa tích hợp Whisper Offline (Audio-to-Minutes)**: Tính năng chuyển ghi âm cuộc họp thành biên bản tự động cục bộ chưa được nhúng binary `whisper.cpp`/model (do dung lượng > 500MB); sẽ tách thành gói mở rộng tùy chọn nếu người dùng yêu cầu.
6. **Thư mục `templates/` (.docx mẫu sẵn)**: Chưa có bộ 22 tệp `.docx` mẫu vật lý riêng trong `templates/`; hiện tạo văn bản mẫu động trực tiếp qua `VbtmDocxEngine` (JS) và `VBTMProKnowledgeAndTemplates.cs` (C#).

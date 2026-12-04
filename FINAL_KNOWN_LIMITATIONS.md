# FINAL KNOWN LIMITATIONS — VBTM PRO `4.0.0-rc.4`

1. **Chữ ký số Authenticode (`UNSIGNED`)**: `VBTM-Pro-Setup-4.0.0-rc.4.exe` chưa được ký số Authenticode. `SHA-256` chỉ xác thực toàn vẹn tệp, không thay thế chứng thư nhà phát hành.
2. **Bản sao RC.1 cũ còn trong `downloads/`**: 3 tệp `VBTM-Pro-Setup-4.0.0.exe`, `VBTM-Pro-Setup-4.0.0.zip`, `VBTM-Pro-Portable-4.0.0.zip` thực chất là bản sao `3.6.0.0` thời RC.1 (được giữ lại làm bằng chứng pháp y theo `PRODUCTION_INTEGRITY_REPORT.md`); tuyệt đối không dùng để phát hành `4.0.0 Stable`.
3. **Office Add-ins (`office.js`)**: Theo quy định Microsoft, `office.js` phải tải từ CDN Microsoft — không hỗ trợ air-gapped thuần túy cho 4 Add-ins (xem `OFFLINE_CAPABILITY_MATRIX.md`). Live Host UAT (46 actions) đang ở trạng thái `NOT RUN`.
4. **Clean Windows VM & Migration 3.6.0 → 4.0.0 thực tế**: Chưa có VM sạch để kiểm thử cài mới/nâng cấp/gỡ cài đặt end-to-end (`GATE K: NOT RUN`).
5. **VBTM Meeting Audio Transcription (`GATE H: BLOCKED`)**: Đóng gói dưới dạng module tùy chọn (`VBTM-Pro-Meeting-Engine-4.0.0-rc.4.zip`); chưa chạy phiên âm thực do chưa có tệp model Whisper và audio mẫu.
6. **Git cục bộ**: Máy hiện không cài `git.exe` (`BLOCKED`); đã dùng `WORKSPACE_SNAPSHOT_RC3.sha256` và `SHA256SUMS.txt` để đảm bảo toàn vẹn mã nguồn/artifact.
7. **Xác minh mắt thường `RT-011` (`UAT-30`)**: Đã gắn `#vbtmV4WorkspaceRoot` vào bên trong `<main>` với `position: relative; z-index: 10`; cần chủ sở hữu mở `http://127.0.0.1:8080/products/vbtm-pro.html` kiểm tra trực quan một lần trước khi duyệt `GO`.

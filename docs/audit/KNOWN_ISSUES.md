# KNOWN ISSUES — VBTM PRO (BASELINE 3.6.0 → 4.0.0)

1. **`KI-01` (Git CLI không có sẵn trên máy build)**: Không thể tạo local git branch `feature/vbtm-pro-4.0` bằng `git` CLI; cần chủ sở hữu xác nhận trước khi đồng bộ lên GitHub.
2. **`KI-02` (Binary chưa ký mã Authenticode)**: Bộ cài `.exe` biên dịch bằng `csc.exe` chưa có chứng thư số thương mại (Unsigned binary) — Windows SmartScreen có thể hiển thị cảnh báo lần đầu; đã cung cấp tệp `SHA256SUMS.txt` để đối chiếu toàn vẹn.
3. **`KI-03` (Office Add-ins Excel/PowerPoint/Outlook chưa test trên Office Host thật)**: Mới kiểm định cú pháp Manifest XML và giao diện Task Pane; cần chạy kiểm thử nghiệm thu trên máy cài Microsoft Office thật.
4. **`KI-04` (Web tĩnh sử dụng CDN cho thư viện nặng)**: Khi chạy `index.html` từ GitHub Pages, `pdf.js`, `tesseract.js`, `jszip`, `mammoth.js` được tải từ CDN; ở chế độ Offline Lockdown không có mạng, người dùng cần chạy bản Desktop EXE hoặc bản Portable kèm thư viện nội bộ.
5. **`KI-05` (Node.js không có trong PATH trên môi trường build hiện tại)**: Các bài test Node cho `server.js` được xác minh qua mã nguồn và PowerShell HTTP; cần chạy lại trên máy có Node.js LTS.
6. **`KI-06` (Từ điển 147.000 mục mở rộng)**: Được nạp động từ gói dữ liệu cục bộ nếu tồn tại trên máy; không nhúng 1.5 MB dữ liệu ngoài rõ giấy phép vào repository công khai.
7. **`KI-07` (Chức năng Whisper STT ngoại tuyến)**: Chưa nhúng binary `faster-whisper`/`whisper.cpp` vào bộ cài 600 KB; bản Web dùng Web Speech API (trạng thái `Experimental`).

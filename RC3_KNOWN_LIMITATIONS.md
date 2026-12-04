# RC.3 KNOWN LIMITATIONS — VBTM PRO `4.0.0-rc.3`

1. **Chưa ký số Authenticode (`UNSIGNED`)**: `VBTM-Pro-Setup-4.0.0-rc.3.exe` chưa có chứng thư Code Signing; `SHA-256` chỉ xác thực toàn vẹn tệp, không thay thế chữ ký nhà phát hành.
2. **4 thư viện CDN trong `products/vbtm-pro.html` (`RT-004`)**: `mammoth`, `pdf.js`, `pdf.worker`, `qrcode-generator` đang tải từ `cdnjs.cloudflare.com`; trong mạng cách ly air-gapped hoàn toàn không Internet cần đóng gói bản self-hosted cục bộ.
3. **Bản vá hiển thị `RT-011` (`z-index: 2`)**: Đã sửa mã nguồn trong `js/vbtm-v4-workspace.js`, nhưng lượt chụp ảnh trình duyệt thứ 2 bị giới hạn HUD công cụ → cần chủ sở hữu mở `products/vbtm-pro.html` xác nhận bằng mắt thường.
4. **Clean Windows VM & Live Office Sideload**: Chưa chạy kiểm thử cài đặt trên máy ảo Windows sạch và chưa sideload tương tác 4 Office Add-ins vào cửa sổ Word/Excel/PowerPoint/Outlook sống.
5. **VBTM Meeting Audio Transcription**: Đã có module tùy chọn + Model Manager + xuất SRT/DOCX biên bản, nhưng chưa kiểm thử phiên âm giọng nói thực vì máy chưa tải tệp model Whisper và file ghi âm mẫu hợp pháp.
6. **PDF phức tạp (Encrypted / XRef Stream)**: `tools/vbtm_pdf_tools.py` chạy thuần Python stdlib không cần cài thư viện ngoài, hỗ trợ tạo PDF 1.4/watermark/số trang/inspect/text stream cơ bản; gộp/tách PDF mã hóa hoặc nén phức tạp cần cài thêm `pypdf` hoặc `pdf-lib`.
7. **Git cục bộ**: Máy hiện không cài `git.exe`, đã lập `docs/audit/WORKSPACE_SNAPSHOT_RC3.sha256` (137 tệp) làm mốc đối chiếu toàn vẹn mã nguồn thay thế và không tuyên bố đã tạo commit Git.

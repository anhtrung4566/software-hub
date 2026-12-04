# OFFLINE CAPABILITY MATRIX — VBTM PRO `4.0.0-rc.4`

| Nền tảng / Chế độ | Phân loại mức độ Offline | Yêu cầu kết nối Internet thực tế | Hỗ trợ mạng cách ly (Air-gapped)? |
| :--- | :--- | :--- | :---: |
| **A. Desktop Local (`VBTM-Pro-Setup-4.0.0-rc.4.exe`)** | **Offline hoàn toàn** | **Không** (chạy thuần .NET Framework 4.x cục bộ; Word Ribbon, soát chính tả, chuẩn hóa/kiểm toán/so sánh/mailmerge `.docx` không gọi mạng) | **Có** |
| **B. Portable Local (`VBTM-Pro-Portable-4.0.0-rc.4.zip`)** | **Offline hoàn toàn** (khi có sẵn Python 3.11) | **Không** (Knowledge Hybrid SQLite FTS5+Vector, PDF Offline Tools & Desktop CLI chạy 100% cục bộ) | **Có** (cần Python 3.11 đã cài trước) |
| **C. Web chạy từ Local Server (`node server.js` / `127.0.0.1`)** | **Offline hoàn toàn sau khi đóng gói `assets/vendor/`** | **Không** — 4 thư viện (`mammoth 1.6.0`, `pdf.js 3.11.174`, `pdf.worker 3.11.174`, `qrcode 1.4.4`) nạp trực tiếp từ `../assets/vendor/`, **0 request CDN ngoài**, `LOCAL_ONLY` mặc định | **Có** |
| **D. Web chạy từ GitHub Pages (`anhtrung4566.github.io`)** | **Cần Internet để mở trang ban đầu** | Cần kết nối HTTPS tới GitHub Pages để tải HTML/JS/vendor; sau khi tải xong, mọi tính năng xử lý chạy cục bộ trong trình duyệt (không gửi tài liệu ra Cloud trong `LOCAL_ONLY`) | **Không** (bản chất website công khai) |
| **E–H. Microsoft Office Add-ins (Word / Excel / PowerPoint / Outlook)** | **Cần Internet để khởi tạo `office.js` từ CDN Microsoft** | Theo yêu cầu chính thức của Microsoft (`appsforoffice.microsoft.com/lib/1/hosted/office.js`), không được phép tự chỉnh sửa/đóng gói lại `office.js` ngoài CDN Microsoft. AI xử lý qua `VBTM.Backend` + Ollama Local chạy cục bộ, nhưng Office Host vẫn cần tải runtime `office.js`. | **Không hỗ trợ Air-gapped thuần túy** |
| **AI Local (Ollama) & Meeting Offline (Whisper)** | **Offline sau khi đã cài đặt & tải model** | Cần cài đặt `Ollama` / `whisper.cpp` và tải/chép model ngoại tuyến một lần trước khi ngắt mạng | **Có** (sau khi chép sẵn model) |

> **Cam kết trung thực**: Không đánh đồng "AI Local" với "toàn bộ hệ sinh thái chạy air-gapped". Đối với dữ liệu thuộc phạm vi bí mật nhà nước, chỉ sử dụng trên hạ tầng đã được cơ quan có thẩm quyền thẩm định an toàn thông tin.

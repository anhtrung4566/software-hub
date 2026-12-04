# SECURITY AUDIT — VBTM PRO 3.6.0 → 4.0.0

## 1. Kết quả Quét Secret (Secret Scanning)
- **Phạm vi**: Toàn bộ `*.js`, `*.cs`, `*.html`, `*.json`, `*.ps1` (loại trừ `downloads/`).
- **Kết quả**: **0 API Key thật, 0 Token thật, 0 Mật khẩu cứng** bị lộ trong repository.
- Các chuỗi khớp regex trong `VBTMSetupAndApp.cs:395`, `verify_office_addins.js:92-93`, `verify_v30.js:42,48` đã xác minh là chuỗi giả lập phục vụ unit test kiểm tra bộ lọc che giấu key (`[REDACTED]`).

## 2. Lỗ hổng & Rủi ro Bảo mật Phát hiện tại Baseline 3.6.0

| Mã | Mức độ | Vị trí | Mô tả lỗ hổng | Khắc phục trong 4.0.0 |
|---|---|---|---|---|
| `SEC-01` | **HIGH** | `server.js:66,225`, `office-addins/VBTM.Backend/server.js:43,86` | `Access-Control-Allow-Origin: *` và lắng nghe trên mọi giao diện mạng (`0.0.0.0`) thay vì `127.0.0.1`, cho phép website lạ gửi request tới Local API (`POST /api/products`, `/api/ai/gemini`). | Bind mặc định `127.0.0.1`, áp dụng CORS allowlist (`localhost`/`127.0.0.1`), kiểm tra `Origin` header, yêu cầu header `X-VBTM-Client` chống CSRF, giới hạn body size. |
| `SEC-02` | **HIGH** | `js/vbtm-app.js:1084`, `js/ocr-app.js:1744`, `desktop-src/VietNamOCR-Pro/VietNamOCRSetupAndApp.cs:1098` | Gọi dịch vụ Cloud OCR công cộng (`api.ocr.space`) với key demo `'helloworld'` mà chưa qua cổng xác nhận `LOCAL_ONLY` / `Offline Lockdown`. | Chặn hoàn toàn `api.ocr.space` ở chế độ mặc định `LOCAL_ONLY` & `Offline Lockdown`; chỉ cho phép khi người dùng chuyển sang `HYBRID`/`CLOUD` và xác nhận rõ ràng. |
| `SEC-03` | **MEDIUM** | `office-addins/VBTM.AICore/vbtm-ai-core.js:15,37` | Mặc định cấu hình Cloud Gemini và lưu BYOK API key vào `localStorage`. | Bổ sung chế độ `LOCAL_ONLY` mặc định, khuyến nghị `sessionStorage` hoặc Desktop DPAPI, hiển thị cảnh báo rõ ràng khi bật Cloud. |
| `SEC-04` | **MEDIUM** | `admin.html` | Xác thực phía client trên trang tĩnh GitHub Pages không phải là xác thực quản trị an toàn. | Ghi rõ cảnh báo trên giao diện và tài liệu: `admin.html` chỉ là công cụ chỉnh JSON cục bộ, không phải cổng xác thực server. |
| `SEC-05` | **LOW** | Xử lý tệp nhập `.docx` / `.zip` | Cần kiểm tra kích thước tệp, phần mở rộng và chặn path traversal / XXE khi đọc XML. | Dùng `XmlReaderSettings { DtdProcessing = Prohibit, XmlResolver = null }` trong C# và giới hạn kích thước/độ sâu file nhập. |

# SECURITY REQUIREMENTS — VBTM PRO 4.0

1. **Offline-First & Zero Silent Fallback**: Mặc định `LOCAL_ONLY`; không bao giờ âm thầm chuyển sang Cloud AI hoặc Cloud OCR khi đang Offline Lockdown hoặc tài liệu ở mức `sensitive` / `restricted` / `state_secret_review`.
2. **Loopback & DNS Rebinding Guard**: Mọi dịch vụ HTTP cục bộ (`server.js`, `office-addins/VBTM.Backend/server.js`) chỉ bind `127.0.0.1`, chỉ chấp nhận `Host` loopback (`127.0.0.1`, `localhost`, `[::1]`) và `Origin` trong `ALLOWED_ORIGINS` (từ chối bằng `HTTP 403`).
3. **Zero Hardcoded Secrets**: Không lưu khóa API thật trong mã nguồn, manifest hay tệp Backup JSON.
4. **XML/DOCX Safety**: Mọi trình phân tích XML/DOCX (C# và Python) bắt buộc `DtdProcessing.Prohibit`, `XmlResolver = null` (chống XXE) và giới hạn Zip Bomb (`<= 500` entries, `<= 50 MB` giải nén).
5. **Prompt Injection Isolation**: Mọi nội dung tài liệu gửi tới AI phải bọc trong khung `<DOCUMENT_DATA>` tách biệt khỏi chỉ thị hệ thống.
6. **Digital Signature Protection (`SEC-DIGSIG-01`)**: Phát hiện `_xmlsignatures/` trong `.docx` và chặn tự động chỉnh sửa để không phá hỏng hiệu lực chữ ký số (Điều 13 NĐ 30/2020/NĐ-CP).
7. **Integrity Verification**: Mọi gói phát hành kèm `SHA256SUMS.txt` và `release-manifest.json`; bản Backup/Restore xác thực `SHA-256` trước khi ghi đè dữ liệu.

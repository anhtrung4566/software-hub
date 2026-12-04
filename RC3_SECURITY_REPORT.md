# RC.3 SECURITY REPORT — VBTM PRO `4.0.0-rc.3`

- **Ngày kiểm định**: `2026-12-04`
- **Tổng hợp kiểm toán bảo mật thực chiến (Offline Security Red Team)**:

| Hạng mục tấn công / Rò rỉ | Trạng thái | Bằng chứng |
| :--- | :---: | :--- |
| Cloud OCR (`api.ocr.space`) rò rỉ trong `js/vbtm-app.js` & `js/ocr-app.js` | **PASS (ĐÃ CHẶN)** | `RT-SEC-P0` xác minh cả 2 đều qua `VbtmSecurity.canCallCloud()` |
| Cloud Gemini rò rỉ trong `js/vbtm-app.js` & `js/vbtm-ai-service.js` | **PASS (ĐÃ CHẶN)** | `RT-SEC-P0` trả `code: LOCAL_ONLY` khi chặn |
| DNS Rebinding (`Host: attacker.evil`) trên `server.js` & `VBTM.Backend` | **PASS (`HTTP 403`)** | Live HTTP test (`RT-SEC-HTTP`, `V4-NET-SEC-01/02`) |
| CORS Origin Bypass (`Origin: https://evil.org`) | **PASS (`HTTP 403`)** | Không còn wildcard `*` ở bất kỳ route nào |
| `VBTM_OFFLINE_LOCKDOWN=1` phía Server | **PASS (`HTTP 403`)** | Cưỡng chế trên cả 2 server Node.js |
| Path Traversal (`/..%2f..%2fetc/passwd`) | **PASS (`HTTP 403`)** | Live HTTP test |
| Malformed JSON (`{bad json`) | **PASS (`HTTP 400`)** | Live HTTP test |
| XXE / DTD & Zip Bomb trên `.docx` / `.xlsx` (C# & Python) | **PASS** | `DtdProcessing.Prohibit`, `XmlResolver=null`, giới hạn `2000` entries / `100 MB` |
| Bảo vệ tài liệu đã ký số (`_xmlsignatures/`) | **PASS** | `--normalize-docx` từ chối thực tế (`blocked: true`), không tạo file sửa |
| Backup Tampering & API Key Leakage | **PASS** | `V4-SEC-02`: loại key khỏi backup & từ chối file sai `SHA-256` |
| Prompt Injection từ tài liệu | **PASS** | Bọc `<DOCUMENT_DATA>` trong `VbtmSecurity` & `vbtm_knowledge_sqlite.py` |
| 4 CDN ngoài trong `products/vbtm-pro.html` | **OPEN RISK (P1)** | Ghi rõ giới hạn khi chạy mạng cách ly air-gapped không Internet |
| Chữ ký số nhị phân `.exe` | **UNSIGNED** | Không giả mạo chứng thư; đối chiếu `SHA256SUMS.txt` |

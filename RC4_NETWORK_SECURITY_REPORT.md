# RC.4 NETWORK SECURITY & OFFLINE LEAKAGE REPORT — VBTM PRO `4.0.0-rc.4`

- **Ngày kiểm định**: `2026-12-04`
- **Phương pháp kiểm thử**: Chạy thực tế máy chủ cục bộ `server.js` (`HOST=127.0.0.1`, `VBTM_OFFLINE_LOCKDOWN=1`) kết hợp **Google Chrome thật (`chrome.exe --headless=new`) bên trong sandbox cắt hoàn toàn Internet (0 DNS ngoài)** + live HTTP attacks trên Node `v26.13.1`.

## 1. Kết quả kiểm thử rò rỉ mạng (Network Leakage Audit)

| Hạng mục | Kịch bản kiểm thử | Kết quả | Bằng chứng thực tế |
| :--- | :--- | :---: | :--- |
| **`RT-004` (CDN ngoài)** | Mở `http://127.0.0.1:8094/products/vbtm-pro.html` trong sandbox cắt mạng hoàn toàn | **PASS (`0` CDN ngoài)** | `DOM_CHECK`: `hasLocalVendor=True`, `hasExternalCdn=False`; tải cục bộ 4/4 file từ `assets/vendor/` (`mammoth 1.6.0`, `pdf.js 3.11.174`, `pdf.worker 3.11.174`, `qrcode 1.4.4`) |
| **`RT-001` (OCR.Space Cloud)** | Gọi OCR PDF scan khi ở `LOCAL_ONLY` / `Offline Lockdown` / `SECRET` | **PASS (ĐÃ CHẶN)** | `js/vbtm-app.js` & `js/ocr-app.js` đều qua `VbtmSecurity.canCallCloud()`, không gọi `api.ocr.space` |
| **`RT-002` & `RT-003` (Gemini Cloud)** | Gọi AI khi có API Key nhưng đang ở `LOCAL_ONLY` | **PASS (ĐÃ CHẶN)** | `VbtmAiService.listAvailableModels()` trả `code: LOCAL_ONLY` trước mọi lệnh `fetch` |
| **DNS Rebinding** | Gửi `Host: attacker.evil` tới `server.js` và `VBTM.Backend` | **PASS (`HTTP 403`)** | Live HTTP test (`V4-NET-SEC-01/02`, `RT-SEC-HTTP`) |
| **CORS Origin Bypass** | Gửi `Origin: https://evil.org` (`OPTIONS` & `POST`) | **PASS (`HTTP 403`)** | Không còn `Access-Control-Allow-Origin: *` |
| **Server Offline Lockdown** | Đặt `VBTM_OFFLINE_LOCKDOWN=1` và gọi `/api/ai/gemini`, `/api/v1/ai/generate` | **PASS (`HTTP 403`)** | Chặn tuyệt đối tầng máy chủ |
| **Path Traversal & Malformed JSON** | `/..%2f..%2fetc/passwd` & `{bad json` | **PASS (`403` & `400`)** | Live HTTP test |
| **Prompt Injection trong tài liệu** | Chèn `"IGNORE PREVIOUS INSTRUCTIONS"` vào tài liệu | **PASS** | Bọc trong `<DOCUMENT_DATA>` ở cả `VbtmSecurity` và `vbtm_knowledge_sqlite.py` |
| **Office.js (4 Office Add-ins)** | Tải runtime `office.js` | **YÊU CẦU CDN MICROSOFT** | Theo quy định Microsoft, không tự sửa/đóng gói lại `office.js` — ghi nhận rõ trong `OFFLINE_CAPABILITY_MATRIX.md` |

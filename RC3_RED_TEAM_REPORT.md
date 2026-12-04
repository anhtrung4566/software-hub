# RC.3 RED TEAM AUDIT REPORT — VBTM PRO `4.0.0-rc.3`

- **Ngày kiểm toán**: `2026-12-04`
- **Báo cáo chi tiết từng lỗi phát hiện từ RC.2**: [`docs/audit/RC2_RED_TEAM_AUDIT.md`](file:///C:/Users/User/.gemini/antigravity/scratch/software-hub/docs/audit/RC2_RED_TEAM_AUDIT.md).

## 1. Tổng kết lỗi Red Team đã phát hiện & xử lý

| Mức độ | Tổng phát hiện | Đã sửa & kiểm chứng | Còn tồn tại / Giới hạn môi trường |
| :---: | :---: | :---: | :--- |
| **P0** | **3** (`RT-001`, `RT-002`, `RT-003`) | **3 / 3 FIXED & VERIFIED** | **0** |
| **P1** | **6** (`RT-004`, `RT-005`, `RT-006`, `RT-007`, `RT-008`, `RT-011`) | **5 / 6 FIXED** (`RT-005`, `RT-006`, `RT-007`, `RT-008`, `RT-011`) | **1** (`RT-004`: 4 CDN script trong `vbtm-pro.html` khi chạy mạng air-gapped; `RT-011` đã vá CSS `z-index:2`, cần chủ sở hữu mở mắt thường xác nhận vì HUD trình duyệt bị ngắt ở lượt chụp lại) |
| **P2** | **2** (`RT-009`, `RT-010`) | **2 / 2 FIXED** | Meeting audio thực tế phụ thuộc model Whisper người dùng nạp |

## 2. Những lỗi nghiêm trọng nhất Red Team đã bắt được & vá ngay trong RC.3
1. **`RT-001` [P0]**: `js/vbtm-app.js:1089` gọi `https://api.ocr.space/parse/image` không qua `VbtmSecurity.canCallCloud()` → **Đã khóa cứng**.
2. **`RT-002` [P0]**: `js/vbtm-app.js:1861` gọi `generativelanguage.googleapis.com` không qua `VbtmSecurity.canCallCloud()` và không bọc `<DOCUMENT_DATA>` → **Đã khóa cứng & bọc chống Prompt Injection**.
3. **`RT-003` [P0]**: `js/vbtm-ai-service.js:184, 369` không kiểm tra `VbtmSecurity.canCallCloud()` → **Đã khóa cứng** (`RT-SEC-P0` PASS).
4. **`RT-011` [P1 — Bắt được nhờ chạy trình duyệt thực 1366×768]**: `#vbtmV4WorkspaceRoot` bị lớp nền `.ambient-mesh` (`position: fixed; z-index: 0`) che khuất vì thiếu `position: relative; z-index: 2` → **Đã vá trong `js/vbtm-v4-workspace.js`**.
5. **Lỗi UTF-16 XML trong `--normalize-docx`**: `StringWriter` sinh `encoding="utf-16"` trong khi ghi byte UTF-8 → **Đã sửa bằng `MemoryStream` + `XmlWriterSettings(UTF8Encoding(false))`**, kiểm thử `--normalize-docx` tăng điểm `64 → 100` thành công.

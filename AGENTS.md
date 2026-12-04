# AGENTS.md — Quy ước Kỹ thuật & Vận hành Dự án VBTM Pro `4.0.0-rc.3`

1. **Zero-Trust & Trung thực tuyệt đối**: Không báo `PASS` nếu chưa chạy lệnh thật; mọi Gate chưa đủ môi trường (VM sạch, Office host live sideload, Code Signing, Whisper model, Git) bắt buộc ghi rõ `NOT RUN` hoặc `BLOCKED`.
2. **Ranh giới phát hành hiện tại (`4.0.0-rc.3`)**:
   - ĐƯỢC PHÉP: phát triển, kiểm toán, sửa lỗi, build, benchmark và đóng gói `4.0.0-rc.3` cục bộ.
   - CẤM: merge `main`, force push, chạy `push_to_github.ps1`, ghi đè `downloads/VBTM-Setup-3.6.0.exe`, công bố `4.0.0 Stable` khi chưa có phê duyệt chủ sở hữu.
3. **Quy tắc bảo mật bắt buộc**:
   - Mọi lời gọi Cloud (`api.ocr.space`, `generativelanguage.googleapis.com`) trong `js/vbtm-app.js`, `js/ocr-app.js`, `js/vbtm-ai-service.js` phải đi qua `VbtmSecurity.canCallCloud()`.
   - Mọi bộ đọc XML/DOCX/XLSX (C# & Python) phải bật `DtdProcessing.Prohibit`, `XmlResolver = null` và Zip Bomb Guard (`<= 2000` entries, `<= 100 MB`).
   - Mọi HTTP server cục bộ chỉ bind `127.0.0.1`, kiểm tra `Host` (chống DNS Rebinding), dùng `ALLOWED_ORIGINS` allowlist và tôn trọng `VBTM_OFFLINE_LOCKDOWN=1`.
4. **Mốc đối chiếu toàn vẹn mã nguồn (không có `git.exe`)**: `docs/audit/WORKSPACE_SNAPSHOT_RC3.sha256` (137 tệp) và `SHA256SUMS.txt`.
5. **Tài liệu bàn giao ưu tiên**: `SESSION_HANDOFF.md`, `RC3_RED_TEAM_REPORT.md`, `RC3_RELEASE_CHECKLIST.md`, `RC3_KNOWN_LIMITATIONS.md`.

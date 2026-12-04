# SESSION HANDOFF — VBTM PRO `4.0.0-rc.7` (UNIFIED PRODUCT INTEGRATION · FEATURE FREEZE · READY FOR OWNER UAT)

- **Thời điểm bàn giao**: `2026-12-04`
- **Phiên bản hiện tại**: `4.0.0-rc.7` (`FileVer=4.0.0.7`, nhánh cục bộ `release/vbtm-pro-4.0.0` — bảo toàn 100% `3.6.0`, `4.0.0-rc.6` và `VietNamOCR Pro`).
- **Quyết định hiện tại**: **`NO-GO` đối với Stable / `READY FOR OWNER UAT`** (chưa merge `main`, chưa push GitHub production; chờ Chủ sở hữu & Cán bộ văn thư hoàn tất 4 Gate bắt buộc `D, E, K, M`).

## Bảng Đối Chiếu Trước / Sau Hợp Nhất (`4.0.0-rc.6` → `4.0.0-rc.7`)

| Hạng mục hợp nhất | Trước (`4.0.0-rc.6`) | Sau (`4.0.0-rc.7`) | Trạng thái |
| :--- | :--- | :--- | :---: |
| **Giao diện Web Studio** | Khối `#vbtmV4WorkspaceRoot` tách rời dưới chân trang `<main>` | Hợp nhất 100% bên trong `#vbtmStudioApp` với **5 nhóm điều hướng** + vùng làm việc toàn không gian `#vbtmUnifiedPanelHost`; gỡ hoàn toàn `#vbtmV4WorkspaceRoot` | **VERIFIED** (Chrome CDP `1366×768`, `0` console error, `0` external request) |
| **Phân biệt Web Local vs Web Public** | Lưu chung `localStorage`, dễ nhầm lẫn khi Backend tắt | Tự nhận diện `🟢 Web Local · SQLite Cục bộ` vs `🌐 Web Public`; hiện banner cảnh báo mất kết nối Local Backend, **tuyệt đối không fallback âm thầm sang `localStorage`** | **VERIFIED** (Chrome CDP + `test_rc7_unified_integration.js`) |
| **CSDL SQLite cục bộ & Migration** | Dữ liệu nghiệp vụ nằm rời trên `localStorage` | `tools/vbtm_db.js` (`node:sqlite`, WAL, `%LOCALAPPDATA%\VBTMPro\vbtm_v4.sqlite3`) + `/api/v4/*` + Wizard di chuyển có kiểm soát (`localStorage → SQLite`, atomic, idempotent, rollback khi lỗi) + Backup/Restore SHA-256 | **VERIFIED** (`27/27` ca `test_rc7_unified_integration.js`) |
| **Kho Tri thức RAG trên giao diện** | Phải chạy dòng lệnh Python | Màn hình trực tiếp **Kho Tri thức & Hỏi đáp RAG** trong nhóm *4. Công cụ thông minh* gọi `/api/v4/knowledge/*` (không cần terminal) | **VERIFIED** (API + Chrome CDP) |
| **Desktop EXE GUI (`VBTM-Pro-Setup-4.0.0-rc.7.exe`)** | Tính năng DOCX Pro chỉ gọi qua CLI | Tích hợp trực tiếp nút **🚀 Trung Tâm 4.0 (DOCX Pro · RAG)** trên `MainStudioForm` + `VbtmDocxProHubForm` (5 tab GUI: Kiểm toán, Chuẩn hóa + Dry-Run + Backup, Hàng loạt, So sánh 2 DOCX, Mail Merge + probe live Local Backend) | **IMPLEMENTED & COMPILED** (`FileVer=4.0.0.7`, `640,512 B`; chờ Owner mở nghiệm thu GUI trực tiếp) |
| **Đồng bộ 4 Office Add-ins** | Dùng cấu hình cục bộ riêng, chưa đọc Shared Security Policy | Cả 4 `taskpane.html` nạp trực tiếp `../../js/vbtm-security.js` (Word nạp thêm `../../js/vbtm-rule-engine.js`, không nhân bản); `VBTM.Backend` & `server.js` cùng cưỡng chế Shared Security Policy SQLite; Outlook thêm nút **Xác nhận lưu nhiệm vụ vào VBTM SQLite** (`/api/v4/admin/tasks`) | **VERIFIED** (Backend + Add-in contract + `10/10` `verify_office_addins.js`; live sideload Office chờ **GATE E**) |
| **Bảo mật & Regression** | `13/13` bộ (`105/105` ca) | **`14/14` bộ (`132/132` ca PASS, `0` FAIL)**; giữ nguyên `pdfjs-dist 6.5.438`, `mammoth 1.13.0`, `vbtmExternalRequestsCount=0`, `VBTM-Setup-3.6.0.exe` nguyên vẹn 100% | **VERIFIED** |

## Dịch vụ cục bộ đang chạy sẵn cho Chủ sở hữu nghiệm thu
- Web Local Unified Studio: `http://127.0.0.1:8080/products/vbtm-pro.html`
- Office AI Gateway (`VBTM.Backend`): `http://127.0.0.1:8443/api/v1/health`
- Ollama Local: `http://127.0.0.1:11434/` (`qwen2.5:3b`, `qwen2.5:7b`)

# DEPENDENCY SECURITY REPORT — VBTM PRO `4.0.0-rc.5` (SECURITY HOTFIX)

- **Ngày kiểm định**: `2026-12-04`
- **Tất cả CVE đã công bố trên các thư viện frontend đã được xử lý triệt để**:

| Thư viện | Phiên bản cũ (`RC.4`) | Phiên bản mới (`RC.5`) | CVE / GHSA đã vá | Gia cố bổ sung trong mã nguồn |
| :--- | :---: | :---: | :--- | :--- |
| `pdfjs-dist` + worker | `3.11.174` (Cũ, lỗi) | **`6.5.438`** (Legacy ESM cục bộ) | `GHSA-wgrm-67xf-hhpq` (CVE-2024-4367), `GHSA-hq66-cqwq-w95j` (CVE-2026-16633) | Tắt `isEvalSupported: false`, `enableScripting: false`, `useSystemFonts: false`; xóa sạch file `3.11.174` cũ |
| `mammoth` | `1.6.0` (Cũ, lỗi) | **`1.13.0`** (Cục bộ) | `GHSA-rmjr-87wv-gf87` (CVE-2025-11849), `GHSA-89qm-22qm-xf5h` (CVE-2026-97151) | Bật `externalFileAccess: false` + bộ lọc `sanitizeUntrustedDocHtml()` + `DOMParser` chống XSS |
| `qrcode-generator` | `1.4.4` | **`1.4.4`** (Cục bộ) | `0` CVE / GHSA công bố trên gói chính thức | Nạp cục bộ `assets/vendor/qrcode.min.js` |

- **CVE còn tồn tại trên các thư viện đã đóng gói**: **`0` CVE đã biết**.
- **Trạng thái ký mã nhị phân (Code Signing)**: **`UNSIGNED`** (`SHA-256` xác thực toàn vẹn tệp, không thay thế Authenticode).

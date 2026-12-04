# SESSION HANDOFF — VP360 SMART OFFICE `4.0.0-rc.9` (REBRANDING · 3 OFFICE ADD-INS · UNIFIED ECOSYSTEM)

- **Thương hiệu chính thức**: **VP360 – Hệ sinh thái văn phòng thông minh** (*VP360 Smart Office* · Slogan: *Một nền tảng – Toàn diện nghiệp vụ văn phòng* · kế thừa & nâng cấp từ VBTM Pro).
- **Phiên bản hiện tại**: `4.0.0-rc.9` (`FileVer=4.0.0.9`, nhánh cục bộ `release/vbtm-pro-4.0.0` — bảo toàn 100% `3.6.0`, `rc.6`, `rc.7`, `rc.8` và `VietNamOCR Pro`; **chưa merge `main`, chưa phát hành Stable**).
- **Phạm vi Office Add-ins chính thức**: **3 Add-ins (`38` tác vụ)** — **VP360 for Word (19)**, **VP360 for Excel (11)**, **VP360 for PowerPoint (8)**; **đã loại bỏ Outlook Add-in** khỏi bộ cài mới, danh sách, website, manifest đóng gói và phạm vi kiểm thử (không tự xóa Add-in cũ trên máy người dùng, bảo toàn Shared Core & GUID).
- **10 phân hệ thống nhất trong VP360**: `VP360 Office`, `VP360 Document`, `VP360 Task`, `VP360 Calendar`, `VP360 Report`, `VP360 AI`, `VP360 Knowledge`, `VP360 PDF & OCR`, `VP360 Security`, `VP360 Meeting` *(4.1 Experimental)*.
- **Bảo toàn nâng cấp**: `tools/vbtm_db.js` tự động sao chép nguyên vẹn CSDL cũ `%LOCALAPPDATA%\VBTMPro\vbtm_v4.sqlite3` sang `%LOCALAPPDATA%\VP360\vp360_v4.sqlite3` (giữ bản cũ làm dự phòng); URL cũ `products/vbtm-pro.html` vẫn hoạt động và có thanh điều hướng sang `products/vp360.html`.

## Bộ 4 Artifact `4.0.0-rc.9`
| Tệp artifact | Dung lượng | SHA-256 |
| :--- | :---: | :--- |
| `VP360-Setup-4.0.0-rc.9.exe` | `694,784 B` | `c163af2193e544d3bb58d5f14ea890cc4d508705a88d7dc0257115a43f6bc1b3` |
| `VP360-Portable-4.0.0-rc.9.zip` | `1,358,786 B` | `a8bda4458eebbee1d48269cf3b60074bd239816c6db57e9398375fe7dff4934a` |
| `VP360-Office-Addins-4.0.0-rc.9.zip` | `92,485 B` | `58cca007fad3899218268c670b86bb01417aaccb4a4b884e1be7cf25efe53710` |
| `VP360-Offline-Dependencies-4.0.0-rc.9.zip` | `661,886 B` | `a3bdd3366a95d8c6d49974c8bf5c5c8425bf3fd5c7993a3c7b110a9024c0a55a` |

## Trải nghiệm cục bộ đang chạy sẵn
- Trang chủ VP360: `http://127.0.0.1:8080/index.html`
- VP360 Unified Web Studio: `http://127.0.0.1:8080/products/vp360.html` (URL cũ `http://127.0.0.1:8080/products/vbtm-pro.html` vẫn hoạt động)
- Desktop EXE (`FileVer=4.0.0.9`, icon `vp360.ico`): `downloads/VP360-Setup-4.0.0-rc.9.exe`

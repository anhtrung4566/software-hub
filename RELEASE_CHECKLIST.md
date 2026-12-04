# RELEASE CHECKLIST — VBTM PRO `4.0.0-rc.2` → `4.0.0 Stable`

## A. Các điều kiện ĐÃ ĐẠT tại `4.0.0-rc.2` (Local Staging)
- [x] Bảo toàn 100% gói `3.6.0` (`downloads/VBTM-Setup-3.6.0.exe`, `downloads/VBTM-Setup-3.6.0.zip`).
- [x] Toàn bộ 9 bộ kiểm thử thực thi tự động PASS (Node `9/9`, `6/6`, `10/10`; Python SQLite FTS5 `5/5`; Independent Unseen Spell `12/12 TP, 0 FP`; PowerShell `7/7`, `27/27`, `3/3`, `14/14`).
- [x] Live HTTP security verification (`403` cho DNS Rebinding, Evil Origin, Path Traversal, `VBTM_OFFLINE_LOCKDOWN=1`).
- [x] Biên dịch tệp thực thi riêng `downloads/VBTM-Pro-Setup-4.0.0-rc.2.exe` (`FileVersion=4.0.0.2`, `ProductVersion=4.0.0-rc.2`) và 3 gói `.zip` đi kèm.
- [x] Tính toán lại `SHA256SUMS.txt` và `release-manifest.json` khớp 100% tệp trên đĩa.
- [x] Đấu nối đầy đủ giao diện tương tác 5 tab vào `products/vbtm-pro.html` (không để mã chết).

## B. Các điều kiện BẮT BUỘC TRƯỚC KHI PHÊ DUYỆT `4.0.0 Stable` (Chưa thực hiện)
- [ ] Cài đặt & gỡ cài đặt thử trên Windows 10/11 VM sạch (chưa từng cài VBTM Pro).
- [ ] Sideload thực tế Word / Excel / PowerPoint / Outlook Add-in trên máy đích có Microsoft Office.
- [ ] Ký số Authenticode cho `.exe` (hoặc chủ sở hữu phê duyệt chính thức phát hành kèm cảnh báo UNSIGNED + `SHA256SUMS.txt`).
- [ ] Chủ sở hữu kiểm tra trực tiếp `4.0.0-rc.2` và ra lệnh phê duyệt merge `main` + phát hành GitHub Pages / GitHub Releases.

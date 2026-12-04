# RC.3 USER ACCEPTANCE TEST (UAT) — HƯỚNG DẪN NGHIỆM THU CHỦ SỞ HỮU

## 1. Kiểm tra toàn vẹn gói tải về
```powershell
Get-FileHash downloads\VBTM-Pro-Setup-4.0.0-rc.3.exe -Algorithm SHA256
# So khớp với dòng đầu tiên trong SHA256SUMS.txt:
# 18a3c7e74da13aacea6d74871580c71836d40eeadd367f3eeb958a644dc38273
```

## 2. Nghiệm thu giao diện Web Staging (`1366×768`)
1. Chạy máy chủ cục bộ: `node server.js` rồi mở `http://127.0.0.1:8080/products/vbtm-pro.html`.
2. Cuộn xuống khu vực **VBTM PRO 4.0.0-RC.3 WORKSPACE**: xác nhận khung hiển thị nổi rõ trên nền trang (xác minh mắt thường bản vá `RT-011`).
3. Thử lần lượt 5 tab: Bảo mật (`LOCAL_ONLY` + Xuất Backup SHA-256), Kiểm tra Thể thức (18 quy tắc), Document Pro (Myers Diff), Tổng hợp Báo cáo (nhập CSV + xuất CSV), Quản trị Hành chính (thêm/sửa/xóa/tìm công văn + xuất `.ics`).

## 3. Nghiệm thu Desktop CLI & Word Add-in (trên máy Windows có Word)
1. Giải nén `downloads/VBTM-Pro-Setup-4.0.0-rc.3.zip`, chạy `Cai_Dat_Ngoai_Tuyen.bat` (không cần Admin).
2. Mở Microsoft Word → kiểm tra tab Ribbon VBTM Pro.
3. Thử nghiệm CLI không phá hủy file gốc:
   - `VBTM-Pro-Setup-4.0.0-rc.3.exe --audit-docx <file.docx> audit.json`
   - `VBTM-Pro-Setup-4.0.0-rc.3.exe --normalize-docx <in.docx> <out.docx> --backup-dir .\bak`

## 4. Nghiệm thu Office Add-ins (Word / Excel / PowerPoint / Outlook)
- Giải nén `downloads/VBTM-Pro-Office-Addins-4.0.0-rc.3.zip`, khởi chạy `office-addins/VBTM.Backend/server.js` và sideload từng `manifest.xml` vào Office host tương ứng để xác nhận đủ 46 actions.

# RC.3 INSTALLER & PORTABLE VERIFICATION — VBTM PRO `4.0.0-rc.3`

- **Ngày đóng gói**: `2026-12-04`
- **Trạng thái chữ ký số**: **`UNSIGNED`** (chưa có chứng thư Authenticode; xác thực tính toàn vẹn tệp qua `SHA256SUMS.txt` — lưu ý SHA-256 không thay thế chữ ký nhà phát hành).

## 1. Bản chất gói cài đặt & Danh sách Artifact `4.0.0-rc.3`

| Artifact | Kích thước | Bản chất & Thành phần | SHA-256 |
| :--- | :---: | :--- | :--- |
| `downloads/VBTM-Pro-Setup-4.0.0-rc.3.exe` | `625,152 B` | Ứng dụng đơn tệp .NET 4.x WinForms + Word Add-in Installer (`--install-word`/`--uninstall`) + 6 lệnh CLI DOCX | `18a3c7e74da13aacea6d74871580c71836d40eeadd367f3eeb958a644dc38273` |
| `downloads/VBTM-Pro-Setup-4.0.0-rc.3.zip` | ZIP | EXE + `.sha256` + `Cai_Dat_Ngoai_Tuyen.bat` + `Go_Cai_Dat_VBTM.bat` + hướng dẫn | `7708624d8629eeab9e1b66419c9f0fdb4bbd1eac289d238e3c19f0660242050a` |
| `downloads/VBTM-Pro-Portable-4.0.0-rc.3.zip` | ZIP | EXE Portable + `vbtm_knowledge_sqlite.py` + `vbtm_pdf_tools.py` + `legal-rules-v4.json` | `c053d8fbd7040dc27115f351740a4f1078afc2e289e6564678c96a0e0f548df5` |
| `downloads/VBTM-Pro-Office-Addins-4.0.0-rc.3.zip` | ZIP | Toàn bộ 4 Office Add-ins (Word/Excel/PPT/Outlook) + `VBTM.Backend` | `1a1d3db720c888d1ce4f802540185b8b37765610eb3c33edf3ec57a12f537e56` |
| `downloads/VBTM-Pro-Meeting-Engine-4.0.0-rc.3.zip` | ZIP (Tùy chọn) | `vbtm_meeting_engine.py` + hướng dẫn nạp model `whisper.cpp` ngoại tuyến | `7d9cd307b0bf99cf9a3c5ba7a4bc34a2219009fe0f50bd0dc2e85f390332302c` |
| `downloads/VBTM-Setup-3.6.0.exe` (Production) | Nguyên vẹn | **KHÔNG bị ghi đè** | `f9b2fd8305dc01415883a31daac66b545aec9402fd4b6dc18e5148c3c6207054` |

## 2. Kịch bản cài đặt (Trung thực trạng thái)
- Chạy CLI thực tế (`--audit-docx`, `--normalize-docx`, `--compare-docx`, `--mailmerge`, `--batch-audit-dir`, `--test-spell-docx`): **PASS**.
- Cài đặt trên Clean Windows VM / Non-Admin / Không có Office / Nâng cấp 3.6.0→4.0.0 / Gỡ cài đặt & cài lại: **`NOT RUN`** (chưa có VM sạch; xem quy trình nghiệm thu thủ công tại `RC3_USER_ACCEPTANCE_TEST.md`).

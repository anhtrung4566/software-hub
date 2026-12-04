# FINAL INSTALLER & PORTABLE VERIFICATION — VBTM PRO `4.0.0-rc.4`

- **Bản chất `VBTM-Pro-Setup-4.0.0-rc.4.exe` (`625,664 B`)**: Ứng dụng đơn tệp .NET Framework 4.x WinForms + bộ cài Add-in Word không cần quyền Admin (`--install-word` / `--uninstall` vào `%LOCALAPPDATA%\VBTMPro`) + 6 lệnh CLI `.docx`. Không phải bootstrapper tải từ mạng.
- **Trạng thái ký mã**: **`UNSIGNED`** (không giả mạo chữ ký; không hướng dẫn tắt Defender/SmartScreen; `SHA-256` chỉ xác thực toàn vẹn tệp).

| Artifact `4.0.0-rc.4` | SHA-256 | Kiểm chứng |
| :--- | :--- | :---: |
| `downloads/VBTM-Pro-Setup-4.0.0-rc.4.exe` | `ebc76341f37a28da501f0b8664364bc5714f4167f87c955d59c3bf3cf297e8e2` | Build thực (`4.0.0.4`) + CLI PASS |
| `downloads/VBTM-Pro-Setup-4.0.0-rc.4.zip` | `9f158501c121a9d148868731e184768626fcc716cf571e21298a0b3d1ec83caf` | Đủ EXE + `.sha256` + `.bat` cài/gỡ |
| `downloads/VBTM-Pro-Portable-4.0.0-rc.4.zip` | `5d6c08b4a4ada8dc853897083569c17b24523827553da35012b29a42cb7fd4cb` | Đủ EXE + Knowledge/PDF Python + Rules |
| `downloads/VBTM-Pro-Office-Addins-4.0.0-rc.4.zip` | `1a1d3db720c888d1ce4f802540185b8b37765610eb3c33edf3ec57a12f537e56` | Đủ 4 Add-ins + `VBTM.Backend` |
| `downloads/VBTM-Pro-Meeting-Engine-4.0.0-rc.4.zip` | `b22ea5b1fab06e703ded508baa5fc98787ddabbbef09ebd7cc4b72aae508397b` | Gói tùy chọn `vbtm_meeting_engine.py` |
| `downloads/VBTM-Setup-3.6.0.exe` (Production) | `f9b2fd8305dc01415883a31daac66b545aec9402fd4b6dc18e5148c3c6207054` | **Nguyên vẹn 100%** |

- **Kịch bản Clean Windows 10/11 VM** (Standard User, không Office, không Python, không Internet, nâng cấp 3.6.0 → 4.0.0, gỡ cài đặt): **`NOT RUN`** (chưa có VM sạch — GATE K giữ nguyên `NOT RUN`).

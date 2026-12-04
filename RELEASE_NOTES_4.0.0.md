# RELEASE NOTES — VBTM PRO 4.0.0-rc.1

- **Trạng thái phát hành**: `Release Candidate (4.0.0-rc.1)` — **KHÔNG** tự ý đẩy lên nhánh `main` hay ghi đè release `3.6.0` trước khi chủ sở hữu phê duyệt (tuân thủ Nguyên tắc #17 & Quality Gates mục 29).
- **Ngày tạo bản RC**: 2026-12-04
- **Trạng thái ký số binary**: **Unsigned binary** (chưa ký mã Authenticode — đối chiếu mã băm thực tế tại `SHA256SUMS.txt` và `release-manifest.json`).

## Điểm nổi bật của bản 4.0.0-rc.1
1. **Bảo mật Offline-First (`VBTM.Security`)**: Mặc định `LOCAL_ONLY`, có `Offline Lockdown`, phân loại dữ liệu công vụ, chống Prompt Injection, bảo mật Local API (`127.0.0.1` + CORS allowlist) và Backup/Restore kèm SHA-256.
2. **Legal Rule Engine độc lập AI (`VBTM.RuleEngine`)**: Bộ quy tắc JSON có phiên bản theo **Hướng dẫn 05-HD/VPTW (27/5/2026)**, **Quy định 399-QĐ/TW (09/01/2026)** và **Nghị định 30/2020/NĐ-CP**, kèm bảo vệ tài liệu đã ký số.
3. **Document Pro (`VBTM.DocumentPro`)**: So sánh 2 tài liệu bằng thuật toán LCS Diff thật, rà soát nhất quán văn bản, chuyển mã TCVN3/VNI-Windows/Unicode NFC và Mail Merge CSV.
4. **Rà soát chính tả toàn tài liệu Word**: Đạt **27/27 (100% Recall, 0% cảnh báo sai)** trên tệp `.docx` kiểm thử thật (Đoạn văn + Bảng 4×3 + Header + Footer + Footnote).
5. **VietNamOCR Pro giữ nguyên & nâng cấp**: Đạt **CER 4,8%**, **Space F1 98,9%**, **DOCX bảng 100%** trên 8 tài liệu chuẩn.

## Hạng mục còn chờ trước khi nâng lên `4.0.0 Stable`
- Kiểm thử cài đặt trên **Windows 10/11 Clean VM** (không có sẵn môi trường phát triển).
- Kiểm thử sideload trực tiếp trên **Microsoft Excel, PowerPoint, Outlook** thật.
- Ký mã **Authenticode** (nếu chủ sở hữu cung cấp chứng thư số hợp lệ) và phê duyệt phát hành lên nhánh `main`.

# RC.3 RELEASE CHECKLIST & QUALITY GATES (A–M)

- **Phiên bản**: `4.0.0-rc.3` (Local Staging — **CHƯA ĐỦ ĐIỀU KIỆN PHÁT HÀNH `4.0.0 Stable`** cho đến khi đóng các Gate `BLOCKED`/`NOT RUN` hoặc chủ sở hữu duyệt thu hẹp phạm vi).

| Gate | Tên Quality Gate | Trạng thái | Bằng chứng / Lý do |
| :---: | :--- | :---: | :--- |
| **GATE A** | Source integrity | **PASS** | `docs/audit/WORKSPACE_SNAPSHOT_RC3.sha256` (137 tệp), `3.6.0` bảo toàn nguyên vẹn (`git` chưa cài trên máy) |
| **GATE B** | Build thực tế | **PASS** | `VBTM-Pro-Setup-4.0.0-rc.3.exe` (`4.0.0.3`, `625,152 B`) + 4 gói `.zip` đóng gói thật |
| **GATE C** | Regression tests | **PASS** | 11 bộ test tự động PASS 100% (Node `5/5` + `9/9` + `6/6` + `10/10`, Python `7/7` + `PASS` + `PASS`, PS `1000-sentence 100%` + `27/27` + `3/3` + `14/14`) |
| **GATE D** | Legal compliance review | **NOT RUN** | Kỹ thuật 18 quy tắc + DOCX multi-section auditor PASS, nhưng **chưa có chuyên gia văn thư ký nghiệm thu nghiệp vụ** |
| **GATE E** | Office host integration | **NOT RUN** | Unit/HTTP `10/10 PASS`, nhưng **chưa sideload live** vào Word/Excel/PowerPoint/Outlook host |
| **GATE F** | Offline security | **PASS** *(có 1 lưu ý P1)* | Đã khóa toàn bộ 3 lỗ hổng P0 (`RT-001/002/003`), live HTTP attacks `400/403` PASS; còn lưu ý 4 CDN ngoài cho mạng air-gapped |
| **GATE G** | AI Knowledge RAG | **PASS** *(Ollama tùy chọn)* | Hybrid Search (FTS5 BM25 + Local Vector Cosine RRF) `7/7 PASS`; Ollama QA trả `OLLAMA_NOT_AVAILABLE` trung thực |
| **GATE H** | Meeting module | **BLOCKED** | Model Manager + xuất SRT/DOCX PASS; **chưa chạy phiên âm audio tiếng Việt thực** do chưa nạp model Whisper |
| **GATE I** | OCR & PDF | **PASS** *(giới hạn PDF nâng cao)* | VietNamOCR Pro bảo toàn + `vbtm_pdf_tools.py` PASS; tách/gộp PDF mã hóa phức tạp cần lib ngoài |
| **GATE J** | Backup & migration | **PASS** | SHA-256 Backup/Restore + tamper detection + lọc API Key + Admin JSON Backup/Restore PASS |
| **GATE K** | Installer verification | **NOT RUN** | CLI trên máy dev PASS; **chưa thử Clean Windows VM & chưa ký số Authenticode (`UNSIGNED`)** |
| **GATE L** | Documentation & release integrity | **PASS** | Đủ 10 báo cáo RC.3 + `SBOM.json` + `SHA256SUMS.txt` + `release-manifest.json` khớp 100% |
| **GATE M** | Owner acceptance | **NOT RUN** | Chờ chủ sở hữu nghiệm thu thực tế (`RC3_USER_ACCEPTANCE_TEST.md`) và ra lệnh phê duyệt |

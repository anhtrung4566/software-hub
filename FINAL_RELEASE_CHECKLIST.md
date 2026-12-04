# FINAL RELEASE CHECKLIST & 13 QUALITY GATES — VBTM PRO `4.0.0-rc.5`

- **Quyết định đề xuất hiện tại**: **`READY FOR UAT`** *(Đang trong giai đoạn Chủ sở hữu nghiệm thu thực tế; `GO` chỉ được chọn sau khi Chủ sở hữu ký `OWNER_APPROVAL_FORM.md`).*

| Gate | Tên Quality Gate | Trạng thái chính thức | Bằng chứng / Điều kiện đóng |
| :---: | :--- | :---: | :--- |
| **GATE A** | Source integrity | **PASS** | `PortableGit 2.56.1` đã tạo nhánh cục bộ `release/vbtm-pro-4.0.0` từ baseline `main` (`46e570e4...`) tại `software-hub-git-staging`; `3.6.0` & `VietNamOCR Pro` nguyên vẹn 100% |
| **GATE B** | Build | **PASS** | 5 gói `4.0.0-rc.5` build thật (`FileVer=4.0.0.5`, `625,664 B`) |
| **GATE C** | Regression | **PASS** | `FINAL_TEST_RESULTS.json`: **13/13 bộ tự động (`105/105` ca) PASS, 0 FAIL** + Live CDP UAT PASS |
| **GATE D** | Legal compliance | **NOT RUN** | Kỹ thuật 18 quy tắc + `UAT_SAMPLE_DATA` (`01..04, 12`) PASS; chờ cán bộ văn thư ký `FINAL_LEGAL_COMPLIANCE_REPORT.md` |
| **GATE E** | Office host integration | **NOT RUN** | `VBTM.Backend` đang chạy `127.0.0.1:8443` + `10/10` unit PASS; chờ sideload live 46 actions (`OFFICE_46_ACTIONS_UAT_MATRIX.md`) |
| **GATE F** | Offline security | **PASS** | PDF.js `6.5.438`, Mammoth `1.13.0`, XSS sanitizer, `RT-001..004` + gỡ Google Fonts `css/style.css` → **`vbtmExternalRequestsCount=0`** thực đo qua Chrome CDP |
| **GATE G** | Knowledge RAG | **PASS** *(Ollama bị lỗi init trên host)* | Hybrid FTS5+Vector RRF trên `01/08/09` PASS; Ollama `0.40.16` trên máy gặp lỗi Windows init `Failed to start: Unable to init instance` (cần chủ sở hữu khởi động ứng dụng Ollama Desktop) |
| **GATE H** | Meeting | **BLOCKED** | Giữ trạng thái **Experimental / Optional**; chưa chạy phiên âm audio tiếng Việt thực |
| **GATE I** | OCR/PDF | **PASS** | Live Chrome CDP xác nhận `09_PDF_Mau_NhieuTrang.pdf` (`PDF.js 6.5.438`) & `vietnam-ocr.html` (`0` lỗi Console) PASS |
| **GATE J** | Backup & migration | **PASS** | SHA-256 Backup/Restore + Tab 5 bền vững sau `F5` (`persistedAfterF5=true`) PASS |
| **GATE K** | Installer verification | **NOT RUN** | CLI trên máy dev PASS; chờ chạy Clean Windows VM & quyết định `UNSIGNED` |
| **GATE L** | Documentation & release integrity | **PASS** | Đủ tài liệu cập nhật, `SBOM.json`, `SHA256SUMS.txt`, `release-manifest.json` khớp 100% |
| **GATE M** | Owner acceptance | **NOT RUN** | Chờ chủ sở hữu nghiệm thu trực tiếp và ký `OWNER_APPROVAL_FORM.md` |

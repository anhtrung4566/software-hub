# RC.3 BENCHMARK REPORT — VBTM PRO `4.0.0-rc.3`

- **Ngày đo**: `2026-12-04`
- **Môi trường thực**: Windows 64-bit, Node.js `v26.13.1`, Python `3.11.9` (SQLite `3.45.1`), .NET Framework 4.x (`VBTM-Pro-Setup-4.0.0-rc.3.exe`). *(Lưu ý: `Get-CimInstance` bị chặn trong sandbox nên không công bố thông số CPU/RAM phần cứng suy đoán.)*

## Kết quả đo thực tế (100% số liệu chạy thật)

| Kịch bản Benchmark | Kích thước dữ liệu | Thời gian đo được | RAM / Tỷ lệ lỗi |
| :--- | :--- | :---: | :---: |
| **Chính tả độc lập 1.000 câu** (`--test-spell-docx`) | 1.000 đoạn (600 sạch + 400 lỗi) trong `.docx` | **`3.093 ms`** (`3,1 ms/câu`) | `0` lỗi, `0%` FP, `100%` Recall |
| **Batch kiểm toán 100 tệp `.docx`** (`--batch-audit-dir`) | 100 tệp `.docx` thực | **`2.021 ms`** (`20,2 ms/tệp`) | `100/100` OK, `0` lỗi |
| **So sánh Myers O(ND) Diff 10–300 trang** (`test_vbtm_v4_node.js`) | 400 → 12.000 dòng (4 cỡ gộp) | **`139 ms`** tổng | RSS Node `59.6 MB`, `0` OOM |
| **So sánh 11 edge cases Myers Diff** (`test_rc3_redteam_node.js`) | 11 kịch bản gồm 12.000 dòng | **`113 ms`** | Exact Myers, `0` lỗi |
| **Tổng hợp báo cáo 5.000 dòng** (`VbtmReportEngine`) | 5.000 dòng / 50 chỉ tiêu | **`8 ms`** | `0` lỗi tính toán |
| **So sánh 2 tệp `.docx` thực** (`--compare-docx`) | 2 tệp OpenXML `.docx` | **`26 ms`** | `0` lỗi |
| **Mail Merge CSV → `.docx`** (`--mailmerge`) | 2 tệp `.docx` đầu ra | **`29 ms`** | `0` lỗi |
| **Hybrid RAG SQLite FTS5 + Vector RRF** (`vbtm_knowledge_sqlite.py`) | 3 tệp + version bump + delete | **`< 250 ms`** | `7/7` checks PASS |
| **Ollama Local / Whisper Audio** | — | **`NOT RUN / BLOCKED`** | Chưa bật dịch vụ Ollama / chưa nạp model Whisper trên máy |

# DEPENDENCY AUDIT & DECISION MATRIX — VBTM PRO 4.0

| Repository / Thư viện | Phiên bản | Giấy phép | Chức năng sử dụng | Kích thước | Rủi ro bảo mật | Hỗ trợ Offline | Quyết định & Lý do |
|---|---|---|---|---|---|---|---|
| `.NET Framework 4.x` (`System.IO.Compression`, `System.Xml`, `System.Security.Cryptography`) | 4.8 (tích hợp Windows) | Microsoft .NET | Desktop EXE, đọc/ghi OOXML `.docx`, DPAPI mã hóa secret, Word COM | 0 MB (OS native) | Thấp | **Có (100%)** | **CHỌN** — Không cần cài thêm runtime, chạy per-user không cần Admin. |
| `mozilla/pdf.js` | `3.11.174` | Apache-2.0 | Đọc PDF nhiều trang, trích xuất lớp chữ & tọa độ | ~1.2 MB | Thấp | Có (nếu bundle cục bộ) | **GIỮ** — Đang chạy ổn định trong VietNamOCR & VBTM Web. |
| `Hopding/pdf-lib` + `fontkit` | `1.17.1` / `1.1.1` | MIT | Xuất PDF 2 lớp (Searchable PDF), tách/gộp/xoay PDF | ~450 KB | Thấp | Có | **GIỮ** — Thuần JS client-side, không gửi PDF lên server. |
| `tesseract.js` (`tesseract-ocr/tesseract`) | `5.x` (`tessdata_best`) | Apache-2.0 | OCR tiếng Việt LSTM trên trình duyệt | ~15 MB (model) | Thấp | Có (cache IndexedDB) | **GIỮ** — Đã nâng cấp đạt CER 4,8% & Space F1 98,9%. |
| `JSZip` | `3.10.1` | MIT / GPLv3 | Đóng gói tệp `.docx` chuẩn OOXML thật | ~95 KB | Thấp | Có | **GIỮ** — Đã kiểm định `DOCX-01..03`. |
| `mammoth.js` | `1.6.0` | BSD-2-Clause | Đọc tệp `.docx` trên trình duyệt Web | ~130 KB | Thấp | Có | **GIỮ** — Ổn định, nhẹ. |
| `qrcode-generator` | `1.4.4` | MIT | Tạo mã QR chuẩn ISO/IEC 18004 | ~18 KB | Thấp | Có | **GIỮ** — Nhẹ, quét chuẩn. |
| `ollama/ollama` | Local API `127.0.0.1:11434` | MIT | Chạy LLM cục bộ (`qwen2.5:7b` / `3b`) mặc định | Người dùng tự cài | Thấp | **Có (100%)** | **CHỌN** — Mặc định Local Only, không lộ dữ liệu. |
| `CTranslate2` (`ProtonX v1.4` trong `ChinhtaAI`) | INT8 local | MIT (CTranslate2) | Soát lỗi chính tả ngữ cảnh tiếng Việt ngoại tuyến | Tùy chọn cục bộ | Thấp | **Có (100%)** | **TÍCH HỢP TÙY CHỌN** — Tự phát hiện khi có trên máy, không ép tải. |
| `dotnet/Open-XML-SDK` / `ClosedXML` | — | MIT | Xử lý nâng cao DOCX/XLSX trên .NET | ~10 MB | Thấp | Có | **CHƯA NHÚNG** — Bản `csc.exe` single-file giữ <600 KB bằng `System.IO.Compression` + `System.Xml`; sẵn sàng nâng cấp khi chuyển sang `.csproj` SDK-style. |
| `OpenXmlDev/Open-Xml-PowerTools` | Archived | MIT | So sánh/chuyển đổi DOCX | — | Bảo trì dừng | — | **LOẠI BỎ** — Không còn bảo trì tích cực; thay bằng thuật toán LCS diff tự xây dựng. |
| `infiniflow/ragflow` / `qdrant/qdrant` | — | Apache-2.0 | Máy chủ vector RAG nặng (yêu cầu Docker) | > 2 GB | Trung bình | Phức tạp | **LOẠI BỎ** cho người dùng cá nhân — Vi phạm yêu cầu không bắt cài Docker; dùng tìm kiếm BM25/FTS cục bộ nhẹ. |
| `SYSTRAN/faster-whisper` / `whisper.cpp` | — | MIT | Speech-to-Text offline | ~150–500 MB | Thấp | Có | **HOÃN SANG GÓI TÙY CHỌN** — Không nhúng binary nặng vào bộ cài 600 KB; cung cấp hướng dẫn tích hợp tùy chọn. |
| `pbcquoc/vietocr` / `ocrmypdf` | — | MIT / MPL-2.0 | Python OCR server | > 500 MB | Thấp | Có | **KHÔNG BẮT BUỘC** — Đã có Tesseract v5 + pdf-lib client-side không cần cài Python/Ghostscript. |

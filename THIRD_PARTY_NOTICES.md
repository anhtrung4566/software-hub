# THIRD-PARTY NOTICES & SOFTWARE BILL OF MATERIALS (SBOM) — VBTM PRO 4.0

Tài liệu này liệt kê đầy đủ các thành phần mã nguồn mở và thư viện bên thứ ba được sử dụng trong hệ sinh thái **VBTM Pro 4.0** và **VietNamOCR Pro**. Giấy phép gốc của VBTM Pro không bị thay đổi.

| Thành phần | Phiên bản | Giấy phép | Nguồn chính thức | Mục đích sử dụng |
|---|---|---|---|---|
| **Mozilla PDF.js** | `3.11.174` | Apache-2.0 | https://github.com/mozilla/pdf.js | Đọc tệp PDF nhiều trang & trích xuất lớp chữ |
| **pdf-lib** | `1.17.1` | MIT | https://github.com/Hopding/pdf-lib | Tạo PDF 2 lớp (Searchable PDF), tách/gộp/xoay trang |
| **@pdf-lib/fontkit** | `1.1.1` | MIT | https://github.com/Hopding/fontkit | Nhúng phông TrueType Unicode tiếng Việt vào PDF |
| **Tesseract.js / Tesseract OCR** | `5.x` (`tessdata_best`) | Apache-2.0 | https://github.com/tesseract-ocr/tesseract | Nhận diện quang học (OCR) tiếng Việt LSTM |
| **JSZip** | `3.10.1` | MIT / GPLv3 | https://github.com/Stuk/jszip | Đóng gói tệp Word `.docx` chuẩn OOXML |
| **Mammoth.js** | `1.6.0` | BSD-2-Clause | https://github.com/mwilliamson/mammoth.js | Đọc tệp `.docx` trên trình duyệt Web |
| **qrcode-generator** | `1.4.4` | MIT | https://github.com/kazuhikoarase/qrcode-generator | Tạo mã QR chuẩn ISO/IEC 18004 |
| **UTIF.js** | `3.1.0` | MIT | https://github.com/photopea/UTIF.js | Giải mã ảnh TIFF nhiều trang |
| **Ollama** *(tùy chọn cục bộ)* | Local API | MIT | https://github.com/ollama/ollama | Chạy mô hình ngôn ngữ cục bộ (`127.0.0.1:11434`) |
| **CTranslate2** *(tùy chọn cục bộ)* | INT8 | MIT | https://github.com/OpenNMT/CTranslate2 | Chạy mô hình soát lỗi ngữ cảnh tiếng Việt ngoại tuyến |
| **Microsoft .NET Framework** | `4.8` (OS Native) | Microsoft .NET | Windows 10/11 | Thực thi ứng dụng Desktop C#/.NET và DPAPI |

> Lưu ý về mô hình AI: Người dùng tự chịu trách nhiệm tuân thủ giấy phép riêng của từng trọng số mô hình (ví dụ: Qwen2.5, Llama 3.1, ProtonX) khi cài đặt cục bộ trên máy.

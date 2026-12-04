/**
 * VBTM.RuleEngine v4.0.2 — Bộ máy kiểm tra thể thức văn bản ĐỘC LẬP VỚI AI (18 quy tắc pháp quy)
 * Căn cứ: Hướng dẫn 05-HD/VPTW (27/5/2026), Quy định 399-QĐ/TW (09/01/2026), Nghị định 30/2020/NĐ-CP (05/3/2020).
 */
(function (global) {
  'use strict';

  const RULES_VERSION = '4.0.2-legal-2026';
  const OBSOLETE_PARTY_GUIDE_RE = new RegExp('\\b3' + '6-HD\\/VPTW\\b', 'i');

  function detectDocStandard(text) {
    const t = String(text || '').normalize('NFC');
    if (/ĐẢNG CỘNG SẢN VIỆT NAM|ĐẢNG ỦY|CHI BỘ|BAN THƯỜNG VỤ|BAN CHẤP HÀNH ĐẢNG|T\/M\s+ĐẢNG|T\/M\s+BAN/i.test(t)) {
      return 'HD05_VPTW';
    }
    return 'ND30_2020';
  }

  function evaluateDocument(text, options) {
    const opts = options || {};
    const raw = String(text || '').normalize('NFC');
    const mode = opts.mode && opts.mode !== 'auto' ? opts.mode : detectDocStandard(raw);
    const findings = [];

    const add = (ruleId, severity, component, location, currentVal, suggestedVal, legalBasis, autoFixable) => {
      findings.push({
        ruleId,
        severity,
        component,
        location,
        currentVal,
        suggestedVal,
        legalBasis,
        autoFixable: !!autoFixable
      });
    };

    // 1. Bảo vệ tài liệu đã ký số (SEC-DIGSIG-01)
    if (opts.hasDigitalSignature) {
      add('SEC-DIGSIG-01', 'ERROR', 'Chữ ký số', 'Toàn tài liệu', 'Có chữ ký số (_xmlsignatures)', 'Không tự động chỉnh sửa (sẽ làm mất hiệu lực chữ ký số)', 'NĐ 30/2020/NĐ-CP — Điều 13', false);
    }

    // 2. Khổ giấy A4 & Lề trang (ND30-PAGE-01)
    if (opts.paperMm) {
      const w = opts.paperMm.widthMm, h = opts.paperMm.heightMm;
      const isA4Portrait = Math.abs(w - 210) <= 3 && Math.abs(h - 297) <= 3;
      const isA4Landscape = Math.abs(w - 297) <= 3 && Math.abs(h - 210) <= 3;
      if (!isA4Portrait && !isA4Landscape) {
        add('ND30-PAGE-01', 'ERROR', 'Khổ giấy', 'Page Setup', `${w} x ${h} mm`, 'Khổ A4 (210 x 297 mm)', 'NĐ 30/2020/NĐ-CP & 05-HD/VPTW', true);
      }
    }
    if (opts.margins) {
      const m = opts.margins;
      if (typeof m.leftMm === 'number' && (m.leftMm < 30 || m.leftMm > 35)) {
        add('ND30-PAGE-01', 'ERROR', 'Lề trái trang A4', 'Page Setup', `${m.leftMm} mm`, '30–35 mm', 'NĐ 30/2020/NĐ-CP — Phụ lục I, Phần I, Mục 1', true);
      }
      if (typeof m.rightMm === 'number' && (m.rightMm < 15 || m.rightMm > 20)) {
        add('ND30-PAGE-01', 'WARNING', 'Lề phải trang A4', 'Page Setup', `${m.rightMm} mm`, '15–20 mm', 'NĐ 30/2020/NĐ-CP — Phụ lục I, Phần I, Mục 1', true);
      }
      if (typeof m.topMm === 'number' && (m.topMm < 20 || m.topMm > 25)) {
        add('ND30-PAGE-01', 'WARNING', 'Lề trên trang A4', 'Page Setup', `${m.topMm} mm`, '20–25 mm', 'NĐ 30/2020/NĐ-CP — Phụ lục I, Phần I, Mục 1', true);
      }
      if (typeof m.bottomMm === 'number' && (m.bottomMm < 20 || m.bottomMm > 25)) {
        add('ND30-PAGE-01', 'WARNING', 'Lề dưới trang A4', 'Page Setup', `${m.bottomMm} mm`, '20–25 mm', 'NĐ 30/2020/NĐ-CP — Phụ lục I, Phần I, Mục 1', true);
      }
    }

    // 3. Phông chữ & Cỡ chữ (ND30-FONT-01 & ND30-SIZE-01)
    if (opts.fontName && !/Times New Roman/i.test(opts.fontName)) {
      add('ND30-FONT-01', 'ERROR', 'Phông chữ', 'Toàn văn bản', opts.fontName, 'Times New Roman (Unicode NFC)', 'NĐ 30/2020/NĐ-CP — Phụ lục I, Phần I, Mục 3', true);
    }
    if (typeof opts.bodySizePt === 'number' && (opts.bodySizePt < 13 || opts.bodySizePt > 14)) {
      add('ND30-SIZE-01', 'WARNING', 'Cỡ chữ nội dung', 'Phần nội dung', `${opts.bodySizePt} pt`, '13 pt hoặc 14 pt', 'NĐ 30/2020/NĐ-CP — Phụ lục I, Phần II, Mục 6', true);
    }

    // 4. Đánh số trang từ trang 2 (COMMON-PAGE-NUM)
    if (opts.hasTitlePg === false && (opts.pageCount || 1) >= 2) {
      add('COMMON-PAGE-NUM', 'INFO', 'Đánh số trang', 'Header/Section', 'Chưa bật w:titlePg (ẩn số trang 1)', 'Bật Different First Page (ẩn trang 1, đánh từ trang 2)', 'NĐ 30/2020/NĐ-CP — Phụ lục I, Phần I, Mục 4', true);
    }

    // 5. Quy tắc riêng theo hệ Văn bản Đảng (05-HD/VPTW) hoặc Hành chính (NĐ 30/2020)
    if (mode === 'HD05_VPTW') {
      if (!/ĐẢNG CỘNG SẢN VIỆT NAM/.test(raw)) {
        add('HD05-HDR-01', 'ERROR', 'Tiêu đề Đảng', 'Đầu trang', '(Thiếu hoặc sai kiểu chữ)', 'ĐẢNG CỘNG SẢN VIỆT NAM (In hoa đậm, cỡ 15pt)', 'Hướng dẫn 05-HD/VPTW (27/5/2026) — Mục II.1', true);
      }
      if (/CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM/.test(raw)) {
        add('HD05-HDR-01', 'ERROR', 'Nhầm Quốc hiệu vào văn bản Đảng', 'Đầu trang', 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', 'ĐẢNG CỘNG SẢN VIỆT NAM', 'Hướng dẫn 05-HD/VPTW (27/5/2026)', true);
      }
      if (/\bSố\s*:\s*[0-9.]+-/i.test(raw)) {
        add('HD05-NUM-01', 'WARNING', 'Số ký hiệu văn bản Đảng có dấu hai chấm', 'Đầu trang', 'Số: ...', 'Số ...-LOẠI/CƠ QUAN (không có dấu hai chấm sau chữ Số)', 'Hướng dẫn 05-HD/VPTW — Mục II.3', true);
      } else if (!/\bSố\s+[0-9.]+-[A-ZĐa-zđ]+\/[A-ZĐa-zđ-]+/i.test(raw) && !/\bSố\s*\.{2,}/i.test(raw)) {
        add('HD05-NUM-01', 'WARNING', 'Số và ký hiệu văn bản Đảng', 'Đầu trang', '(Chưa phát hiện dòng Số ...-LOẠI/CƠ QUAN)', 'Số ...-BC/ĐU', 'Hướng dẫn 05-HD/VPTW — Mục II.3', false);
      }
      if (/\b(TM\.|KT\.|TL\.)\s+/.test(raw)) {
        add('HD05-SIGN-01', 'WARNING', 'Quyền hạn ký dùng ký hiệu hành chính', 'Phần chữ ký', 'TM. / KT. / TL.', 'T/M, K/T, T/L (chuẩn văn bản Đảng)', 'Hướng dẫn 05-HD/VPTW — Mục II.7', true);
      }
      if (!/Nơi nhận\s*:/i.test(raw)) {
        add('HD05-RECIP-01', 'REVIEW_REQUIRED', 'Nơi nhận văn bản Đảng', 'Cuối văn bản', '(Thiếu mục Nơi nhận:)', 'Nơi nhận:\n- ...;\n- Lưu Văn phòng Đảng ủy.', 'Hướng dẫn 05-HD/VPTW — Mục II.8', false);
      } else if (/Lưu\s*:\s*VT/i.test(raw)) {
        add('HD05-RECIP-01', 'WARNING', 'Dòng Lưu dùng mẫu hành chính', 'Mục Nơi nhận', 'Lưu: VT', 'Lưu Văn phòng Đảng ủy (hoặc Lưu Chi bộ)', 'Hướng dẫn 05-HD/VPTW — Mục II.8', true);
      }
      if (OBSOLETE_PARTY_GUIDE_RE.test(raw)) {
        add('HD05-HDR-01', 'WARNING', 'Căn cứ thể thức Đảng đã hết hiệu lực', 'Nội dung căn cứ', 'Văn bản hướng dẫn thể thức cũ', 'Hướng dẫn số 05-HD/VPTW ngày 27/5/2026 & Quy định 399-QĐ/TW', 'Hướng dẫn 05-HD/VPTW (27/5/2026)', true);
      }
    } else {
      if (!/CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM/.test(raw)) {
        add('ND30-HDR-01', 'ERROR', 'Quốc hiệu', 'Đầu trang', '(Thiếu Quốc hiệu)', 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', 'NĐ 30/2020/NĐ-CP — Phụ lục I, Phần II, Mục 1', true);
      }
      if (!/Độc lập\s*[-–—]\s*Tự do\s*[-–—]\s*Hạnh phúc/.test(raw)) {
        add('ND30-HDR-01', 'ERROR', 'Tiêu ngữ', 'Đầu trang', '(Thiếu hoặc sai định dạng Tiêu ngữ)', 'Độc lập - Tự do - Hạnh phúc', 'NĐ 30/2020/NĐ-CP — Phụ lục I, Phần II, Mục 1', true);
      }
      if (!/(ỦY BAN NHÂN DÂN|HỘI ĐỒNG NHÂN DÂN|UBND|HĐND|SỞ\s+[A-ZÀ-Ỹ]|PHÒNG\s+[A-ZÀ-Ỹ]|BỘ\s+[A-ZÀ-Ỹ]|BAN\s+[A-ZÀ-Ỹ])/i.test(raw)) {
        add('ND30-ORG-01', 'WARNING', 'Tên cơ quan ban hành', 'Đầu trang', '(Chưa phát hiện tên cơ quan ban hành)', 'ỦY BAN NHÂN DÂN ...', 'NĐ 30/2020/NĐ-CP — Phụ lục I, Phần II, Mục 2', false);
      }
      if (!/\bSố\s*:\s*[0-9.\/A-ZĐa-zđ-]+/i.test(raw)) {
        add('ND30-NUM-01', 'WARNING', 'Số và ký hiệu văn bản hành chính', 'Đầu trang', '(Thiếu hoặc sai định dạng Số: .../KÝ HIỆU)', 'Số: .../UBND-VP', 'NĐ 30/2020/NĐ-CP — Phụ lục I, Phần II, Mục 3', false);
      }
      if (!/(QUYẾT ĐỊNH|BÁO CÁO|KẾ HOẠCH|TỜ TRÌNH|THÔNG BÁO|BIÊN BẢN|CHƯƠNG TRÌNH|NGHỊ QUYẾT|V\/v\s+)/i.test(raw)) {
        add('ND30-TYPE-01', 'REVIEW_REQUIRED', 'Tên loại / Trích yếu văn bản', 'Phần tiêu đề', '(Chưa rõ tên loại hoặc V/v)', 'Ghi tên loại IN HOA ĐẬM hoặc V/v ... đối với Công văn', 'NĐ 30/2020/NĐ-CP — Phụ lục I, Phần II, Mục 5', false);
      }
      if (/\b(T\/M|K\/T|T\/L)\s+/.test(raw)) {
        add('ND30-SIGN-01', 'WARNING', 'Quyền hạn ký dùng ký hiệu văn bản Đảng', 'Phần chữ ký', 'T/M / K/T / T/L', 'TM., KT., TL. (chuẩn Nghị định 30/2020)', 'NĐ 30/2020/NĐ-CP — Phụ lục I, Phần II, Mục 7', true);
      }
      if (!/Nơi nhận\s*:/i.test(raw)) {
        add('ND30-RECIP-01', 'REVIEW_REQUIRED', 'Nơi nhận', 'Cuối văn bản', '(Thiếu mục Nơi nhận:)', 'Nơi nhận:\n- Như trên;\n- Lưu: VT.', 'NĐ 30/2020/NĐ-CP — Phụ lục I, Phần II, Mục 8', false);
      }
    }

    // 6. Định dạng ngày 01–09 và tháng 01–02 (COMMON-DATE-01)
    const dateRe = /ngày\s+(\d{1,2})\s+tháng\s+(\d{1,2})\s+năm\s+(\d{4})/gi;
    let dm;
    while ((dm = dateRe.exec(raw)) !== null) {
      const dStr = dm[1], mStr = dm[2], yStr = dm[3];
      const dNum = parseInt(dStr, 10), mNum = parseInt(mStr, 10);
      const needPadDay = (dNum >= 1 && dNum <= 9 && dStr.length === 1);
      const needPadMon = ((mNum === 1 || mNum === 2) && mStr.length === 1);
      if (needPadDay || needPadMon) {
        const fixedDay = (dNum >= 1 && dNum <= 9) ? ('0' + dNum) : dStr;
        const fixedMon = (mNum === 1 || mNum === 2) ? ('0' + mNum) : mStr;
        add(
          'COMMON-DATE-01',
          'WARNING',
          'Ngày tháng ban hành',
          'Dòng địa danh & ngày tháng',
          dm[0],
          `ngày ${fixedDay} tháng ${fixedMon} năm ${yStr}`,
          'NĐ 30/2020/NĐ-CP — Phụ lục I, Phần II, Mục 4 (ngày 01–09, tháng 01–02 phải có số 0 đứng trước)',
          true
        );
      }
    }

    // 7. Dấu kết thúc nội dung ./. (COMMON-END-MARK)
    if (raw.length > 180 && !/\.\/\./.test(raw)) {
      add('COMMON-END-MARK', 'SUGGESTION', 'Dấu kết thúc nội dung', 'Cuối phần nội dung', '(Không thấy ./. )', 'Thêm ./. vào cuối đoạn nội dung cuối cùng', 'NĐ 30/2020/NĐ-CP & 05-HD/VPTW', true);
    }

    const counts = { ERROR: 0, WARNING: 0, SUGGESTION: 0, REVIEW_REQUIRED: 0, INFO: 0 };
    findings.forEach(f => { if (counts[f.severity] !== undefined) counts[f.severity]++; });
    const score = Math.max(0, 100 - counts.ERROR * 18 - counts.WARNING * 7 - counts.REVIEW_REQUIRED * 4 - counts.SUGGESTION * 1);

    return {
      rulesVersion: RULES_VERSION,
      standard: mode,
      standardName: mode === 'HD05_VPTW' ? 'Hướng dẫn 05-HD/VPTW (27/5/2026) & 399-QĐ/TW' : 'Nghị định 30/2020/NĐ-CP',
      score,
      counts,
      findings
    };
  }

  global.VbtmRuleEngine = {
    RULES_VERSION,
    detectDocStandard,
    evaluateDocument
  };
})(typeof window !== 'undefined' ? window : globalThis);

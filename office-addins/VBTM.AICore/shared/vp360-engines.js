/**
 * VP360 Smart Office 4.1.0-rc.1 — Unified Shared Business Core Engines
 * Clean-room, zero external npm dependencies, 100% Offline-First, deterministic.
 * Modules:
 *  1. RecurrenceEngine (TASK-02): RRULE-compatible periodic task generator (leap year, month-end, holidays, idempotent)
 *  2. KpiEngine (KPI-01): Deterministic SQLite task/doc KPI calculator (N/A on 0 denominator, never auto-ranks staff)
 *  3. VietnamLunarCalendar (CAL-01): UTC+7 Vietnamese Lunar Calendar (astronomical Julian Day + New Moon) & Official Holidays (Điều 112 BLLĐ)
 *  4. MoneyToWords (TOOL-01): BigInt-exact Vietnamese currency reader (handles > Number.MAX_SAFE_INTEGER, negative, decimals, styles)
 *  5. AiTextCleaner (TOOL-02): Deterministic Markdown/AI cleaner + XSS sanitizer + 100% idempotent
 *  6. ExcelSpellEngine (SPELL-XLS-01): Shared Vietnamese spell checker with strict formula/number/date/code protection
 *  7. SignatureGuard (DOC-SIGN-01): Detects TM./KT./TUQ./TL./Q. signature blocks & digital signatures
 *  8. WpsOfficeAdapter (WPS-01): Host capability detector & adapter contract (MS Office / WPS / OpenXML File)
 */
(function (global) {
  'use strict';

  // =========================================================================
  // 1. MONEY TO WORDS (TOOL-01) — Exact BigInt Vietnamese Currency Reader
  // =========================================================================
  const DIGITS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];

  function readThreeDigits(num, isFirstGroup, style) {
    const h = Math.floor(num / 100);
    const t = Math.floor((num % 100) / 10);
    const u = num % 10;
    const linhWord = style === 'thongthuong' ? 'lẻ' : 'linh';
    const parts = [];

    if (h > 0 || !isFirstGroup) {
      parts.push(DIGITS[h] + ' trăm');
    }
    if (t > 1) {
      parts.push(DIGITS[t] + ' mươi');
      if (u === 1) parts.push('mốt');
      else if (u === 4 && style === 'thongthuong') parts.push('tư');
      else if (u === 5) parts.push('lăm');
      else if (u > 0) parts.push(DIGITS[u]);
    } else if (t === 1) {
      parts.push('mười');
      if (u === 5) parts.push('lăm');
      else if (u > 0) parts.push(DIGITS[u]);
    } else {
      if (u > 0) {
        if (h > 0 || !isFirstGroup) parts.push(linhWord);
        parts.push(DIGITS[u]);
      }
    }
    return parts.join(' ').trim();
  }

  function numberToVietnameseWords(input, opts) {
    const options = Object.assign({ currency: 'đồng', style: 'hanhchinh', locale: 'vi-VN' }, opts || {});
    let raw = String(input == null ? '' : input).trim();
    if (!raw) return { ok: false, error: 'Chưa nhập số cần đọc.' };

    // Strip currency suffixes if pasted
    raw = raw.replace(/\s*(vnđ|vnd|đồng|đ)\s*$/i, '').replace(/\s+/g, '');
    let isNeg = false;
    if (raw.startsWith('-')) { isNeg = true; raw = raw.slice(1); }
    else if (raw.startsWith('+')) { raw = raw.slice(1); }

    // Locale-aware thousands vs decimal parsing (default vi-VN: '.' thousands, ',' decimal)
    let intPartStr = raw;
    let decPartStr = '';
    if (options.locale === 'en-US') {
      intPartStr = raw.replace(/,/g, '');
      const dotIdx = intPartStr.indexOf('.');
      if (dotIdx >= 0) { decPartStr = intPartStr.slice(dotIdx + 1); intPartStr = intPartStr.slice(0, dotIdx); }
    } else {
      // vi-VN: if comma exists -> decimal; dots are thousands separators
      const commaIdx = raw.indexOf(',');
      if (commaIdx >= 0) {
        intPartStr = raw.slice(0, commaIdx).replace(/\./g, '');
        decPartStr = raw.slice(commaIdx + 1).replace(/\./g, '');
      } else {
        // Check ambiguous single dot with 1-2 digits after it (e.g. 12.5 vs 12.500)
        const dots = raw.match(/\./g);
        if (dots && dots.length === 1 && /\.\d{1,2}$/.test(raw)) {
          const p = raw.split('.');
          intPartStr = p[0]; decPartStr = p[1];
        } else {
          intPartStr = raw.replace(/\./g, '');
        }
      }
    }

    if (!/^\d+$/.test(intPartStr) || (decPartStr && !/^\d+$/.test(decPartStr))) {
      return { ok: false, error: 'Định dạng số không hợp lệ hoặc mơ hồ — vui lòng kiểm tra dấu phân cách.' };
    }

    let n = BigInt(intPartStr);
    const thousandWord = options.style === 'thongthuong' ? 'ngàn' : 'nghìn';
    const unitNames = ['', thousandWord, 'triệu', 'tỷ'];

    let words = '';
    if (n === 0n) {
      words = 'không';
    } else {
      // Split into 3-digit groups from right to left using BigInt (arbitrary precision!)
      const groups = [];
      let tmp = n;
      while (tmp > 0n) {
        groups.push(Number(tmp % 1000n));
        tmp = tmp / 1000n;
      }
      const chunks = [];
      for (let i = groups.length - 1; i >= 0; i--) {
        const gVal = groups[i];
        const unitIdx = i % 3;
        const billionCount = Math.floor(i / 3);
        if (gVal > 0) {
          const isFirst = chunks.length === 0;
          let txt = readThreeDigits(gVal, isFirst, options.style);
          if (unitIdx > 0) txt += ' ' + unitNames[unitIdx];
          if (unitIdx === 0 && billionCount > 0) {
            txt += ' ' + Array(billionCount).fill('tỷ').join(' ');
          }
          chunks.push(txt.trim());
        } else if (unitIdx === 0 && billionCount > 0 && chunks.length > 0) {
          // Preserve "tỷ" marker if previous non-zero group was in this billion block
          const hasHigherInBlock = (i + 1 < groups.length && groups[i + 1] > 0) || (i + 2 < groups.length && groups[i + 2] > 0);
          if (hasHigherInBlock) chunks.push('tỷ');
        }
      }
      words = chunks.join(' ').replace(/\s+/g, ' ').trim();
    }

    if (decPartStr && /^0+$/.test(decPartStr) === false) {
      const decWords = decPartStr.split('').map(d => DIGITS[Number(d)]).join(' ');
      words += ' phẩy ' + decWords;
    }

    if (isNeg) words = 'âm ' + words;
    if (options.currency) words = words + ' ' + options.currency;
    words = words.charAt(0).toUpperCase() + words.slice(1) + '.';

    return {
      ok: true,
      input: String(input),
      normalizedInt: (isNeg ? '-' : '') + intPartStr + (decPartStr ? ',' + decPartStr : ''),
      words,
      style: options.style,
      usedBigInt: true
    };
  }

  // =========================================================================
  // 2. AI TEXT CLEANER (TOOL-02) — Plain-Text Output Guarantee, Anti-Bypass XSS, 100% Idempotent
  // =========================================================================
  function decodeHtmlEntitiesIterative(str) {
    let s = String(str || '');
    for (let pass = 0; pass < 4; pass++) {
      const prev = s;
      s = s
        .replace(/&#x([0-9a-f]+);?/gi, (_, hex) => {
          const cp = parseInt(hex, 16);
          return (cp >= 32 && cp <= 0x10FFFF) ? String.fromCodePoint(cp) : '';
        })
        .replace(/&#(\d+);?/g, (_, dec) => {
          const cp = parseInt(dec, 10);
          return (cp >= 32 && cp <= 0x10FFFF) ? String.fromCodePoint(cp) : '';
        })
        .replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"')
        .replace(/&apos;/gi, "'").replace(/&amp;/gi, '&');
      if (s === prev) break;
    }
    return s;
  }

  function stripUnsafeHtml(input) {
    // Plain-text extraction with iterative fixed-point removal of dangerous blocks,
    // nested/malformed tags, SVG/MathML, iframe/srcdoc, event handlers & dangerous URI schemes.
    let s = decodeHtmlEntitiesIterative(input);
    for (let pass = 0; pass < 6; pass++) {
      const prev = s;
      s = s.replace(/<(script|style|iframe|object|embed|svg|math|noscript|template)[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
      s = s.replace(/<[^>]*>/g, '');
      s = s.replace(/(?:java\s*script|vb\s*script)\s*:|data\s*:\s*text\/html\s*[,;:]?/gi, '');
      s = s.replace(/\b(?:on[a-z]{2,20}|srcdoc|formaction)\s*=/gi, '');
      if (s === prev) break;
    }
    // Strip any stray unclosed '<' tag fragments like "<img src=x onerror=alert(1)"
    s = s.replace(/<[a-z!/][^>\n]*/gi, '');
    return s;
  }

  function cleanAiText(input, opts) {
    const options = Object.assign({ mode: 'admin', keepLinks: false }, opts || {});
    let text = String(input || '').normalize('NFC').replace(/\r\n?/g, '\n');

    // Always sanitize HTML/XSS first
    text = stripUnsafeHtml(text);

    // Protect code fences only by stripping fence markers, preserving inner content
    text = text.replace(/^```[a-zA-Z0-9_-]*\s*$/gm, '');

    // Links: [label](url) -> label (or label (url) if keepLinks)
    text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, (_, label, url) =>
      options.keepLinks ? `${label} (${url})` : label
    );
    // Strip javascript: markdown links completely
    text = text.replace(/\[([^\]]+)\]\(\s*javascript:[^)]*\)/gi, '$1');

    // Bold & italic markers (**text**, __text__, *text*) without breaking math like 2 * 3 = 6
    text = text.replace(/\*\*([^\n*]+?)\*\*/g, '$1');
    text = text.replace(/__([^\n_]+?)__/g, '$1');
    text = text.replace(/(^|[\s(])\*([^\s*\n][^*\n]*?[^\s*\n]?)\*(?=[\s.,;:!?)"]|$)/gm, '$1$2');
    text = text.replace(/`([^`\n]+)`/g, '$1');

    // Process line by line to preserve business symbols, doc numbers, formulas, tables
    const lines = text.split('\n').map(line => {
      let l = line.replace(/\t/g, ' ').replace(/[ \u00A0]+/g, ' ').trimEnd();
      // Headings: only strip markdown heading marker "# " (require space after # so "#123" is preserved!)
      if (/^#{1,6}\s+/.test(l)) {
        l = l.replace(/^#{1,6}\s+/, '').trim();
        if (options.mode === 'admin') l = l.toUpperCase();
      }
      // Horizontal rules
      if (/^\s*([-*_])\1{2,}\s*$/.test(l)) return '';
      // Blockquotes
      if (/^>\s?/.test(l)) l = l.replace(/^>\s?/, '');
      // Bullet lists: normalize "* item" or "+ item" to "- item" (standard VN admin bullet)
      if (/^\s*[*+]\s+/.test(l)) l = l.replace(/^\s*[*+]\s+/, '- ');
      // Normalize space before punctuation (not inside numbers/URLs)
      l = l.replace(/\s+([,;:.!?])(?=\s|$)/g, '$1');
      return l;
    });

    // Collapse 3+ consecutive blank lines into at most 1 blank line
    const out = lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
    return {
      ok: true,
      mode: options.mode,
      originalLength: String(input || '').length,
      cleanedLength: out.length,
      cleanedText: out
    };
  }

  // =========================================================================
  // 3. VIETNAMESE LUNAR CALENDAR UTC+7 & OFFICIAL HOLIDAYS (CAL-01)
  // Astronomical algorithm (Julian Day + New Moon + Sun Longitude, UTC+7)
  // =========================================================================
  const PI = Math.PI;
  function INT(d) { return Math.floor(d); }

  function jdFromDate(dd, mm, yy) {
    const a = INT((14 - mm) / 12);
    const y = yy + 4800 - a;
    const m = mm + 12 * a - 3;
    let jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045;
    if (jd < 2299161) jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083;
    return jd;
  }

  function jdToDate(jd) {
    let a, b, c;
    if (jd > 2299160) {
      a = jd + 32044;
      b = INT((4 * a + 3) / 146097);
      c = a - INT((b * 146097) / 4);
    } else {
      b = 0; c = jd + 32082;
    }
    const d = INT((4 * c + 3) / 1461);
    const e = c - INT((1461 * d) / 4);
    const m = INT((5 * e + 2) / 153);
    const day = e - INT((153 * m + 2) / 5) + 1;
    const month = m + 3 - 12 * INT(m / 10);
    const year = b * 100 + d - 4800 + INT(m / 10);
    return { day, month, year };
  }

  function getNewMoonDay(k, timeZone) {
    const T = k / 1236.85;
    const T2 = T * T, T3 = T2 * T;
    const dr = PI / 180;
    let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
    Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
    const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
    const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
    const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
    let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
    C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
    C1 -= 0.0004 * Math.sin(dr * 3 * Mpr);
    C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
    C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
    C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
    C1 = C1 + 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
    const deltat = (T < -11) ? (0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3) : (-0.000278 + 0.000265 * T + 0.000262 * T2);
    const JdNew = Jd1 + C1 - deltat;
    return INT(JdNew + 0.5 + timeZone / 24);
  }

  function getSunLongitude(jdn, timeZone) {
    const T = (jdn - 2451545.5 - timeZone / 24) / 36525;
    const T2 = T * T;
    const dr = PI / 180;
    const M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
    const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
    let DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
    DL += (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M);
    let L = (L0 + DL) * dr;
    L = L - PI * 2 * INT(L / (PI * 2));
    return INT((L / PI) * 6);
  }

  function getLunarMonth11(yy, timeZone) {
    const off = jdFromDate(31, 12, yy) - 2415021;
    const k = INT(off / 29.530588853);
    let nm = getNewMoonDay(k, timeZone);
    if (getSunLongitude(nm, timeZone) >= 9) nm = getNewMoonDay(k - 1, timeZone);
    return nm;
  }

  function getLeapMonthOffset(a11, timeZone) {
    const k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5);
    let last = 0, i = 1;
    let arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
    do { last = arc; i++; arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone); }
    while (arc !== last && i < 14);
    return i - 1;
  }

  const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
  const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];

  function solarToLunar(dd, mm, yy, timeZone = 7) {
    const dayNumber = jdFromDate(dd, mm, yy);
    const k = INT((dayNumber - 2415021.076998695) / 29.530588853);
    let monthStart = getNewMoonDay(k + 1, timeZone);
    if (monthStart > dayNumber) monthStart = getNewMoonDay(k, timeZone);
    let a11 = getLunarMonth11(yy, timeZone);
    let b11 = a11;
    let lunarYear;
    if (a11 >= monthStart) { lunarYear = yy; a11 = getLunarMonth11(yy - 1, timeZone); }
    else { lunarYear = yy + 1; b11 = getLunarMonth11(yy + 1, timeZone); }
    const lunarDay = dayNumber - monthStart + 1;
    const diff = INT((monthStart - a11) / 29);
    let lunarLeap = false;
    let lunarMonth = diff + 11;
    if (b11 - a11 > 365) {
      const leapMonthDiff = getLeapMonthOffset(a11, timeZone);
      if (diff >= leapMonthDiff) {
        lunarMonth = diff + 10;
        if (diff === leapMonthDiff) lunarLeap = true;
      }
    }
    if (lunarMonth > 12) lunarMonth -= 12;
    if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;
    const yearName = `${CAN[(lunarYear + 6) % 10]} ${CHI[(lunarYear + 8) % 12]}`;
    return { day: lunarDay, month: lunarMonth, year: lunarYear, isLeapMonth: lunarLeap, yearName, timeZone: 'UTC+7' };
  }

  function lunarToSolar(lunarDay, lunarMonth, lunarYear, lunarLeap = false, timeZone = 7) {
    let a11, b11;
    if (lunarMonth < 11) { a11 = getLunarMonth11(lunarYear - 1, timeZone); b11 = getLunarMonth11(lunarYear, timeZone); }
    else { a11 = getLunarMonth11(lunarYear, timeZone); b11 = getLunarMonth11(lunarYear + 1, timeZone); }
    let off = lunarMonth - 11;
    if (off < 0) off += 12;
    if (b11 - a11 > 365) {
      const leapOff = getLeapMonthOffset(a11, timeZone);
      let leapMonth = leapOff - 2;
      if (leapMonth < 0) leapMonth += 12;
      if (lunarLeap && lunarMonth !== leapMonth) return null;
      if (lunarLeap || off >= leapOff) off += 1;
    }
    const k = INT(0.5 + (a11 - 2415021.076998695) / 29.530588853);
    const monthStart = getNewMoonDay(k + off, timeZone);
    return jdToDate(monthStart + lunarDay - 1);
  }

  function getDefaultVietnamHolidays(year) {
    const y = Number(year) || new Date().getFullYear();
    const pad = n => String(n).padStart(2, '0');
    const fmt = d => `${d.year}-${pad(d.month)}-${pad(d.day)}`;
    const tet1 = lunarToSolar(1, 1, y, false, 7);
    const hungVuong = lunarToSolar(10, 3, y, false, 7);
    const holidays = [
      { year: y, name: 'Tết Dương lịch', startDate: `${y}-01-01`, endDate: `${y}-01-01`, category: 'statutory_holiday', isDayOff: true, scope: 'Toàn quốc', source: 'Điều 112 Bộ luật Lao động 2019', verifiedAt: '2026-12-04', status: 'official' },
      { year: y, name: 'Tết Nguyên đán (Mùng 1 Âm lịch)', startDate: fmt(tet1), endDate: fmt(tet1), category: 'statutory_holiday', isDayOff: true, scope: 'Toàn quốc', source: 'Điều 112 BLLĐ 2019 (lịch nghỉ chi tiết theo Thông báo Chính phủ từng năm)', verifiedAt: '2026-12-04', status: 'official_base' },
      { year: y, name: 'Ngày thành lập Đảng Cộng sản Việt Nam', startDate: `${y}-02-03`, endDate: `${y}-02-03`, category: 'commemoration', isDayOff: false, scope: 'Toàn quốc', source: 'Ngày kỷ niệm lịch sử', verifiedAt: '2026-12-04', status: 'official' },
      { year: y, name: 'Giỗ Tổ Hùng Vương (10/3 Âm lịch)', startDate: fmt(hungVuong), endDate: fmt(hungVuong), category: 'statutory_holiday', isDayOff: true, scope: 'Toàn quốc', source: 'Điều 112 Bộ luật Lao động 2019', verifiedAt: '2026-12-04', status: 'official' },
      { year: y, name: 'Ngày Giải phóng miền Nam, thống nhất đất nước', startDate: `${y}-04-30`, endDate: `${y}-04-30`, category: 'statutory_holiday', isDayOff: true, scope: 'Toàn quốc', source: 'Điều 112 Bộ luật Lao động 2019', verifiedAt: '2026-12-04', status: 'official' },
      { year: y, name: 'Ngày Quốc tế Lao động', startDate: `${y}-05-01`, endDate: `${y}-05-01`, category: 'statutory_holiday', isDayOff: true, scope: 'Toàn quốc', source: 'Điều 112 Bộ luật Lao động 2019', verifiedAt: '2026-12-04', status: 'official' },
      { year: y, name: 'Ngày Quốc khánh nước CHXHCN Việt Nam', startDate: `${y}-09-02`, endDate: `${y}-09-02`, category: 'statutory_holiday', isDayOff: true, scope: 'Toàn quốc', source: 'Điều 112 BLLĐ 2019 (ngày nghỉ liền kề theo Thông báo hằng năm)', verifiedAt: '2026-12-04', status: 'official_base' }
    ];
    return holidays;
  }

  // =========================================================================
  // 4. RECURRENCE ENGINE (TASK-02) — RRULE-compatible, Holiday & Leap-Year Safe
  // =========================================================================
  function parseIsoDate(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
    if (!m) return null;
    return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  }
  function fmtIsoDate(d) {
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
  }
  function daysInMonthUtc(year, month0) {
    return new Date(Date.UTC(year, month0 + 1, 0)).getUTCDate();
  }

  function generateRecurrenceDates(rule, opts) {
    const start = parseIsoDate(rule.startDate);
    if (!start) return [];
    const end = rule.endDate ? parseIsoDate(rule.endDate) : null;
    const maxCount = Math.min(Number(rule.count || (opts && opts.maxCount) || 12), 366);
    const freq = String(rule.frequency || 'MONTHLY').toUpperCase();
    const interval = Math.max(1, Number(rule.interval || 1));
    const holidaySet = new Set((opts && opts.holidayDates) || []);
    const exceptionSet = new Set(rule.exceptions || []);
    const holidayPolicy = rule.holidayPolicy || 'keep'; // keep | prev_workday | next_workday | skip

    const isOff = (d) => d.getUTCDay() === 0 || d.getUTCDay() === 6 || holidaySet.has(fmtIsoDate(d));
    const shiftHoliday = (d) => {
      const iso = fmtIsoDate(d);
      if (!holidaySet.has(iso) && !(freq === 'WORKDAY' && isOff(d))) return d;
      if (holidayPolicy === 'keep') return d;
      if (holidayPolicy === 'skip') return null;
      const step = holidayPolicy === 'prev_workday' ? -1 : 1;
      const cur = new Date(d.getTime());
      for (let guard = 0; guard < 15; guard++) {
        cur.setUTCDate(cur.getUTCDate() + step);
        if (!isOff(cur)) return cur;
      }
      return d;
    };

    const out = [];
    let cur = new Date(start.getTime());
    const anchorDay = start.getUTCDate();

    for (let stepIdx = 0; stepIdx < 1000 && out.length < maxCount; stepIdx++) {
      if (stepIdx > 0) {
        if (freq === 'DAILY') cur.setUTCDate(cur.getUTCDate() + interval);
        else if (freq === 'WORKDAY') {
          do { cur.setUTCDate(cur.getUTCDate() + 1); } while (cur.getUTCDay() === 0 || cur.getUTCDay() === 6);
        }
        else if (freq === 'WEEKLY') cur.setUTCDate(cur.getUTCDate() + 7 * interval);
        else if (freq === 'MONTHLY' || freq === 'MONTH_END') {
          const nextM = cur.getUTCMonth() + interval;
          const y = cur.getUTCFullYear() + Math.floor(nextM / 12);
          const m = ((nextM % 12) + 12) % 12;
          const dim = daysInMonthUtc(y, m);
          const targetDay = freq === 'MONTH_END' ? dim : Math.min(anchorDay, dim);
          cur = new Date(Date.UTC(y, m, targetDay));
        }
        else if (freq === 'QUARTERLY') {
          const nextM = cur.getUTCMonth() + 3 * interval;
          const y = cur.getUTCFullYear() + Math.floor(nextM / 12);
          const m = ((nextM % 12) + 12) % 12;
          const dim = daysInMonthUtc(y, m);
          cur = new Date(Date.UTC(y, m, Math.min(anchorDay, dim)));
        }
        else if (freq === 'YEARLY') {
          const y = cur.getUTCFullYear() + interval;
          const m = cur.getUTCMonth();
          const dim = daysInMonthUtc(y, m);
          cur = new Date(Date.UTC(y, m, Math.min(anchorDay, dim)));
        }
      }

      if (end && cur > end) break;
      const rawIso = fmtIsoDate(cur);
      if (exceptionSet.has(rawIso)) continue;
      const adjusted = shiftHoliday(cur);
      if (!adjusted) continue;
      const adjIso = fmtIsoDate(adjusted);
      out.push({ periodKey: rawIso, dueDate: adjIso, shifted: adjIso !== rawIso });
    }
    return out;
  }

  // =========================================================================
  // 5. KPI ENGINE (KPI-01) — Deterministic, Zero Hardcode, N/A on 0 Denominator
  // =========================================================================
  function computeKpiSummary(tasks, docs, opts) {
    const today = (opts && opts.asOfDate) || new Date().toISOString().slice(0, 10);
    const list = Array.isArray(tasks) ? tasks : [];
    const valid = list.filter(t => t.status !== 'Đã hủy' && !t.archived);
    const cancelled = list.filter(t => t.status === 'Đã hủy');
    const paused = valid.filter(t => t.status === 'Tạm dừng');
    const completed = valid.filter(t => t.status === 'Hoàn thành' || t.kanbanStatus === 'Hoàn thành');
    const open = valid.filter(t => t.status !== 'Hoàn thành' && t.kanbanStatus !== 'Hoàn thành' && t.status !== 'Tạm dừng');

    const completedWithDue = completed.filter(t => Boolean(t.dueDate));
    const onTime = completedWithDue.filter(t => (t.completedAt || t.updatedAt || today).slice(0, 10) <= t.dueDate);
    const late = completedWithDue.filter(t => (t.completedAt || t.updatedAt || today).slice(0, 10) > t.dueDate);

    const openWithDue = open.filter(t => Boolean(t.dueDate));
    const overdueOpen = openWithDue.filter(t => t.dueDate < today);

    const pct = (num, den) => den > 0 ? +((num / den) * 100).toFixed(2) : null;
    const docsProcessed = Array.isArray(docs) ? docs.filter(d => d.status === 'Hoàn thành').length : 0;

    return {
      asOfDate: today,
      disclaimer: 'Số liệu thống kê nghiệp vụ xác định từ SQLite; không phải kết luận xếp loại cán bộ chính thức.',
      counts: {
        totalValid: valid.length,
        completed: completed.length,
        completedOnTime: onTime.length,
        completedLate: late.length,
        inProgress: open.length,
        overdueOpen: overdueOpen.length,
        paused: paused.length,
        cancelled: cancelled.length,
        docsTotal: Array.isArray(docs) ? docs.length : 0,
        docsProcessed
      },
      rates: {
        completionRate: pct(completed.length, valid.length),
        onTimeRate: pct(onTime.length, completedWithDue.length),
        overdueOpenRate: pct(overdueOpen.length, openWithDue.length)
      },
      sourceTaskIds: valid.map(t => t.id)
    };
  }

  // =========================================================================
  // 6. EXCEL SPELL ENGINE (SPELL-XLS-01) — Strict Formula/Number/Entity Guard
  // =========================================================================
  const EXCEL_TYPO_RULES = [
    ['bổ xung', 'bổ sung'], ['sử lý', 'xử lý'], ['xử dụng', 'sử dụng'],
    ['chính sác', 'chính xác'], ['kiểm xoát', 'kiểm soát'], ['rà xoát', 'rà soát'],
    ['ngân xách', 'ngân sách'], ['chính xách', 'chính sách'], ['sác định', 'xác định'],
    ['suất sắc', 'xuất sắc'], ['sản suất', 'sản xuất'], ['đề suất', 'đề xuất'],
    ['sơ xuất', 'sơ suất'], ['chiển khai', 'triển khai'], ['chủ chương', 'chủ trương'],
    ['khẩn chương', 'khẩn trương'], ['tập chung', 'tập trung'], ['hổ trợ', 'hỗ trợ'],
    ['chuẫn hóa', 'chuẩn hóa'], ['kỷ thuật', 'kỹ thuật'], ['lỉnh vực', 'lĩnh vực'],
    ['chặc chẽ', 'chặt chẽ'], ['sát nhập', 'sáp nhập'], ['xát nhập', 'sáp nhập'],
    ['kế hoạc', 'kế hoạch'], ['năng xuất', 'năng suất'], ['chia sẽ', 'chia sẻ'],
    ['sữa chữa', 'sửa chữa'], ['đưọc', 'được'], ['ngưòi', 'người']
  ];

  function checkExcelCells(cells) {
    const findings = [];
    let skippedProtected = 0;
    for (const c of (Array.isArray(cells) ? cells : [])) {
      const val = c.value;
      const formula = String(c.formula || '');
      // STRICT PROTECTION: never modify formulas, numbers, booleans, dates, codes, emails, URLs, locked cells!
      if (c.locked || formula.startsWith('=') || typeof val !== 'string') { skippedProtected++; continue; }
      const txt = val.normalize('NFC').trim();
      if (!txt || /^[\d.,+\-%\s]+$/.test(txt) || /^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}$/.test(txt) || /@|https?:\/\//i.test(txt) || /^\d+[A-ZÀ-ỸĐ\-]*\/[A-ZÀ-ỸĐ]/i.test(txt)) {
        skippedProtected++; continue;
      }
      let suggested = txt;
      const reasons = [];
      for (const [w, r] of EXCEL_TYPO_RULES) {
        const rx = new RegExp(`(?<![A-Za-zÀ-Ỹà-ỹĐđ])${w}(?![A-Za-zÀ-Ỹà-ỹĐđ])`, 'gi');
        if (rx.test(suggested)) {
          suggested = suggested.replace(rx, r);
          reasons.push(`${w} → ${r}`);
        }
      }
      if (suggested !== txt) {
        findings.push({
          sheet: c.sheet || 'Sheet1',
          address: c.address || 'A1',
          original: txt,
          suggestion: suggested,
          reason: reasons.join('; '),
          confidence: 0.96
        });
      }
    }
    return { ok: true, checkedCells: (cells || []).length, skippedProtected, findings };
  }

  // =========================================================================
  // 7. SIGNATURE GUARD (DOC-SIGN-01) — Signature Block & Digital Sig Detector
  // =========================================================================
  const SIGN_PREFIX_RX = /^(TM\.|T\/M\.|KT\.|Q\.|TL\.|TUQ\.|CHỦ TỊCH|PHÓ CHỦ TỊCH|BÍ THƯ|PHÓ BÍ THƯ|GIÁM ĐỐC|PHÓ GIÁM ĐỐC|TRƯỞNG PHÒNG)/i;

  function detectSignatureZones(text) {
    const lines = String(text || '').normalize('NFC').split(/\r?\n/);
    const zones = [];
    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (SIGN_PREFIX_RX.test(trimmed)) {
        const endLine = Math.min(lines.length - 1, i + 4);
        zones.push({
          startLine: i + 1,
          endLine: endLine + 1,
          header: trimmed,
          snippet: lines.slice(i, endLine + 1).join('\n').trim(),
          recommendedProtection: ['keepNext', 'keepLines', 'cantSplitTableRow', 'lockTextDuringAutoNormalize']
        });
      }
    }
    return { ok: true, zoneCount: zones.length, zones };
  }

  // =========================================================================
  // 8. WPS OFFICE ADAPTER CONTRACT (WPS-01)
  // =========================================================================
  function getOfficeAndWpsCapabilities(hostProbe) {
    const p = hostProbe || {};
    return {
      adapters: [
        { id: 'MicrosoftWordAdapter', host: 'Microsoft Word', installed: Boolean(p.msWord), mode: 'Office.js Add-in + C# COM + OpenXML', status: p.msWord ? 'SUPPORTED' : 'NOT_INSTALLED' },
        { id: 'MicrosoftExcelAdapter', host: 'Microsoft Excel', installed: Boolean(p.msExcel), mode: 'Office.js Add-in + OpenXML', status: p.msExcel ? 'SUPPORTED' : 'NOT_INSTALLED' },
        { id: 'MicrosoftPowerPointAdapter', host: 'Microsoft PowerPoint', installed: Boolean(p.msPpt), mode: 'Office.js Add-in + OpenXML', status: p.msPpt ? 'SUPPORTED' : 'NOT_INSTALLED' },
        { id: 'WpsWriterAdapter', host: 'WPS Writer', installed: Boolean(p.wpsInstalled), mode: 'OpenXML (.docx) File Compatibility' + (p.wpsInstalled ? ' + WPS Host' : ''), status: p.wpsInstalled ? 'LIMITED' : 'NOT TESTED (File-Format DOCX SUPPORTED)' },
        { id: 'WpsSpreadsheetAdapter', host: 'WPS Spreadsheets', installed: Boolean(p.wpsInstalled), mode: 'OpenXML (.xlsx/.csv) File Compatibility', status: p.wpsInstalled ? 'LIMITED' : 'NOT TESTED (File-Format XLSX/CSV SUPPORTED)' },
        { id: 'WpsPresentationAdapter', host: 'WPS Presentation', installed: Boolean(p.wpsInstalled), mode: 'OpenXML (.pptx) File Compatibility', status: p.wpsInstalled ? 'LIMITED' : 'NOT TESTED' },
        { id: 'OpenXmlFileAdapter', host: 'Standalone OpenXML (No Host Required)', installed: true, mode: 'Direct C# Native OpenXML (.docx)', status: 'SUPPORTED' }
      ],
      outlookIncluded: false,
      note: 'Chỉ công bố SUPPORTED cho khả năng đã kiểm chứng; không giả lập WPS Add-in khi chưa có máy cài WPS Office thật.'
    };
  }

  const api = {
    numberToVietnameseWords,
    cleanAiText,
    stripUnsafeHtml,
    solarToLunar,
    lunarToSolar,
    getDefaultVietnamHolidays,
    generateRecurrenceDates,
    computeKpiSummary,
    checkExcelCells,
    detectSignatureZones,
    getOfficeAndWpsCapabilities
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.Vp360Engines = api;
})(typeof window !== 'undefined' ? window : globalThis);

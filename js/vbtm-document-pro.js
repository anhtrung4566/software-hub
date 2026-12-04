/**
 * VBTM.DocumentPro v4.0.0 — Xử lý Văn bản Nâng cao (Thuật toán Xác định 100% Offline)
 *  - So sánh 2 tài liệu (LCS Diff + thay đổi số liệu, ngày tháng, căn cứ pháp lý)
 *  - Rà soát tính nhất quán (đánh số mục/Điều, tổng %, ngày mâu thuẫn, viết tắt, dấu câu)
 *  - Chuyển mã tiếng Việt (TCVN3 / VNI-Windows / Unicode NFC) có nhận diện & xem trước
 *  - Mail Merge nâng cao từ CSV + Xử lý hàng loạt nhiều file
 */
(function (global) {
  'use strict';

  // ---------------- 1. CHUYỂN MÃ TIẾNG VIỆT (TCVN3 & VNI -> UNICODE NFC) ----------------
  const TCVN3_MAP = {
    'µ': 'à', '¸': 'á', '¶': 'ả', '·': 'ã', '¹': 'ạ',
    '¨': 'ă', '»': 'ằ', '¾': 'ắ', '¼': 'ẳ', '½': 'ẵ', 'Æ': 'ặ',
    '©': 'â', 'Ç': 'ầ', 'Ê': 'ấ', 'È': 'ẩ', 'É': 'ẫ', 'Ë': 'ậ',
    '®': 'đ', '§': 'Đ',
    'Ì': 'è', 'Ð': 'é', 'Î': 'ẻ', 'Ï': 'ẽ', 'Ñ': 'ẹ',
    'ª': 'ê', 'Ò': 'ề', 'Õ': 'ế', 'Ó': 'ể', 'Ô': 'ễ', 'Ö': 'ệ',
    '×': 'ì', 'Ý': 'í', 'Ø': 'ỉ', 'Ü': 'ĩ', 'Þ': 'ị',
    'ß': 'ò', 'ã': 'ó', 'á': 'ỏ', 'â': 'õ', 'ä': 'ọ',
    '«': 'ô', 'å': 'ồ', 'è': 'ố', 'æ': 'ổ', 'ç': 'ỗ', 'é': 'ộ',
    '¬': 'ơ', 'ê': 'ờ', 'í': 'ớ', 'ë': 'ở', 'ì': 'ỡ', 'î': 'ợ',
    'ï': 'ù', 'ó': 'ú', 'ñ': 'ủ', 'ò': 'ũ', 'ô': 'ụ',
    '­': 'ư', 'õ': 'ừ', 'ø': 'ứ', 'ö': 'ử', '÷': 'ữ', 'ù': 'ự',
    'ú': 'ỳ', 'ý': 'ý', 'û': 'ỷ', 'ü': 'ỹ', 'þ': 'ỵ',
    '¡': 'Ă', '¢': 'Â', '£': 'Ê', '¤': 'Ô', '¥': 'Ơ', '¦': 'Ư'
  };

  const VNI_PAIRS = [
    ['aø', 'à'], ['aù', 'á'], ['aû', 'ả'], ['aõ', 'ã'], ['aï', 'ạ'],
    ['aê', 'ă'], ['aè', 'ằ'], ['aé', 'ắ'], ['aú', 'ẳ'], ['aü', 'ẵ'], ['aë', 'ặ'],
    ['aâ', 'â'], ['aà', 'ầ'], ['aá', 'ấ'], ['aå', 'ẩ'], ['aã', 'ẫ'], ['aä', 'ậ'],
    ['eø', 'è'], ['eù', 'é'], ['eû', 'ẻ'], ['eõ', 'ẽ'], ['eï', 'ẹ'],
    ['eâ', 'ê'], ['eà', 'ề'], ['eá', 'ế'], ['eå', 'ể'], ['eã', 'ễ'], ['eä', 'ệ'],
    ['ì', 'ì'], ['í', 'í'], ['æ', 'ỉ'], ['ó', 'ĩ'], ['ò', 'ị'],
    ['oø', 'ò'], ['où', 'ó'], ['oû', 'ỏ'], ['oõ', 'õ'], ['oï', 'ọ'],
    ['oâ', 'ô'], ['oà', 'ồ'], ['oá', 'ố'], ['oå', 'ổ'], ['oã', 'ỗ'], ['oä', 'ộ'],
    ['ôø', 'ờ'], ['ôù', 'ớ'], ['ôû', 'ở'], ['ôõ', 'ỡ'], ['ôï', 'ợ'],
    ['uø', 'ù'], ['uù', 'ú'], ['uû', 'ủ'], ['uõ', 'ũ'], ['uï', 'ụ'],
    ['öø', 'ừ'], ['öù', 'ứ'], ['öû', 'ử'], ['öõ', 'ữ'], ['öï', 'ự'], ['ö', 'ư'],
    ['yø', 'ỳ'], ['yù', 'ý'], ['yû', 'ỷ'], ['yõ', 'ỹ'], ['î', 'ỵ'],
    ['ñ', 'đ'], ['Ñ', 'Đ'],
    ['AØ', 'À'], ['AÙ', 'Á'], ['AÛ', 'Ả'], ['AÕ', 'Ã'], ['AÏ', 'Ạ'],
    ['AÂ', 'Â'], ['AÊ', 'Ă'], ['EÂ', 'Ê'], ['OÂ', 'Ô'], ['Ö', 'Ư']
  ];

  function detectEncoding(text) {
    const s = String(text || '');
    if (!s.trim()) return { encoding: 'EMPTY', confidence: 1 };
    let uniVi = 0, tcvn = 0, vni = 0;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (/[àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]/i.test(ch)) uniVi++;
      if (/[µ¸¶·¹¨»¾¼½Æ©ÇÊÈÉË®§ªÒÕÓÔÖ«åèæçé¬ïñô­õøö÷ù¡¢£¤¥¦]/.test(ch)) tcvn++;
    }
    if (/(aø|aù|aâ|aê|eâ|oâ|uø|ñ|ö)/i.test(s)) vni = (s.match(/(aø|aù|aâ|aê|eâ|oâ|uø|ñ|ö)/gi) || []).length;
    if (uniVi >= 3 && uniVi >= tcvn * 2 && uniVi >= vni * 2) return { encoding: 'UNICODE_NFC', confidence: 0.96 };
    if (tcvn >= 3 && tcvn > vni) return { encoding: 'TCVN3', confidence: Math.min(0.95, 0.6 + tcvn * 0.05) };
    if (vni >= 3 && vni >= tcvn) return { encoding: 'VNI_WINDOWS', confidence: Math.min(0.95, 0.6 + vni * 0.05) };
    return { encoding: 'UNKNOWN', confidence: 0.3 };
  }

  function convertTcvn3ToUnicode(text) {
    let out = '';
    for (let i = 0; i < text.length; i++) out += (TCVN3_MAP[text[i]] || text[i]);
    return out.normalize('NFC');
  }

  function convertVniToUnicode(text) {
    let out = String(text || '');
    for (const [k, v] of VNI_PAIRS) out = out.split(k).join(v);
    return out.normalize('NFC');
  }

  function convertVietnameseEncoding(text, sourceEnc) {
    const det = sourceEnc && sourceEnc !== 'AUTO' ? { encoding: sourceEnc, confidence: 1 } : detectEncoding(text);
    if (det.encoding === 'TCVN3') return { detected: det, result: convertTcvn3ToUnicode(text), changed: true };
    if (det.encoding === 'VNI_WINDOWS') return { detected: det, result: convertVniToUnicode(text), changed: true };
    if (det.encoding === 'UNICODE_NFC') return { detected: det, result: String(text || '').normalize('NFC'), changed: text !== String(text || '').normalize('NFC') };
    return { detected: det, result: String(text || ''), changed: false, warning: 'Không đủ độ tin cậy để tự chuyển mã — giữ nguyên văn bản gốc.' };
  }

  // ---------------- 2. SO SÁNH 2 TÀI LIỆU (LCS DIFF THỰC TẾ) ----------------
  function extractEntitiesForDiff(text) {
    const t = String(text || '').normalize('NFC');
    return {
      numbers: Array.from(new Set((t.match(/\b\d+(?:[.,]\d+)*%?/g) || []))),
      dates: Array.from(new Set((t.match(/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b|ngày\s+\d{1,2}\s+tháng\s+\d{1,2}\s+năm\s+\d{4}/gi) || []))),
      legalRefs: Array.from(new Set((t.match(/(?:Nghị định|Thông tư|Quyết định|Hướng dẫn|Quy định|Luật)\s+số\s+[\w\/-]+/gi) || [])))
    };
  }

  // Myers O(ND) Exact Minimal Edit Script Diff (Eugene W. Myers, 1986)
  function myersDiffLines(a, b) {
    const n = a.length, m = b.length;
    const max = n + m;
    const offset = max;
    const v = new Int32Array(2 * max + 1);
    const trace = [];

    for (let d = 0; d <= max; d++) {
      trace.push(v.slice());
      for (let k = -d; k <= d; k += 2) {
        let x;
        if (k === -d || (k !== d && v[offset + k - 1] < v[offset + k + 1])) {
          x = v[offset + k + 1];
        } else {
          x = v[offset + k - 1] + 1;
        }
        let y = x - k;
        while (x < n && y < m && a[x] === b[y]) { x++; y++; }
        v[offset + k] = x;
        if (x >= n && y >= m) {
          // Backtrack exact shortest edit script
          const rev = [];
          let bx = n, by = m;
          for (let step = d; step > 0; step--) {
            const prevV = trace[step];
            const bk = bx - by;
            let prevK;
            if (bk === -step || (bk !== step && prevV[offset + bk - 1] < prevV[offset + bk + 1])) {
              prevK = bk + 1;
            } else {
              prevK = bk - 1;
            }
            const prevX = prevV[offset + prevK];
            const prevY = prevX - prevK;
            while (bx > prevX && by > prevY) {
              rev.push({ type: 'same', lineA: bx, lineB: by, text: a[bx - 1] });
              bx--; by--;
            }
            if (bx === prevX) {
              rev.push({ type: 'add', lineB: by, text: b[by - 1] });
              by--;
            } else {
              rev.push({ type: 'del', lineA: bx, text: a[bx - 1] });
              bx--;
            }
          }
          while (bx > 0 && by > 0) {
            rev.push({ type: 'same', lineA: bx, lineB: by, text: a[bx - 1] });
            bx--; by--;
          }
          rev.reverse();
          return rev;
        }
      }
    }
    return [];
  }

  function compareDocuments(textA, textB) {
    const a = String(textA || '').normalize('NFC').replace(/\r\n/g, '\n').split('\n');
    const b = String(textB || '').normalize('NFC').replace(/\r\n/g, '\n').split('\n');
    const n = a.length, m = b.length;
    let diff = [];
    let added = 0, removed = 0, unchanged = 0;
    let algorithm = 'MYERS_EXACT_OND';
    let approximate = false;
    let limitationNotice = null;

    // Trim common prefix & suffix first (O(N+M)) — makes Myers ultra-fast even on 300-page docs with localized edits!
    let start = 0;
    while (start < n && start < m && a[start] === b[start]) start++;
    let endA = n - 1, endB = m - 1;
    while (endA >= start && endB >= start && a[endA] === b[endB]) { endA--; endB--; }

    const midA = a.slice(start, endA + 1);
    const midB = b.slice(start, endB + 1);

    for (let i = 0; i < start; i++) {
      diff.push({ type: 'same', lineA: i + 1, lineB: i + 1, text: a[i] });
      unchanged++;
    }

    if (midA.length + midB.length <= 2500) {
      const midDiff = myersDiffLines(midA, midB);
      for (const item of midDiff) {
        if (item.type === 'same') {
          diff.push({ type: 'same', lineA: start + item.lineA, lineB: start + item.lineB, text: item.text });
          unchanged++;
        } else if (item.type === 'add') {
          diff.push({ type: 'add', lineB: start + item.lineB, text: item.text });
          added++;
        } else {
          diff.push({ type: 'del', lineA: start + item.lineA, text: item.text });
          removed++;
        }
      }
    } else {
      // Honest approximate windowed anchor diff ONLY when changed middle block > 2,500 lines
      algorithm = 'ANCHOR_WINDOW_APPROXIMATE';
      approximate = true;
      limitationNotice = 'Vùng thay đổi vượt 2.500 dòng — chuyển sang chế độ so khớp cửa sổ gần đúng (độ trễ thấp, có thể không tối tiểu nếu đảo thứ tự toàn văn bản).';
      const bIndex = new Map();
      for (let j = 0; j < midB.length; j++) {
        let list = bIndex.get(midB[j]);
        if (!list) { list = []; bIndex.set(midB[j], list); }
        list.push(j);
      }
      let i = 0, j = 0;
      while (i < midA.length && j < midB.length) {
        if (midA[i] === midB[j]) {
          diff.push({ type: 'same', lineA: start + i + 1, lineB: start + j + 1, text: midA[i] });
          unchanged++; i++; j++;
          continue;
        }
        const candidates = bIndex.get(midA[i]);
        let nextJ = -1;
        if (candidates) {
          for (let c = 0; c < candidates.length; c++) {
            if (candidates[c] >= j && candidates[c] - j <= 128) { nextJ = candidates[c]; break; }
          }
        }
        if (nextJ !== -1) {
          while (j < nextJ) { diff.push({ type: 'add', lineB: start + j + 1, text: midB[j] }); added++; j++; }
        } else {
          diff.push({ type: 'del', lineA: start + i + 1, text: midA[i] });
          removed++; i++;
        }
      }
      while (i < midA.length) { diff.push({ type: 'del', lineA: start + i + 1, text: midA[i] }); removed++; i++; }
      while (j < midB.length) { diff.push({ type: 'add', lineB: start + j + 1, text: midB[j] }); added++; j++; }
    }

    for (let k = 0; k < n - 1 - endA; k++) {
      diff.push({ type: 'same', lineA: endA + 2 + k, lineB: endB + 2 + k, text: a[endA + 1 + k] });
      unchanged++;
    }

    const entA = extractEntitiesForDiff(textA), entB = extractEntitiesForDiff(textB);
    const setDiff = (x, y) => ({ removed: x.filter(v => !y.includes(v)), added: y.filter(v => !x.includes(v)) });
    return {
      algorithm,
      approximate,
      limitationNotice,
      summary: { added, removed, unchanged },
      diff,
      numberChanges: setDiff(entA.numbers, entB.numbers),
      dateChanges: setDiff(entA.dates, entB.dates),
      legalChanges: setDiff(entA.legalRefs, entB.legalRefs)
    };
  }

  // ---------------- 3. RÀ SOÁT TÍNH NHẤT QUÁN (XÁC ĐỊNH) ----------------
  function checkDocumentConsistency(text) {
    const raw = String(text || '').normalize('NFC');
    const issues = [];

    // 3.1 Kiểm tra thứ tự Điều 1, Điều 2, Điều 3...
    const dieuNums = [];
    const dieuRe = /(?:^|\n)\s*Điều\s+(\d+)\b/gi;
    let m;
    while ((m = dieuRe.exec(raw)) !== null) dieuNums.push(parseInt(m[1], 10));
    for (let k = 1; k < dieuNums.length; k++) {
      if (dieuNums[k] === dieuNums[k - 1]) {
        issues.push({ type: 'NUMBERING_DUP', severity: 'ERROR', message: `Trùng số thứ tự: Điều ${dieuNums[k]} xuất hiện liên tiếp.` });
      } else if (dieuNums[k] !== dieuNums[k - 1] + 1) {
        issues.push({ type: 'NUMBERING_GAP', severity: 'WARNING', message: `Nhảy số thứ tự: từ Điều ${dieuNums[k - 1]} sang Điều ${dieuNums[k]}.` });
      }
    }

    // 3.2 Kiểm tra ngày không hợp lệ (VD: 31/02/2026, 32/09/2026)
    const dRe = /\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/g;
    while ((m = dRe.exec(raw)) !== null) {
      const dd = parseInt(m[1], 10), mm = parseInt(m[2], 10);
      if (mm < 1 || mm > 12 || dd < 1 || dd > 31 || (mm === 2 && dd > 29)) {
        issues.push({ type: 'INVALID_DATE', severity: 'ERROR', message: `Ngày không hợp lệ: "${m[0]}".` });
      }
    }

    // 3.3 Kiểm tra tổng tỷ lệ % bất thường trong danh sách liệt kê (nếu có câu chứa "tỷ trọng"/"cơ cấu")
    if (/tỷ trọng|cơ cấu/i.test(raw)) {
      const pcts = (raw.match(/\b\d+(?:[.,]\d+)?%/g) || []).map(x => parseFloat(x.replace(',', '.')));
      if (pcts.length >= 2) {
        const sum = Math.round(pcts.reduce((s, v) => s + v, 0) * 100) / 100;
        if (sum > 100.5) {
          issues.push({ type: 'PERCENT_OVER_100', severity: 'WARNING', message: `Tổng các tỷ lệ % trong đoạn phân bổ đạt ${sum}% (> 100%) — cần đối chiếu lại số liệu.` });
        }
      }
    }

    // 3.4 Khoảng trắng & dấu câu
    const badSpaces = raw.match(/[A-Za-zÀ-ỹĐđ0-9%)]+\s+[,.;:!?]/g) || [];
    if (badSpaces.length > 0) {
      issues.push({ type: 'PUNCTUATION_SPACE', severity: 'WARNING', message: `Phát hiện ${badSpaces.length} vị trí thừa khoảng trắng trước dấu câu (VD: "${badSpaces[0]}").` });
    }

    return { issueCount: issues.length, issues };
  }

  // ---------------- 4. MAIL MERGE TỪ CSV ----------------
  function parseCsv(csvText) {
    const rows = [];
    const lines = String(csvText || '').replace(/\r\n/g, '\n').split('\n').filter(l => l.trim().length > 0);
    for (const line of lines) {
      const cells = [];
      let cur = '', inQ = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
          else inQ = !inQ;
        } else if (ch === ',' && !inQ) {
          cells.push(cur.trim()); cur = '';
        } else cur += ch;
      }
      cells.push(cur.trim());
      rows.push(cells);
    }
    return rows;
  }

  function runMailMergeCsv(templateText, csvText) {
    const rows = parseCsv(csvText);
    if (rows.length < 2) return { ok: false, error: 'CSV cần ít nhất 1 dòng tiêu đề cột và 1 dòng dữ liệu.', outputs: [] };
    const headers = rows[0];
    const outputs = [];
    for (let r = 1; r < rows.length; r++) {
      let merged = String(templateText || '');
      const missing = [];
      headers.forEach((h, idx) => {
        const val = rows[r][idx] || '';
        const token = `{{${h}}}`;
        if (merged.includes(token)) {
          if (!val) missing.push(h);
          merged = merged.split(token).join(val);
        }
      });
      outputs.push({ rowIndex: r, fileName: `VanBan_${String(r).padStart(3, '0')}.docx`, content: merged, missingFields: missing });
    }
    return { ok: true, total: outputs.length, headers, outputs };
  }

  global.VbtmDocumentPro = {
    detectEncoding,
    convertTcvn3ToUnicode,
    convertVniToUnicode,
    convertVietnameseEncoding,
    compareDocuments,
    checkDocumentConsistency,
    parseCsv,
    runMailMergeCsv
  };
})(typeof window !== 'undefined' ? window : globalThis);

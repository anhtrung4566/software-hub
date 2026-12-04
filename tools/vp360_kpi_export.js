/**
 * VP360 Smart Office 4.1.0-rc.2 — Deterministic Real KPI Report Exporter
 * Xuất tệp thật 100% Offline (0 external npm deps):
 *  - CSV (UTF-8 BOM cho Microsoft Excel tiếng Việt)
 *  - DOCX (OpenXML chuẩn Word mở được trực tiếp bằng Microsoft Word)
 *  - XLSX (OpenXML chuẩn Excel mở được trực tiếp bằng Microsoft Excel)
 *  - PDF (PDF 1.4 hợp lệ mở được trực tiếp bằng trình đọc PDF)
 * Số liệu lấy 100% từ kpiSummary xác định (tuyệt đối không để AI tự tính lại, không xếp loại cán bộ).
 */
'use strict';

const zlib = require('zlib');

function escXml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

// Minimal CRC32 + Stored/Deflate ZIP writer (0 external deps, valid for Word & Excel!)
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[i] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function buildZipBuffer(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const e of entries) {
    const nameBuf = Buffer.from(e.name, 'utf8');
    const rawBuf = Buffer.isBuffer(e.data) ? e.data : Buffer.from(String(e.data), 'utf8');
    const compBuf = zlib.deflateRawSync(rawBuf);
    const crc = crc32(rawBuf);

    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(0, 6);
    lh.writeUInt16LE(8, 8); // deflate
    lh.writeUInt16LE(0, 10); lh.writeUInt16LE(0, 12);
    lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(compBuf.length, 18);
    lh.writeUInt32LE(rawBuf.length, 22);
    lh.writeUInt16LE(nameBuf.length, 26);
    lh.writeUInt16LE(0, 28);
    localParts.push(lh, nameBuf, compBuf);

    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0);
    ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6);
    ch.writeUInt16LE(0, 8); ch.writeUInt16LE(8, 10);
    ch.writeUInt16LE(0, 12); ch.writeUInt16LE(0, 14);
    ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(compBuf.length, 20);
    ch.writeUInt32LE(rawBuf.length, 24);
    ch.writeUInt16LE(nameBuf.length, 28);
    ch.writeUInt16LE(0, 30); ch.writeUInt16LE(0, 32);
    ch.writeUInt16LE(0, 34); ch.writeUInt16LE(0, 36);
    ch.writeUInt32LE(0, 38);
    ch.writeUInt32LE(offset, 42);
    centralParts.push(ch, nameBuf);

    offset += lh.length + nameBuf.length + compBuf.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4); eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8); eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuf, eocd]);
}

function buildKpiRows(kpi) {
  const c = kpi.counts || {};
  const r = kpi.rates || {};
  const fmtPct = v => (v == null ? 'N/A' : `${v}%`);
  return [
    ['Chỉ tiêu thống kê nghiệp vụ (VP360 KPI)', 'Giá trị thực (SQLite)'],
    ['Ngày chốt số liệu', kpi.asOfDate || ''],
    ['Tổng nhiệm vụ hợp lệ trong kỳ', String(c.totalValid ?? 0)],
    ['Nhiệm vụ đã hoàn thành', String(c.completed ?? 0)],
    ['Hoàn thành đúng hạn', String(c.completedOnTime ?? 0)],
    ['Hoàn thành trễ hạn', String(c.completedLate ?? 0)],
    ['Đang xử lý', String(c.inProgress ?? 0)],
    ['Quá hạn chưa hoàn thành', String(c.overdueOpen ?? 0)],
    ['Tạm dừng', String(c.paused ?? 0)],
    ['Đã hủy (không tính hoàn thành)', String(c.cancelled ?? 0)],
    ['Tổng công văn trong sổ', String(c.docsTotal ?? 0)],
    ['Công văn đã xử lý', String(c.docsProcessed ?? 0)],
    ['Tỷ lệ hoàn thành', fmtPct(r.completionRate)],
    ['Tỷ lệ hoàn thành đúng hạn', fmtPct(r.onTimeRate)],
    ['Tỷ lệ quá hạn chưa hoàn thành', fmtPct(r.overdueOpenRate)],
    ['Ghi chú tuân thủ', kpi.disclaimer || '']
  ];
}

function exportKpiCsv(kpi) {
  const rows = buildKpiRows(kpi);
  const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  return Buffer.from('\uFEFF' + csv, 'utf8');
}

function exportKpiDocx(kpi) {
  const rows = buildKpiRows(kpi);
  const trXml = rows.map((r, idx) => {
    const bold = idx === 0 ? '<w:b/>' : '';
    return `<w:tr>${r.map(cell => `<w:tc><w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/>${bold}<w:sz w:val="26"/></w:rPr><w:t xml:space="preserve">${escXml(cell)}</w:t></w:r></w:p></w:tc>`).join('')}</w:tr>`;
  }).join('');

  const docXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:b/><w:sz w:val="30"/></w:rPr><w:t>BÁO CÁO THỐNG KÊ NGHIỆP VỤ VP360 KPI</w:t></w:r></w:p>
    <w:tbl><w:tblPr><w:tblBorders><w:top w:val="single" w:sz="4"/><w:left w:val="single" w:sz="4"/><w:bottom w:val="single" w:sz="4"/><w:right w:val="single" w:sz="4"/><w:insideH w:val="single" w:sz="4"/><w:insideV w:val="single" w:sz="4"/></w:tblBorders></w:tblPr>${trXml}</w:tbl>
    <w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="850" w:bottom="1134" w:left="1701"/></w:sectPr>
  </w:body>
</w:document>`;

  return buildZipBuffer([
    { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>' },
    { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>' },
    { name: 'word/document.xml', data: docXml }
  ]);
}

function exportKpiXlsx(kpi) {
  const rows = buildKpiRows(kpi);
  const sheetRows = rows.map((r, rIdx) => {
    const rn = rIdx + 1;
    const isNum = rIdx >= 2 && rIdx <= 11 && /^\d+$/.test(r[1]);
    const c2 = isNum
      ? `<c r="B${rn}"><v>${r[1]}</v></c>`
      : `<c r="B${rn}" t="inlineStr"><is><t>${escXml(r[1])}</t></is></c>`;
    return `<row r="${rn}"><c r="A${rn}" t="inlineStr"><is><t>${escXml(r[0])}</t></is></c>${c2}</row>`;
  }).join('');

  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols><col min="1" max="1" width="44" customWidth="1"/><col min="2" max="2" width="32" customWidth="1"/></cols><sheetData>${sheetRows}</sheetData></worksheet>`;

  return buildZipBuffer([
    { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>' },
    { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
    { name: 'xl/workbook.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="VP360_KPI" sheetId="1" r:id="rId1"/></sheets></workbook>' },
    { name: 'xl/_rels/workbook.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>' },
    { name: 'xl/worksheets/sheet1.xml', data: sheetXml }
  ]);
}

function toAsciiSafe(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^\x20-\x7E]/g, ' ');
}

function exportKpiPdf(kpi) {
  const rows = buildKpiRows(kpi);
  const lines = ['VP360 SMART OFFICE - BAO CAO KPI (SQLite Deterministic)', '------------------------------------------------------------'];
  for (const [k, v] of rows) lines.push(`${toAsciiSafe(k)}: ${toAsciiSafe(v)}`);
  const escPdf = s => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  let y = 780;
  const contentOps = ['BT', '/F1 11 Tf'];
  for (const line of lines) {
    contentOps.push(`1 0 0 1 50 ${y} Tm (${escPdf(line)}) Tj`);
    y -= 18;
  }
  contentOps.push('ET');
  const stream = contentOps.join('\n');

  const objs = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
    `4 0 obj << /Length ${Buffer.byteLength(stream, 'ascii')} >> stream\n${stream}\nendstream endobj`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj'
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const o of objs) {
    offsets.push(Buffer.byteLength(pdf, 'ascii'));
    pdf += o + '\n';
  }
  const xrefPos = Buffer.byteLength(pdf, 'ascii');
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objs.length; i++) {
    pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  }
  pdf += `trailer << /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return Buffer.from(pdf, 'ascii');
}

module.exports = { exportKpiCsv, exportKpiDocx, exportKpiXlsx, exportKpiPdf };

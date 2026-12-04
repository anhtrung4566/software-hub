/**
 * VP360 Smart Office 4.1.0-rc.5 — Document Management, Automated Reporting & Google Sheets Sync
 * SQLite là nguồn dữ liệu chính (Single Source of Truth).
 * Hỗ trợ:
 *  - Sổ văn bản đến, Sổ văn bản đi, Văn bản nội bộ, Hồ sơ công việc
 *  - Người phụ trách, Đơn vị chủ trì/phối hợp, Hạn xử lý, Tiến độ, Kết quả, Đính kèm cục bộ, Liên kết Kanban/Reminder
 *  - Nhập CSV/Excel, Xuất XLSX (nhập trực tiếp vào Excel & Google Sheets), Xuất báo cáo Tuần/Tháng/Quý/6 tháng/Năm (DOCX, XLSX, PDF, CSV)
 *  - Đồng bộ Google Sheets một chiều mặc định (chặn Offline Lockdown & chặn văn bản Mật/Đính kèm ở Backend)
 */
'use strict';

const zlib = require('zlib');
const crypto = require('crypto');

const ALLOWED_TYPES = new Set(['incoming', 'outgoing', 'internal']);
const RESTRICTED_CLASSES = new Set(['confidential', 'secret', 'sensitive', 'restricted', 'state_secret_review']);

function escXml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function stripDiacriticsAscii(str) {
  return String(str == null ? '' : str)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .replace(/[^\x20-\x7E]/g, ' ');
}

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
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(8, 8);
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(compBuf.length, 18); lh.writeUInt32LE(rawBuf.length, 22);
    lh.writeUInt16LE(nameBuf.length, 26);
    localParts.push(lh, nameBuf, compBuf);

    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6);
    ch.writeUInt16LE(8, 10); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(compBuf.length, 20);
    ch.writeUInt32LE(rawBuf.length, 24); ch.writeUInt16LE(nameBuf.length, 28); ch.writeUInt32LE(offset, 42);
    centralParts.push(ch, nameBuf);
    offset += lh.length + nameBuf.length + compBuf.length;
  }
  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8); eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12); eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...localParts, centralBuf, eocd]);
}

function ensureDocMgmtTables(sqliteDb) {
  sqliteDb.exec(`
    CREATE TABLE IF NOT EXISTS document_register (
      id TEXT PRIMARY KEY,
      register_type TEXT NOT NULL DEFAULT 'incoming' CHECK (register_type IN ('incoming', 'outgoing', 'internal')),
      doc_number TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL,
      dossier_name TEXT NOT NULL DEFAULT '',
      sender_or_receiver TEXT NOT NULL DEFAULT '',
      owner TEXT NOT NULL DEFAULT '',
      lead_unit TEXT NOT NULL DEFAULT '',
      coord_units TEXT NOT NULL DEFAULT '',
      issue_date TEXT NOT NULL DEFAULT '',
      due_date TEXT NOT NULL DEFAULT '',
      progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
      status TEXT NOT NULL DEFAULT 'Đang xử lý',
      result_summary TEXT NOT NULL DEFAULT '',
      attachment_path TEXT NOT NULL DEFAULT '',
      linked_task_id TEXT DEFAULT NULL,
      classification TEXT NOT NULL DEFAULT 'internal',
      sync_external_id TEXT DEFAULT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_docreg_type ON document_register(register_type);
    CREATE INDEX IF NOT EXISTS idx_docreg_due ON document_register(due_date);
    CREATE INDEX IF NOT EXISTS idx_docreg_unit ON document_register(lead_unit);

    CREATE TABLE IF NOT EXISTS sheets_sync_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      direction TEXT NOT NULL DEFAULT 'one_way_push',
      spreadsheet_id TEXT NOT NULL DEFAULT '',
      exported_count INTEGER NOT NULL DEFAULT 0,
      skipped_restricted INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL,
      message TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
  `);
}

function upsertRegisterDoc(sqliteDb, payload) {
  ensureDocMgmtTables(sqliteDb);
  const now = new Date().toISOString();
  const id = payload.id || ('DOC-' + crypto.randomUUID().slice(0, 8).toUpperCase());
  const regType = ALLOWED_TYPES.has(payload.register_type) ? payload.register_type : 'incoming';
  const title = String(payload.title || '').trim();
  if (!title) throw new Error('Thiếu trích yếu / tiêu đề văn bản.');
  const progress = Math.max(0, Math.min(100, Number(payload.progress || 0)));
  const status = String(payload.status || (progress === 100 ? 'Hoàn thành' : 'Đang xử lý'));

  const stmt = sqliteDb.prepare(`
    INSERT INTO document_register (
      id, register_type, doc_number, title, dossier_name, sender_or_receiver,
      owner, lead_unit, coord_units, issue_date, due_date, progress, status,
      result_summary, attachment_path, linked_task_id, classification, sync_external_id,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      register_type=excluded.register_type,
      doc_number=excluded.doc_number,
      title=excluded.title,
      dossier_name=excluded.dossier_name,
      sender_or_receiver=excluded.sender_or_receiver,
      owner=excluded.owner,
      lead_unit=excluded.lead_unit,
      coord_units=excluded.coord_units,
      issue_date=excluded.issue_date,
      due_date=excluded.due_date,
      progress=excluded.progress,
      status=excluded.status,
      result_summary=excluded.result_summary,
      attachment_path=excluded.attachment_path,
      linked_task_id=excluded.linked_task_id,
      classification=excluded.classification,
      sync_external_id=COALESCE(excluded.sync_external_id, document_register.sync_external_id),
      updated_at=excluded.updated_at
  `);
  stmt.run(
    id, regType,
    String(payload.doc_number || ''),
    title,
    String(payload.dossier_name || ''),
    String(payload.sender_or_receiver || ''),
    String(payload.owner || ''),
    String(payload.lead_unit || ''),
    String(payload.coord_units || ''),
    String(payload.issue_date || now.slice(0, 10)),
    String(payload.due_date || ''),
    progress,
    status,
    String(payload.result_summary || ''),
    String(payload.attachment_path || ''),
    payload.linked_task_id ? String(payload.linked_task_id) : null,
    String(payload.classification || 'internal'),
    payload.sync_external_id ? String(payload.sync_external_id) : null,
    now, now
  );
  return sqliteDb.prepare('SELECT * FROM document_register WHERE id = ?').get(id);
}

function listRegisterDocs(sqliteDb, filter = {}) {
  ensureDocMgmtTables(sqliteDb);
  let sql = 'SELECT * FROM document_register WHERE 1=1';
  const params = [];
  if (filter.register_type && ALLOWED_TYPES.has(filter.register_type)) {
    sql += ' AND register_type = ?';
    params.push(filter.register_type);
  }
  if (filter.status) {
    sql += ' AND status = ?';
    params.push(String(filter.status));
  }
  if (filter.lead_unit) {
    sql += ' AND lead_unit = ?';
    params.push(String(filter.lead_unit));
  }
  sql += ' ORDER BY updated_at DESC';
  return sqliteDb.prepare(sql).all(...params);
}

function computeDocReport(docs, period = 'month', refDateStr = null) {
  const refDate = refDateStr ? new Date(refDateStr) : new Date();
  const todayIso = refDate.toISOString().slice(0, 10);
  const periodDays = { week: 7, month: 31, quarter: 92, half_year: 183, year: 366 }[period] || 31;
  const periodLabels = { week: 'Tuần', month: 'Tháng', quarter: 'Quý', half_year: '6 tháng', year: 'Năm' };

  const cutoff = new Date(refDate.getTime() - periodDays * 86400000).toISOString().slice(0, 10);
  const inPeriod = docs.filter(d => !d.issue_date || d.issue_date >= cutoff);

  let incoming = 0, outgoing = 0, internal = 0, completed = 0, overdue = 0, inProgress = 0;
  const byUnit = {};
  const byOwner = {};

  for (const d of inPeriod) {
    if (d.register_type === 'incoming') incoming++;
    else if (d.register_type === 'outgoing') outgoing++;
    else internal++;

    const isDone = d.status === 'Hoàn thành' || Number(d.progress) >= 100;
    const isOverdue = !isDone && d.due_date && d.due_date < todayIso;
    if (isDone) completed++;
    else if (isOverdue) overdue++;
    else inProgress++;

    const u = d.lead_unit || '(Chưa phân đơn vị)';
    byUnit[u] = byUnit[u] || { total: 0, completed: 0, overdue: 0 };
    byUnit[u].total++;
    if (isDone) byUnit[u].completed++;
    if (isOverdue) byUnit[u].overdue++;

    const o = d.owner || '(Chưa phân công)';
    byOwner[o] = byOwner[o] || { total: 0, completed: 0, overdue: 0 };
    byOwner[o].total++;
    if (isDone) byOwner[o].completed++;
    if (isOverdue) byOwner[o].overdue++;
  }

  const total = inPeriod.length;
  const completionRate = total > 0 ? Math.round((completed / total) * 1000) / 10 : null;
  return {
    period,
    periodLabel: periodLabels[period] || 'Tháng',
    generatedAt: new Date().toISOString(),
    referenceDate: todayIso,
    total,
    incoming,
    outgoing,
    internal,
    completed,
    inProgress,
    overdue,
    completionRate,
    byUnit,
    byOwner,
    items: inPeriod
  };
}

function buildXlsxFromRows(sheetName, headers, rows) {
  const colLetter = idx => {
    let s = '';
    let n = idx + 1;
    while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
    return s;
  };
  const allRows = [headers, ...rows];
  const sheetRowsXml = allRows.map((r, rIdx) => {
    const cells = r.map((v, cIdx) => {
      const ref = colLetter(cIdx) + (rIdx + 1);
      if (typeof v === 'number' && Number.isFinite(v)) {
        return `<c r="${ref}"><v>${v}</v></c>`;
      }
      return `<c r="${ref}" t="inlineStr"><is><t>${escXml(v)}</t></is></c>`;
    }).join('');
    return `<row r="${rIdx + 1}">${cells}</row>`;
  }).join('');

  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${sheetRowsXml}</sheetData></worksheet>`;
  const wbXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${escXml(sheetName)}" sheetId="1" r:id="rId1"/></sheets></workbook>`;
  const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
  const ct = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`;

  return buildZipBuffer([
    { name: '[Content_Types].xml', data: ct },
    { name: '_rels/.rels', data: rels },
    { name: 'xl/workbook.xml', data: wbXml },
    { name: 'xl/_rels/workbook.xml.rels', data: wbRels },
    { name: 'xl/worksheets/sheet1.xml', data: sheetXml }
  ]);
}

function exportRegisterXlsx(docs) {
  const headers = ['Mã VB', 'Loại sổ', 'Số/Ký hiệu', 'Trích yếu', 'Hồ sơ công việc', 'Cơ quan gửi/nhận', 'Người phụ trách', 'Đơn vị chủ trì', 'Đơn vị phối hợp', 'Ngày ban hành', 'Hạn xử lý', 'Tiến độ (%)', 'Trạng thái', 'Kết quả xử lý'];
  const rows = docs.map(d => [
    d.id,
    d.register_type === 'incoming' ? 'Văn bản đến' : (d.register_type === 'outgoing' ? 'Văn bản đi' : 'Nội bộ'),
    d.doc_number, d.title, d.dossier_name, d.sender_or_receiver, d.owner,
    d.lead_unit, d.coord_units, d.issue_date, d.due_date, Number(d.progress || 0), d.status, d.result_summary
  ]);
  return buildXlsxFromRows('SoCongVan_VP360', headers, rows);
}

function exportRegisterCsv(docs) {
  const headers = ['id', 'register_type', 'doc_number', 'title', 'dossier_name', 'sender_or_receiver', 'owner', 'lead_unit', 'coord_units', 'issue_date', 'due_date', 'progress', 'status', 'result_summary'];
  const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  const lines = [headers.map(q).join(',')];
  for (const d of docs) {
    lines.push(headers.map(h => q(d[h])).join(','));
  }
  return Buffer.from('\uFEFF' + lines.join('\r\n') + '\r\n', 'utf8');
}

function parseCsvSimple(csvText) {
  const lines = String(csvText || '').replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) return [];
  const splitRow = line => {
    const res = [];
    let cur = '', inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
        else inQ = !inQ;
      } else if (ch === ',' && !inQ) {
        res.push(cur.trim()); cur = '';
      } else cur += ch;
    }
    res.push(cur.trim());
    return res;
  };
  const hdrs = splitRow(lines[0]).map(h => h.toLowerCase());
  const out = [];
  for (let i = 1; i < lines.length; i++) {
    const vals = splitRow(lines[i]);
    const obj = {};
    hdrs.forEach((h, idx) => { obj[h] = vals[idx] || ''; });
    if (obj.title || obj['trích yếu']) {
      out.push({
        id: obj.id || undefined,
        register_type: obj.register_type || 'incoming',
        doc_number: obj.doc_number || '',
        title: obj.title || obj['trích yếu'],
        dossier_name: obj.dossier_name || '',
        sender_or_receiver: obj.sender_or_receiver || '',
        owner: obj.owner || '',
        lead_unit: obj.lead_unit || '',
        coord_units: obj.coord_units || '',
        issue_date: obj.issue_date || '',
        due_date: obj.due_date || '',
        progress: Number(obj.progress || 0),
        status: obj.status || 'Đang xử lý',
        result_summary: obj.result_summary || ''
      });
    }
  }
  return out;
}

function exportDocReportDocx(report) {
  const paras = [
    `BÁO CÁO TỔNG HỢP QUẢN LÝ VĂN BẢN — KỲ ${report.periodLabel.toUpperCase()}`,
    `Ngày lập báo cáo: ${report.referenceDate} · Nguồn dữ liệu: SQLite VP360 Smart Office`,
    `1. Tổng hợp chung: Tổng số văn bản = ${report.total} (Đến: ${report.incoming} | Đi: ${report.outgoing} | Nội bộ: ${report.internal})`,
    `2. Tiến độ xử lý: Hoàn thành = ${report.completed} | Đang xử lý = ${report.inProgress} | Quá hạn = ${report.overdue} | Tỷ lệ hoàn thành = ${report.completionRate == null ? 'N/A' : report.completionRate + '%'}`,
    `3. Thống kê theo Đơn vị chủ trì:`
  ];
  for (const [u, st] of Object.entries(report.byUnit)) {
    paras.push(`   - ${u}: Tổng ${st.total}, Hoàn thành ${st.completed}, Quá hạn ${st.overdue}`);
  }
  const pXml = paras.map(t => `<w:p><w:r><w:t xml:space="preserve">${escXml(t)}</w:t></w:r></w:p>`).join('');
  const docXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${pXml}<w:sectPr/></w:body></w:document>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
  const ct = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`;
  return buildZipBuffer([
    { name: '[Content_Types].xml', data: ct },
    { name: '_rels/.rels', data: rels },
    { name: 'word/document.xml', data: docXml }
  ]);
}

function exportDocReportPdf(report) {
  const lines = [
    `VP360 SMART OFFICE - BAO CAO QUAN LY VAN BAN (${stripDiacriticsAscii(report.periodLabel).toUpperCase()})`,
    `Ngay lap: ${report.referenceDate} | Nguon: SQLite VP360`,
    `Tong so van ban: ${report.total} (Den: ${report.incoming} | Di: ${report.outgoing} | Noi bo: ${report.internal})`,
    `Hoan thanh: ${report.completed} | Dang xu ly: ${report.inProgress} | Qua han: ${report.overdue} | Ty le: ${report.completionRate == null ? 'N/A' : report.completionRate + '%'}`
  ];
  for (const [u, st] of Object.entries(report.byUnit)) {
    lines.push(`- ${stripDiacriticsAscii(u)}: Tong ${st.total}, Hoan thanh ${st.completed}, Qua han ${st.overdue}`);
  }
  const pdfEsc = s => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  let stream = 'BT\n/F1 11 Tf\n50 780 Td\n16 TL\n';
  for (const l of lines) stream += `(${pdfEsc(l)}) Tj T*\n`;
  stream += 'ET\n';

  const objs = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    `5 0 obj\n<< /Length ${Buffer.byteLength(stream, 'utf8')} >>\nstream\n${stream}endstream\nendobj\n`
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const o of objs) { offsets.push(Buffer.byteLength(pdf, 'utf8')); pdf += o; }
  const xrefPos = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objs.length; i++) pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
}

/**
 * Prepare sanitized one-way Google Sheets sync payload:
 * - ALWAYS excludes confidential/secret documents
 * - NEVER includes local attachment_path or file binaries
 * - Deduplicates by doc.id
 */
function prepareSheetsSyncPayload(docs, securityPolicy) {
  if (!securityPolicy || securityPolicy.offlineLockdown || securityPolicy.mode === 'LOCAL_ONLY') {
    return {
      allowed: false,
      httpStatus: 403,
      reason: 'BLOCKED_BY_SECURITY_POLICY',
      message: 'Đồng bộ Google Sheets bị chặn bởi chính sách bảo mật cục bộ (LOCAL_ONLY / Offline Lockdown).'
    };
  }
  const seen = new Set();
  const safeRows = [];
  let skippedRestricted = 0;

  for (const d of docs) {
    if (seen.has(d.id)) continue;
    seen.add(d.id);
    if (RESTRICTED_CLASSES.has(String(d.classification || '').toLowerCase())) {
      skippedRestricted++;
      continue;
    }
    safeRows.push([
      d.id, d.register_type, d.doc_number, d.title, d.dossier_name,
      d.owner, d.lead_unit, d.coord_units, d.issue_date, d.due_date,
      Number(d.progress || 0), d.status, d.result_summary
    ]);
  }
  return {
    allowed: true,
    direction: 'one_way_push',
    exportedCount: safeRows.length,
    skippedRestricted,
    rows: safeRows,
    oauthConfigured: Boolean(process.env.GOOGLE_SHEETS_OAUTH_TOKEN)
  };
}

module.exports = {
  ensureDocMgmtTables,
  upsertRegisterDoc,
  listRegisterDocs,
  computeDocReport,
  exportRegisterXlsx,
  exportRegisterCsv,
  parseCsvSimple,
  exportDocReportDocx,
  exportDocReportPdf,
  prepareSheetsSyncPayload
};

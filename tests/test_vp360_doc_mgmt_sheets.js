#!/usr/bin/env node
/**
 * VP360 Smart Office 4.1.0-rc.5 — Document Management, Reporting & Google Sheets Security Test Suite
 * Verifies SQLite register CRUD, CSV import, real XLSX/DOCX/PDF export matching SQLite ground truth,
 * Offline Lockdown HTTP 403 block, Confidential/Secret exclusion, and generates real UAT sample files.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const { DatabaseSync } = require('node:sqlite');
const docMgmt = require('../tools/vp360_doc_mgmt');

const ROOT = path.resolve(__dirname, '..');
const SAMPLE_DIR = path.join(ROOT, 'UAT_SAMPLE_DATA', 'doc_mgmt_samples');
fs.mkdirSync(SAMPLE_DIR, { recursive: true });

let pass = 0, fail = 0;
function check(name, cond, detail = '') {
  if (cond) { pass++; console.log(`[PASS] ${name}`); }
  else { fail++; console.error(`[FAIL] ${name}${detail ? ' :: ' + detail : ''}`); }
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vp360-docmgmt-'));
const db = new DatabaseSync(path.join(tmpDir, 'test.sqlite3'));

try {
  docMgmt.ensureDocMgmtTables(db);

  // 1. Insert Incoming, Outgoing, Internal & Confidential docs
  const seedDocs = [
    { id: 'VB-001', register_type: 'incoming', doc_number: '120/CV-UBND', title: 'Triển khai kế hoạch chuyển đổi số quý IV', dossier_name: 'HS-CDS-2026', sender_or_receiver: 'UBND Thành phố', owner: 'Nguyễn Văn An', lead_unit: 'Văn phòng', coord_units: 'Phòng Tư pháp', issue_date: '2026-12-01', due_date: '2026-12-10', progress: 100, status: 'Hoàn thành', result_summary: 'Đã ban hành kế hoạch thực hiện', attachment_path: 'C:\\LocalOnly\\file1.pdf', linked_task_id: 'TASK-01', classification: 'internal' },
    { id: 'VB-002', register_type: 'outgoing', doc_number: '45/BC-ĐU', title: 'Báo cáo tổng kết công tác văn thư lưu trữ năm 2026', dossier_name: 'HS-VTLT-2026', sender_or_receiver: 'Quận ủy', owner: 'Trần Thị Bình', lead_unit: 'Văn phòng', coord_units: 'Ban Tổ chức', issue_date: '2026-12-02', due_date: '2026-12-03', progress: 60, status: 'Đang xử lý', result_summary: 'Đang rà soát phụ lục số liệu', attachment_path: 'C:\\LocalOnly\\file2.docx', linked_task_id: 'TASK-02', classification: 'internal' },
    { id: 'VB-003', register_type: 'internal', doc_number: '18/TB-VP', title: 'Thông báo lịch giao ban tuần thứ 49', dossier_name: 'HS-GIAOBAN', sender_or_receiver: 'Nội bộ cơ quan', owner: 'Lê Minh Châu', lead_unit: 'Hành chính', coord_units: '', issue_date: '2026-12-03', due_date: '2026-12-08', progress: 100, status: 'Hoàn thành', result_summary: 'Đã gửi toàn thể cán bộ', attachment_path: '', classification: 'public' },
    { id: 'VB-004', register_type: 'incoming', doc_number: '09/CV-M', title: 'Văn bản mật nội bộ — không đồng bộ Cloud', dossier_name: 'HS-MAT', sender_or_receiver: 'Cơ quan cấp trên', owner: 'Nguyễn Văn An', lead_unit: 'Bảo mật', coord_units: '', issue_date: '2026-12-03', due_date: '2026-12-15', progress: 30, status: 'Đang xử lý', result_summary: 'Xử lý ngoại tuyến 100%', attachment_path: 'C:\\LocalOnly\\secret.pdf', classification: 'secret' }
  ];
  for (const d of seedDocs) docMgmt.upsertRegisterDoc(db, d);
  // Upsert again with same ID -> must deduplicate (0 duplicates)
  docMgmt.upsertRegisterDoc(db, seedDocs[0]);

  const listed = docMgmt.listRegisterDocs(db);
  check('DOC-01: SQLite register stores incoming/outgoing/internal & deduplicates upsert', listed.length === 4);

  // 2. CSV Import round-trip
  const csvBuf = docMgmt.exportRegisterCsv(listed);
  const parsedCsv = docMgmt.parseCsvSimple(csvBuf.toString('utf8'));
  check('DOC-02: CSV UTF-8 BOM export & import round-trip preserves all 4 rows', csvBuf[0] === 0xEF && parsedCsv.length === 4);

  // 3. Deterministic Period Reporting (week/month/quarter/half_year/year) matches SQLite ground truth
  const rpt = docMgmt.computeDocReport(listed, 'month', '2026-12-04');
  check('DOC-03: Report matches SQLite ground truth (total=4, done=2, overdue=1, rate=50%)',
    rpt.total === 4 && rpt.incoming === 2 && rpt.outgoing === 1 && rpt.internal === 1 &&
    rpt.completed === 2 && rpt.overdue === 1 && rpt.completionRate === 50);

  // 4. Real OpenXML XLSX Register + DOCX Report + PDF Report generation
  const xlsxBuf = docMgmt.exportRegisterXlsx(listed);
  const docxBuf = docMgmt.exportDocReportDocx(rpt);
  const pdfBuf  = docMgmt.exportDocReportPdf(rpt);
  fs.writeFileSync(path.join(SAMPLE_DIR, 'VP360_SoCongVan_Mau.xlsx'), xlsxBuf);
  fs.writeFileSync(path.join(SAMPLE_DIR, 'VP360_BaoCao_VanBan_Mau.docx'), docxBuf);
  fs.writeFileSync(path.join(SAMPLE_DIR, 'VP360_BaoCao_VanBan_Mau.pdf'), pdfBuf);

  check('DOC-04: Real XLSX register generated (valid PK ZIP OpenXML, importable to Google Sheets)', xlsxBuf[0] === 0x50 && xlsxBuf[1] === 0x4B && xlsxBuf.length > 1200);
  check('DOC-05: Real DOCX report generated (valid PK ZIP OpenXML)', docxBuf[0] === 0x50 && docxBuf[1] === 0x4B && docxBuf.length > 800);
  check('DOC-06: Real PDF report generated (valid %PDF-1.4 with 50% rate)', pdfBuf.toString('utf8').startsWith('%PDF-1.4') && pdfBuf.toString('utf8').includes('50%'));

  // 5. Google Sheets Security Gate: Offline Lockdown / LOCAL_ONLY blocked + Secret docs & local attachments stripped
  const blockedLocal = docMgmt.prepareSheetsSyncPayload(listed, { mode: 'LOCAL_ONLY', offlineLockdown: false });
  const blockedLock  = docMgmt.prepareSheetsSyncPayload(listed, { mode: 'HYBRID', offlineLockdown: true });
  check('DOC-07: Google Sheets sync blocked under LOCAL_ONLY & Offline Lockdown (HTTP 403)', !blockedLocal.allowed && blockedLocal.httpStatus === 403 && !blockedLock.allowed && blockedLock.httpStatus === 403);

  const hybridPrep = docMgmt.prepareSheetsSyncPayload(listed, { mode: 'HYBRID', offlineLockdown: false });
  const serializedRows = JSON.stringify(hybridPrep.rows);
  check('DOC-08: Google Sheets one-way payload excludes secret doc (VB-004) & strips all local attachment paths',
    hybridPrep.allowed && hybridPrep.exportedCount === 3 && hybridPrep.skippedRestricted === 1 &&
    !serializedRows.includes('VB-004') && !serializedRows.includes('C:\\\\LocalOnly'));

} finally {
  db.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

console.log(`\n=== VP360 DOCUMENT MANAGEMENT & SHEETS SUITE: ${pass} PASS, ${fail} FAIL ===`);
process.exit(fail > 0 ? 1 : 0);

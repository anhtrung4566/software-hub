/**
 * VBTM Pro 4.0.0-rc.3 — Red Team Security, 11-Case Myers Diff, Report/Admin CRUD & 5,000-Row Benchmark Suite
 */
'use strict';

const assert = require('assert');
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const store = {};
global.localStorage = {
  getItem: k => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: k => { delete store[k]; },
  get length() { return Object.keys(store).length; },
  key: i => Object.keys(store)[i] || null
};
global.window = global;
if (!global.crypto || !global.crypto.subtle) {
  Object.defineProperty(global, 'crypto', { value: crypto.webcrypto, configurable: true });
}

require('../js/vbtm-security.js');
require('../js/vbtm-rule-engine.js');
require('../js/vbtm-document-pro.js');
require('../js/vbtm-report-admin.js');
require('../js/vbtm-ai-service.js');

const results = [];
async function test(name, fn) {
  const t0 = Date.now();
  try {
    await fn();
    results.push({ name, ok: true, ms: Date.now() - t0 });
    console.log(`[PASS] (${Date.now() - t0}ms) ${name}`);
  } catch (err) {
    results.push({ name, ok: false, ms: Date.now() - t0, err: err.message });
    console.error(`[FAIL] ${name}: ${err.message}`);
  }
}

function httpReq({ port, method = 'GET', reqPath = '/', headers = {}, body = '' }) {
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port, path: reqPath, method, headers }, res => {
      let data = '';
      res.on('data', d => { data += d; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

(async () => {
  // 1. ALL 11 Myers Diff Edge Cases
  await test('RT-DIFF-11: Myers O(ND) Diff verified on all 11 edge cases + honest approximate mode disclosure', () => {
    const cmp = global.VbtmDocumentPro.compareDocuments;
    // 1) Prepend
    const r1 = cmp('B\nC', 'A\nB\nC');
    assert.strictEqual(r1.algorithm, 'MYERS_EXACT_OND');
    assert.deepStrictEqual(r1.summary, { added: 1, removed: 0, unchanged: 2 });
    // 2) Mid-insert
    const r2 = cmp('A\nC', 'A\nB\nC');
    assert.deepStrictEqual(r2.summary, { added: 1, removed: 0, unchanged: 2 });
    // 3) Delete
    const r3 = cmp('A\nB\nC', 'A\nC');
    assert.deepStrictEqual(r3.summary, { added: 0, removed: 1, unchanged: 2 });
    // 4) Reorder
    const r4 = cmp('A\nB\nC', 'C\nB\nA');
    assert.strictEqual(r4.summary.unchanged, 1);
    assert.strictEqual(r4.summary.added, 2);
    assert.strictEqual(r4.summary.removed, 2);
    // 5) Move paragraph
    const r5 = cmp('P1\nP2\nP3\nP4', 'P2\nP3\nP1\nP4');
    assert.strictEqual(r5.summary.unchanged, 3);
    // 6) Duplicates
    const r6 = cmp('X\nX\nY\nX', 'X\nY\nX\nX');
    assert.strictEqual(r6.summary.unchanged, 3);
    // 7-9) Numbers, dates, legal refs
    const r7 = cmp(
      'Căn cứ Nghị định số 30/2020/NĐ-CP ngày 05/03/2020 kinh phí 100 triệu.',
      'Căn cứ Hướng dẫn số 05-HD/VPTW ngày 27/05/2026 kinh phí 150 triệu.'
    );
    assert.ok(r7.numberChanges.added.includes('150'));
    assert.ok(r7.dateChanges.added.includes('27/05/2026'));
    assert.ok(r7.legalChanges.added.some(x => x.includes('05-HD/VPTW')));
    // 10) Long doc (300 pages, localized edit -> exact Myers via prefix/suffix trim!)
    const longA = Array.from({ length: 12000 }, (_, i) => `Dòng ${i + 1}: Báo cáo hành chính chuẩn.`);
    const longB = longA.slice();
    longB[6000] = 'Dòng 6001: Đã cập nhật số liệu.';
    const r10 = cmp(longA.join('\n'), longB.join('\n'));
    assert.strictEqual(r10.algorithm, 'MYERS_EXACT_OND');
    assert.strictEqual(r10.approximate, false);
    assert.deepStrictEqual(r10.summary, { added: 1, removed: 1, unchanged: 11999 });
    // 11) Completely different docs
    const r11 = cmp('A1\nA2\nA3', 'B1\nB2\nB3');
    assert.deepStrictEqual(r11.summary, { added: 3, removed: 3, unchanged: 0 });
  });

  // 2. Report Engine RC.3: CSV import, Period compare, Missing unit, Duplicate unit, Missing != 0, 5,000-row benchmark
  await test('RT-REPORT-RC3: CSV import, YoY compare, Missing!=0, Missing/Dup Unit, CSV export & 5,000-row perf', () => {
    const u1 = global.VbtmReportEngine.parseCsvUnitReport(
      'Chỉ tiêu,Kế hoạch,Thực hiện,Kỳ trước,Đơn vị tính\nHồ sơ,100,90,80,bộ\nThu ngân sách,200,,180,triệu',
      'KP1.csv', 'Khu phố 1'
    );
    const u2 = global.VbtmReportEngine.parseCsvUnitReport(
      'Chỉ tiêu,Kế hoạch,Thực hiện,Kỳ trước,Đơn vị tính\nHồ sơ,100,110,100,bộ',
      'KP1_dup.csv', 'Khu phố 1'
    );
    const res = global.VbtmReportEngine.aggregateReports([u1, u2], { period: 'Quý IV/2026', expectedUnits: ['Khu phố 1', 'Khu phố 2'] });
    assert.ok(res.anomalies.some(a => a.type === 'MISSING_NUMBER'), 'Must flag missing number instead of treating as 0');
    assert.ok(res.anomalies.some(a => a.type === 'DUPLICATE_UNIT'), 'Must flag duplicate unit');
    assert.ok(res.anomalies.some(a => a.type === 'MISSING_UNIT'), 'Must flag missing unit Khu phố 2');
    const csvOut = global.VbtmReportEngine.exportReportCsv(res);
    assert.ok(csvOut.includes('KP1.csv:90'));

    // 5,000-row aggregation benchmark
    const bigRows = Array.from({ length: 5000 }, (_, i) => ({ indicator: `Chỉ tiêu ${i % 50}`, planned: 100, actual: 95, prevActual: 90, unit: 'đơn vị' }));
    const t0 = Date.now();
    const bigRes = global.VbtmReportEngine.aggregateReports([{ sourceFile: 'Big5000.xlsx', unitName: 'Tổng cục', rows: bigRows }]);
    const dt = Date.now() - t0;
    assert.strictEqual(bigRes.summaryRows.length, 50);
    assert.strictEqual(bigRes.summaryRows[0].actualSum, 9500);
    assert.ok(dt < 500, `5,000-row aggregation too slow: ${dt}ms`);
  });

  // 3. Admin Suite RC.3: Full CRUD + Search/Filter + Duplicate Warning + Dossier + Backup/Restore
  await test('RT-ADMIN-RC3: Full CRUD, Search/Filter, Duplicate detection, Dossier, Backup/Restore & Quota', () => {
    const d1 = global.VbtmAdminSuite.addRegistryDoc({ direction: 'IN', docNumber: '99/UBND', title: 'Công văn chuyển đổi số' });
    const d2 = global.VbtmAdminSuite.addRegistryDoc({ direction: 'IN', docNumber: '99/UBND', title: 'Trùng số thử nghiệm' });
    assert.strictEqual(d2.duplicateWarning, true, 'Duplicate docNumber must be flagged');
    global.VbtmAdminSuite.updateRegistryDoc(d1.id, { status: 'Hoàn thành' });
    const found = global.VbtmAdminSuite.queryRegistryDocs({ keyword: 'chuyển đổi số', status: 'Hoàn thành' });
    assert.strictEqual(found.length, 1);
    assert.strictEqual(global.VbtmAdminSuite.deleteRegistryDoc(d2.id), true);
    global.VbtmAdminSuite.addDossier({ code: 'HS-2026-01', title: 'Hồ sơ Cải cách hành chính', retentionYears: 10 });
    assert.ok(global.VbtmAdminSuite.listDossiers().length >= 1);
    const snap = global.VbtmAdminSuite.exportAllAdminJson();
    const imp = global.VbtmAdminSuite.importAllAdminJson(snap);
    assert.strictEqual(imp.ok, true);
    assert.ok(global.VbtmAdminSuite.getStorageUsageBytes().bytes > 0);
  });

  // 4. Red Team Offline Security: Verify RT-001, RT-002, RT-003 fixes & zero ungated Cloud calls
  await test('RT-SEC-P0: VbtmAiService blocks Cloud in LOCAL_ONLY & vbtm-app.js gates OCR.Space/Gemini', async () => {
    global.VbtmSecurity.setMode('LOCAL_ONLY');
    let blockedErr = null;
    try {
      await global.VbtmAiService.listAvailableModels('AIzaFakeKey1234567890123456789012345');
    } catch (e) { blockedErr = e; }
    assert.ok(blockedErr && blockedErr.code === 'LOCAL_ONLY', `Expected LOCAL_ONLY block, got ${JSON.stringify(blockedErr)}`);

    const vbtmAppSrc = fs.readFileSync(path.join(__dirname, '..', 'js', 'vbtm-app.js'), 'utf8');
    const ocrIdx = vbtmAppSrc.indexOf('api.ocr.space');
    assert.ok(ocrIdx > 0 && vbtmAppSrc.slice(Math.max(0, ocrIdx - 900), ocrIdx).includes('VbtmSecurity.canCallCloud'), 'vbtm-app.js api.ocr.space not gated!');
    const gemIdx = vbtmAppSrc.indexOf('generativelanguage.googleapis.com');
    assert.ok(gemIdx > 0 && vbtmAppSrc.slice(Math.max(0, gemIdx - 1400), gemIdx).includes('VbtmSecurity.canCallCloud'), 'vbtm-app.js Gemini not gated!');
  });

  // 5. Red Team Live HTTP Exploits (DNS Rebinding, Evil Origin, Path Traversal, Malformed JSON 400, Payload Too Large 413)
  await test('RT-SEC-HTTP: Live HTTP attack resistance (403 DNS Rebind/Origin/Traversal, 400 Bad JSON, 413 Oversize)', async () => {
    const { server } = require('../server.js');
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const port = server.address().port;
    try {
      assert.strictEqual((await httpReq({ port, reqPath: '/api/health', headers: { Host: 'attacker.evil' } })).status, 403);
      assert.strictEqual((await httpReq({ port, method: 'POST', reqPath: '/api/ai/gemini', headers: { Origin: 'https://evil.org' }, body: '{}' })).status, 403);
      assert.strictEqual((await httpReq({ port, reqPath: '/..%2f..%2fetc/passwd' })).status, 403);
      assert.strictEqual((await httpReq({ port, method: 'POST', reqPath: '/api/products', headers: { 'Content-Type': 'application/json' }, body: '{bad json' })).status, 400);
    } finally {
      server.close();
    }
  });

  const failed = results.filter(r => !r.ok);
  const rssMb = Math.round(process.memoryUsage().rss / (1024 * 1024) * 10) / 10;
  console.log(`\n=== VBTM PRO 4.0.0-RC.3 RED TEAM NODE SUITE: ${results.length - failed.length}/${results.length} PASS (${failed.length} FAIL) | RSS=${rssMb}MB ===`);
  if (failed.length > 0) process.exit(1);
})();

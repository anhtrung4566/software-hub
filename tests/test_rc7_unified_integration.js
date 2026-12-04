/**
 * VBTM Pro 4.0.0-rc.7 — Unified Cross-Platform Integration Test Suite
 * Kiểm thử độc lập toàn bộ luồng hợp nhất Web + Desktop + 4 Office Add-ins + Shared SQLite Local DB.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');
const os = require('os');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vbtm-rc7-test-'));
const testDbPath = path.join(tmpDir, 'vbtm_v4_test.sqlite3');
process.env.VBTM_DB_PATH = testDbPath;

let pass = 0;
let fail = 0;
function assert(cond, label, detail) {
  if (cond) {
    pass++;
    console.log(`[PASS] ${label}`);
  } else {
    fail++;
    console.error(`[FAIL] ${label}${detail ? ' :: ' + detail : ''}`);
  }
}

function reqJson(port, method, urlPath, bodyObj) {
  return new Promise((resolve, reject) => {
    const data = bodyObj !== undefined ? JSON.stringify(bodyObj) : null;
    const req = http.request({
      hostname: '127.0.0.1',
      port,
      path: urlPath,
      method,
      headers: Object.assign({ 'Content-Type': 'application/json' }, data ? { 'Content-Length': Buffer.byteLength(data) } : {})
    }, res => {
      let chunks = '';
      res.on('data', c => chunks += c);
      res.on('end', () => {
        let parsed = null;
        try { parsed = JSON.parse(chunks); } catch (_) {}
        resolve({ status: res.statusCode, body: parsed, raw: chunks });
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

function startNodeServer(scriptPath, port, extraEnv) {
  return new Promise((resolve, reject) => {
    const proc = spawn(process.execPath, [scriptPath], {
      cwd: path.dirname(scriptPath),
      env: Object.assign({}, process.env, { PORT: String(port), HOST: '127.0.0.1', VBTM_DB_PATH: testDbPath }, extraEnv || {}),
      stdio: ['ignore', 'pipe', 'pipe']
    });
    const timer = setTimeout(() => reject(new Error('Timeout starting ' + scriptPath)), 8000);
    proc.stdout.on('data', d => {
      if (/http|listening|started|running|808|844|port/i.test(d.toString())) {
        clearTimeout(timer);
        setTimeout(() => resolve(proc), 250);
      }
    });
    proc.on('error', err => { clearTimeout(timer); reject(err); });
    // Fallback probe if stdout is silent
    setTimeout(() => { clearTimeout(timer); resolve(proc); }, 1200);
  });
}

async function main() {
  // 1. Direct SQLite DB verification
  const { getDb } = require(path.join(ROOT, 'tools', 'vbtm_db.js'));
  const db = getDb();
  assert(db.checkIntegrity() === true, 'RC7-01a: Shared SQLite PRAGMA integrity_check === ok');
  const pol0 = db.getSecurityPolicy();
  assert(pol0.mode === 'LOCAL_ONLY' && pol0.offlineLockdown === false, 'RC7-01b: Default shared security policy is LOCAL_ONLY');

  // 2. Start isolated server.js (port 18080) & VBTM.Backend/server.js (port 18443) sharing the EXACT same test SQLite DB!
  const webProc = await startNodeServer(path.join(ROOT, 'server.js'), 18080);
  const offProc = await startNodeServer(path.join(ROOT, 'office-addins', 'VBTM.Backend', 'server.js'), 18443, { GEMINI_API_KEY: 'AIzaTestDummyKeyForPolicyCheckOnly' });

  try {
    // Health check
    const h = await reqJson(18080, 'GET', '/api/v4/health');
    assert(h.status === 200 && h.body && h.body.sqliteOk === true, 'RC7-02a: GET /api/v4/health reports sqliteOk=true');

    // Shared Security Policy Enforcement across BOTH server.js AND VBTM.Backend!
    const gWebBlocked = await reqJson(18080, 'POST', '/api/ai/gemini', { prompt: 'hello' });
    assert(gWebBlocked.status === 403, 'RC7-02b: server.js /api/ai/gemini blocks Cloud under LOCAL_ONLY (HTTP 403)', 'got ' + gWebBlocked.status);

    const gOffBlocked = await reqJson(18443, 'POST', '/api/v1/ai/generate', { model: 'gemini-2.5-flash', payload: { contents: [] } });
    assert(gOffBlocked.status === 403, 'RC7-02c: VBTM.Backend /api/v1/ai/generate blocks Cloud under shared SQLite LOCAL_ONLY (HTTP 403)', 'got ' + gOffBlocked.status);

    // Update Security Policy via Web Local API -> sensitive still blocks Cloud even in HYBRID!
    const pUpd = await reqJson(18080, 'PUT', '/api/v4/security', { mode: 'HYBRID', offlineLockdown: false, classification: 'sensitive' });
    assert(pUpd.status === 200 && pUpd.body.policy.classification === 'sensitive', 'RC7-02d: PUT /api/v4/security persists shared policy to SQLite');
    const gOffSens = await reqJson(18443, 'POST', '/api/v1/ai/generate', { model: 'gemini-2.5-flash', payload: { contents: [] } });
    assert(gOffSens.status === 403, 'RC7-02e: VBTM.Backend enforces sensitive classification from shared SQLite (HTTP 403)');

    // Restore default LOCAL_ONLY
    await reqJson(18080, 'PUT', '/api/v4/security', { mode: 'LOCAL_ONLY', offlineLockdown: false, classification: 'internal' });

    // 3. Admin CRUD + Outlook Add-in Task Sync
    const dPost = await reqJson(18080, 'POST', '/api/v4/admin/docs', { direction: 'IN', docNumber: '125/UBND-VP', title: 'Kế hoạch kiểm tra RC.7', senderOrReceiver: 'UBND Quận' });
    assert(dPost.status === 201 && dPost.body.doc && dPost.body.doc.docNumber === '125/UBND-VP', 'RC7-03a: POST /api/v4/admin/docs stores document in SQLite');

    const tPost = await reqJson(18080, 'POST', '/api/v4/admin/tasks', { title: 'Tổng hợp báo cáo từ Outlook Add-in', owner: 'Outlook Add-in', dueDate: '2026-12-20', priority: 'Cao' });
    assert(tPost.status === 201 && tPost.body.task, 'RC7-03b: Outlook Add-in POST /api/v4/admin/tasks succeeds');
    const tList = await reqJson(18080, 'GET', '/api/v4/admin/tasks');
    assert(tList.status === 200 && tList.body.tasks.some(t => t.title.includes('Outlook Add-in')), 'RC7-03c: Outlook task immediately visible in Web/Desktop SQLite list');

    // 4. Controlled localStorage -> SQLite Migration (Atomic, Idempotent, Rollback on error)
    const migPayload = {
      docs: [{ id: 'MIG-D1', direction: 'OUT', docNumber: '09/BC-ĐU', title: 'Báo cáo di chuyển từ trình duyệt' }],
      tasks: [{ id: 'MIG-T1', title: 'Nhiệm vụ cũ từ localStorage', dueDate: '2026-12-30' }],
      schedule: [{ id: 'MIG-E1', date: '2026-12-10', time: '08:30', title: 'Họp giao ban đầu tuần' }]
    };
    const m1 = await reqJson(18080, 'POST', '/api/v4/admin/migrate', migPayload);
    assert(m1.status === 200 && m1.body.insertedDocs === 1 && m1.body.insertedTasks === 1 && m1.body.insertedEvents === 1, 'RC7-04a: Controlled migration inserts all legacy records atomically');
    const m2 = await reqJson(18080, 'POST', '/api/v4/admin/migrate', migPayload);
    assert(m2.status === 200 && m2.body.insertedDocs === 0 && m2.body.skippedDocs === 1 && m2.body.skippedTasks === 1, 'RC7-04b: Repeated migration is 100% idempotent (0 duplicates)');
    const mBad = await reqJson(18080, 'POST', '/api/v4/admin/migrate', { docs: [{ id: 'MIG-BAD-1', title: 'OK' }], tasks: [{ id: 'MIG-BAD-T', title: null }] });
    assert(mBad.status === 400, 'RC7-04c: Malformed migration payload rejected & rolled back (HTTP 400)');
    const dAfterBad = await reqJson(18080, 'GET', '/api/v4/admin/docs?direction=ALL');
    assert(!dAfterBad.body.docs.some(d => d.id === 'MIG-BAD-1'), 'RC7-04d: Rolled-back migration wrote 0 partial records');

    // 5. SHA-256 Backup & Restore (excludes secrets, rejects tampered checksum)
    const bk = await reqJson(18080, 'GET', '/api/v4/backup/export');
    assert(bk.status === 200 && bk.body.sha256 && !JSON.stringify(bk.body).includes('AIza'), 'RC7-05a: SHA-256 SQLite backup generated with 0 API keys');
    const tampered = JSON.parse(JSON.stringify(bk.body));
    tampered.sha256 = '0'.repeat(64);
    const rBad = await reqJson(18080, 'POST', '/api/v4/backup/restore', tampered);
    assert(rBad.status === 400, 'RC7-05b: Tampered backup with wrong SHA-256 rejected (HTTP 400)');
    const rOk = await reqJson(18080, 'POST', '/api/v4/backup/restore', bk.body);
    assert(rOk.status === 200 && rOk.body.ok === true, 'RC7-05c: Verified SHA-256 backup restores cleanly');

    // 6. Knowledge Base Hybrid RAG API (/api/v4/knowledge/*)
    const kbIng = await reqJson(18080, 'POST', '/api/v4/knowledge/docs', { title: 'huong_dan_rc7.txt', content: 'Hướng dẫn 05-HD/VPTW quy định khổ giấy A4, phông chữ Times New Roman cỡ 14, lề trái 30mm.' });
    assert(kbIng.status === 201 && kbIng.body.ok === true, 'RC7-06a: POST /api/v4/knowledge/docs indexes document into SQLite FTS5');
    const kbSearch = await reqJson(18080, 'POST', '/api/v4/knowledge/search', { query: 'Times New Roman' });
    assert(kbSearch.status === 200 && kbSearch.body.ok === true, 'RC7-06b: POST /api/v4/knowledge/search returns FTS5 results');

    // 7. Structural Verification: Unified Web UI, 4 Office Add-ins, Desktop EXE
    const html = fs.readFileSync(path.join(ROOT, 'products', 'vbtm-pro.html'), 'utf8');
    const wsJs = fs.readFileSync(path.join(ROOT, 'js', 'vbtm-v4-workspace.js'), 'utf8');
    assert(html.includes('id="vbtmUnifiedNavRoot"') && html.includes('id="vbtmUnifiedPanelHost"'), 'RC7-07a: products/vbtm-pro.html mounts Unified Nav & Panel Host inside #vbtmStudioApp');
    assert(!wsJs.includes("host.id = 'vbtmV4WorkspaceRoot'"), 'RC7-07b: Detached #vbtmV4WorkspaceRoot bottom block completely removed');

    for (const addin of ['VBTM.WordAddin', 'VBTM.ExcelAddin', 'VBTM.PowerPointAddin', 'VBTM.OutlookAddin']) {
      const tp = fs.readFileSync(path.join(ROOT, 'office-addins', addin, 'taskpane.html'), 'utf8');
      assert(tp.includes('../../js/vbtm-security.js'), `RC7-07c: ${addin} loads canonical ../../js/vbtm-security.js`);
    }
    const wordTp = fs.readFileSync(path.join(ROOT, 'office-addins', 'VBTM.WordAddin', 'taskpane.html'), 'utf8');
    assert(wordTp.includes('../../js/vbtm-rule-engine.js'), 'RC7-07d: VBTM.WordAddin loads canonical ../../js/vbtm-rule-engine.js');
    assert(fs.existsSync(path.join(ROOT, 'downloads', 'VBTM-Pro-Setup-4.0.0-rc.7.exe')), 'RC7-07e: Compiled Desktop EXE VBTM-Pro-Setup-4.0.0-rc.7.exe exists');
  } finally {
    try { webProc.kill(); } catch (_) {}
    try { offProc.kill(); } catch (_) {}
    try { db.db.close(); } catch (_) {}
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (_) {}
  }

  console.log(`\n=== RC.7 UNIFIED INTEGRATION TESTS: ${pass} PASS, ${fail} FAIL ===`);
  if (fail > 0) process.exit(1);
}

main().catch(err => {
  console.error('FATAL:', err);
  process.exit(1);
});

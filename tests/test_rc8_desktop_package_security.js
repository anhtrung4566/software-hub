/**
 * VBTM Pro 4.0.0-rc.8 — Standalone Package Verification & Local API Security Hardening Test Suite
 * Kiểm thử độc lập:
 *  1. Chống DNS Rebinding, chống Public Website CORS/Origin/Sec-Fetch-Site/CSRF truy cập Local SQLite API.
 *  2. Giải nén độc lập VBTM-Pro-Office-Addins-4.0.0-rc.8.zip ngoài repo -> kiểm tra 100% <script>/<link> tồn tại & khớp SHA-256.
 *  3. Giải nén độc lập VBTM-Pro-Portable-4.0.0-rc.8.zip ngoài repo -> khởi chạy thực tế server.js từ thư mục độc lập, kiểm tra Web Studio + SQLite + Restart Persistence.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');
const os = require('os');
const crypto = require('crypto');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DL = path.join(ROOT, 'downloads');
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'vbtm-rc8-verify-'));

let pass = 0, fail = 0;
function assert(cond, label, detail) {
  if (cond) { pass++; console.log(`[PASS] ${label}`); }
  else { fail++; console.error(`[FAIL] ${label}${detail ? ' :: ' + detail : ''}`); }
}

function sha256File(p) {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}

function rawReq(port, method, urlPath, headers, bodyStr) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: '127.0.0.1',
      port,
      path: urlPath,
      method,
      headers: headers || {}
    }, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
    });
    req.on('error', reject);
    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

function extractZip(zipPath, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  execFileSync('powershell.exe', [
    '-NoProfile', '-Command',
    `Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::ExtractToDirectory('${zipPath.replace(/'/g, "''")}', '${destDir.replace(/'/g, "''")}')`
  ], { stdio: 'pipe' });
}

function startServerAt(cwdDir, port, dbPath) {
  return new Promise((resolve, reject) => {
    const proc = spawn(process.execPath, [path.join(cwdDir, 'server.js')], {
      cwd: cwdDir,
      env: Object.assign({}, process.env, { PORT: String(port), HOST: '127.0.0.1', VBTM_DB_PATH: dbPath }),
      stdio: ['ignore', 'pipe', 'pipe']
    });
    setTimeout(() => resolve(proc), 1100);
    proc.on('error', reject);
  });
}

async function main() {
  // --- PART 1: STANDALONE OFFICE ADD-INS PACKAGE VERIFICATION ---
  const offDir = path.join(tmpRoot, 'office_standalone');
  extractZip(path.join(DL, 'VBTM-Pro-Office-Addins-4.0.0-rc.8.zip'), offDir);

  let missingRefs = [];
  for (const addin of ['VBTM.WordAddin', 'VBTM.ExcelAddin', 'VBTM.PowerPointAddin', 'VBTM.OutlookAddin']) {
    const htmlPath = path.join(offDir, addin, 'taskpane.html');
    assert(fs.existsSync(htmlPath), `RC8-PKG-01: Standalone ${addin}/taskpane.html exists`);
    const html = fs.readFileSync(htmlPath, 'utf8');
    const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => m[1]).filter(u => !/^https?:|^mailto:|^#/i.test(u));
    for (const r of refs) {
      const resolved = path.resolve(path.dirname(htmlPath), r.split('?')[0]);
      if (!fs.existsSync(resolved)) missingRefs.push(`${addin}: ${r}`);
    }
  }
  assert(missingRefs.length === 0, 'RC8-PKG-02: 0 broken local <script>/<link> references in extracted standalone Office Add-ins ZIP', missingRefs.join('; '));

  assert(
    sha256File(path.join(offDir, 'VBTM.AICore', 'shared', 'vbtm-security.js')) === sha256File(path.join(ROOT, 'js', 'vbtm-security.js')),
    'RC8-PKG-03: Standalone VBTM.AICore/shared/vbtm-security.js SHA-256 matches canonical js/vbtm-security.js'
  );
  assert(
    sha256File(path.join(offDir, 'VBTM.AICore', 'shared', 'vbtm-rule-engine.js')) === sha256File(path.join(ROOT, 'js', 'vbtm-rule-engine.js')),
    'RC8-PKG-04: Standalone VBTM.AICore/shared/vbtm-rule-engine.js SHA-256 matches canonical js/vbtm-rule-engine.js'
  );

  // --- PART 2: STANDALONE PORTABLE PACKAGE VERIFICATION (OUTSIDE DEV WORKSPACE) ---
  const portDir = path.join(tmpRoot, 'portable_standalone');
  extractZip(path.join(DL, 'VBTM-Pro-Portable-4.0.0-rc.8.zip'), portDir);

  const requiredFiles = [
    'VBTM-Pro-4.0.0-rc.8.exe',
    'START_VBTM_PRO.bat',
    'server.js',
    'products/vbtm-pro.html',
    'products/vietnam-ocr.html',
    'js/vbtm-v4-workspace.js',
    'js/vbtm-security.js',
    'js/vbtm-rule-engine.js',
    'js/vietnamese-dictionary.js',
    'assets/vendor/pdf.min.mjs',
    'assets/vendor/pdf.worker.min.mjs',
    'assets/vendor/mammoth.browser.min.js',
    'assets/vendor/qrcode.min.js',
    'tools/vbtm_db.js',
    'tools/vbtm_api_v4.js',
    'tools/vbtm_knowledge_sqlite.py'
  ];
  const missingPort = requiredFiles.filter(f => !fs.existsSync(path.join(portDir, f)));
  assert(missingPort.length === 0, 'RC8-PKG-05: Portable ZIP contains all 16 required Web Studio, Vendor, Dictionary, Tools & EXE files', missingPort.join(', '));
  assert(!fs.existsSync(path.join(portDir, 'tools', '__pycache__')), 'RC8-PKG-06: Portable ZIP contains 0 __pycache__ artifacts');

  // Boot isolated server.js directly from extracted Portable folder (outside dev workspace!)
  const portDb = path.join(tmpRoot, 'portable_isolated.sqlite3');
  const p1 = await startServerAt(portDir, 18089, portDb);
  try {
    const pageRes = await rawReq(18089, 'GET', '/products/vbtm-pro.html', { Host: '127.0.0.1:18089' });
    assert(pageRes.status === 200 && pageRes.body.includes('vbtmUnifiedNavRoot'), 'RC8-PORT-01: Extracted Portable serves Unified Web Studio (HTTP 200) outside dev repo');

    const hRes = await rawReq(18089, 'GET', '/api/v4/health', { Host: '127.0.0.1:18089' });
    const hJson = JSON.parse(hRes.body);
    assert(hRes.status === 200 && hJson.sqliteOk === true && hJson.version === '4.0.0-rc.8', 'RC8-PORT-02: Extracted Portable /api/v4/health returns sqliteOk=true & v4.0.0-rc.8');

    // --- PART 3: LOCAL API SECURITY (DNS REBINDING, PUBLIC WEBSITE CORS, CROSS-SITE, CSRF) ---
    const dnsRebind = await rawReq(18089, 'GET', '/api/v4/admin/docs', { Host: 'evil.attacker.com:18089' });
    assert(dnsRebind.status === 403, 'RC8-SEC-01: DNS Rebinding (Host: evil.attacker.com) blocked with HTTP 403', 'got ' + dnsRebind.status);

    const pubGithub = await rawReq(18089, 'GET', '/api/v4/admin/docs', { Host: '127.0.0.1:18089', Origin: 'https://anhtrung4566.github.io' });
    assert(pubGithub.status === 403, 'RC8-SEC-02: Public GitHub Pages origin blocked from Local SQLite /api/v4/admin/docs (HTTP 403)', 'got ' + pubGithub.status);

    const evilOrigin = await rawReq(18089, 'GET', '/api/v4/backup/export', { Host: '127.0.0.1:18089', Origin: 'https://evil.example.com' });
    assert(evilOrigin.status === 403, 'RC8-SEC-03: Foreign origin blocked from Local SQLite /api/v4/backup/export (HTTP 403)', 'got ' + evilOrigin.status);

    const crossSite = await rawReq(18089, 'GET', '/api/v4/security', { Host: '127.0.0.1:18089', 'Sec-Fetch-Site': 'cross-site' });
    assert(crossSite.status === 403, 'RC8-SEC-04: Sec-Fetch-Site: cross-site blocked on /api/v4/security (HTTP 403)', 'got ' + crossSite.status);

    const formCsrf = await rawReq(18089, 'POST', '/api/v4/admin/tasks', { Host: '127.0.0.1:18089', Origin: 'http://127.0.0.1:18089', 'Content-Type': 'text/plain' }, 'title=csrf');
    assert(formCsrf.status === 415, 'RC8-SEC-05: Non-JSON Content-Type CSRF mutation rejected with HTTP 415', 'got ' + formCsrf.status);

    // Create record before restart
    const cRes = await rawReq(18089, 'POST', '/api/v4/admin/docs', { Host: '127.0.0.1:18089', 'Content-Type': 'application/json' }, JSON.stringify({ direction: 'IN', docNumber: '88/RC8-TEST', title: 'Kiểm chứng bền vững sau khởi động lại' }));
    assert(cRes.status === 201, 'RC8-PORT-03: Create SQLite record in Portable instance succeeds (HTTP 201)');
  } finally {
    try { p1.kill(); } catch (_) {}
  }

  // Restart isolated Portable server and verify SQLite persistence!
  const p2 = await startServerAt(portDir, 18089, portDb);
  try {
    const lRes = await rawReq(18089, 'GET', '/api/v4/admin/docs', { Host: '127.0.0.1:18089' });
    assert(lRes.status === 200 && lRes.body.includes('88/RC8-TEST'), 'RC8-PORT-04: SQLite record persists across Portable server restart');
  } finally {
    try { p2.kill(); } catch (_) {}
    try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch (_) {}
  }

  console.log(`\n=== RC.8 STANDALONE PACKAGE & SECURITY TESTS: ${pass} PASS, ${fail} FAIL ===`);
  if (fail > 0) process.exit(1);
}

main().catch(e => { console.error(e); process.exit(1); });

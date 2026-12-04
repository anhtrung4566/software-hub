/**
 * VBTM Pro 4.0.0-rc.5 — Security Hotfix Verification Suite
 * Kiểm chứng thực tế:
 *  1. SHA-256 & sự hiện diện của PDF.js 6.5.438 ESM + Mammoth 1.13.0 + QR 1.4.4 cục bộ; đã xóa 3.11.174 cũ
 *  2. Cấu hình cứng: isEvalSupported: false, enableScripting: false, externalFileAccess: false
 *  3. Bộ lọc XSS sanitizeUntrustedDocHtml() diệt <script>, onerror, iframe, javascript: mà vẫn giữ bảng tiếng Việt
 *  4. Máy chủ server.js phục vụ .mjs với đúng MIME application/javascript (HTTP 200) và 0 CDN ngoài
 */
'use strict';

const assert = require('assert');
const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const path = require('path');

const HUB = path.resolve(__dirname, '..');
const VENDOR = path.join(HUB, 'assets', 'vendor');

const results = [];
async function test(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`[PASS] ${name}`);
  } catch (e) {
    results.push({ name, ok: false, err: e.message });
    console.error(`[FAIL] ${name}: ${e.message}`);
  }
}

function sha256File(p) {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}

function httpGet(port, reqPath) {
  return new Promise((resolve, reject) => {
    http.get({ hostname: '127.0.0.1', port, path: reqPath }, res => {
      let len = 0;
      res.on('data', c => { len += c.length; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, bytes: len }));
    }).on('error', reject);
  });
}

(async () => {
  await test('HOTFIX-01: Vendor manifest SHA-256 matches disk 100% & vulnerable PDF.js 3.11.174 removed', () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(VENDOR, 'VENDOR_MANIFEST.json'), 'utf8'));
    assert.strictEqual(manifest.libraries.length, 4);
    assert.strictEqual(fs.existsSync(path.join(VENDOR, 'pdf.min.js')), false, 'Old vulnerable pdf.min.js 3.11.174 still exists!');
    assert.strictEqual(fs.existsSync(path.join(VENDOR, 'pdf.worker.min.js')), false, 'Old vulnerable pdf.worker.min.js 3.11.174 still exists!');
    for (const lib of manifest.libraries) {
      const fp = path.join(VENDOR, lib.name);
      assert.ok(fs.existsSync(fp), `Missing vendor lib: ${lib.name}`);
      assert.strictEqual(sha256File(fp), lib.sha256, `SHA-256 mismatch for ${lib.name}`);
    }
    const pdfLib = manifest.libraries.find(l => l.name === 'pdf.min.mjs');
    const mamLib = manifest.libraries.find(l => l.name === 'mammoth.browser.min.js');
    assert.strictEqual(pdfLib.version, '6.5.438');
    assert.strictEqual(mamLib.version, '1.13.0');
  });

  await test('HOTFIX-02: js/vbtm-app.js enforces isEvalSupported:false, enableScripting:false, externalFileAccess:false & 0 CDN', () => {
    const appSrc = fs.readFileSync(path.join(HUB, 'js', 'vbtm-app.js'), 'utf8');
    const htmlSrc = fs.readFileSync(path.join(HUB, 'products', 'vbtm-pro.html'), 'utf8');
    assert.ok(appSrc.includes('isEvalSupported: false'), 'Missing isEvalSupported: false');
    assert.ok(appSrc.includes('enableScripting: false'), 'Missing enableScripting: false');
    assert.ok(appSrc.includes('externalFileAccess: false'), 'Missing externalFileAccess: false');
    assert.ok(!appSrc.includes('cdnjs.cloudflare.com'), 'CDN URL still present in js/vbtm-app.js');
    assert.ok(!htmlSrc.includes('cdnjs.cloudflare.com'), 'CDN URL still present in products/vbtm-pro.html');
    assert.ok(htmlSrc.includes('../assets/vendor/pdf.min.mjs'), 'Missing local pdf.min.mjs ESM import');
  });

  await test('HOTFIX-03: sanitizeUntrustedDocHtml strips XSS payloads while preserving valid Vietnamese tables', () => {
    const appSrc = fs.readFileSync(path.join(HUB, 'js', 'vbtm-app.js'), 'utf8');
    const fnMatch = appSrc.match(/function sanitizeUntrustedDocHtml\(dirtyHtml\)\s*\{[\s\S]*?return s;\n\}/);
    assert.ok(fnMatch, 'sanitizeUntrustedDocHtml not found');
    const sanitize = new Function('dirtyHtml', fnMatch[0] + '\nreturn sanitizeUntrustedDocHtml(dirtyHtml);');

    const malicious =
      '<table><tr><td>Ủy ban nhân dân phường Tân Sơn Nhất</td></tr></table>' +
      '<script>alert("xss")</script>' +
      '<img src="x" onerror="alert(1)">' +
      '<iframe src="https://evil.example"></iframe>' +
      '<a href="javascript:alert(2)">Bấm</a>' +
      '<svg onload="alert(3)"></svg>';
    const clean = sanitize(malicious);
    assert.ok(clean.includes('Ủy ban nhân dân phường Tân Sơn Nhất'), 'Valid Vietnamese table text lost!');
    assert.ok(!/<script/i.test(clean), 'script tag survived!');
    assert.ok(!/onerror\s*=/i.test(clean), 'onerror attribute survived!');
    assert.ok(!/<iframe/i.test(clean), 'iframe tag survived!');
    assert.ok(!/javascript:/i.test(clean), 'javascript: URI survived!');
    assert.ok(!/<svg/i.test(clean), 'svg tag survived!');
  });

  await test('HOTFIX-04: server.js serves local ESM pdf.min.mjs, pdf.worker.min.mjs & mammoth.browser.min.js with HTTP 200 & JS MIME', async () => {
    const { server } = require('../server.js');
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const port = server.address().port;
    try {
      for (const p of ['/assets/vendor/pdf.min.mjs', '/assets/vendor/pdf.worker.min.mjs', '/assets/vendor/mammoth.browser.min.js', '/assets/vendor/qrcode.min.js']) {
        const r = await httpGet(port, p);
        assert.strictEqual(r.status, 200, `${p} returned HTTP ${r.status}`);
        assert.ok((r.headers['content-type'] || '').includes('application/javascript'), `${p} wrong MIME: ${r.headers['content-type']}`);
        assert.ok(r.bytes > 10000, `${p} unexpectedly small: ${r.bytes}`);
      }
    } finally {
      server.close();
    }
  });

  const failed = results.filter(r => !r.ok);
  console.log(`\n=== VBTM PRO 4.0.0-RC.5 SECURITY HOTFIX SUITE: ${results.length - failed.length}/${results.length} PASS (${failed.length} FAIL) ===`);
  if (failed.length > 0) process.exit(1);
})();

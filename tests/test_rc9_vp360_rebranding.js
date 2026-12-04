/**
 * VP360 Smart Office 4.0.0-rc.9 — Rebranding, 3-Addin Scope (38 Actions), Backward-Compat & Package Verification Suite
 */
'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DL = path.join(ROOT, 'downloads');
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'vp360-rc9-test-'));

let pass = 0, fail = 0;
function assert(cond, label, detail) {
  if (cond) { pass++; console.log(`[PASS] ${label}`); }
  else { fail++; console.error(`[FAIL] ${label}${detail ? ' :: ' + detail : ''}`); }
}

function extractZip(zipPath, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  execFileSync('powershell.exe', [
    '-NoProfile', '-Command',
    `Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::ExtractToDirectory('${zipPath.replace(/'/g, "''")}', '${destDir.replace(/'/g, "''")}')`
  ], { stdio: 'pipe' });
}

try {
  // 1. Brand Assets & Web Pages
  assert(fs.existsSync(path.join(ROOT, 'assets', 'vp360-logo.svg')), 'RC9-01a: assets/vp360-logo.svg exists');
  assert(fs.existsSync(path.join(ROOT, 'assets', 'vp360-logo.png')), 'RC9-01b: assets/vp360-logo.png exists');
  assert(fs.existsSync(path.join(ROOT, 'desktop-src', 'VBTM-Pro', 'vp360.ico')), 'RC9-01c: desktop-src/VBTM-Pro/vp360.ico exists');
  assert(fs.existsSync(path.join(ROOT, 'css', 'vp360-theme.css')), 'RC9-01d: css/vp360-theme.css (deep blue + Light/Dark) exists');

  const vpHtml = fs.readFileSync(path.join(ROOT, 'products', 'vp360.html'), 'utf8');
  const legacyHtml = fs.readFileSync(path.join(ROOT, 'products', 'vbtm-pro.html'), 'utf8');
  const idxHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert(vpHtml.includes('VP360 – Hệ sinh thái văn phòng thông minh') && !vpHtml.includes('OutlookAddin'), 'RC9-02a: products/vp360.html has VP360 brand & 0 Outlook Add-in');
  assert(legacyHtml.includes('vp360UpgradeBanner') && legacyHtml.includes('./vp360.html'), 'RC9-02b: Legacy URL products/vbtm-pro.html preserved with VP360 upgrade banner');
  assert(idxHtml.includes('VP360 – HỆ SINH THÁI VĂN PHÒNG THÔNG MINH') && !idxHtml.includes('OutlookAddin'), 'RC9-02c: index.html rebranded to VP360 & Outlook removed');

  // 2. Verify 38 Office Actions (Word 19 + Excel 11 + PowerPoint 8)
  const promptsCode = fs.readFileSync(path.join(ROOT, 'office-addins', 'VBTM.AICore', 'vbtm-prompts.js'), 'utf8');
  const vm = require('vm');
  const pCtx = { window: {} };
  vm.runInNewContext(promptsCode, pCtx);
  const wCount = pCtx.window.VBTM_Prompts.WORD_ACTIONS.length;
  const eCount = pCtx.window.VBTM_Prompts.EXCEL_ACTIONS.length;
  const pCount = pCtx.window.VBTM_Prompts.PPT_ACTIONS.length;
  assert(wCount === 19 && eCount === 11 && pCount === 8 && (wCount + eCount + pCount) === 38, `RC9-03: Verified 38 Office Actions (Word=${wCount}, Excel=${eCount}, PPT=${pCount})`);

  // 3. Standalone VP360-Office-Addins-4.0.0-rc.9.zip (ONLY 3 Add-ins, 0 Outlook, 0 broken refs)
  const offDir = path.join(tmpRoot, 'vp360_office');
  extractZip(path.join(DL, 'VP360-Office-Addins-4.0.0-rc.9.zip'), offDir);
  assert(!fs.existsSync(path.join(offDir, 'VBTM.OutlookAddin')), 'RC9-04a: Outlook Add-in excluded from VP360-Office-Addins-4.0.0-rc.9.zip');
  let missingRefs = [];
  for (const addin of ['VBTM.WordAddin', 'VBTM.ExcelAddin', 'VBTM.PowerPointAddin']) {
    const hp = path.join(offDir, addin, 'taskpane.html');
    assert(fs.existsSync(hp), `RC9-04b: ${addin} included in VP360 Office Add-ins ZIP`);
    const h = fs.readFileSync(hp, 'utf8');
    const refs = [...h.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => m[1]).filter(u => !/^https?:|^mailto:|^#/i.test(u));
    for (const r of refs) {
      if (!fs.existsSync(path.resolve(path.dirname(hp), r.split('?')[0]))) missingRefs.push(`${addin}:${r}`);
    }
  }
  assert(missingRefs.length === 0, 'RC9-04c: 0 broken local references in VP360-Office-Addins-4.0.0-rc.9.zip', missingRefs.join(', '));

  // 4. Standalone VP360-Portable-4.0.0-rc.9.zip & VP360-Offline-Dependencies-4.0.0-rc.9.zip
  const portDir = path.join(tmpRoot, 'vp360_port');
  extractZip(path.join(DL, 'VP360-Portable-4.0.0-rc.9.zip'), portDir);
  assert(fs.existsSync(path.join(portDir, 'VP360-4.0.0-rc.9.exe')) && fs.existsSync(path.join(portDir, 'START_VP360.bat')) && fs.existsSync(path.join(portDir, 'products', 'vp360.html')), 'RC9-05a: VP360-Portable-4.0.0-rc.9.zip contains EXE, START_VP360.bat & vp360.html');
  assert(!fs.existsSync(path.join(portDir, 'office-addins', 'VBTM.OutlookAddin')), 'RC9-05b: Outlook Add-in excluded from VP360-Portable-4.0.0-rc.9.zip');
  assert(fs.existsSync(path.join(DL, 'VP360-Offline-Dependencies-4.0.0-rc.9.zip')), 'RC9-05c: VP360-Offline-Dependencies-4.0.0-rc.9.zip exists');

  // 5. Legacy Preservation
  assert(fs.existsSync(path.join(DL, 'VBTM-Setup-3.6.0.exe')) && fs.existsSync(path.join(DL, 'VBTM-Pro-Setup-4.0.0-rc.8.exe')) && fs.existsSync(path.join(ROOT, 'products', 'vietnam-ocr.html')), 'RC9-06: Production 3.6.0, RC.8 & VietNamOCR Pro preserved 100%');
} finally {
  try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch (_) {}
}

console.log(`\n=== VP360 4.0.0-RC.9 REBRANDING & PACKAGE TESTS: ${pass} PASS, ${fail} FAIL ===`);
if (fail > 0) process.exit(1);

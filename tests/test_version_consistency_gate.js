#!/usr/bin/env node
/**
 * Software Hub Automated Version Consistency & Red-Gold Design System Gate
 * Blocks any mismatch across Single Source of Truth Manifest, Website, Docs,
 * Desktop EXEs, ZIP Installers, SHA-256 checksums, and 3-Addin (0 Outlook) policy.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
let passed = 0;
let failed = 0;

function check(name, condition, detail = '') {
  if (condition) {
    passed++;
    console.log(`[PASS] ${name}`);
  } else {
    failed++;
    console.error(`[FAIL] ${name}${detail ? ' :: ' + detail : ''}`);
  }
}

function sha256File(fp) {
  return crypto.createHash('sha256').update(fs.readFileSync(fp)).digest('hex').toLowerCase();
}

function readUtf8(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

// 1. Load Single Source of Truth Manifest
const manifest = JSON.parse(readUtf8('data/software-hub-manifest.json'));
const mVp = Array.isArray(manifest.products) ? manifest.products.find(p => p.id === 'vp360') : manifest.products?.vp360;
const mOcr = Array.isArray(manifest.products) ? manifest.products.find(p => p.id === 'vietnam-ocr') : manifest.products?.vietnamocr;
const vpRc = mVp?.channels?.rc;
const vpStable = mVp?.channels?.stable;
const ocrStable = mOcr?.channels?.stable;

check('GATE-01: Manifest has VP360 RC 4.1.0-rc.5 & Stable Legacy 3.6.0 & Node 22.5+',
  vpRc?.version === '4.1.0-rc.5' && vpStable?.version === '3.6.0' && vpRc?.outlookIncluded === false &&
  String(vpRc?.systemRequirements || '').includes('Node.js 22.5+'));

check('GATE-02: Manifest has VietNamOCR Pro 3.5.2',
  ocrStable?.version === '3.5.2' && ocrStable?.channel === 'stable');

// 2. Verify data/products.json sync
const products = JSON.parse(readUtf8('data/products.json'));
const pVp = products.find(p => p.id === 'vp360');
const pOcr = products.find(p => p.id === 'vietnam-ocr');
check('GATE-03: data/products.json synced with manifest versions',
  pVp?.version === vpRc.version && pOcr?.version === ocrStable.version);

// 3. Verify EVERY artifact in manifest exists with EXACT size & SHA-256
const allArtifacts = [
  ...(vpStable.artifacts || []),
  ...(vpRc.artifacts || []),
  ...(ocrStable.artifacts || [])
];
let artifactOk = true;
const artifactErrs = [];
for (const a of allArtifacts) {
  const fp = path.join(ROOT, 'downloads', a.fileName);
  if (!fs.existsSync(fp)) {
    artifactOk = false;
    artifactErrs.push(`Missing ${a.fileName}`);
    continue;
  }
  const st = fs.statSync(fp);
  const hash = sha256File(fp);
  if (st.size !== a.sizeBytes || hash !== a.sha256) {
    artifactOk = false;
    artifactErrs.push(`Mismatch ${a.fileName} (size ${st.size} vs ${a.sizeBytes})`);
  }
}
check(`GATE-04: All ${allArtifacts.length} manifest artifacts verified (size + SHA-256)`, artifactOk, artifactErrs.join('; '));

// 4. Verify downloads/SHA256SUMS.txt matches disk
const sums = readUtf8('downloads/SHA256SUMS.txt').trim().split(/\r?\n/).filter(Boolean);
let sumsOk = sums.length >= 11;
for (const line of sums) {
  const [h, fn] = line.trim().split(/\s+/);
  const fp = path.join(ROOT, 'downloads', fn);
  if (!fs.existsSync(fp) || sha256File(fp) !== h.toLowerCase()) {
    sumsOk = false;
  }
}
check(`GATE-05: downloads/SHA256SUMS.txt (${sums.length} entries) matches real files`, sumsOk);

// 5. Verify Website & README have ZERO stale version contradictions or Outlook
const indexHtml = readUtf8('index.html');
const vpHtml = readUtf8('products/vp360.html');
const ocrHtml = readUtf8('products/vietnam-ocr.html');
const dlHtml = readUtf8('downloads.html');
const readmeMd = readUtf8('README.md');

check('GATE-06: index.html synced to VP360 4.1.0-rc.5 & VietNamOCR 3.5.2 (no v3.6.0/rc.9/Outlook)',
  indexHtml.includes('4.1.0-rc.5') && indexHtml.includes('3.5.2') &&
  !/data-vbtm-version>v3\.6\.0|4\.0\.0-rc\.9|Outlook/i.test(indexHtml));

check('GATE-07: products/vp360.html synced to 4.1.0-rc.5 (zero rc.9 / Outlook)',
  vpHtml.includes('4.1.0-rc.5') && !/4\.0\.0-rc\.9|Outlook/i.test(vpHtml));

check('GATE-08: products/vietnam-ocr.html synced to 3.5.2 (zero v4.0 Pro Ultimate / VBTM Pro 2.5.0)',
  ocrHtml.includes('3.5.2') && !/v4\.0 Pro Ultimate|VBTM Pro 2\.5\.0|VBTM Pro v3\.6\.0/i.test(ocrHtml));

check('GATE-09: README.md synced (zero 2.2.4 / 3.2 Pro)',
  readmeMd.includes('4.1.0-rc.5') && readmeMd.includes('3.5.2') && !/2\.2\.4|3\.2 Pro/i.test(readmeMd));

check('GATE-10: downloads.html uses Fluent Red & Gold theme & manifest',
  dlHtml.includes('fluent-theme') && dlHtml.includes('software-hub-manifest.json'));

// 6. Verify Fluent Red & Gold Design System tokens & logo assets
const themeCss = readUtf8('css/vp360-theme.css');
const requiredHex = ['#820D16', '#550810', '#C9A24D', '#F8F7F4', '#FFFFFF', '#242424', '#6B625C', '#E7E0D6'];
const missingHex = requiredHex.filter(hex => !themeCss.toUpperCase().includes(hex));
check('GATE-11: Fluent Red & Gold Design System tokens present in css/vp360-theme.css', missingHex.length === 0, missingHex.join(','));

const logoFiles = [
  'assets/software-hub-logo.svg', 'assets/software-hub-logo.png',
  'assets/vp360-logo.svg', 'assets/vp360-logo.png',
  'assets/vietnamocr-logo.svg', 'assets/vietnamocr-logo.png',
  'desktop-src/VBTM-Pro/vp360.ico', 'desktop-src/VietNamOCR-Pro/vietnamocr.ico'
];
const missingLogos = logoFiles.filter(f => !fs.existsSync(path.join(ROOT, f)));
check('GATE-12: All 8 Red & Gold logo/icon files exist', missingLogos.length === 0, missingLogos.join(','));

// 7. Historical artifacts preserved untouched (incl. original VietNamOCR 3.5.0 & VP360 RC.3)
const historical = [
  'VBTM-Setup-3.6.0.exe',
  'VietNamOCR-Setup-3.5.0-x64.exe',
  'VietNamOCR-Setup-3.5.0-x64.zip',
  'VP360-Setup-4.0.0-rc.9.exe',
  'VP360-Setup-4.1.0-rc.1.exe',
  'VP360-Setup-4.1.0-rc.2.exe',
  'VP360-Setup-4.1.0-rc.3.exe',
  'VP360-Setup-4.1.0-rc.4.exe',
  'VietNamOCR-Setup-3.5.1-x64.exe'
];
const missingHist = historical.filter(f => !fs.existsSync(path.join(ROOT, 'downloads', f)));
const origOcr350Ok = sha256File(path.join(ROOT, 'downloads', 'VietNamOCR-Setup-3.5.0-x64.exe')) === '918a136c9ebed1d044009a7f9642ed27a9372f67cce7ecb4360978d74af8b61b';
check('GATE-13: Historical release artifacts preserved intact (incl. original 3.5.0 SHA-256 & RC.3)', missingHist.length === 0 && origOcr350Ok, missingHist.join(','));

console.log(`\n=== VERSION CONSISTENCY GATE: ${passed} PASS, ${failed} FAIL ===`);
process.exit(failed > 0 ? 1 : 0);

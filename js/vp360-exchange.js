/**
 * Software Hub Unified Document Exchange Contract v1.0 & Safe Update Checker
 * Kết nối nghiệp vụ an toàn giữa VietNamOCR Pro <-> VP360 Smart Office:
 *  - Không bắt buộc cài cả hai sản phẩm.
 *  - Không tạo độ tin cậy OCR giả (confidence=null nếu engine không cung cấp).
 *  - Không tự ghi vào SQLite hay văn bản chính thức khi chưa có xác nhận của người dùng.
 *  - Không thực thi dữ liệu trao đổi như mã lệnh.
 */
(function (global) {
  'use strict';

  const SESSION_KEY = 'software_hub_doc_exchange_v1';

  function isLocalHost() {
    if (typeof location === 'undefined') return false;
    return ['127.0.0.1', 'localhost', '::1'].includes(location.hostname);
  }

  function createEnvelope(opts) {
    const o = opts || {};
    return {
      schemaVersion: '1.0',
      documentId: 'EX-' + Date.now() + '-' + Math.floor(Math.random() * 9000 + 1000),
      sourceProduct: String(o.sourceProduct || 'vietnam-ocr'),
      sourceFile: String(o.sourceFile || 'document.pdf'),
      fileHash: String(o.fileHash || ''),
      ocrText: String(o.ocrText || '').normalize('NFC'),
      pageCount: Number(o.pageCount || 1),
      confidence: typeof o.confidence === 'number' ? o.confidence : null,
      tableData: Array.isArray(o.tableData) ? o.tableData : [],
      createdAt: new Date().toISOString(),
      securityClassification: String(o.securityClassification || 'internal'),
      metadata: Object.assign({}, o.metadata || {})
    };
  }

  async function sendToVp360(payload) {
    const env = createEnvelope(payload);
    try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(env)); } catch (_) {}
    if (isLocalHost()) {
      try {
        await fetch('/api/v4/exchange/handoff', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(env)
        });
      } catch (_) {}
    }
    return env;
  }

  async function receivePendingExchange() {
    if (isLocalHost()) {
      try {
        const res = await fetch('/api/v4/exchange/latest');
        if (res.ok) {
          const j = await res.json();
          if (j && j.ok && j.envelope) return j.envelope;
        }
      } catch (_) {}
    }
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return null;
  }

  async function checkSoftwareHubUpdates(currentProductId, currentVersion, allowRc) {
    const manifestUrl = (typeof location !== 'undefined' && location.pathname.includes('/products/'))
      ? '../data/software-hub-manifest.json'
      : './data/software-hub-manifest.json';
    const res = await fetch(manifestUrl, { cache: 'no-store' });
    if (!res.ok) throw new Error('Không đọc được software-hub-manifest.json');
    const manifest = await res.json();
    const prod = (manifest.products || []).find(p => p.id === currentProductId);
    if (!prod) return { ok: false, error: 'Không tìm thấy sản phẩm trong manifest.' };
    const latestStable = prod.latestStable ? prod.latestStable.version : null;
    const latestPreview = (allowRc && prod.latestPreview) ? prod.latestPreview.version : null;
    return {
      ok: true,
      productId: currentProductId,
      currentVersion,
      latestStable,
      latestPreview,
      hasStableUpdate: Boolean(latestStable && latestStable !== currentVersion),
      hasPreviewUpdate: Boolean(latestPreview && latestPreview !== currentVersion),
      downloadCenterUrl: './downloads.html',
      note: 'Mặc định không tự tải hay tự chuyển từ Stable sang RC khi chưa có xác nhận.'
    };
  }

  global.SoftwareHubExchange = {
    createEnvelope,
    sendToVp360,
    receivePendingExchange,
    checkSoftwareHubUpdates
  };
})(typeof window !== 'undefined' ? window : globalThis);

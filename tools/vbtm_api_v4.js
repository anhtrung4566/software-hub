/**
 * VBTM Pro 4.0.0-rc.7 — Unified Local REST API Router (/api/v4/*)
 * Single local business backend shared by Web Local, Desktop EXE, and Office Add-ins.
 * Backed by SQLite3 (`tools/vbtm_db.js`) & Hybrid Knowledge RAG (`tools/vbtm_knowledge_sqlite.py`).
 * Security:
 *  - Parameterized SQLite queries, origin/host checked by caller server
 *  - NO arbitrary filesystem read/write endpoints (Knowledge ingests into controlled sandbox dir only)
 *  - Fail-closed Security Policy enforced server-side
 */
'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const http = require('http');
const { execFile } = require('child_process');
const { getDb } = require('./vbtm_db.js');
const vp360 = require('./vp360_engines.js');
const kpiExport = require('./vp360_kpi_export.js');
const docMgmt = require('./vp360_doc_mgmt.js');
let lastExchangeEnvelope = null;

const MAX_JSON_BYTES = 2 * 1024 * 1024;
const PYTHON_EXE = process.env.VBTM_PYTHON || 'C:\\Users\\User\\AppData\\Local\\Programs\\Python\\Python311\\python.exe';
const KB_SCRIPT = path.resolve(__dirname, 'vbtm_knowledge_sqlite.py');

function getKnowledgePaths() {
  const baseDir = process.env.VBTM_DB_PATH
    ? path.dirname(path.resolve(process.env.VBTM_DB_PATH))
    : path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'VBTMPro');
  const docsDir = path.join(baseDir, 'knowledge-docs');
  const kbDb = path.join(baseDir, 'vbtm_knowledge.sqlite3');
  fs.mkdirSync(docsDir, { recursive: true });
  return { docsDir, kbDb };
}

function sendJson(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    let tooLarge = false;
    req.on('data', chunk => {
      raw += chunk;
      if (Buffer.byteLength(raw) > MAX_JSON_BYTES) {
        tooLarge = true;
        req.destroy();
      }
    });
    req.on('end', () => {
      if (tooLarge) return reject({ status: 413, message: 'Payload vượt giới hạn 2MB.' });
      try {
        resolve(raw.trim() ? JSON.parse(raw) : {});
      } catch (e) {
        reject({ status: 400, message: 'JSON đầu vào không hợp lệ.' });
      }
    });
    req.on('error', err => reject({ status: 400, message: err.message }));
  });
}

function runPythonKb(args, timeoutMs = 25000) {
  return new Promise((resolve, reject) => {
    const pyBin = fs.existsSync(PYTHON_EXE) ? PYTHON_EXE : 'python';
    const pyEnv = Object.assign({}, process.env, { PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' });
    execFile(pyBin, ['-X', 'utf8', KB_SCRIPT, ...args], { timeout: timeoutMs, windowsHide: true, maxBuffer: 4 * 1024 * 1024, env: pyEnv }, (err, stdout, stderr) => {
      if (err) return reject(new Error(stderr || err.message));
      try { resolve(JSON.parse(stdout || '{}')); }
      catch (e) { reject(new Error('Invalid Knowledge JSON output: ' + (stdout || stderr).slice(0, 200))); }
    });
  });
}

function probeOllamaQuick() {
  return new Promise(resolve => {
    const req = http.request({ hostname: '127.0.0.1', port: 11434, path: '/api/tags', method: 'GET', timeout: 1200 }, res => {
      let d = '';
      res.on('data', c => { d += c; });
      res.on('end', () => {
        try {
          const j = JSON.parse(d || '{}');
          resolve({ running: true, models: (j.models || []).map(m => m.name) });
        } catch { resolve({ running: false, models: [] }); }
      });
    });
    req.on('error', () => resolve({ running: false, models: [] }));
    req.on('timeout', () => { req.destroy(); resolve({ running: false, models: [] }); });
    req.end();
  });
}

async function handleApiV4(req, res, parsedUrl, pathname) {
  if (!pathname.startsWith('/api/v4/')) return false;

  const db = getDb();
  const method = req.method.toUpperCase();

  try {
    // 1. Health & Live Dashboard Stats
    if (pathname === '/api/v4/health' && method === 'GET') {
      const ollama = await probeOllamaQuick();
      const sqliteOk = db.checkIntegrity();
      const secPol = db.getSecurityPolicy();
      return sendJson(res, 200, {
        ok: true,
        status: 'ok',
        product: 'VP360 Smart Office',
        version: '4.1.0-rc.5',
        storage: 'sqlite3',
        sqliteOk,
        dbPath: db.dbPath,
        stats: db.getDashboardStats(),
        security: secPol,
        securityPolicy: secPol,
        ollama,
        timestamp: new Date().toISOString()
      });
    }

    // 2. Shared Security Policy
    if (pathname === '/api/v4/security') {
      if (method === 'GET') {
        return sendJson(res, 200, { ok: true, policy: db.getSecurityPolicy(), cloudGate: db.canCallCloud('Cloud AI') });
      }
      if (method === 'PUT' || method === 'POST') {
        const body = await readJsonBody(req);
        const updated = db.setSecurityPolicy(body);
        return sendJson(res, 200, { ok: true, policy: updated, cloudGate: db.canCallCloud('Cloud AI') });
      }
    }

    // 3. Administration: Incoming / Outgoing Docs
    if (pathname === '/api/v4/admin/docs') {
      if (method === 'GET') {
        const direction = parsedUrl.searchParams.get('direction') || 'ALL';
        const keyword = parsedUrl.searchParams.get('keyword') || '';
        const status = parsedUrl.searchParams.get('status') || 'ALL';
        return sendJson(res, 200, { ok: true, docs: db.listDocs({ direction, keyword, status }) });
      }
      if (method === 'POST') {
        const body = await readJsonBody(req);
        const created = db.addDoc(body);
        return sendJson(res, 201, { ok: true, doc: created });
      }
      if (method === 'PUT') {
        const body = await readJsonBody(req);
        if (!body.id) return sendJson(res, 400, { error: 'Thiếu trường id.' });
        const updated = db.updateDoc(body.id, body);
        return updated ? sendJson(res, 200, { ok: true, doc: updated }) : sendJson(res, 404, { error: 'Không tìm thấy công văn.' });
      }
      if (method === 'DELETE') {
        const id = parsedUrl.searchParams.get('id') || '';
        if (!id) return sendJson(res, 400, { error: 'Thiếu tham số id.' });
        return sendJson(res, 200, { ok: true, deleted: db.deleteDoc(id) });
      }
    }

    // 4. Administration: Tasks
    if (pathname === '/api/v4/admin/tasks') {
      if (method === 'GET') return sendJson(res, 200, { ok: true, tasks: db.listTasks() });
      if (method === 'POST') return sendJson(res, 201, { ok: true, task: db.addTask(await readJsonBody(req)) });
      if (method === 'PUT') {
        const body = await readJsonBody(req);
        if (!body.id) return sendJson(res, 400, { error: 'Thiếu id nhiệm vụ.' });
        const u = db.updateTask(body.id, body);
        return u ? sendJson(res, 200, { ok: true, task: u }) : sendJson(res, 404, { error: 'Không tìm thấy nhiệm vụ.' });
      }
      if (method === 'DELETE') {
        const id = parsedUrl.searchParams.get('id') || '';
        return sendJson(res, 200, { ok: true, deleted: db.deleteTask(id) });
      }
    }

    // 5. Administration: Calendar Events
    if (pathname === '/api/v4/admin/events') {
      if (method === 'GET') return sendJson(res, 200, { ok: true, events: db.listEvents() });
      if (method === 'POST') return sendJson(res, 201, { ok: true, event: db.addEvent(await readJsonBody(req)) });
      if (method === 'DELETE') {
        const id = parsedUrl.searchParams.get('id') || '';
        return sendJson(res, 200, { ok: true, deleted: db.deleteEvent(id) });
      }
    }

    // 6. Administration: Document Records (Hồ sơ)
    if (pathname === '/api/v4/admin/records') {
      if (method === 'GET') return sendJson(res, 200, { ok: true, records: db.listRecords() });
      if (method === 'POST') return sendJson(res, 201, { ok: true, record: db.addRecord(await readJsonBody(req)) });
    }

    // 7. Controlled Atomic Migration (localStorage -> SQLite)
    if (pathname === '/api/v4/admin/migrate' && method === 'POST') {
      const body = await readJsonBody(req);
      try {
        const result = db.migrateFromLocalStorage(body);
        return sendJson(res, 200, result);
      } catch (e) {
        return sendJson(res, 400, { ok: false, error: e.message || 'Dữ liệu migration không hợp lệ.' });
      }
    }

    // 8. Backup & Restore (SHA-256 verified, excludes secrets)
    if (pathname === '/api/v4/backup/export' && method === 'GET') {
      return sendJson(res, 200, db.exportBackup());
    }
    if (pathname === '/api/v4/backup/restore' && method === 'POST') {
      const body = await readJsonBody(req);
      try {
        return sendJson(res, 200, db.restoreBackup(body));
      } catch (e) {
        return sendJson(res, 400, { ok: false, error: e.message || 'Bản sao lưu không hợp lệ hoặc sai SHA-256.' });
      }
    }

    // 9. Knowledge Hybrid RAG (SQLite FTS5 + Vector Cosine RRF + Ollama Local)
    if (pathname === '/api/v4/knowledge/docs') {
      const { docsDir, kbDb } = getKnowledgePaths();
      if (method === 'GET') {
        const list = await runPythonKb(['list', '--db', kbDb]);
        return sendJson(res, 200, Object.assign({ ok: true }, list));
      }
      if (method === 'POST') {
        const body = await readJsonBody(req);
        let rawName = String(body.fileName || body.title || 'TaiLieu.txt').trim();
        if (!path.extname(rawName)) rawName += '.txt';
        const safeName = path.basename(rawName).replace(/[^0-9A-Za-zÀ-ỹĐđ._-]/g, '_');
        const ext = path.extname(safeName).toLowerCase();
        if (!['.txt', '.md', '.csv', '.json'].includes(ext)) {
          return sendJson(res, 400, { error: 'Chỉ cho phép nạp trực tiếp nội dung văn bản (.txt, .md, .csv, .json) qua API; với .docx/.xlsx/.pdf hãy gửi nội dung đã trích xuất.' });
        }
        const target = path.join(docsDir, safeName);
        fs.writeFileSync(target, String(body.content || ''), 'utf8');
        const resIng = await runPythonKb(['ingest', '--db', kbDb, '--file', target, '--classification', String(body.classification || 'internal')]);
        return sendJson(res, 201, Object.assign({ ok: true }, resIng));
      }
      if (method === 'DELETE') {
        const safeName = path.basename(String(parsedUrl.searchParams.get('fileName') || ''));
        if (!safeName) return sendJson(res, 400, { error: 'Thiếu fileName.' });
        const target = path.join(docsDir, safeName);
        const resDel = await runPythonKb(['delete', '--db', kbDb, '--file', target]);
        try { if (fs.existsSync(target)) fs.unlinkSync(target); } catch {}
        return sendJson(res, 200, Object.assign({ ok: true }, resDel));
      }
    }

    if (pathname === '/api/v4/knowledge/search' && method === 'POST') {
      const { kbDb } = getKnowledgePaths();
      const body = await readJsonBody(req);
      const q = String(body.query || '').trim();
      if (!q) return sendJson(res, 400, { error: 'Thiếu từ khóa tìm kiếm.' });
      const resSearch = await runPythonKb(['search', '--db', kbDb, '--query', q, '--limit', String(Number(body.limit || 8))]);
      return sendJson(res, 200, Object.assign({ ok: true }, resSearch));
    }

    if (pathname === '/api/v4/knowledge/ask' && method === 'POST') {
      const { kbDb } = getKnowledgePaths();
      const body = await readJsonBody(req);
      const q = String(body.question || '').trim();
      if (!q) return sendJson(res, 400, { error: 'Thiếu câu hỏi.' });
      const model = String(body.model || 'qwen2.5:3b').replace(/[^a-zA-Z0-9._:-]/g, '');
      const resAsk = await runPythonKb(['ask', '--db', kbDb, '--question', q, '--model', model], 30000);
      return sendJson(res, 200, resAsk);
    }

    // 10. VP360 4.1 APIs: Kanban, Recurrence, Reminders, Lunar/Holidays, KPI, Excel Spell, Money-to-Words, Cleaner, Signature Guard, WPS/Office Capabilities
    if (pathname === '/api/v4/tasks/kanban') {
      if (method === 'GET') return sendJson(res, 200, { ok: true, columns: ['Chờ xử lý', 'Đang thực hiện', 'Chờ phối hợp', 'Chờ trình ký', 'Hoàn thành'], tasks: db.listKanbanTasks() });
      if (method === 'PUT' || method === 'POST') {
        const body = await readJsonBody(req);
        return sendJson(res, 200, db.moveKanbanTask(body.id, body.kanbanStatus, body.position, body.actor || 'local'));
      }
    }
    const histMatch = /^\/api\/v4\/tasks\/([^/]+)\/history$/.exec(pathname);
    if (histMatch && method === 'GET') {
      return sendJson(res, 200, { ok: true, history: db.getTaskHistory(decodeURIComponent(histMatch[1])) });
    }
    if (pathname === '/api/v4/tasks/recurrence') {
      if (method === 'GET') return sendJson(res, 200, { ok: true, rules: db.listRecurrenceRules() });
      if (method === 'POST') return sendJson(res, 201, { ok: true, rule: db.addRecurrenceRule(await readJsonBody(req)) });
    }
    if (pathname === '/api/v4/tasks/recurrence/generate' && method === 'POST') {
      const body = await readJsonBody(req);
      return sendJson(res, 200, db.generateRecurrenceInstances(body.ruleId, vp360));
    }
    if (pathname === '/api/v4/reminders') {
      if (method === 'GET') return sendJson(res, 200, { ok: true, reminders: db.listReminders(parsedUrl.searchParams.get('due') === '1') });
      if (method === 'POST') return sendJson(res, 201, { ok: true, reminder: db.addReminder(await readJsonBody(req)) });
    }
    const remSnooze = /^\/api\/v4\/reminders\/([^/]+)\/snooze$/.exec(pathname);
    if (remSnooze && method === 'POST') {
      const body = await readJsonBody(req);
      return sendJson(res, 200, db.snoozeReminder(decodeURIComponent(remSnooze[1]), body.minutes || 15));
    }
    const remDone = /^\/api\/v4\/reminders\/([^/]+)\/complete$/.exec(pathname);
    if (remDone && method === 'POST') {
      return sendJson(res, 200, db.completeReminder(decodeURIComponent(remDone[1])));
    }
    if (pathname === '/api/v4/calendar/lunar' && method === 'GET') {
      const dateStr = parsedUrl.searchParams.get('date') || new Date().toISOString().slice(0, 10);
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
      if (!m) return sendJson(res, 400, { ok: false, error: 'Định dạng ngày phải là YYYY-MM-DD.' });
      return sendJson(res, 200, { ok: true, solar: dateStr, lunar: vp360.solarToLunar(Number(m[3]), Number(m[2]), Number(m[1]), 7) });
    }
    if (pathname === '/api/v4/holidays' && method === 'GET') {
      const yr = Number(parsedUrl.searchParams.get('year') || new Date().getFullYear());
      return sendJson(res, 200, { ok: true, year: yr, holidays: db.listHolidays(yr, vp360) });
    }
    if (pathname === '/api/v4/kpi' && method === 'GET') {
      const kpi = vp360.computeKpiSummary(db.listKanbanTasks(), db.listDocs({ direction: 'ALL' }));
      return sendJson(res, 200, Object.assign({ ok: true }, kpi));
    }
    if (pathname === '/api/v4/kpi/export' && method === 'GET') {
      const fmt = String(parsedUrl.searchParams.get('format') || 'csv').toLowerCase();
      const kpi = vp360.computeKpiSummary(db.listKanbanTasks(), db.listDocs({ direction: 'ALL' }));
      const map = {
        csv: { buf: kpiExport.exportKpiCsv(kpi), ct: 'text/csv; charset=utf-8', ext: 'csv' },
        docx: { buf: kpiExport.exportKpiDocx(kpi), ct: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', ext: 'docx' },
        xlsx: { buf: kpiExport.exportKpiXlsx(kpi), ct: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ext: 'xlsx' },
        pdf: { buf: kpiExport.exportKpiPdf(kpi), ct: 'application/pdf', ext: 'pdf' }
      };
      if (!map[fmt]) return sendJson(res, 400, { ok: false, error: 'Định dạng không hỗ trợ (chọn csv|docx|xlsx|pdf).' });
      res.writeHead(200, {
        'Content-Type': map[fmt].ct,
        'Content-Disposition': `attachment; filename="vp360-kpi-report.${map[fmt].ext}"`,
        'Content-Length': map[fmt].buf.length
      });
      res.end(map[fmt].buf);
      return true;
    }
    if (pathname === '/api/v4/spell/excel' && method === 'POST') {
      const body = await readJsonBody(req);
      return sendJson(res, 200, vp360.checkExcelCells(body.cells || []));
    }
    if (pathname === '/api/v4/tools/number-to-words' && method === 'POST') {
      const body = await readJsonBody(req);
      const r = vp360.numberToVietnameseWords(body.value, { currency: body.currency !== undefined ? body.currency : 'đồng', style: body.style || 'hanhchinh', locale: body.locale || 'vi-VN' });
      return sendJson(res, r.ok ? 200 : 400, r);
    }
    if (pathname === '/api/v4/tools/clean-text' && method === 'POST') {
      const body = await readJsonBody(req);
      return sendJson(res, 200, vp360.cleanAiText(body.text || '', { mode: body.mode || 'admin', keepLinks: Boolean(body.keepLinks) }));
    }
    if (pathname === '/api/v4/document/signature-guard' && method === 'POST') {
      const body = await readJsonBody(req);
      return sendJson(res, 200, vp360.detectSignatureZones(body.text || ''));
    }
    if (pathname === '/api/v4/office/capabilities' && method === 'GET') {
      const msWord = fs.existsSync('C:\\Program Files\\Microsoft Office\\root\\Office16\\WINWORD.EXE') || fs.existsSync('C:\\Program Files (x86)\\Microsoft Office\\root\\Office16\\WINWORD.EXE');
      const msExcel = fs.existsSync('C:\\Program Files\\Microsoft Office\\root\\Office16\\EXCEL.EXE') || fs.existsSync('C:\\Program Files (x86)\\Microsoft Office\\root\\Office16\\EXCEL.EXE');
      const msPpt = fs.existsSync('C:\\Program Files\\Microsoft Office\\root\\Office16\\POWERPNT.EXE') || fs.existsSync('C:\\Program Files (x86)\\Microsoft Office\\root\\Office16\\POWERPNT.EXE');
      const localApp = process.env.LOCALAPPDATA || '';
      const wpsInstalled = Boolean(localApp && fs.existsSync(path.join(localApp, 'Kingsoft', 'WPS Office')));
      return sendJson(res, 200, Object.assign({ ok: true }, vp360.getOfficeAndWpsCapabilities({ msWord, msExcel, msPpt, wpsInstalled })));
    }

    // 11. Software Hub Document Exchange Contract v1.0 (VietNamOCR Pro <-> VP360)
    if (pathname === '/api/v4/exchange/handoff' && method === 'POST') {
      const body = await readJsonBody(req);
      if (!body || typeof body.ocrText !== 'string') {
        return sendJson(res, 400, { ok: false, error: 'Gói trao đổi thiếu trường ocrText hợp lệ.' });
      }
      lastExchangeEnvelope = {
        schemaVersion: '1.0',
        documentId: String(body.documentId || ('EX-' + Date.now())),
        sourceProduct: String(body.sourceProduct || 'vietnam-ocr'),
        sourceFile: path.basename(String(body.sourceFile || 'document.pdf')),
        fileHash: String(body.fileHash || ''),
        ocrText: vp360.cleanAiText(body.ocrText, { mode: 'light' }).cleanedText,
        pageCount: Number(body.pageCount || 1),
        confidence: typeof body.confidence === 'number' ? body.confidence : null,
        tableData: Array.isArray(body.tableData) ? body.tableData : [],
        createdAt: String(body.createdAt || new Date().toISOString()),
        securityClassification: String(body.securityClassification || 'internal'),
        metadata: (body.metadata && typeof body.metadata === 'object') ? body.metadata : {}
      };
      db.logAudit('DOCUMENT_EXCHANGE_HANDOFF', { documentId: lastExchangeEnvelope.documentId, sourceProduct: lastExchangeEnvelope.sourceProduct, chars: lastExchangeEnvelope.ocrText.length });
      return sendJson(res, 201, { ok: true, envelope: lastExchangeEnvelope });
    }
    if (pathname === '/api/v4/exchange/latest' && method === 'GET') {
      return sendJson(res, 200, { ok: true, envelope: lastExchangeEnvelope });
    }

    // 12. Document Management Register, Automated Reporting (Week/Month/Quarter/6M/Year) & Google Sheets Sync
    if (pathname === '/api/v4/docs/register' && method === 'GET') {
      const q = parsedUrl.query || {};
      const items = docMgmt.listRegisterDocs(db.db, { register_type: q.type, status: q.status, lead_unit: q.unit });
      const report = docMgmt.computeDocReport(items, q.period || 'month');
      return sendJson(res, 200, { ok: true, items, summary: { total: report.total, incoming: report.incoming, outgoing: report.outgoing, internal: report.internal, completed: report.completed, inProgress: report.inProgress, overdue: report.overdue, completionRate: report.completionRate } });
    }
    if (pathname === '/api/v4/docs/register' && method === 'POST') {
      const body = await readJsonBody(req);
      const saved = docMgmt.upsertRegisterDoc(db.db, body);
      return sendJson(res, 201, { ok: true, item: saved });
    }
    if (pathname === '/api/v4/docs/import-csv' && method === 'POST') {
      const body = await readJsonBody(req);
      const parsed = docMgmt.parseCsvSimple(body.csv || '');
      const imported = parsed.map(r => docMgmt.upsertRegisterDoc(db.db, r));
      return sendJson(res, 201, { ok: true, importedCount: imported.length, items: imported });
    }
    if (pathname === '/api/v4/docs/export' && method === 'GET') {
      const q = parsedUrl.query || {};
      const fmt = String(q.format || 'xlsx').toLowerCase();
      const period = String(q.period || 'month');
      const items = docMgmt.listRegisterDocs(db.db, { register_type: q.type });
      const report = docMgmt.computeDocReport(items, period);
      let buf, ct, fn;
      if (fmt === 'csv') {
        buf = docMgmt.exportRegisterCsv(items); ct = 'text/csv; charset=utf-8'; fn = 'VP360_SoCongVan.csv';
      } else if (fmt === 'docx') {
        buf = docMgmt.exportDocReportDocx(report); ct = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'; fn = `VP360_BaoCao_${period}.docx`;
      } else if (fmt === 'pdf') {
        buf = docMgmt.exportDocReportPdf(report); ct = 'application/pdf'; fn = `VP360_BaoCao_${period}.pdf`;
      } else {
        buf = docMgmt.exportRegisterXlsx(items); ct = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'; fn = 'VP360_SoCongVan.xlsx';
      }
      res.writeHead(200, { 'Content-Type': ct, 'Content-Disposition': `attachment; filename="${fn}"` });
      return res.end(buf);
    }
    if (pathname === '/api/v4/docs/sheets/sync' && method === 'POST') {
      const secPol = db.getSecurityPolicy();
      const items = docMgmt.listRegisterDocs(db.db);
      const prep = docMgmt.prepareSheetsSyncPayload(items, secPol);
      if (!prep.allowed) {
        return sendJson(res, 403, { ok: false, status: prep.reason, error: prep.message });
      }
      if (!prep.oauthConfigured) {
        return sendJson(res, 503, {
          ok: false,
          status: 'BLOCKED_NO_OAUTH_CREDENTIAL',
          exportedCount: prep.exportedCount,
          skippedRestricted: prep.skippedRestricted,
          offlineAlternative: '/api/v4/docs/export?format=xlsx',
          message: 'Chưa cấu hình Google Sheets OAuth Credential. Dùng nút Xuất XLSX để nhập trực tiếp vào Google Sheets.'
        });
      }
      return sendJson(res, 200, { ok: true, direction: prep.direction, exportedCount: prep.exportedCount, skippedRestricted: prep.skippedRestricted });
    }

    return sendJson(res, 404, { error: 'Endpoint /api/v4 không tồn tại.' });
  } catch (err) {
    const code = (err && err.status) || 500;
    return sendJson(res, code, { ok: false, error: err.message || String(err) });
  }
}

module.exports = { handleApiV4 };

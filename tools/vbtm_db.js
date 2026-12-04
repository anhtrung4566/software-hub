/**
 * VBTM Pro 4.0.0-rc.7 — Unified Local SQLite Database Layer (Single Source of Truth)
 * Uses Node.js built-in `node:sqlite` (DatabaseSync) — 0 external npm dependencies.
 * Default DB path: %LOCALAPPDATA%\VBTMPro\vbtm_v4.sqlite3 (overridable via VBTM_DB_PATH for Portable / tests).
 * Features:
 *  - WAL journal mode + busy_timeout=5000 (safe concurrent access)
 *  - Parameterized queries, foreign keys, unique constraints, indexes
 *  - Schema versioning (schema_migrations) & PRAGMA integrity_check
 *  - Shared Security Policy (LOCAL_ONLY / HYBRID / CLOUD, Offline Lockdown, Classification)
 *  - Controlled atomic migration from localStorage (idempotent, rollback on error, preserves backup)
 *  - SHA-256 verified JSON Backup / Restore (excludes API keys/secrets)
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');
const { DatabaseSync } = require('node:sqlite');

const CURRENT_SCHEMA_VERSION = 1;

function getDefaultDbPath() {
  if (process.env.VBTM_DB_PATH) return path.resolve(process.env.VBTM_DB_PATH);
  if (process.env.VP360_DB_PATH) return path.resolve(process.env.VP360_DB_PATH);
  const localApp = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  const vp360Path = path.join(localApp, 'VP360', 'vp360_v4.sqlite3');
  const legacyPath = path.join(localApp, 'VBTMPro', 'vbtm_v4.sqlite3');
  // Seamless lossless upgrade: if legacy VBTMPro DB exists and VP360 DB does not, copy once while preserving legacy untouched!
  if (!fs.existsSync(vp360Path) && fs.existsSync(legacyPath)) {
    try {
      fs.mkdirSync(path.dirname(vp360Path), { recursive: true });
      fs.copyFileSync(legacyPath, vp360Path);
    } catch (_) {
      return legacyPath;
    }
  }
  return vp360Path;
}

function sha256Hex(str) {
  return crypto.createHash('sha256').update(String(str || ''), 'utf8').digest('hex');
}

class VbtmDatabase {
  constructor(dbPath) {
    this.dbPath = dbPath || getDefaultDbPath();
    fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
    this.db = new DatabaseSync(this.dbPath);
    this.initSchema();
  }

  initSchema() {
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.db.exec('PRAGMA busy_timeout = 5000;');

    this.db.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        description TEXT NOT NULL,
        applied_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS security_policies (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        mode TEXT NOT NULL DEFAULT 'LOCAL_ONLY' CHECK (mode IN ('LOCAL_ONLY', 'HYBRID', 'CLOUD')),
        offline_lockdown INTEGER NOT NULL DEFAULT 0 CHECK (offline_lockdown IN (0, 1)),
        classification TEXT NOT NULL DEFAULT 'internal' CHECK (classification IN ('public', 'internal', 'sensitive', 'restricted', 'state_secret_review')),
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS incoming_documents (
        id TEXT PRIMARY KEY,
        doc_number TEXT NOT NULL DEFAULT '',
        title TEXT NOT NULL,
        sender TEXT NOT NULL DEFAULT '',
        issue_date TEXT NOT NULL,
        due_date TEXT NOT NULL DEFAULT '',
        assignee TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'Đang xử lý',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_in_doc_number ON incoming_documents(doc_number);
      CREATE INDEX IF NOT EXISTS idx_in_issue_date ON incoming_documents(issue_date);

      CREATE TABLE IF NOT EXISTS outgoing_documents (
        id TEXT PRIMARY KEY,
        doc_number TEXT NOT NULL DEFAULT '',
        title TEXT NOT NULL,
        receiver TEXT NOT NULL DEFAULT '',
        issue_date TEXT NOT NULL,
        due_date TEXT NOT NULL DEFAULT '',
        assignee TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'Đang xử lý',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_out_doc_number ON outgoing_documents(doc_number);

      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        owner TEXT NOT NULL DEFAULT '',
        due_date TEXT NOT NULL DEFAULT '',
        priority TEXT NOT NULL DEFAULT 'Thường',
        status TEXT NOT NULL DEFAULT 'Chưa hoàn thành',
        source_doc_id TEXT DEFAULT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_tasks_due ON tasks(due_date);

      CREATE TABLE IF NOT EXISTS calendar_events (
        id TEXT PRIMARY KEY,
        event_date TEXT NOT NULL,
        session TEXT NOT NULL DEFAULT 'Sáng',
        event_time TEXT NOT NULL DEFAULT '08:00',
        title TEXT NOT NULL,
        chair TEXT NOT NULL DEFAULT '',
        location TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_cal_date ON calendar_events(event_date, event_time);

      CREATE TABLE IF NOT EXISTS document_records (
        id TEXT PRIMARY KEY,
        code TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        retention_years INTEGER NOT NULL DEFAULT 10,
        doc_ids_json TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS report_datasets (
        id TEXT PRIMARY KEY,
        period TEXT NOT NULL DEFAULT '',
        title TEXT NOT NULL,
        sources_json TEXT NOT NULL,
        summary_json TEXT NOT NULL,
        anomalies_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS audit_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        event_type TEXT NOT NULL,
        actor TEXT NOT NULL DEFAULT 'local',
        details_json TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL
      );
    `);

    const now = new Date().toISOString();
    this.db.prepare('INSERT OR IGNORE INTO schema_migrations(version, description, applied_at) VALUES(?, ?, ?)').run(
      CURRENT_SCHEMA_VERSION,
      'Initial VBTM Pro 4.0.0-rc.7 unified SQLite schema',
      now
    );
    this.db.prepare('INSERT OR IGNORE INTO security_policies(id, mode, offline_lockdown, classification, updated_at) VALUES(1, ?, 0, ?, ?)').run(
      'LOCAL_ONLY',
      'internal',
      now
    );
  }

  checkIntegrity() {
    const row = this.db.prepare('PRAGMA integrity_check;').get();
    return row && (row.integrity_check === 'ok' || Object.values(row)[0] === 'ok');
  }

  logAudit(eventType, details, actor = 'local') {
    const safeDetails = JSON.stringify(details || {}).replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED]');
    this.db.prepare('INSERT INTO audit_events(event_type, actor, details_json, created_at) VALUES(?, ?, ?, ?)').run(
      String(eventType || 'EVENT'),
      String(actor || 'local'),
      safeDetails,
      new Date().toISOString()
    );
  }

  // ---------------- SHARED SECURITY POLICY ----------------
  getSecurityPolicy() {
    const row = this.db.prepare('SELECT mode, offline_lockdown, classification, updated_at FROM security_policies WHERE id = 1').get();
    const envLock = process.env.VBTM_OFFLINE_LOCKDOWN === '1';
    if (!row) {
      return { mode: 'LOCAL_ONLY', offlineLockdown: true, classification: 'internal', updatedAt: null };
    }
    return {
      mode: envLock ? 'LOCAL_ONLY' : row.mode,
      offlineLockdown: envLock || Boolean(row.offline_lockdown),
      classification: row.classification,
      envLocked: envLock,
      updatedAt: row.updated_at
    };
  }

  setSecurityPolicy(patch) {
    const cur = this.getSecurityPolicy();
    const modeRaw = String(patch.mode || cur.mode).toUpperCase();
    const mode = ['LOCAL_ONLY', 'HYBRID', 'CLOUD'].includes(modeRaw) ? modeRaw : cur.mode;
    const lock = patch.offlineLockdown !== undefined ? (patch.offlineLockdown ? 1 : 0) : (cur.offlineLockdown ? 1 : 0);
    const effectiveMode = lock === 1 ? 'LOCAL_ONLY' : mode;
    const clsMap = { confidential: 'restricted', secret: 'state_secret_review' };
    const rawCls = String(patch.classification || cur.classification).toLowerCase();
    const cls = clsMap[rawCls] || rawCls;
    const validCls = ['public', 'internal', 'sensitive', 'restricted', 'state_secret_review'].includes(cls) ? cls : cur.classification;
    const now = new Date().toISOString();
    this.db.prepare('UPDATE security_policies SET mode = ?, offline_lockdown = ?, classification = ?, updated_at = ? WHERE id = 1').run(
      effectiveMode, lock, validCls, now
    );
    this.logAudit('SECURITY_POLICY_UPDATE', { mode: effectiveMode, offlineLockdown: Boolean(lock), classification: validCls });
    return this.getSecurityPolicy();
  }

  canCallCloud(provider) {
    const pol = this.getSecurityPolicy();
    if (pol.offlineLockdown) {
      return { allowed: false, code: 'OFFLINE_LOCKDOWN', reason: 'Hệ thống đang bật Offline Lockdown — chặn mọi kết nối Cloud.' };
    }
    if (pol.mode === 'LOCAL_ONLY') {
      return { allowed: false, code: 'LOCAL_ONLY', reason: 'Chế độ LOCAL_ONLY — không gửi tài liệu ra Internet.' };
    }
    if (!['public', 'internal'].includes(pol.classification)) {
      return { allowed: false, code: 'DATA_CLASSIFICATION_BLOCKED', reason: `Tài liệu mức "${pol.classification}" bị chặn gửi lên ${provider || 'Cloud'}.` };
    }
    return { allowed: true, code: 'OK', policy: pol };
  }

  // ---------------- ADMINISTRATION CRUD ----------------
  listDocs({ direction = 'ALL', keyword = '', status = 'ALL' } = {}) {
    const mapRow = (r, dir) => ({
      id: r.id,
      direction: dir,
      docNumber: r.doc_number,
      title: r.title,
      senderOrReceiver: dir === 'IN' ? r.sender : r.receiver,
      issueDate: r.issue_date,
      dueDate: r.due_date,
      assignee: r.assignee,
      status: r.status,
      createdAt: r.created_at,
      updatedAt: r.updated_at
    });
    let all = [];
    if (direction === 'ALL' || direction === 'IN') {
      all = all.concat(this.db.prepare('SELECT * FROM incoming_documents ORDER BY issue_date DESC, created_at DESC').all().map(r => mapRow(r, 'IN')));
    }
    if (direction === 'ALL' || direction === 'OUT') {
      all = all.concat(this.db.prepare('SELECT * FROM outgoing_documents ORDER BY issue_date DESC, created_at DESC').all().map(r => mapRow(r, 'OUT')));
    }
    if (status && status !== 'ALL') all = all.filter(d => d.status === status);
    if (keyword) {
      const kw = String(keyword).toLowerCase();
      all = all.filter(d => (d.docNumber + ' ' + d.title + ' ' + d.senderOrReceiver + ' ' + d.assignee).toLowerCase().includes(kw));
    }
    return all;
  }

  addDoc(entry) {
    const dir = entry.direction === 'OUT' ? 'OUT' : 'IN';
    const table = dir === 'OUT' ? 'outgoing_documents' : 'incoming_documents';
    const partyCol = dir === 'OUT' ? 'receiver' : 'sender';
    const now = new Date().toISOString();
    const id = entry.id || ('DOC-' + Date.now() + '-' + Math.floor(Math.random() * 10000));
    const docNum = String(entry.docNumber || '').trim();
    const dupRow = docNum ? this.db.prepare(`SELECT id FROM ${table} WHERE lower(doc_number) = lower(?) LIMIT 1`).get(docNum) : null;

    this.db.prepare(
      `INSERT OR REPLACE INTO ${table}(id, doc_number, title, ${partyCol}, issue_date, due_date, assignee, status, created_at, updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)`
    ).run(
      id,
      docNum,
      String(entry.title || '').trim() || '(Chưa nhập trích yếu)',
      String(entry.senderOrReceiver || '').trim(),
      String(entry.issueDate || now.slice(0, 10)),
      String(entry.dueDate || ''),
      String(entry.assignee || ''),
      String(entry.status || 'Đang xử lý'),
      entry.createdAt || now,
      now
    );
    return Object.assign(this.listDocs({ direction: dir }).find(d => d.id === id), { duplicateWarning: Boolean(dupRow && dupRow.id !== id) });
  }

  updateDoc(id, patch) {
    const now = new Date().toISOString();
    for (const [dir, table] of [['IN', 'incoming_documents'], ['OUT', 'outgoing_documents']]) {
      const existing = this.db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(id);
      if (existing) {
        this.db.prepare(`UPDATE ${table} SET doc_number = ?, title = ?, status = ?, due_date = ?, assignee = ?, updated_at = ? WHERE id = ?`).run(
          patch.docNumber !== undefined ? String(patch.docNumber) : existing.doc_number,
          patch.title !== undefined ? String(patch.title) : existing.title,
          patch.status !== undefined ? String(patch.status) : existing.status,
          patch.dueDate !== undefined ? String(patch.dueDate) : existing.due_date,
          patch.assignee !== undefined ? String(patch.assignee) : existing.assignee,
          now,
          id
        );
        return this.listDocs({ direction: dir }).find(d => d.id === id);
      }
    }
    return null;
  }

  deleteDoc(id) {
    const r1 = this.db.prepare('DELETE FROM incoming_documents WHERE id = ?').run(id);
    const r2 = this.db.prepare('DELETE FROM outgoing_documents WHERE id = ?').run(id);
    return (r1.changes + r2.changes) > 0;
  }

  listTasks() {
    return this.db.prepare('SELECT * FROM tasks ORDER BY created_at DESC').all().map(r => ({
      id: r.id, title: r.title, owner: r.owner, dueDate: r.due_date, priority: r.priority, status: r.status, sourceDocId: r.source_doc_id, createdAt: r.created_at
    }));
  }

  addTask(t) {
    const now = new Date().toISOString();
    const id = t.id || ('TASK-' + Date.now() + '-' + Math.floor(Math.random() * 10000));
    this.db.prepare('INSERT OR REPLACE INTO tasks(id, title, owner, due_date, priority, status, source_doc_id, created_at, updated_at) VALUES(?,?,?,?,?,?,?,?,?)').run(
      id, String(t.title || '').trim() || '(Nhiệm vụ mới)', String(t.owner || '').trim(), String(t.dueDate || ''), String(t.priority || 'Thường'), String(t.status || 'Chưa hoàn thành'), t.sourceDocId || null, t.createdAt || now, now
    );
    return this.listTasks().find(x => x.id === id);
  }

  updateTask(id, patch) {
    const existing = this.db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
    if (!existing) return null;
    this.db.prepare('UPDATE tasks SET title = ?, owner = ?, due_date = ?, priority = ?, status = ?, updated_at = ? WHERE id = ?').run(
      patch.title !== undefined ? String(patch.title) : existing.title,
      patch.owner !== undefined ? String(patch.owner) : existing.owner,
      patch.dueDate !== undefined ? String(patch.dueDate) : existing.due_date,
      patch.priority !== undefined ? String(patch.priority) : existing.priority,
      patch.status !== undefined ? String(patch.status) : existing.status,
      new Date().toISOString(),
      id
    );
    return this.listTasks().find(x => x.id === id);
  }

  deleteTask(id) {
    return this.db.prepare('DELETE FROM tasks WHERE id = ?').run(id).changes > 0;
  }

  listEvents() {
    return this.db.prepare('SELECT * FROM calendar_events ORDER BY event_date ASC, event_time ASC').all().map(r => ({
      id: r.id, date: r.event_date, session: r.session, time: r.event_time, title: r.title, chair: r.chair, location: r.location
    }));
  }

  addEvent(ev) {
    const now = new Date().toISOString();
    const id = ev.id || ('EVT-' + Date.now() + '-' + Math.floor(Math.random() * 10000));
    this.db.prepare('INSERT OR REPLACE INTO calendar_events(id, event_date, session, event_time, title, chair, location, created_at) VALUES(?,?,?,?,?,?,?,?)').run(
      id, String(ev.date || now.slice(0, 10)), String(ev.session || 'Sáng'), String(ev.time || '08:00'), String(ev.title || '').trim() || '(Lịch công tác)', String(ev.chair || ''), String(ev.location || ''), now
    );
    return this.listEvents().find(x => x.id === id);
  }

  deleteEvent(id) {
    return this.db.prepare('DELETE FROM calendar_events WHERE id = ?').run(id).changes > 0;
  }

  listRecords() {
    return this.db.prepare('SELECT * FROM document_records ORDER BY created_at DESC').all().map(r => ({
      id: r.id, code: r.code, title: r.title, retentionYears: r.retention_years, docIds: JSON.parse(r.doc_ids_json || '[]'), createdAt: r.created_at
    }));
  }

  addRecord(rec) {
    const now = new Date().toISOString();
    const id = rec.id || ('HS-' + Date.now() + '-' + Math.floor(Math.random() * 10000));
    const code = String(rec.code || id).trim();
    this.db.prepare('INSERT OR REPLACE INTO document_records(id, code, title, retention_years, doc_ids_json, created_at) VALUES(?,?,?,?,?,?)').run(
      id, code, String(rec.title || '').trim() || '(Hồ sơ mới)', Number(rec.retentionYears || 10), JSON.stringify(rec.docIds || []), now
    );
    return this.listRecords().find(x => x.id === id);
  }

  getDashboardStats() {
    const today = new Date().toISOString().slice(0, 10);
    const inCount = this.db.prepare('SELECT COUNT(*) AS c FROM incoming_documents').get().c;
    const outCount = this.db.prepare('SELECT COUNT(*) AS c FROM outgoing_documents').get().c;
    const taskTotal = this.db.prepare('SELECT COUNT(*) AS c FROM tasks').get().c;
    const taskOverdue = this.db.prepare("SELECT COUNT(*) AS c FROM tasks WHERE status != 'Hoàn thành' AND due_date != '' AND due_date < ?").get(today).c;
    const eventCount = this.db.prepare('SELECT COUNT(*) AS c FROM calendar_events').get().c;
    const recordCount = this.db.prepare('SELECT COUNT(*) AS c FROM document_records').get().c;
    return {
      incomingDocs: inCount,
      outgoingDocs: outCount,
      totalDocs: inCount + outCount,
      tasksTotal: taskTotal,
      tasksOverdue: taskOverdue,
      calendarEvents: eventCount,
      records: recordCount,
      dbPath: this.dbPath,
      integrityOk: this.checkIntegrity()
    };
  }

  // ---------------- CONTROLLED ATOMIC MIGRATION (localStorage -> SQLite) ----------------
  migrateFromLocalStorage(payload) {
    if (!payload || typeof payload !== 'object') {
      throw new Error('Dữ liệu migration không hợp lệ.');
    }
    const docs = Array.isArray(payload.docs) ? payload.docs : [];
    const tasks = Array.isArray(payload.tasks) ? payload.tasks : [];
    const events = Array.isArray(payload.schedule) ? payload.schedule : [];
    const records = Array.isArray(payload.dossiers) ? payload.dossiers : [];

    // Validate before starting transaction
    for (const d of docs) {
      if (!d || typeof d !== 'object' || typeof d.title !== 'string') {
        throw new Error('Bản ghi công văn trong gói migration thiếu trường title hợp lệ — đã rollback.');
      }
    }

    let insertedDocs = 0, skippedDocs = 0, insertedTasks = 0, skippedTasks = 0, insertedEvents = 0, skippedEvents = 0;
    this.db.exec('BEGIN IMMEDIATE;');
    try {
      const now = new Date().toISOString();
      for (const d of docs) {
        const dir = d.direction === 'OUT' ? 'OUT' : 'IN';
        const table = dir === 'OUT' ? 'outgoing_documents' : 'incoming_documents';
        const partyCol = dir === 'OUT' ? 'receiver' : 'sender';
        const id = String(d.id || ('MIG-DOC-' + sha256Hex((d.docNumber || '') + '|' + d.title + '|' + dir).slice(0, 12)));
        const exists = this.db.prepare(`SELECT id FROM ${table} WHERE id = ?`).get(id);
        if (exists) { skippedDocs++; continue; }
        this.db.prepare(`INSERT INTO ${table}(id, doc_number, title, ${partyCol}, issue_date, due_date, assignee, status, created_at, updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)`).run(
          id, String(d.docNumber || ''), String(d.title || ''), String(d.senderOrReceiver || ''), String(d.issueDate || now.slice(0, 10)), String(d.dueDate || ''), String(d.assignee || ''), String(d.status || 'Đang xử lý'), String(d.createdAt || now), now
        );
        insertedDocs++;
      }
      for (const t of tasks) {
        if (!t || typeof t.title !== 'string') throw new Error('Bản ghi nhiệm vụ không hợp lệ — đã rollback.');
        const id = String(t.id || ('MIG-TASK-' + sha256Hex(t.title + '|' + (t.dueDate || '')).slice(0, 12)));
        if (this.db.prepare('SELECT id FROM tasks WHERE id = ?').get(id)) { skippedTasks++; continue; }
        this.db.prepare('INSERT INTO tasks(id, title, owner, due_date, priority, status, created_at, updated_at) VALUES(?,?,?,?,?,?,?,?)').run(
          id, String(t.title), String(t.owner || ''), String(t.dueDate || ''), String(t.priority || 'Thường'), String(t.status || 'Chưa hoàn thành'), String(t.createdAt || now), now
        );
        insertedTasks++;
      }
      for (const ev of events) {
        if (!ev || typeof ev.title !== 'string') throw new Error('Bản ghi lịch công tác không hợp lệ — đã rollback.');
        const id = String(ev.id || ('MIG-EVT-' + sha256Hex((ev.date || '') + '|' + ev.title).slice(0, 12)));
        if (this.db.prepare('SELECT id FROM calendar_events WHERE id = ?').get(id)) { skippedEvents++; continue; }
        this.db.prepare('INSERT INTO calendar_events(id, event_date, session, event_time, title, chair, location, created_at) VALUES(?,?,?,?,?,?,?,?)').run(
          id, String(ev.date || now.slice(0, 10)), String(ev.session || 'Sáng'), String(ev.time || '08:00'), String(ev.title), String(ev.chair || ''), String(ev.location || ''), now
        );
        insertedEvents++;
      }
      for (const rec of records) {
        if (!rec || !rec.title) continue;
        const id = String(rec.id || ('MIG-HS-' + sha256Hex(rec.title).slice(0, 10)));
        const code = String(rec.code || id);
        if (!this.db.prepare('SELECT id FROM document_records WHERE id = ? OR code = ?').get(id, code)) {
          this.db.prepare('INSERT INTO document_records(id, code, title, retention_years, doc_ids_json, created_at) VALUES(?,?,?,?,?,?)').run(
            id, code, String(rec.title), Number(rec.retentionYears || 10), JSON.stringify(rec.docIds || []), now
          );
        }
      }
      this.db.exec('COMMIT;');
      const summary = { ok: true, insertedDocs, skippedDocs, insertedTasks, skippedTasks, insertedEvents, skippedEvents };
      this.logAudit('LOCALSTORAGE_MIGRATION', summary);
      return summary;
    } catch (err) {
      try { this.db.exec('ROLLBACK;'); } catch {}
      throw err;
    }
  }

  // ---------------- SHA-256 BACKUP & RESTORE (EXCLUDES SECRETS) ----------------
  exportBackup() {
    const data = {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      securityPolicy: this.getSecurityPolicy(),
      docs: this.listDocs({ direction: 'ALL' }),
      tasks: this.listTasks(),
      schedule: this.listEvents(),
      dossiers: this.listRecords()
    };
    const serialized = JSON.stringify(data);
    return {
      product: 'VBTM Pro',
      version: '4.0.0-rc.7',
      exportedAt: new Date().toISOString(),
      sha256: sha256Hex(serialized),
      data
    };
  }

  restoreBackup(backupObj) {
    if (!backupObj || !backupObj.data || !backupObj.sha256) {
      throw new Error('Tệp sao lưu thiếu dữ liệu hoặc mã kiểm tra SHA-256.');
    }
    const computed = sha256Hex(JSON.stringify(backupObj.data));
    if (computed !== backupObj.sha256) {
      throw new Error('Mã SHA-256 không khớp — tệp sao lưu đã bị sửa đổi hoặc hỏng.');
    }
    const res = this.migrateFromLocalStorage(backupObj.data);
    if (backupObj.data.securityPolicy) {
      this.setSecurityPolicy(backupObj.data.securityPolicy);
    }
    this.logAudit('BACKUP_RESTORED_SQLITE', res);
    return { ok: true, restored: res };
  }

  close() {
    try { this.db.close(); } catch {}
  }
}

let singleton = null;
function getDb(customPath) {
  if (customPath) return new VbtmDatabase(customPath);
  if (!singleton) singleton = new VbtmDatabase(getDefaultDbPath());
  return singleton;
}

module.exports = { VbtmDatabase, getDb, getDefaultDbPath, sha256Hex, CURRENT_SCHEMA_VERSION };

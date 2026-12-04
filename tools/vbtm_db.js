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

const CURRENT_SCHEMA_VERSION = 2;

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

    // Schema v2 Migration (VP360 4.1: Kanban, Recurrence, Reminders, Holidays, KPI) — idempotent & non-destructive!
    this.migrateToV2();
  }

  migrateToV2() {
    const cols = this.db.prepare('PRAGMA table_info(tasks);').all().map(r => r.name);
    const addCol = (name, ddl) => {
      if (!cols.includes(name)) this.db.exec(`ALTER TABLE tasks ADD COLUMN ${name} ${ddl};`);
    };
    addCol('kanban_status', "TEXT NOT NULL DEFAULT 'Chờ xử lý'");
    addCol('position', 'INTEGER NOT NULL DEFAULT 0');
    addCol('unit', "TEXT NOT NULL DEFAULT ''");
    addCol('description', "TEXT NOT NULL DEFAULT ''");
    addCol('tags_json', "TEXT NOT NULL DEFAULT '[]'");
    addCol('checklist_json', "TEXT NOT NULL DEFAULT '[]'");
    addCol('completed_at', "TEXT NOT NULL DEFAULT ''");
    addCol('archived', 'INTEGER NOT NULL DEFAULT 0');

    // Sync legacy completed tasks to kanban_status='Hoàn thành'
    this.db.exec("UPDATE tasks SET kanban_status = 'Hoàn thành' WHERE status = 'Hoàn thành' AND kanban_status != 'Hoàn thành';");

    this.db.exec(`
      CREATE TABLE IF NOT EXISTS task_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        task_id TEXT NOT NULL,
        action TEXT NOT NULL,
        old_value TEXT NOT NULL DEFAULT '',
        new_value TEXT NOT NULL DEFAULT '',
        actor TEXT NOT NULL DEFAULT 'local',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_task_hist_tid ON task_history(task_id);

      CREATE TABLE IF NOT EXISTS recurrence_rules (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        owner TEXT NOT NULL DEFAULT '',
        unit TEXT NOT NULL DEFAULT '',
        priority TEXT NOT NULL DEFAULT 'Thường',
        frequency TEXT NOT NULL DEFAULT 'MONTHLY',
        interval_val INTEGER NOT NULL DEFAULT 1,
        start_date TEXT NOT NULL,
        end_date TEXT NOT NULL DEFAULT '',
        count_limit INTEGER NOT NULL DEFAULT 12,
        holiday_policy TEXT NOT NULL DEFAULT 'keep',
        exceptions_json TEXT NOT NULL DEFAULT '[]',
        paused INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS recurrence_instances (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        rule_id TEXT NOT NULL,
        period_key TEXT NOT NULL,
        task_id TEXT NOT NULL,
        due_date TEXT NOT NULL,
        created_at TEXT NOT NULL,
        UNIQUE(rule_id, period_key)
      );

      CREATE TABLE IF NOT EXISTS reminders (
        id TEXT PRIMARY KEY,
        task_id TEXT DEFAULT NULL,
        title TEXT NOT NULL,
        remind_at TEXT NOT NULL,
        privacy_mode INTEGER NOT NULL DEFAULT 1,
        status TEXT NOT NULL DEFAULT 'pending',
        snoozed_until TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_reminders_at ON reminders(remind_at, status);

      CREATE TABLE IF NOT EXISTS reminder_delivery_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        reminder_id TEXT NOT NULL,
        action TEXT NOT NULL,
        delivered_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS holidays (
        id TEXT PRIMARY KEY,
        year INTEGER NOT NULL,
        name TEXT NOT NULL,
        start_date TEXT NOT NULL,
        end_date TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'statutory_holiday',
        is_day_off INTEGER NOT NULL DEFAULT 1,
        scope TEXT NOT NULL DEFAULT 'Toàn quốc',
        source TEXT NOT NULL DEFAULT '',
        verified_at TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'official'
      );
      CREATE INDEX IF NOT EXISTS idx_holidays_year ON holidays(year);
    `);

    const now = new Date().toISOString();
    this.db.prepare('INSERT OR IGNORE INTO schema_migrations(version, description, applied_at) VALUES(?, ?, ?)').run(
      2,
      'VP360 4.1.0-rc.1 schema: Kanban, task_history, recurrence_rules/instances, reminders, holidays',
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

  // ---------------- VP360 4.1: KANBAN, RECURRENCE, REMINDERS, HOLIDAYS ----------------
  listKanbanTasks() {
    return this.db.prepare('SELECT id, title, owner, unit, description, due_date AS dueDate, priority, status, kanban_status AS kanbanStatus, position, source_doc_id AS sourceDocId, tags_json AS tagsJson, checklist_json AS checklistJson, completed_at AS completedAt, archived, created_at AS createdAt, updated_at AS updatedAt FROM tasks WHERE archived = 0 ORDER BY position ASC, created_at DESC').all();
  }

  moveKanbanTask(id, kanbanStatus, position, actor = 'local') {
    const validCols = new Set(['Chờ xử lý', 'Đang thực hiện', 'Chờ phối hợp', 'Chờ trình ký', 'Hoàn thành']);
    if (!validCols.has(kanbanStatus)) throw new Error('Cột Kanban không hợp lệ: ' + kanbanStatus);
    const cur = this.db.prepare('SELECT id, status, kanban_status FROM tasks WHERE id = ?').get(id);
    if (!cur) throw new Error('Không tìm thấy nhiệm vụ: ' + id);
    const now = new Date().toISOString();
    const newStatus = kanbanStatus === 'Hoàn thành' ? 'Hoàn thành' : (kanbanStatus === 'Chờ xử lý' ? 'Chưa hoàn thành' : 'Đang xử lý');
    const compAt = kanbanStatus === 'Hoàn thành' ? now : '';
    this.db.exec('BEGIN IMMEDIATE;');
    try {
      this.db.prepare('UPDATE tasks SET kanban_status = ?, status = ?, position = ?, completed_at = ?, updated_at = ? WHERE id = ?').run(
        kanbanStatus, newStatus, Number(position || 0), compAt, now, id
      );
      this.db.prepare('INSERT INTO task_history(task_id, action, old_value, new_value, actor, created_at) VALUES(?,?,?,?,?,?)').run(
        id, 'KANBAN_MOVE', cur.kanban_status || '', kanbanStatus, actor, now
      );
      this.db.exec('COMMIT;');
      return { ok: true, id, kanbanStatus, status: newStatus, updatedAt: now };
    } catch (e) {
      try { this.db.exec('ROLLBACK;'); } catch {}
      throw e;
    }
  }

  getTaskHistory(taskId) {
    return this.db.prepare('SELECT id, task_id AS taskId, action, old_value AS oldValue, new_value AS newValue, actor, created_at AS createdAt FROM task_history WHERE task_id = ? ORDER BY id DESC').all(taskId);
  }

  addRecurrenceRule(r) {
    const now = new Date().toISOString();
    const id = String(r.id || ('REC-' + Date.now() + '-' + Math.floor(Math.random() * 9000 + 1000)));
    this.db.prepare('INSERT INTO recurrence_rules(id, title, owner, unit, priority, frequency, interval_val, start_date, end_date, count_limit, holiday_policy, exceptions_json, paused, created_at, updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(
      id, String(r.title || 'Nhiệm vụ định kỳ'), String(r.owner || ''), String(r.unit || ''), String(r.priority || 'Thường'),
      String(r.frequency || 'MONTHLY').toUpperCase(), Math.max(1, Number(r.interval || 1)),
      String(r.startDate || now.slice(0, 10)), String(r.endDate || ''), Math.min(366, Number(r.count || 12)),
      String(r.holidayPolicy || 'keep'), JSON.stringify(r.exceptions || []), r.paused ? 1 : 0, now, now
    );
    return this.db.prepare('SELECT * FROM recurrence_rules WHERE id = ?').get(id);
  }

  listRecurrenceRules() {
    return this.db.prepare('SELECT id, title, owner, unit, priority, frequency, interval_val AS interval, start_date AS startDate, end_date AS endDate, count_limit AS count, holiday_policy AS holidayPolicy, exceptions_json AS exceptionsJson, paused, created_at AS createdAt FROM recurrence_rules ORDER BY created_at DESC').all();
  }

  generateRecurrenceInstances(ruleId, vp360Engines) {
    const rule = this.db.prepare('SELECT * FROM recurrence_rules WHERE id = ?').get(ruleId);
    if (!rule) throw new Error('Không tìm thấy quy tắc lặp: ' + ruleId);
    if (rule.paused) return { ok: true, paused: true, created: 0, skipped: 0 };
    const holidays = this.db.prepare('SELECT start_date FROM holidays WHERE is_day_off = 1').all().map(h => h.start_date);
    const dates = vp360Engines.generateRecurrenceDates({
      startDate: rule.start_date,
      endDate: rule.end_date,
      count: rule.count_limit,
      frequency: rule.frequency,
      interval: rule.interval_val,
      holidayPolicy: rule.holiday_policy,
      exceptions: JSON.parse(rule.exceptions_json || '[]')
    }, { holidayDates: holidays });

    let created = 0, skipped = 0;
    const now = new Date().toISOString();
    this.db.exec('BEGIN IMMEDIATE;');
    try {
      for (const d of dates) {
        const exists = this.db.prepare('SELECT id FROM recurrence_instances WHERE rule_id = ? AND period_key = ?').get(ruleId, d.periodKey);
        if (exists) { skipped++; continue; }
        const taskId = `TASK-REC-${sha256Hex(ruleId + '|' + d.periodKey).slice(0, 12)}`;
        this.db.prepare('INSERT OR IGNORE INTO tasks(id, title, owner, unit, due_date, priority, status, kanban_status, created_at, updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)').run(
          taskId, `${rule.title} (${d.periodKey})`, rule.owner, rule.unit, d.dueDate, rule.priority, 'Chưa hoàn thành', 'Chờ xử lý', now, now
        );
        this.db.prepare('INSERT INTO recurrence_instances(rule_id, period_key, task_id, due_date, created_at) VALUES(?,?,?,?,?)').run(
          ruleId, d.periodKey, taskId, d.dueDate, now
        );
        created++;
      }
      this.db.exec('COMMIT;');
      return { ok: true, ruleId, created, skipped };
    } catch (e) {
      try { this.db.exec('ROLLBACK;'); } catch {}
      throw e;
    }
  }

  addReminder(rem) {
    const now = new Date().toISOString();
    const id = String(rem.id || ('REM-' + Date.now() + '-' + Math.floor(Math.random() * 9000 + 1000)));
    this.db.prepare('INSERT INTO reminders(id, task_id, title, remind_at, privacy_mode, status, snoozed_until, created_at, updated_at) VALUES(?,?,?,?,?,?,?,?,?)').run(
      id, rem.taskId || null, String(rem.title || 'Nhắc việc'), String(rem.remindAt || now),
      rem.privacyMode === false ? 0 : 1, 'pending', '', now, now
    );
    return this.db.prepare('SELECT id, task_id AS taskId, title, remind_at AS remindAt, privacy_mode AS privacyMode, status, snoozed_until AS snoozedUntil FROM reminders WHERE id = ?').get(id);
  }

  listReminders(onlyDue) {
    const all = this.db.prepare('SELECT id, task_id AS taskId, title, remind_at AS remindAt, privacy_mode AS privacyMode, status, snoozed_until AS snoozedUntil FROM reminders ORDER BY remind_at ASC').all();
    if (!onlyDue) return all;
    const nowIso = new Date().toISOString();
    return all.filter(r => r.status === 'pending' && r.remindAt <= nowIso && (!r.snoozedUntil || r.snoozedUntil <= nowIso));
  }

  snoozeReminder(id, minutes) {
    const until = new Date(Date.now() + Math.max(1, Number(minutes || 15)) * 60000).toISOString();
    const now = new Date().toISOString();
    this.db.prepare('UPDATE reminders SET snoozed_until = ?, updated_at = ? WHERE id = ?').run(until, now, id);
    this.db.prepare('INSERT INTO reminder_delivery_log(reminder_id, action, delivered_at) VALUES(?,?,?)').run(id, `SNOOZE_${minutes}M`, now);
    return { ok: true, id, snoozedUntil: until };
  }

  completeReminder(id) {
    const rem = this.db.prepare('SELECT id, task_id FROM reminders WHERE id = ?').get(id);
    if (!rem) throw new Error('Không tìm thấy lịch nhắc: ' + id);
    const now = new Date().toISOString();
    this.db.exec('BEGIN IMMEDIATE;');
    try {
      this.db.prepare("UPDATE reminders SET status = 'completed', updated_at = ? WHERE id = ?").run(now, id);
      if (rem.task_id) {
        this.db.prepare("UPDATE tasks SET status = 'Hoàn thành', kanban_status = 'Hoàn thành', completed_at = ?, updated_at = ? WHERE id = ?").run(now, now, rem.task_id);
        this.db.prepare('INSERT INTO task_history(task_id, action, old_value, new_value, actor, created_at) VALUES(?,?,?,?,?,?)').run(
          rem.task_id, 'COMPLETE_FROM_REMINDER', '', 'Hoàn thành', 'reminder_popup', now
        );
      }
      this.db.prepare('INSERT INTO reminder_delivery_log(reminder_id, action, delivered_at) VALUES(?,?,?)').run(id, 'COMPLETED', now);
      this.db.exec('COMMIT;');
      return { ok: true, id, taskId: rem.task_id, status: 'completed' };
    } catch (e) {
      try { this.db.exec('ROLLBACK;'); } catch {}
      throw e;
    }
  }

  listHolidays(year, vp360Engines) {
    const y = Number(year) || new Date().getFullYear();
    const rows = this.db.prepare('SELECT id, year, name, start_date AS startDate, end_date AS endDate, category, is_day_off AS isDayOff, scope, source, verified_at AS verifiedAt, status FROM holidays WHERE year = ? ORDER BY start_date ASC').all(y);
    if (rows.length > 0) return rows;
    return vp360Engines ? vp360Engines.getDefaultVietnamHolidays(y) : [];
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

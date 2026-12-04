/**
 * VBTM.Report & VBTM.AdminSuite v4.0.3 — Tổng hợp báo cáo xác định (CSV/Đa đơn vị/So sánh kỳ trước/Truy vết nguồn)
 * + Quản trị hành chính đầy đủ CRUD (Sổ Công văn đến/đi, Nhiệm vụ, Lịch tuần .ICS, Hồ sơ, Backup/Restore, Quota Monitor)
 */
(function (global) {
  'use strict';

  // ---------------- 1. VBTM REPORT ENGINE (DETERMINISTIC AGGREGATION) ----------------
  function parseNum(val) {
    if (val === null || val === undefined) return null;
    const s = String(val).trim().replace(/\s+/g, '');
    if (!s || s === '-' || /^n\/?a$/i.test(s)) return null;
    let cleaned = s;
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) {
      cleaned = s.replace(/\./g, '').replace(',', '.');
    } else if (/^\d+(,\d+)$/.test(s)) {
      cleaned = s.replace(',', '.');
    } else {
      cleaned = s.replace(/,/g, '');
    }
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  }

  function parseCsvUnitReport(csvText, sourceFile, unitName) {
    const lines = String(csvText || '').replace(/\r\n/g, '\n').split('\n').filter(l => l.trim().length > 0);
    if (lines.length < 2) return { sourceFile, unitName, rows: [] };
    const splitLine = (ln) => ln.split(',').map(c => c.replace(/^"|"$/g, '').trim());
    const hdr = splitLine(lines[0]).map(h => h.toLowerCase());
    const idxInd = Math.max(0, hdr.findIndex(h => /chỉ tiêu|indicator|ten|tên/.test(h)));
    const idxPlan = hdr.findIndex(h => /kế hoạch|planned|kh/.test(h));
    const idxAct = hdr.findIndex(h => /thực hiện|actual|th/.test(h));
    const idxPrev = hdr.findIndex(h => /kỳ trước|prev|truoc/.test(h));
    const idxUnit = hdr.findIndex(h => /đơn vị tính|unit|dvt/.test(h));
    const rows = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = splitLine(lines[i]);
      rows.push({
        indicator: cols[idxInd] || '',
        planned: idxPlan >= 0 ? cols[idxPlan] : '',
        actual: idxAct >= 0 ? cols[idxAct] : '',
        prevActual: idxPrev >= 0 ? cols[idxPrev] : '',
        unit: idxUnit >= 0 ? cols[idxUnit] : ''
      });
    }
    return { sourceFile: sourceFile || 'upload.csv', unitName: unitName || sourceFile || 'Đơn vị', rows };
  }

  function aggregateReports(unitInputs, options) {
    const opts = options || {};
    const list = Array.isArray(unitInputs) ? unitInputs : [];
    const byIndicator = new Map();
    const anomalies = [];
    const sources = [];
    const seenUnits = new Map();

    for (const u of list) {
      const src = u.sourceFile || u.unitName || 'Không rõ nguồn';
      const uName = u.unitName || src;
      sources.push(src);
      if (seenUnits.has(uName)) {
        anomalies.push({ type: 'DUPLICATE_UNIT', source: src, indicator: '*', message: `Phát hiện báo cáo trùng đơn vị "${uName}" (${seenUnits.get(uName)} và ${src}).` });
      } else {
        seenUnits.set(uName, src);
      }

      for (const row of (u.rows || [])) {
        const key = String(row.indicator || '').trim();
        if (!key) continue;
        const planned = parseNum(row.planned);
        const actual = parseNum(row.actual);
        const prevActual = row.prevActual !== undefined && row.prevActual !== '' ? parseNum(row.prevActual) : null;

        if (!byIndicator.has(key)) {
          byIndicator.set(key, {
            indicator: key,
            unit: row.unit || '',
            plannedSum: 0,
            actualSum: 0,
            prevActualSum: 0,
            hasPrevData: false,
            missingValueCount: 0,
            contributors: []
          });
        }
        const agg = byIndicator.get(key);

        // TUYỆT ĐỐI KHÔNG tự coi dữ liệu thiếu là số 0
        if (planned === null || actual === null) {
          agg.missingValueCount++;
          anomalies.push({ type: 'MISSING_NUMBER', source: src, indicator: key, message: `Thiếu số liệu tại "${src}" (${key}) — KHÔNG tự gán bằng 0.` });
          continue;
        }
        if (agg.unit && row.unit && agg.unit.toLowerCase() !== String(row.unit).toLowerCase()) {
          anomalies.push({ type: 'UNIT_MISMATCH', source: src, indicator: key, message: `Khác đơn vị tính "${row.unit}" vs "${agg.unit}" tại "${src}" (${key}).` });
        }
        if (planned < 0 || actual < 0) {
          anomalies.push({ type: 'NEGATIVE_VALUE', source: src, indicator: key, message: `Giá trị âm bất thường (${actual}) tại "${src}" (${key}).` });
        }
        if (planned > 0) {
          const pct = (actual / planned) * 100;
          if (pct > 150 || pct < 40) {
            anomalies.push({ type: 'DEVIATION', source: src, indicator: key, ratePct: Math.round(pct * 10) / 10, message: `Tỷ lệ đạt ${Math.round(pct * 10) / 10}% biến động mạnh tại "${src}" (${key}).` });
          }
        }
        agg.plannedSum = Math.round((agg.plannedSum + planned) * 1000) / 1000;
        agg.actualSum = Math.round((agg.actualSum + actual) * 1000) / 1000;
        if (prevActual !== null) {
          agg.prevActualSum = Math.round((agg.prevActualSum + prevActual) * 1000) / 1000;
          agg.hasPrevData = true;
        }
        agg.contributors.push({ source: src, unitName: uName, planned, actual, prevActual });
      }
    }

    // Phát hiện đơn vị thiếu nộp báo cáo
    const missingUnits = [];
    if (Array.isArray(opts.expectedUnits)) {
      for (const exp of opts.expectedUnits) {
        if (!seenUnits.has(exp)) {
          missingUnits.push(exp);
          anomalies.push({ type: 'MISSING_UNIT', source: exp, indicator: '*', message: `Đơn vị "${exp}" chưa nộp báo cáo kỳ này.` });
        }
      }
    }

    const summaryRows = Array.from(byIndicator.values()).map(r => {
      const completionPct = r.plannedSum > 0 ? Math.round((r.actualSum / r.plannedSum) * 1000) / 10 : null;
      const yoyGrowthPct = (r.hasPrevData && r.prevActualSum > 0)
        ? Math.round(((r.actualSum - r.prevActualSum) / r.prevActualSum) * 1000) / 10
        : null;
      return {
        indicator: r.indicator,
        unit: r.unit,
        plannedSum: r.plannedSum,
        actualSum: r.actualSum,
        prevActualSum: r.hasPrevData ? r.prevActualSum : null,
        yoyGrowthPct,
        completionPct,
        missingValueCount: r.missingValueCount,
        sourceCount: r.contributors.length,
        contributors: r.contributors
      };
    });

    const narrativeLines = [
      `BÁO CÁO TỔNG HỢP SỐ LIỆU${opts.period ? ' (' + opts.period + ')' : ''} — Nguồn: ${list.length} đơn vị`,
      ...summaryRows.map((r, i) => {
        const cmp = r.yoyGrowthPct !== null ? `, so kỳ trước ${r.yoyGrowthPct >= 0 ? '+' : ''}${r.yoyGrowthPct}%` : '';
        const miss = r.missingValueCount > 0 ? ` [Thiếu số liệu từ ${r.missingValueCount} đơn vị]` : '';
        return `${i + 1}. ${r.indicator}: Thực hiện ${r.actualSum}${r.unit ? ' ' + r.unit : ''} / Kế hoạch ${r.plannedSum}${r.unit ? ' ' + r.unit : ''}${r.completionPct !== null ? ` (đạt ${r.completionPct}%${cmp})` : ''}${miss} [Nguồn: ${r.contributors.map(c => c.source).join(', ')}].`;
      })
    ];
    if (missingUnits.length > 0) {
      narrativeLines.push(`Đơn vị chưa nộp báo cáo: ${missingUnits.join(', ')}.`);
    }
    if (anomalies.length > 0) {
      narrativeLines.push(`Cảnh báo kiểm toán số liệu: phát hiện ${anomalies.length} điểm bất thường/thiếu/trùng cần đối chiếu trước khi trình ký.`);
    }

    return {
      period: opts.period || '',
      unitCount: list.length,
      sources,
      missingUnits,
      summaryRows,
      anomalies,
      narrativeText: narrativeLines.join('\n')
    };
  }

  function exportReportCsv(reportObj) {
    const header = 'ChiTieu,DonViTinh,KeHoach,ThucHien,TyLeDatPct,KyTruoc,TangTruongPct,SoNguon,TruyVetNguon';
    const lines = (reportObj.summaryRows || []).map(r => [
      `"${String(r.indicator).replace(/"/g, '""')}"`,
      `"${String(r.unit || '').replace(/"/g, '""')}"`,
      r.plannedSum,
      r.actualSum,
      r.completionPct !== null ? r.completionPct : '',
      r.prevActualSum !== null ? r.prevActualSum : '',
      r.yoyGrowthPct !== null ? r.yoyGrowthPct : '',
      r.sourceCount,
      `"${r.contributors.map(c => c.source + ':' + c.actual).join('; ').replace(/"/g, '""')}"`
    ].join(','));
    return [header, ...lines].join('\r\n');
  }

  // ---------------- 2. VBTM ADMINISTRATION SUITE (FULL CRUD + PERSISTENCE) ----------------
  const STORE_KEYS = {
    DOCS: 'vbtm_admin_docs_v4',
    TASKS: 'vbtm_admin_tasks_v4',
    SCHEDULE: 'vbtm_admin_schedule_v4',
    DOSSIERS: 'vbtm_admin_dossiers_v4'
  };

  function readList(key) {
    try {
      const raw = global.localStorage ? global.localStorage.getItem(key) : null;
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function writeList(key, arr) {
    try {
      if (global.localStorage) global.localStorage.setItem(key, JSON.stringify(arr));
    } catch (e) {}
    return arr;
  }

  function addRegistryDoc(entry) {
    const list = readList(STORE_KEYS.DOCS);
    const docNumber = String(entry.docNumber || '').trim();
    const isDup = docNumber && list.some(d => d.docNumber.toLowerCase() === docNumber.toLowerCase() && d.direction === (entry.direction === 'OUT' ? 'OUT' : 'IN'));
    const item = {
      id: 'DOC-' + Date.now() + '-' + (list.length + 1),
      direction: entry.direction === 'OUT' ? 'OUT' : 'IN',
      docNumber,
      title: String(entry.title || '').trim(),
      senderOrReceiver: String(entry.senderOrReceiver || '').trim(),
      issueDate: String(entry.issueDate || new Date().toISOString().slice(0, 10)),
      dueDate: String(entry.dueDate || ''),
      assignee: String(entry.assignee || ''),
      status: entry.status || 'Đang xử lý',
      duplicateWarning: isDup,
      createdAt: new Date().toISOString()
    };
    list.unshift(item);
    writeList(STORE_KEYS.DOCS, list);
    return item;
  }

  function updateRegistryDoc(id, patch) {
    const list = readList(STORE_KEYS.DOCS);
    const idx = list.findIndex(d => d.id === id);
    if (idx < 0) return null;
    list[idx] = Object.assign({}, list[idx], patch, { updatedAt: new Date().toISOString() });
    writeList(STORE_KEYS.DOCS, list);
    return list[idx];
  }

  function deleteRegistryDoc(id) {
    const list = readList(STORE_KEYS.DOCS);
    const next = list.filter(d => d.id !== id);
    writeList(STORE_KEYS.DOCS, next);
    return next.length < list.length;
  }

  function queryRegistryDocs(opts) {
    const o = opts || {};
    let list = readList(STORE_KEYS.DOCS);
    if (o.direction && o.direction !== 'ALL') list = list.filter(d => d.direction === o.direction);
    if (o.status && o.status !== 'ALL') list = list.filter(d => d.status === o.status);
    if (o.keyword) {
      const kw = String(o.keyword).toLowerCase();
      list = list.filter(d => (d.docNumber + ' ' + d.title + ' ' + d.senderOrReceiver + ' ' + d.assignee).toLowerCase().includes(kw));
    }
    if (o.sortBy === 'issueDateAsc') list.sort((a, b) => a.issueDate.localeCompare(b.issueDate));
    else list.sort((a, b) => b.issueDate.localeCompare(a.issueDate));
    return list;
  }

  function addTask(task) {
    const list = readList(STORE_KEYS.TASKS);
    const item = {
      id: 'TASK-' + Date.now() + '-' + (list.length + 1),
      title: String(task.title || '').trim(),
      owner: String(task.owner || '').trim(),
      dueDate: String(task.dueDate || ''),
      priority: task.priority || 'Thường',
      status: task.status || 'Chưa hoàn thành',
      createdAt: new Date().toISOString()
    };
    list.unshift(item);
    writeList(STORE_KEYS.TASKS, list);
    return item;
  }

  function updateTask(id, patch) {
    const list = readList(STORE_KEYS.TASKS);
    const idx = list.findIndex(t => t.id === id);
    if (idx < 0) return null;
    list[idx] = Object.assign({}, list[idx], patch, { updatedAt: new Date().toISOString() });
    writeList(STORE_KEYS.TASKS, list);
    return list[idx];
  }

  function deleteTask(id) {
    const list = readList(STORE_KEYS.TASKS);
    const next = list.filter(t => t.id !== id);
    writeList(STORE_KEYS.TASKS, next);
    return next.length < list.length;
  }

  function getOverdueTasks(refDateIso) {
    const today = (refDateIso || new Date().toISOString().slice(0, 10));
    return readList(STORE_KEYS.TASKS).filter(t => t.status !== 'Hoàn thành' && t.dueDate && t.dueDate < today);
  }

  function addScheduleEvent(ev) {
    const list = readList(STORE_KEYS.SCHEDULE);
    const item = {
      id: 'EVT-' + Date.now() + '-' + (list.length + 1),
      date: String(ev.date || new Date().toISOString().slice(0, 10)),
      session: ev.session || 'Sáng',
      time: String(ev.time || '08:00'),
      title: String(ev.title || '').trim(),
      chair: String(ev.chair || '').trim(),
      location: String(ev.location || '').trim()
    };
    list.push(item);
    list.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    writeList(STORE_KEYS.SCHEDULE, list);
    return item;
  }

  function deleteScheduleEvent(id) {
    const list = readList(STORE_KEYS.SCHEDULE);
    const next = list.filter(e => e.id !== id);
    writeList(STORE_KEYS.SCHEDULE, next);
    return next.length < list.length;
  }

  function addDossier(dos) {
    const list = readList(STORE_KEYS.DOSSIERS);
    const item = {
      id: 'HS-' + Date.now() + '-' + (list.length + 1),
      code: String(dos.code || '').trim(),
      title: String(dos.title || '').trim(),
      retentionYears: Number(dos.retentionYears || 10),
      docIds: Array.isArray(dos.docIds) ? dos.docIds : [],
      createdAt: new Date().toISOString()
    };
    list.unshift(item);
    writeList(STORE_KEYS.DOSSIERS, list);
    return item;
  }

  function exportScheduleIcs(events) {
    const list = Array.isArray(events) ? events : readList(STORE_KEYS.SCHEDULE);
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//VBTM Pro 4.0//Lich Cong Tac//VI'];
    for (const ev of list) {
      const dt = String(ev.date || '2026-12-04').replace(/-/g, '');
      const tm = String(ev.time || '08:00').replace(':', '') + '00';
      lines.push('BEGIN:VEVENT');
      lines.push('UID:' + ev.id + '@vbtm-pro.local');
      lines.push('DTSTART:' + dt + 'T' + tm);
      lines.push('SUMMARY:' + String(ev.title || '').replace(/\r?\n/g, ' '));
      if (ev.location) lines.push('LOCATION:' + String(ev.location).replace(/\r?\n/g, ' '));
      if (ev.chair) lines.push('DESCRIPTION:Chủ trì: ' + String(ev.chair).replace(/\r?\n/g, ' '));
      lines.push('END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    return lines.join('\r\n');
  }

  function exportAllAdminJson() {
    return JSON.stringify({
      schema: 'vbtm-admin-4.0.3',
      exportedAt: new Date().toISOString(),
      docs: readList(STORE_KEYS.DOCS),
      tasks: readList(STORE_KEYS.TASKS),
      schedule: readList(STORE_KEYS.SCHEDULE),
      dossiers: readList(STORE_KEYS.DOSSIERS)
    }, null, 2);
  }

  function importAllAdminJson(jsonText) {
    const obj = JSON.parse(String(jsonText || '{}'));
    if (!obj || !Array.isArray(obj.docs)) throw new Error('Dữ liệu nhập không đúng định dạng VBTM Admin JSON.');
    writeList(STORE_KEYS.DOCS, obj.docs);
    if (Array.isArray(obj.tasks)) writeList(STORE_KEYS.TASKS, obj.tasks);
    if (Array.isArray(obj.schedule)) writeList(STORE_KEYS.SCHEDULE, obj.schedule);
    if (Array.isArray(obj.dossiers)) writeList(STORE_KEYS.DOSSIERS, obj.dossiers);
    return { ok: true, docs: obj.docs.length, tasks: (obj.tasks || []).length };
  }

  function getStorageUsageBytes() {
    let bytes = 0;
    Object.values(STORE_KEYS).forEach(k => {
      try { const v = global.localStorage ? global.localStorage.getItem(k) : ''; bytes += (v ? v.length * 2 : 0); } catch (e) {}
    });
    return { bytes, approxLimitBytes: 5 * 1024 * 1024, warning: bytes > 3.5 * 1024 * 1024 };
  }

  global.VbtmReportEngine = {
    parseNum,
    parseCsvUnitReport,
    aggregateReports,
    exportReportCsv
  };

  global.VbtmAdminSuite = {
    STORE_KEYS,
    listDocs: () => readList(STORE_KEYS.DOCS),
    addRegistryDoc,
    updateRegistryDoc,
    deleteRegistryDoc,
    queryRegistryDocs,
    listTasks: () => readList(STORE_KEYS.TASKS),
    addTask,
    updateTask,
    deleteTask,
    getOverdueTasks,
    listSchedule: () => readList(STORE_KEYS.SCHEDULE),
    addScheduleEvent,
    deleteScheduleEvent,
    listDossiers: () => readList(STORE_KEYS.DOSSIERS),
    addDossier,
    exportScheduleIcs,
    exportAllAdminJson,
    importAllAdminJson,
    getStorageUsageBytes
  };
})(typeof window !== 'undefined' ? window : globalThis);

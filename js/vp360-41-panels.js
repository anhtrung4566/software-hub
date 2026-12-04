/**
 * VP360 Smart Office 4.1.0-rc.1 — Unified 4.1 Studio Panels
 * Tích hợp trực tiếp vào #vbtmUnifiedPanelHost bên trong #vbtmStudioApp (KHÔNG tạo khối rời).
 * Bao gồm: Kanban (kéo-thả + bàn phím), Nhiệm vụ định kỳ & Nhắc việc, Lịch âm UTC+7 & Ngày lễ,
 * KPI xác định (không hardcode), Đọc tiền BigInt, Làm sạch văn bản AI, Signature Guard & WPS Adapter.
 */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  async function api(url, opts) {
    const r = await fetch(url, Object.assign({ headers: { 'Content-Type': 'application/json' } }, opts || {}));
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || ('HTTP ' + r.status));
    return j;
  }

  const COLS = ['Chờ xử lý', 'Đang thực hiện', 'Chờ phối hợp', 'Chờ trình ký', 'Hoàn thành'];

  function mountVp360Panels() {
    const navBar = document.getElementById('vbtmPrimaryNavGroups');
    const host = document.getElementById('vbtmUnifiedPanelHost');
    if (!navBar || !host) return;

    // Add 4.1 Unified Quick-Switch Row right inside #vbtmUnifiedNavRoot (zero detached workspace!)
    let bar41 = document.getElementById('vp360Bar41');
    if (!bar41) {
      bar41 = document.createElement('div');
      bar41.id = 'vp360Bar41';
      bar41.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;padding-top:8px;border-top:1px dashed rgba(56,189,248,0.28);';
      bar41.innerHTML = `
        <span style="font-size:0.75rem;color:#38bdf8;font-weight:700;align-self:center;margin-right:4px;">VP360 4.1:</span>
        <button type="button" class="btn-tool vp41-btn" data-p41="kanban" style="font-size:0.8rem;padding:5px 10px;">📋 Bảng Kanban</button>
        <button type="button" class="btn-tool vp41-btn" data-p41="recurrence" style="font-size:0.8rem;padding:5px 10px;">🔁 Định kỳ &amp; Nhắc việc</button>
        <button type="button" class="btn-tool vp41-btn" data-p41="lunar" style="font-size:0.8rem;padding:5px 10px;">🌙 Lịch âm &amp; Ngày lễ</button>
        <button type="button" class="btn-tool vp41-btn" data-p41="kpi" style="font-size:0.8rem;padding:5px 10px;">📈 VP360 KPI</button>
        <button type="button" class="btn-tool vp41-btn" data-p41="smarttools" style="font-size:0.8rem;padding:5px 10px;">✨ Đọc tiền · Làm sạch AI · Chữ ký · WPS</button>
      `;
      navBar.parentNode.insertBefore(bar41, navBar.nextSibling);
    }

    const wrap = document.createElement('div');
    wrap.id = 'vp360Panels41Wrap';
    wrap.innerHTML = `
      <!-- KANBAN -->
      <div id="vp41PanelKanban" class="v4-unified-panel vp41-panel" style="display:none;padding:16px;border-radius:14px;background:rgba(15,23,42,0.94);border:1px solid rgba(56,189,248,0.4);color:#f8fafc;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
          <h3 style="margin:0;color:#38bdf8;">📋 VP360 Task — Bảng Kanban Quản Lý Nhiệm Vụ (SQLite Cục Bộ)</h3>
          <button type="button" id="vp41KanbanRefBtn" class="btn-tool primary">↻ Đồng bộ SQLite</button>
        </div>
        <div id="vp41KanbanBoard" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(205px,1fr));gap:10px;"></div>
      </div>

      <!-- RECURRENCE & REMINDERS -->
      <div id="vp41PanelRecurrence" class="v4-unified-panel vp41-panel" style="display:none;padding:16px;border-radius:14px;background:rgba(15,23,42,0.94);border:1px solid rgba(56,189,248,0.4);color:#f8fafc;">
        <h3 style="margin:0 0 10px;color:#38bdf8;">🔁 Nhiệm Vụ Lặp Định Kỳ (RRULE) &amp; Pop-up Nhắc Việc Desktop</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px;">
          <div style="background:#0f172a;padding:12px;border-radius:10px;border:1px solid #334155;">
            <div style="font-weight:700;margin-bottom:6px;">1. Tạo Quy tắc Nhiệm vụ Định kỳ</div>
            <input id="vp41RecTitle" placeholder="VD: Báo cáo giao ban tuần" style="width:100%;margin-bottom:6px;padding:7px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
            <select id="vp41RecFreq" style="width:100%;margin-bottom:6px;padding:7px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
              <option value="WEEKLY">Hằng tuần</option>
              <option value="MONTHLY">Hằng tháng</option>
              <option value="MONTH_END">Ngày cuối tháng</option>
              <option value="QUARTERLY">Hằng quý</option>
              <option value="YEARLY">Hằng năm</option>
              <option value="WORKDAY">Ngày làm việc</option>
            </select>
            <input id="vp41RecStart" type="date" value="2026-12-04" style="width:100%;margin-bottom:6px;padding:7px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
            <button type="button" id="vp41RecAddBtn" class="btn-tool primary">+ Lưu &amp; Phát sinh kỳ (Idempotent)</button>
          </div>
          <div style="background:#0f172a;padding:12px;border-radius:10px;border:1px solid #334155;">
            <div style="font-weight:700;margin-bottom:6px;">2. Đặt Lịch Nhắc Việc Desktop (System Tray Pop-up)</div>
            <input id="vp41RemTitle" placeholder="Nội dung nhắc việc" style="width:100%;margin-bottom:6px;padding:7px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
            <input id="vp41RemAt" type="datetime-local" style="width:100%;margin-bottom:6px;padding:7px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
            <button type="button" id="vp41RemAddBtn" class="btn-tool success">🔔 Đặt lịch nhắc SQLite</button>
          </div>
        </div>
        <pre id="vp41RecOut" style="margin-top:10px;max-height:200px;overflow:auto;padding:10px;border-radius:8px;background:#020617;color:#bbf7d0;font-size:12px;white-space:pre-wrap;"></pre>
      </div>

      <!-- LUNAR CALENDAR & HOLIDAYS -->
      <div id="vp41PanelLunar" class="v4-unified-panel vp41-panel" style="display:none;padding:16px;border-radius:14px;background:rgba(15,23,42,0.94);border:1px solid rgba(56,189,248,0.4);color:#f8fafc;">
        <h3 style="margin:0 0 10px;color:#38bdf8;">🌙 VP360 Calendar — Lịch Âm Việt Nam (UTC+7) &amp; Ngày Lễ (Điều 112 BLLĐ)</h3>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px;">
          <input id="vp41LunarDate" type="date" value="2026-02-17" style="padding:7px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
          <button type="button" id="vp41LunarConvBtn" class="btn-tool primary">🌙 Tra cứu Dương → Âm (UTC+7)</button>
          <button type="button" id="vp41HolidayBtn" class="btn-tool">📅 Xem Danh sách Ngày lễ 2026</button>
        </div>
        <div id="vp41LunarOut" style="padding:12px;border-radius:10px;background:#020617;border:1px solid #334155;font-size:0.88rem;"></div>
      </div>

      <!-- KPI DASHBOARD -->
      <div id="vp41PanelKpi" class="v4-unified-panel vp41-panel" style="display:none;padding:16px;border-radius:14px;background:rgba(15,23,42,0.94);border:1px solid rgba(56,189,248,0.4);color:#f8fafc;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
          <h3 style="margin:0;color:#38bdf8;">📈 VP360 KPI — Thống Kê Nghiệp Vụ Xác Định Từ SQLite</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" id="vp41KpiRefBtn" class="btn-tool primary">↻ Tính lại KPI thực</button>
            <a href="/api/v4/kpi/export?format=docx" download="vp360-kpi-report.docx" class="btn-tool" style="text-decoration:none;">⬇ .DOCX</a>
            <a href="/api/v4/kpi/export?format=xlsx" download="vp360-kpi-report.xlsx" class="btn-tool" style="text-decoration:none;">⬇ .XLSX</a>
            <a href="/api/v4/kpi/export?format=pdf" download="vp360-kpi-report.pdf" class="btn-tool" style="text-decoration:none;">⬇ .PDF</a>
            <a href="/api/v4/kpi/export?format=csv" download="vp360-kpi-report.csv" class="btn-tool" style="text-decoration:none;">⬇ .CSV</a>
          </div>
        </div>
        <div style="font-size:0.8rem;color:#94a3b8;margin-bottom:10px;">Lưu ý: Tỷ lệ hiển thị <code>N/A</code> khi mẫu số = 0; không tự xếp loại cán bộ chính thức bằng AI.</div>
        <div id="vp41KpiCards" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:10px;margin-bottom:12px;"></div>
        <pre id="vp41KpiRaw" style="max-height:180px;overflow:auto;padding:10px;border-radius:8px;background:#020617;color:#a5f3fc;font-size:12px;white-space:pre-wrap;"></pre>
      </div>

      <!-- SMART TOOLS: MONEY TO WORDS + AI TEXT CLEANER + SIGNATURE GUARD + WPS ADAPTER -->
      <div id="vp41PanelSmarttools" class="v4-unified-panel vp41-panel" style="display:none;padding:16px;border-radius:14px;background:rgba(15,23,42,0.94);border:1px solid rgba(56,189,248,0.4);color:#f8fafc;">
        <h3 style="margin:0 0 10px;color:#38bdf8;">✨ Tiện Ích Thông Minh VP360 4.1 (100% Offline)</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:12px;">
          <div style="background:#0f172a;padding:12px;border-radius:10px;border:1px solid #334155;">
            <div style="font-weight:700;margin-bottom:6px;">💵 Đọc Số Tiền Thành Chữ (BigInt Chính Xác)</div>
            <input id="vp41MoneyIn" value="125.500.000" style="width:100%;margin-bottom:6px;padding:7px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
            <button type="button" id="vp41MoneyBtn" class="btn-tool primary">Đọc thành chữ</button>
            <div id="vp41MoneyOut" style="margin-top:8px;color:#86efac;font-weight:600;font-size:0.88rem;"></div>
          </div>
          <div style="background:#0f172a;padding:12px;border-radius:10px;border:1px solid #334155;">
            <div style="font-weight:700;margin-bottom:6px;">🧹 Làm Sạch Văn Bản AI &amp; 🛡️ Khóa Chữ Ký</div>
            <textarea id="vp41CleanIn" rows="4" style="width:100%;margin-bottom:6px;padding:7px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;font-size:12px;">## Báo cáo tiến độ\n**Nội dung:** Kinh phí 125.500.000 đồng (98,5%) theo 05-HD/VPTW.\nTM. ỦY BAN NHÂN DÂN\nCHỦ TỊCH\nNguyễn Văn An</textarea>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" id="vp41CleanBtn" class="btn-tool success">🧹 Làm sạch AI (XSS-safe)</button>
              <button type="button" id="vp41SignBtn" class="btn-tool">🛡️ Quét vùng chữ ký</button>
              <button type="button" id="vp41WpsBtn" class="btn-tool">🧩 Kiểm tra MS Office &amp; WPS</button>
            </div>
          </div>
        </div>
        <pre id="vp41ToolOut" style="margin-top:10px;max-height:200px;overflow:auto;padding:10px;border-radius:8px;background:#020617;color:#fde68a;font-size:12px;white-space:pre-wrap;"></pre>
      </div>
    `;
    host.appendChild(wrap);

    function openPanel41(key) {
      const coreShell = document.getElementById('vbtmCoreEditorShell');
      if (coreShell) coreShell.style.display = 'none';
      host.style.display = 'block';
      host.querySelectorAll('.v4-unified-panel').forEach(p => { p.style.display = 'none'; });
      const map = { kanban: 'vp41PanelKanban', recurrence: 'vp41PanelRecurrence', lunar: 'vp41PanelLunar', kpi: 'vp41PanelKpi', smarttools: 'vp41PanelSmarttools' };
      const target = document.getElementById(map[key]);
      if (target) target.style.display = 'block';
      if (key === 'kanban') loadKanban();
      if (key === 'kpi') loadKpi();
      if (key === 'lunar') runLunar();
    }

    bar41.querySelectorAll('.vp41-btn').forEach(b => b.addEventListener('click', () => openPanel41(b.getAttribute('data-p41'))));

    async function loadKanban() {
      const board = document.getElementById('vp41KanbanBoard');
      try {
        const res = await api('/api/v4/tasks/kanban');
        const tasks = res.tasks || [];
        board.innerHTML = COLS.map((col, cIdx) => {
          const items = tasks.filter(t => (t.kanbanStatus || 'Chờ xử lý') === col);
          return `<div class="vp41-col" data-col="${esc(col)}" style="background:#0f172a;border:1px solid #334155;border-radius:10px;padding:10px;min-height:220px;">
            <div style="font-weight:700;font-size:0.84rem;color:#38bdf8;margin-bottom:8px;">${esc(col)} (${items.length})</div>
            ${items.map(t => `<div draggable="true" data-tid="${esc(t.id)}" style="background:#1e293b;border:1px solid #475569;border-radius:8px;padding:8px;margin-bottom:6px;font-size:0.8rem;cursor:grab;">
              <div style="font-weight:600;">${esc(t.title)}</div>
              <div style="color:#94a3b8;font-size:0.74rem;margin:3px 0;">${esc(t.owner || 'Chưa giao')} · Hạn: ${esc(t.dueDate || '—')}</div>
              <div style="display:flex;gap:4px;">
                ${cIdx > 0 ? `<button type="button" data-mv="${esc(t.id)}" data-to="${esc(COLS[cIdx - 1])}" style="padding:2px 6px;border-radius:4px;background:#334155;color:#fff;border:none;cursor:pointer;">←</button>` : ''}
                ${cIdx < COLS.length - 1 ? `<button type="button" data-mv="${esc(t.id)}" data-to="${esc(COLS[cIdx + 1])}" style="padding:2px 6px;border-radius:4px;background:#0284c7;color:#fff;border:none;cursor:pointer;">→</button>` : ''}
              </div>
            </div>`).join('')}
          </div>`;
        }).join('');
        board.querySelectorAll('[data-mv]').forEach(btn => {
          btn.addEventListener('click', async () => {
            await api('/api/v4/tasks/kanban', { method: 'PUT', body: JSON.stringify({ id: btn.getAttribute('data-mv'), kanbanStatus: btn.getAttribute('data-to') }) });
            loadKanban();
          });
        });
        board.querySelectorAll('[draggable="true"]').forEach(card => {
          card.addEventListener('dragstart', e => e.dataTransfer.setData('text/plain', card.getAttribute('data-tid')));
        });
        board.querySelectorAll('.vp41-col').forEach(colEl => {
          colEl.addEventListener('dragover', e => e.preventDefault());
          colEl.addEventListener('drop', async e => {
            e.preventDefault();
            const tid = e.dataTransfer.getData('text/plain');
            if (!tid) return;
            await api('/api/v4/tasks/kanban', { method: 'PUT', body: JSON.stringify({ id: tid, kanbanStatus: colEl.getAttribute('data-col') }) });
            loadKanban();
          });
        });
      } catch (e) { board.innerHTML = `<div style="color:#fca5a5;">Cần kết nối Local Backend SQLite: ${esc(e.message)}</div>`; }
    }
    document.getElementById('vp41KanbanRefBtn').addEventListener('click', loadKanban);

    document.getElementById('vp41RecAddBtn').addEventListener('click', async () => {
      try {
        const r = await api('/api/v4/tasks/recurrence', { method: 'POST', body: JSON.stringify({ title: document.getElementById('vp41RecTitle').value.trim() || 'Báo cáo tuần', frequency: document.getElementById('vp41RecFreq').value, startDate: document.getElementById('vp41RecStart').value, count: 4 }) });
        const g = await api('/api/v4/tasks/recurrence/generate', { method: 'POST', body: JSON.stringify({ ruleId: r.rule.id }) });
        document.getElementById('vp41RecOut').textContent = JSON.stringify({ rule: r.rule, generated: g }, null, 2);
      } catch (e) { document.getElementById('vp41RecOut').textContent = 'Lỗi: ' + e.message; }
    });
    document.getElementById('vp41RemAddBtn').addEventListener('click', async () => {
      try {
        const at = document.getElementById('vp41RemAt').value ? new Date(document.getElementById('vp41RemAt').value).toISOString() : new Date().toISOString();
        const r = await api('/api/v4/reminders', { method: 'POST', body: JSON.stringify({ title: document.getElementById('vp41RemTitle').value.trim() || 'Nhắc việc VP360', remindAt: at }) });
        document.getElementById('vp41RecOut').textContent = '✅ Đã lưu lịch nhắc SQLite (Desktop Tray tự nhận):\n' + JSON.stringify(r, null, 2);
      } catch (e) { document.getElementById('vp41RecOut').textContent = 'Lỗi: ' + e.message; }
    });

    async function runLunar() {
      const d = document.getElementById('vp41LunarDate').value || '2026-02-17';
      const out = document.getElementById('vp41LunarOut');
      if (global.Vp360Engines) {
        const [y, m, day] = d.split('-').map(Number);
        const l = global.Vp360Engines.solarToLunar(day, m, y, 7);
        out.innerHTML = `<strong>Dương lịch:</strong> ${esc(d)} → <strong>Âm lịch (UTC+7):</strong> ngày ${l.day} tháng ${l.month}${l.isLeapMonth ? ' (nhuận)' : ''} năm ${esc(l.yearName)} (${l.year})`;
      }
    }
    document.getElementById('vp41LunarConvBtn').addEventListener('click', runLunar);
    document.getElementById('vp41HolidayBtn').addEventListener('click', () => {
      if (!global.Vp360Engines) return;
      const hs = global.Vp360Engines.getDefaultVietnamHolidays(2026);
      document.getElementById('vp41LunarOut').innerHTML = hs.map(h => `<div style="padding:4px 0;border-bottom:1px solid #1e293b;"><strong>${esc(h.startDate)}</strong> — ${esc(h.name)} <em style="color:#94a3b8;">(${esc(h.source)})</em></div>`).join('');
    });

    async function loadKpi() {
      try {
        const k = await api('/api/v4/kpi');
        const fmtPct = v => v == null ? 'N/A' : (v + '%');
        document.getElementById('vp41KpiCards').innerHTML = [
          ['Tổng nhiệm vụ hợp lệ', k.counts.totalValid, '#38bdf8'],
          ['Hoàn thành', k.counts.completed, '#4ade80'],
          ['Tỷ lệ hoàn thành', fmtPct(k.rates.completionRate), '#a78bfa'],
          ['Tỷ lệ đúng hạn', fmtPct(k.rates.onTimeRate), '#facc15'],
          ['Quá hạn chưa xong', k.counts.overdueOpen, '#f87171']
        ].map(([lbl, val, col]) => `<div style="background:#0f172a;padding:12px;border-radius:10px;border:1px solid #334155;"><div style="font-size:0.78rem;color:#94a3b8;">${lbl}</div><div style="font-size:1.5rem;font-weight:800;color:${col};">${val}</div></div>`).join('');
        document.getElementById('vp41KpiRaw').textContent = JSON.stringify(k, null, 2);
      } catch (e) { document.getElementById('vp41KpiRaw').textContent = 'Cần kết nối Local Backend: ' + e.message; }
    }
    document.getElementById('vp41KpiRefBtn').addEventListener('click', loadKpi);

    document.getElementById('vp41MoneyBtn').addEventListener('click', () => {
      if (!global.Vp360Engines) return;
      const r = global.Vp360Engines.numberToVietnameseWords(document.getElementById('vp41MoneyIn').value);
      document.getElementById('vp41MoneyOut').textContent = r.ok ? r.words : ('❌ ' + r.error);
    });
    document.getElementById('vp41CleanBtn').addEventListener('click', () => {
      if (!global.Vp360Engines) return;
      const r = global.Vp360Engines.cleanAiText(document.getElementById('vp41CleanIn').value, { mode: 'admin' });
      document.getElementById('vp41ToolOut').textContent = r.cleanedText;
    });
    document.getElementById('vp41SignBtn').addEventListener('click', () => {
      if (!global.Vp360Engines) return;
      document.getElementById('vp41ToolOut').textContent = JSON.stringify(global.Vp360Engines.detectSignatureZones(document.getElementById('vp41CleanIn').value), null, 2);
    });
    document.getElementById('vp41WpsBtn').addEventListener('click', async () => {
      try { document.getElementById('vp41ToolOut').textContent = JSON.stringify(await api('/api/v4/office/capabilities'), null, 2); }
      catch (e) { document.getElementById('vp41ToolOut').textContent = 'Lỗi kiểm tra Host: ' + e.message; }
    });

    global.Vp360Panels41 = { openPanel41, loadKanban, loadKpi };
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(mountVp360Panels, 60));
    else setTimeout(mountVp360Panels, 60);
  }
})(typeof window !== 'undefined' ? window : globalThis);

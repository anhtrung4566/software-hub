/**
 * VBTM.V4Workspace v4.0.7 — Unified Studio Navigation & Integrated Modules
 * Hợp nhất toàn bộ 5 nhóm nghiệp vụ trực tiếp bên trong #vbtmStudioApp (KHÔNG tạo khối #vbtmV4WorkspaceRoot tách rời).
 * Kết nối trực tiếp:
 *  - Web Local: SQLite cục bộ qua /api/v4/* (Single Source of Truth dùng chung Web + Desktop + Office Add-ins)
 *  - Web Public (GitHub Pages): chế độ trình duyệt công khai rõ ràng, không fallback âm thầm khi Local Backend mất kết nối.
 */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function isLocalOrigin() {
    if (typeof location === 'undefined') return false;
    const h = location.hostname;
    return h === '127.0.0.1' || h === 'localhost' || h === '::1';
  }

  const runtime = {
    isLocal: isLocalOrigin(),
    backendOnline: false,
    dbPath: '',
    version: '4.1.0-rc.4',
    activeGroup: 'doc',
    activeView: 'editor',
    lastDocs: [],
    lastTasks: [],
    lastEvents: [],
    lastKnowledgeDocs: [],
    lastReportResult: null
  };

  const NAV_GROUPS = {
    overview: [
      { id: 'overview', label: '🏠 VP360 Office (Tổng quan)', type: 'unified' }
    ],
    doc: [
      { id: 'editor', label: '📝 VP360 Document (Soạn thảo & A4)', type: 'legacy', mod: 'all' },
      { id: 'rules', label: '⚖️ Kiểm tra Thể thức (05-HD & NĐ 30)', type: 'unified' },
      { id: 'spell', label: '✅ Kiểm tra Chính tả', type: 'legacy', mod: 'spell' },
      { id: 'docpro', label: '📄 So sánh · Nhất quán · Chuyển mã', type: 'unified' },
      { id: 'ocr', label: '📑 VP360 PDF & OCR (VietNamOCR)', type: 'link', href: './vietnam-ocr.html' }
    ],
    office: [
      { id: 'report', label: '📊 VP360 Report (Tổng hợp Báo cáo)', type: 'unified' },
      { id: 'docs', label: '📥 Sổ Công văn Đến/Đi (SQLite)', type: 'unified' },
      { id: 'tasks', label: '✅ VP360 Task (Nhiệm vụ & Tiến độ)', type: 'unified' },
      { id: 'schedule', label: '📅 VP360 Calendar (Lịch tuần .ICS)', type: 'unified' }
    ],
    ai: [
      { id: 'ai-draft', label: '✍️ VP360 AI (Trợ lý Soạn thảo)', type: 'legacy', mod: 'ai' },
      { id: 'knowledge', label: '📚 VP360 Knowledge (Kho Tri thức RAG)', type: 'unified' },
      { id: 'library', label: '📖 Thư viện & Căn cứ', type: 'legacy', mod: 'library' },
      { id: 'qr', label: '📱 Mã QR Văn bản', type: 'legacy', mod: 'qr' }
    ],
    system: [
      { id: 'security', label: '🔒 VP360 Security (Bảo mật Offline)', type: 'unified' },
      { id: 'storage', label: '💾 SQLite · Di chuyển & Sao lưu', type: 'unified' },
      { id: 'history', label: '🕒 Lịch sử tài liệu', type: 'legacy', mod: 'history' },
      { id: 'settings', label: '⚙ Cài đặt AI', type: 'legacy', mod: 'settings' },
      { id: 'office-hub', label: '🧩 VP360 Office Add-ins (Word · Excel · PowerPoint)', type: 'scroll', target: '#officeIntegrationSection' }
    ]
  };

  async function apiJson(url, opts) {
    const res = await fetch(url, Object.assign({ headers: { 'Content-Type': 'application/json' } }, opts || {}));
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || ('HTTP ' + res.status));
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  function setBackendBanner(visible, msg) {
    const banner = document.getElementById('vbtmBackendOfflineBanner');
    const msgEl = document.getElementById('vbtmBackendOfflineMsg');
    if (!banner) return;
    banner.style.display = visible ? 'flex' : 'none';
    if (msgEl && msg) msgEl.textContent = msg;
  }

  async function syncVersionFromManifest() {
    try {
      const res = await fetch('../data/software-hub-manifest.json?v=414', { cache: 'no-store' });
      if (!res.ok) return;
      const m = await res.json();
      const vp = (m.products || []).find(p => p.id === 'vp360');
      const v = vp?.latestPreview?.version || vp?.channels?.rc?.version;
      if (v) {
        runtime.version = v;
        const badge = document.getElementById('vp360UnifiedVersionBadge');
        if (badge) badge.textContent = `VP360 SMART OFFICE ${String(v).toUpperCase()} · UNIFIED STUDIO`;
      }
    } catch (_) {}
  }

  function updateRuntimeBadge() {
    const badge = document.getElementById('vbtmRuntimeModeBadge');
    const pubNotice = document.getElementById('vbtmWebPublicNotice');
    if (!badge) return;
    if (runtime.isLocal) {
      if (pubNotice) pubNotice.style.display = 'none';
      if (runtime.backendOnline) {
        badge.textContent = '🟢 Web Local · SQLite Cục bộ';
        badge.style.color = '#86efac';
        badge.style.borderColor = '#16a34a';
        setBackendBanner(false);
      } else {
        badge.textContent = '🔴 Web Local · Mất kết nối Backend';
        badge.style.color = '#fca5a5';
        badge.style.borderColor = '#dc2626';
        setBackendBanner(true, '⚠️ Mất kết nối Local Backend (SQLite). Các thao tác ghi dữ liệu nghiệp vụ tạm khóa để tránh lệch dữ liệu cục bộ.');
      }
    } else {
      badge.textContent = '🌐 Chế độ Web Public (Trình duyệt công khai)';
      badge.style.color = '#FFD700';
      badge.style.borderColor = '#D4A017';
      if (pubNotice) pubNotice.style.display = 'flex';
      setBackendBanner(false);
    }
  }

  async function checkBackend() {
    syncVersionFromManifest();
    if (!runtime.isLocal) {
      runtime.backendOnline = false;
      updateRuntimeBadge();
      return false;
    }
    try {
      const h = await apiJson('/api/v4/health', { method: 'GET' });
      runtime.backendOnline = Boolean(h && h.ok && h.sqliteOk);
      runtime.dbPath = h.dbPath || '';
      if (runtime.backendOnline && h.security && global.VbtmSecurity) {
        // Sync local UI security state from shared SQLite SSOT
        try {
          global.VbtmSecurity.setMode(h.security.mode);
          global.VbtmSecurity.setOfflineLockdown(Boolean(h.security.offlineLockdown));
          global.VbtmSecurity.setClassification(h.security.classification);
        } catch (_) {}
      }
    } catch (_) {
      runtime.backendOnline = false;
    }
    updateRuntimeBadge();
    refreshSecurityBadgeOnly();
    return runtime.backendOnline;
  }

  function refreshSecurityBadgeOnly() {
    const badgeEl = document.getElementById('v4StatusBadge');
    if (!badgeEl || !global.VbtmSecurity) return;
    const mode = global.VbtmSecurity.getMode();
    const locked = global.VbtmSecurity.isOfflineLockdown();
    const cls = global.VbtmSecurity.getClassification();
    badgeEl.textContent = `Bảo mật: ${mode} | Offline Lockdown: ${locked ? 'BẬT' : 'TẮT'} | Mức mật: ${cls}`;
  }

  function downloadBlobText(filename, content, mime) {
    const blob = new Blob([content], { type: mime || 'application/octet-stream;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  function buildUnifiedPanelsHtml() {
    return `
      <!-- 1. TỔNG QUAN -->
      <div id="v4PanelOverview" class="v4-unified-panel" style="display:none;padding:18px;border-radius:14px;background:rgba(15,23,42,0.92);border:1px solid rgba(56,189,248,0.35);color:#f8fafc;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
          <div>
            <h3 style="margin:0;color:#38bdf8;font-size:1.15rem;">🏠 VP360 Office — Bảng Điều Khiển Tổng Quan (VP360 Smart Office)</h3>
            <div id="v4OverviewSubtitle" style="font-size:0.84rem;color:#94a3b8;margin-top:3px;">Một nền tảng – Toàn diện nghiệp vụ văn phòng · Dữ liệu thống kê thực từ SQLite cục bộ (VP360 Meeting: 4.1 Experimental).</div>
          </div>
          <button type="button" id="v4OverviewRefreshBtn" class="btn-tool primary">↻ Làm mới số liệu thực</button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px;">
          <div style="background:#0f172a;padding:14px;border-radius:12px;border:1px solid #334155;">
            <div style="font-size:0.78rem;color:#94a3b8;">Công văn Đến / Đi</div>
            <div id="v4StatDocs" style="font-size:1.65rem;font-weight:800;color:#38bdf8;margin-top:4px;">—</div>
          </div>
          <div style="background:#0f172a;padding:14px;border-radius:12px;border:1px solid #334155;">
            <div style="font-size:0.78rem;color:#94a3b8;">Nhiệm vụ (Đang mở / Quá hạn)</div>
            <div id="v4StatTasks" style="font-size:1.65rem;font-weight:800;color:#4ade80;margin-top:4px;">—</div>
          </div>
          <div style="background:#0f172a;padding:14px;border-radius:12px;border:1px solid #334155;">
            <div style="font-size:0.78rem;color:#94a3b8;">Lịch công tác Tuần</div>
            <div id="v4StatEvents" style="font-size:1.65rem;font-weight:800;color:#c084fc;margin-top:4px;">—</div>
          </div>
          <div style="background:#0f172a;padding:14px;border-radius:12px;border:1px solid #334155;">
            <div style="font-size:0.78rem;color:#94a3b8;">Kho Tri thức (Tài liệu RAG)</div>
            <div id="v4StatKnowledge" style="font-size:1.65rem;font-weight:800;color:#facc15;margin-top:4px;">—</div>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <button type="button" class="btn-tool primary" data-jump="doc:editor">📝 Mở trình soạn thảo A4</button>
          <button type="button" class="btn-tool" data-jump="doc:rules">⚖️ Kiểm tra Thể thức 18 quy tắc</button>
          <button type="button" class="btn-tool" data-jump="office:docs">📥 Vào Sổ Công văn</button>
          <button type="button" class="btn-tool" data-jump="office:tasks">✅ Theo dõi Nhiệm vụ</button>
          <button type="button" class="btn-tool" data-jump="office:report">📊 Tổng hợp Báo cáo</button>
          <button type="button" class="btn-tool" data-jump="ai:knowledge">📚 Hỏi đáp Kho Tri thức RAG</button>
          <button type="button" class="btn-tool" data-jump="system:storage">💾 Quản lý SQLite &amp; Di chuyển</button>
        </div>
      </div>

      <!-- 2. KIỂM TRA THỂ THỨC 18 QUY TẮC -->
      <div id="v4PanelRules" class="v4-unified-panel" style="display:none;padding:18px;border-radius:14px;background:rgba(15,23,42,0.92);border:1px solid rgba(56,189,248,0.35);color:#f8fafc;">
        <h3 style="margin:0 0 10px;color:#38bdf8;">⚖️ Kiểm Tra Thể Thức Pháp Lý (18 Quy Tắc — 05-HD/VPTW &amp; NĐ 30/2020/NĐ-CP)</h3>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;align-items:center;">
          <select id="v4RuleMode" style="padding:8px;border-radius:8px;background:#1e293b;color:#fff;border:1px solid #475569;">
            <option value="auto">Tự động nhận diện (05-HD/VPTW hoặc NĐ 30/2020)</option>
            <option value="HD05_VPTW">Ép chuẩn Văn bản Đảng (05-HD/VPTW &amp; 399-QĐ/TW)</option>
            <option value="ND30_2020">Ép chuẩn Hành chính (NĐ 30/2020/NĐ-CP)</option>
          </select>
          <button type="button" id="v4RunRuleBtn" class="btn-tool primary">⚖️ Kiểm tra Thể thức Ngay</button>
          <button type="button" id="v4PullEditorRuleBtn" class="btn-tool">📋 Lấy văn bản từ Trình soạn thảo</button>
          <button type="button" id="v4LoadRuleSampleBtn" class="btn-tool">🧪 Nạp mẫu có lỗi để thử</button>
        </div>
        <textarea id="v4RuleInput" rows="8" placeholder="Dán văn bản cần kiểm tra thể thức 05-HD/VPTW hoặc NĐ 30/2020..." style="width:100%;padding:10px;border-radius:10px;background:#0f172a;color:#fff;border:1px solid #475569;font-family:'Times New Roman',serif;font-size:14px;"></textarea>
        <div id="v4RuleOutput" style="margin-top:12px;padding:12px;border-radius:10px;background:#020617;border:1px solid #334155;font-size:0.88rem;min-height:60px;"></div>
      </div>

      <!-- 3. DOCUMENT PRO -->
      <div id="v4PanelDocpro" class="v4-unified-panel" style="display:none;padding:18px;border-radius:14px;background:rgba(15,23,42,0.92);border:1px solid rgba(56,189,248,0.35);color:#f8fafc;">
        <h3 style="margin:0 0 10px;color:#38bdf8;">📄 Document Pro — So Sánh Văn Bản, Rà Soát Nhất Quán &amp; Chuyển Mã</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px;">
          <div>
            <label style="font-size:0.84rem;color:#94a3b8;">Văn bản A (Bản gốc / Bản TCVN3-VNI cần chuyển mã)</label>
            <textarea id="v4DocA" rows="8" style="width:100%;padding:10px;border-radius:8px;background:#0f172a;color:#fff;border:1px solid #475569;font-size:13px;" placeholder="Điều 1. Kinh phí 100 triệu đồng ngày 01/03/2026."></textarea>
          </div>
          <div>
            <label style="font-size:0.84rem;color:#94a3b8;">Văn bản B (Bản sửa đổi để so sánh Diff)</label>
            <textarea id="v4DocB" rows="8" style="width:100%;padding:10px;border-radius:8px;background:#0f172a;color:#fff;border:1px solid #475569;font-size:13px;" placeholder="Điều 1. Kinh phí 150 triệu đồng ngày 05/03/2026."></textarea>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;">
          <button type="button" id="v4DiffBtn" class="btn-tool primary">🔍 So sánh A vs B (Myers Diff)</button>
          <button type="button" id="v4ConsistBtn" class="btn-tool">🧭 Rà soát Nhất quán (Văn bản A)</button>
          <button type="button" id="v4ConvertEncBtn" class="btn-tool success">🔤 Chuyển mã TCVN3/VNI → Unicode</button>
        </div>
        <pre id="v4DocproOutput" style="margin-top:12px;max-height:280px;overflow:auto;padding:12px;border-radius:10px;background:#020617;color:#e2e8f0;font-size:12px;white-space:pre-wrap;"></pre>
      </div>

      <!-- 4. TỔNG HỢP BÁO CÁO -->
      <div id="v4PanelReport" class="v4-unified-panel" style="display:none;padding:18px;border-radius:14px;background:rgba(15,23,42,0.92);border:1px solid rgba(56,189,248,0.35);color:#f8fafc;">
        <h3 style="margin:0 0 10px;color:#38bdf8;">📊 Tổng Hợp Báo Cáo &amp; Kiểm Toán Số Liệu Nhiều Đơn Vị</h3>
        <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:10px;">
          <label style="font-size:0.84rem;color:#cbd5e1;">Nhập tệp CSV đơn vị (chọn nhiều tệp):</label>
          <input type="file" id="v4ReportCsvFiles" accept=".csv,.txt" multiple style="font-size:0.82rem;color:#e2e8f0;">
          <button type="button" id="v4RunReportBtn" class="btn-tool primary">📊 Tổng hợp &amp; Kiểm toán Số liệu</button>
          <button type="button" id="v4ExportReportCsvBtn" class="btn-tool success">⬇ Xuất Báo cáo CSV</button>
        </div>
        <div style="font-size:0.82rem;color:#94a3b8;margin-bottom:6px;">Dữ liệu chuẩn hóa (tuyệt đối không gán thiếu = 0, tự động cảnh báo số liệu bất thường &amp; so sánh kỳ trước):</div>
        <textarea id="v4ReportInput" rows="7" style="width:100%;padding:10px;border-radius:8px;background:#0f172a;color:#a5f3fc;border:1px solid #475569;font-family:monospace;font-size:12px;">[
  {"sourceFile":"BaoCao_KhuPho1.csv","unitName":"Khu phố 1","rows":[{"indicator":"Hồ sơ trực tuyến","planned":100,"actual":95,"prevActual":80,"unit":"hồ sơ"},{"indicator":"Thu ngân sách","planned":200,"actual":210,"prevActual":190,"unit":"triệu đồng"}]},
  {"sourceFile":"BaoCao_KhuPho2.csv","unitName":"Khu phố 2","rows":[{"indicator":"Hồ sơ trực tuyến","planned":100,"actual":30,"prevActual":70,"unit":"hồ sơ"},{"indicator":"Thu ngân sách","planned":150,"actual":"","prevActual":140,"unit":"triệu đồng"}]}
]</textarea>
        <pre id="v4ReportOutput" style="margin-top:12px;max-height:300px;overflow:auto;padding:12px;border-radius:10px;background:#020617;color:#bbf7d0;font-size:12px;white-space:pre-wrap;"></pre>
      </div>

      <!-- 5. SỔ CÔNG VĂN ĐẾN / ĐI -->
      <div id="v4PanelDocs" class="v4-unified-panel" style="display:none;padding:18px;border-radius:14px;background:rgba(15,23,42,0.92);border:1px solid rgba(56,189,248,0.35);color:#f8fafc;">
        <h3 style="margin:0 0 10px;color:#38bdf8;">📥 Sổ Công Văn Đến / Đi (Lưu Đồng Bộ SQLite Cục Bộ)</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;margin-bottom:12px;background:#0f172a;padding:12px;border-radius:10px;border:1px solid #334155;">
          <select id="v4AdmDocDir" style="padding:8px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
            <option value="IN">Công văn đến</option>
            <option value="OUT">Công văn đi</option>
          </select>
          <input id="v4AdmDocNum" placeholder="Số hiệu (VD: 125/UBND-VP)" style="padding:8px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
          <input id="v4AdmDocTitle" placeholder="Trích yếu nội dung" style="padding:8px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
          <input id="v4AdmDocParty" placeholder="Nơi gửi / Nơi nhận" style="padding:8px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
          <button type="button" id="v4AdmAddDocBtn" class="btn-tool primary">+ Ghi sổ Công văn</button>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
          <input id="v4AdmSearch" placeholder="🔍 Tìm công văn theo số hiệu / trích yếu..." style="flex:1;min-width:220px;padding:8px;border-radius:8px;background:#1e293b;color:#fff;border:1px solid #475569;">
          <select id="v4AdmDirFilter" style="padding:8px;border-radius:8px;background:#1e293b;color:#fff;border:1px solid #475569;">
            <option value="ALL">Tất cả (Đến &amp; Đi)</option>
            <option value="IN">Công văn đến</option>
            <option value="OUT">Công văn đi</option>
          </select>
        </div>
        <div id="v4AdminList" style="display:flex;flex-direction:column;gap:6px;"></div>
      </div>

      <!-- 6. NHIỆM VỤ & TIẾN ĐỘ -->
      <div id="v4PanelTasks" class="v4-unified-panel" style="display:none;padding:18px;border-radius:14px;background:rgba(15,23,42,0.92);border:1px solid rgba(56,189,248,0.35);color:#f8fafc;">
        <h3 style="margin:0 0 10px;color:#38bdf8;">✅ VP360 Task — Quản Lý Nhiệm Vụ &amp; Cảnh Báo Quá Hạn (SQLite Cục Bộ)</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;margin-bottom:12px;background:#0f172a;padding:12px;border-radius:10px;border:1px solid #334155;">
          <input id="v4AdmTaskTitle" placeholder="Tên nhiệm vụ cần giao" style="padding:8px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
          <input id="v4AdmTaskOwner" placeholder="Người phụ trách" style="padding:8px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
          <input id="v4AdmTaskDue" type="date" style="padding:8px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
          <select id="v4AdmTaskPrio" style="padding:8px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
            <option value="Thường">Ưu tiên: Thường</option>
            <option value="Cao">Ưu tiên: Cao</option>
            <option value="Khẩn">Ưu tiên: Khẩn</option>
          </select>
          <button type="button" id="v4AdmAddTaskBtn" class="btn-tool success">+ Giao nhiệm vụ</button>
        </div>
        <div id="v4TaskList" style="display:flex;flex-direction:column;gap:6px;"></div>
      </div>

      <!-- 7. LỊCH CÔNG TÁC TUẦN (.ICS) -->
      <div id="v4PanelSchedule" class="v4-unified-panel" style="display:none;padding:18px;border-radius:14px;background:rgba(15,23,42,0.92);border:1px solid rgba(56,189,248,0.35);color:#f8fafc;">
        <h3 style="margin:0 0 10px;color:#38bdf8;">📅 VP360 Calendar — Lịch Công Tác Tuần &amp; Xuất Chuẩn iCalendar (.ICS)</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin-bottom:12px;background:#0f172a;padding:12px;border-radius:10px;border:1px solid #334155;">
          <input id="v4AdmEvtTitle" placeholder="Nội dung họp / công tác" style="padding:8px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
          <input id="v4AdmEvtDate" type="date" style="padding:8px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
          <input id="v4AdmEvtTime" type="time" value="08:00" style="padding:8px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
          <input id="v4AdmEvtLoc" placeholder="Địa điểm / Phòng họp" style="padding:8px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
          <div style="display:flex;gap:6px;">
            <button type="button" id="v4AdmAddEvtBtn" class="btn-tool primary">+ Thêm lịch</button>
            <button type="button" id="v4AdmIcsBtn" class="btn-tool">⬇ Xuất .ICS</button>
          </div>
        </div>
        <div id="v4ScheduleList" style="display:flex;flex-direction:column;gap:6px;"></div>
      </div>

      <!-- 8. KHO TRI THỨC & HỎI ĐÁP RAG (TRỰC TIẾP TRÊN GIAO DIỆN — KHÔNG CẦN TERMINAL) -->
      <div id="v4PanelKnowledge" class="v4-unified-panel" style="display:none;padding:18px;border-radius:14px;background:rgba(15,23,42,0.92);border:1px solid rgba(56,189,248,0.35);color:#f8fafc;">
        <h3 style="margin:0 0 8px;color:#38bdf8;">📚 Kho Tri Thức Nội Bộ &amp; Hỏi Đáp RAG (SQLite FTS5 + Ollama Local)</h3>
        <div id="v4KnowledgeEnvNote" style="font-size:0.84rem;color:#94a3b8;margin-bottom:12px;">Nạp tài liệu văn bản (TXT/MD), tìm kiếm toàn văn có trích dẫn nguồn gốc và hỏi đáp AI cục bộ không cần dùng dòng lệnh.</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px;">
          <div style="background:#0f172a;padding:14px;border-radius:12px;border:1px solid #334155;">
            <div style="font-weight:700;margin-bottom:8px;">1. Nạp Tài liệu vào Kho Tri thức</div>
            <input id="v4KbTitle" placeholder="Tiêu đề / Tên tài liệu (VD: Quy định 05-HD)" style="width:100%;margin-bottom:6px;padding:8px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
            <textarea id="v4KbContent" rows="5" placeholder="Dán nội dung tài liệu hoặc chọn tệp .txt/.md bên dưới..." style="width:100%;margin-bottom:6px;padding:8px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;font-size:13px;"></textarea>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <input type="file" id="v4KbFile" accept=".txt,.md,.csv" style="font-size:0.8rem;color:#cbd5e1;">
              <button type="button" id="v4KbIngestBtn" class="btn-tool success">+ Nạp vào Kho Tri thức</button>
            </div>
            <div id="v4KbDocList" style="margin-top:10px;max-height:150px;overflow:auto;font-size:12px;color:#cbd5e1;"></div>
          </div>
          <div style="background:#0f172a;padding:14px;border-radius:12px;border:1px solid #334155;">
            <div style="font-weight:700;margin-bottom:8px;">2. Tra cứu &amp; Hỏi Đáp Có Trích Dẫn Nguồn</div>
            <input id="v4KbQuery" placeholder="Nhập câu hỏi hoặc từ khóa cần tra cứu..." style="width:100%;margin-bottom:8px;padding:8px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
              <button type="button" id="v4KbSearchBtn" class="btn-tool primary">🔍 Tìm kiếm FTS5 (Không cần LLM)</button>
              <button type="button" id="v4KbAskBtn" class="btn-tool" style="background:#7c3aed;color:#fff;border:none;">🤖 Hỏi AI RAG (Ollama Local)</button>
            </div>
            <pre id="v4KbOutput" style="max-height:240px;overflow:auto;padding:10px;border-radius:8px;background:#020617;color:#e2e8f0;font-size:12px;white-space:pre-wrap;"></pre>
          </div>
        </div>
      </div>

      <!-- 9. BẢO MẬT & NGOẠI TUYẾN -->
      <div id="v4PanelSecurity" class="v4-unified-panel" style="display:none;padding:18px;border-radius:14px;background:rgba(15,23,42,0.92);border:1px solid rgba(56,189,248,0.35);color:#f8fafc;">
        <h3 style="margin:0 0 10px;color:#38bdf8;">🔒 VP360 Security — Chính Sách Bảo Mật Thống Nhất (Web · Desktop · 3 Office Add-ins · Backend)</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;">
          <div style="background:#0f172a;padding:14px;border-radius:12px;border:1px solid #334155;">
            <label style="display:block;font-weight:600;margin-bottom:6px;">Chế độ Bảo mật Triển khai</label>
            <select id="v4SecMode" style="width:100%;padding:8px;border-radius:8px;background:#1e293b;color:#fff;border:1px solid #475569;">
              <option value="LOCAL_ONLY">LOCAL_ONLY (Nội bộ tuyệt đối — Chặn Cloud)</option>
              <option value="HYBRID">HYBRID (Cục bộ + Cloud chỉ cho tài liệu Công khai/Nội bộ)</option>
              <option value="CLOUD">CLOUD (Cho phép AI Cloud, vẫn chặn tài liệu Mật)</option>
            </select>
            <label style="display:flex;align-items:center;gap:8px;margin-top:10px;font-size:0.88rem;cursor:pointer;">
              <input type="checkbox" id="v4OfflineLockdown"> Bật Khóa Ngoại tuyến (Offline Lockdown)
            </label>
          </div>
          <div style="background:#0f172a;padding:14px;border-radius:12px;border:1px solid #334155;">
            <label style="display:block;font-weight:600;margin-bottom:6px;">Phân loại Mức độ Mật Tài liệu</label>
            <select id="v4DocClass" style="width:100%;padding:8px;border-radius:8px;background:#1e293b;color:#fff;border:1px solid #475569;">
              <option value="public">Công khai (public)</option>
              <option value="internal">Nội bộ cơ quan (internal)</option>
              <option value="sensitive">Nhạy cảm (sensitive — Chặn Cloud)</option>
              <option value="restricted">Hạn chế chia sẻ (restricted — Chặn Cloud)</option>
              <option value="state_secret_review">Cần xem xét mức độ bảo vệ / Mật (Chặn Cloud tuyệt đối)</option>
            </select>
            <div id="v4CloudGateResult" style="margin-top:10px;font-size:0.85rem;padding:8px;border-radius:8px;background:#1e293b;"></div>
          </div>
          <div style="background:#0f172a;padding:14px;border-radius:12px;border:1px solid #334155;">
            <div style="font-weight:600;margin-bottom:8px;">Nhật ký An toàn (Đã ẩn API Key)</div>
            <button type="button" id="v4CheckAuditBtn" class="btn-tool">📜 Xem Nhật ký An toàn</button>
            <pre id="v4SecurityOutput" style="margin-top:8px;max-height:130px;overflow:auto;font-size:11px;background:#020617;padding:8px;border-radius:8px;color:#a5f3fc;white-space:pre-wrap;"></pre>
          </div>
        </div>
      </div>

      <!-- 10. QUẢN LÝ SQLITE, DI CHUYỂN LOCALSTORAGE & SAO LƯU SHA-256 -->
      <div id="v4PanelStorage" class="v4-unified-panel" style="display:none;padding:18px;border-radius:14px;background:rgba(15,23,42,0.92);border:1px solid rgba(56,189,248,0.35);color:#f8fafc;">
        <h3 style="margin:0 0 10px;color:#38bdf8;">💾 Cơ Sở Dữ Liệu SQLite Cục Bộ, Di Chuyển Có Kiểm Soát &amp; Sao Lưu SHA-256</h3>
        <div id="v4StorageInfoBox" style="padding:10px 12px;border-radius:10px;background:#0f172a;border:1px solid #334155;font-size:0.85rem;margin-bottom:12px;"></div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px;">
          <div style="background:#0f172a;padding:14px;border-radius:12px;border:1px solid #334155;">
            <div style="font-weight:700;margin-bottom:8px;">1. Di chuyển Dữ liệu Cũ (localStorage → SQLite)</div>
            <p style="font-size:0.82rem;color:#94a3b8;margin:0 0 8px;">Quy trình an toàn: Kiểm kê → Tải bản sao lưu JSON trước di chuyển → Xác nhận → Di chuyển trong Transaction SQLite (không xóa dữ liệu cũ).</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" id="v4MigScanBtn" class="btn-tool">🔎 Kiểm kê dữ liệu trình duyệt</button>
              <button type="button" id="v4MigRunBtn" class="btn-tool primary">🚀 Sao lưu &amp; Di chuyển sang SQLite</button>
            </div>
          </div>
          <div style="background:#0f172a;padding:14px;border-radius:12px;border:1px solid #334155;">
            <div style="font-weight:700;margin-bottom:8px;">2. Sao lưu &amp; Khôi phục SQLite (SHA-256 Verified)</div>
            <p style="font-size:0.82rem;color:#94a3b8;margin:0 0 8px;">Tệp sao lưu có chữ ký toàn vẹn SHA-256 và tự động loại trừ mọi API Key/Secret.</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              <button type="button" id="v4ExportBackupBtn" class="btn-tool success">⬇ Xuất Backup JSON (SHA-256)</button>
              <input type="file" id="v4RestoreBackupFile" accept=".json" style="font-size:0.78rem;color:#cbd5e1;">
            </div>
          </div>
        </div>
        <pre id="v4StorageOutput" style="margin-top:12px;max-height:220px;overflow:auto;padding:10px;border-radius:10px;background:#020617;color:#fde68a;font-size:12px;white-space:pre-wrap;"></pre>
      </div>
    `;
  }

  function renderSubNav(groupId, activeViewId) {
    const subBar = document.getElementById('vbtmSubNavBar');
    if (!subBar) return;
    const items = NAV_GROUPS[groupId] || [];
    subBar.innerHTML = items.map(it => {
      const isAct = it.id === activeViewId;
      return `<button type="button" class="btn-tool vbtm-sub-btn${isAct ? ' primary active' : ''}" data-group="${esc(groupId)}" data-view="${esc(it.id)}" style="font-size:0.82rem;padding:6px 12px;">${esc(it.label)}</button>`;
    }).join('');
    subBar.querySelectorAll('.vbtm-sub-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        navigate(btn.getAttribute('data-group'), btn.getAttribute('data-view'));
      });
    });
  }

  function navigate(groupId, viewId) {
    const items = NAV_GROUPS[groupId] || NAV_GROUPS.doc;
    const chosen = items.find(i => i.id === viewId) || items[0];
    if (chosen.type === 'link') {
      window.location.href = chosen.href;
      return;
    }
    if (chosen.type === 'scroll') {
      const targetEl = document.querySelector(chosen.target);
      if (targetEl) targetEl.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    runtime.activeGroup = groupId;
    runtime.activeView = chosen.id;

    document.querySelectorAll('.vbtm-group-btn').forEach(b => {
      const act = b.getAttribute('data-group') === groupId;
      b.classList.toggle('primary', act);
      b.classList.toggle('active', act);
    });
    renderSubNav(groupId, chosen.id);

    const coreShell = document.getElementById('vbtmCoreEditorShell');
    const unifiedHost = document.getElementById('vbtmUnifiedPanelHost');

    if (chosen.type === 'legacy') {
      if (unifiedHost) unifiedHost.style.display = 'none';
      if (coreShell) coreShell.style.display = '';
      if (global.VbtmPro30 && typeof global.VbtmPro30.switchModule === 'function') {
        global.VbtmPro30.switchModule(chosen.mod || 'all');
      }
      return;
    }

    // Unified 4.0 full-space view
    if (coreShell) coreShell.style.display = 'none';
    if (unifiedHost) {
      unifiedHost.style.display = 'block';
      const panelMap = {
        overview: 'v4PanelOverview',
        rules: 'v4PanelRules',
        docpro: 'v4PanelDocpro',
        report: 'v4PanelReport',
        docs: 'v4PanelDocs',
        tasks: 'v4PanelTasks',
        schedule: 'v4PanelSchedule',
        knowledge: 'v4PanelKnowledge',
        security: 'v4PanelSecurity',
        storage: 'v4PanelStorage'
      };
      unifiedHost.querySelectorAll('.v4-unified-panel').forEach(p => {
        p.style.display = (p.id === panelMap[chosen.id]) ? 'block' : 'none';
      });
    }

    if (chosen.id === 'overview') refreshOverview();
    if (chosen.id === 'docs') refreshDocsList();
    if (chosen.id === 'tasks') refreshTasksList();
    if (chosen.id === 'schedule') refreshScheduleList();
    if (chosen.id === 'knowledge') refreshKnowledgeDocs();
    if (chosen.id === 'security') refreshSecurityPanel();
    if (chosen.id === 'storage') refreshStoragePanel();
  }

  // ---------------- DATA HELPERS (SQLITE IN WEB LOCAL / LOCALSTORAGE IN WEB PUBLIC) ----------------
  function ensureCanWriteLocal() {
    if (runtime.isLocal && !runtime.backendOnline) {
      setBackendBanner(true, '❌ Không thể ghi dữ liệu vì Local Backend (SQLite) đang ngoại tuyến. Hãy khởi động Backend hoặc bấm "Thử kết nối lại".');
      return false;
    }
    return true;
  }

  async function refreshOverview() {
    const elDocs = document.getElementById('v4StatDocs');
    const elTasks = document.getElementById('v4StatTasks');
    const elEvents = document.getElementById('v4StatEvents');
    const elKb = document.getElementById('v4StatKnowledge');
    if (runtime.isLocal && runtime.backendOnline) {
      try {
        const [dRes, tRes, eRes, kRes] = await Promise.all([
          apiJson('/api/v4/admin/docs'),
          apiJson('/api/v4/admin/tasks'),
          apiJson('/api/v4/admin/events'),
          apiJson('/api/v4/knowledge/docs')
        ]);
        const docs = dRes.docs || [];
        const tasks = tRes.tasks || [];
        const today = new Date().toISOString().slice(0, 10);
        const overdue = tasks.filter(t => t.status !== 'Hoàn thành' && t.dueDate && t.dueDate < today).length;
        const events = eRes.events || [];
        const kDocs = kRes.docs || [];
        if (elDocs) elDocs.textContent = String(docs.length);
        if (elTasks) elTasks.textContent = `${tasks.length} (${overdue} quá hạn)`;
        if (elEvents) elEvents.textContent = String(events.length);
        if (elKb) elKb.textContent = String(kDocs.length);
        return;
      } catch (_) {}
    }
    if (!runtime.isLocal && global.VbtmAdminSuite) {
      const docs = global.VbtmAdminSuite.queryRegistryDocs({ direction: 'ALL' });
      const tasks = global.VbtmAdminSuite.listTasks();
      const overdue = global.VbtmAdminSuite.getOverdueTasks().length;
      const sched = global.VbtmAdminSuite.listSchedule();
      if (elDocs) elDocs.textContent = String(docs.length);
      if (elTasks) elTasks.textContent = `${tasks.length} (${overdue} quá hạn)`;
      if (elEvents) elEvents.textContent = String(sched.length);
      if (elKb) elKb.textContent = 'Cần Web Local';
    } else {
      if (elDocs) elDocs.textContent = 'Offline';
      if (elTasks) elTasks.textContent = 'Offline';
      if (elEvents) elEvents.textContent = 'Offline';
      if (elKb) elKb.textContent = 'Offline';
    }
  }

  async function refreshDocsList() {
    const listEl = document.getElementById('v4AdminList');
    if (!listEl) return;
    const kw = (document.getElementById('v4AdmSearch') || {}).value || '';
    const dir = (document.getElementById('v4AdmDirFilter') || {}).value || 'ALL';
    let docs = [];
    if (runtime.isLocal) {
      if (!runtime.backendOnline) {
        listEl.innerHTML = '<div style="color:#fca5a5;">⚠️ Local Backend đang ngoại tuyến — chưa tải được Sổ Công văn từ SQLite.</div>';
        return;
      }
      const res = await apiJson(`/api/v4/admin/docs?direction=${encodeURIComponent(dir)}&keyword=${encodeURIComponent(kw)}`);
      docs = res.docs || [];
    } else if (global.VbtmAdminSuite) {
      docs = global.VbtmAdminSuite.queryRegistryDocs({ keyword: kw, direction: dir });
    }
    runtime.lastDocs = docs;
    if (!docs.length) {
      listEl.innerHTML = '<div style="color:#94a3b8;font-size:0.86rem;">Chưa có công văn nào khớp bộ lọc.</div>';
      return;
    }
    listEl.innerHTML = docs.map(d => `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;border-radius:8px;background:#0f172a;border:1px solid #334155;font-size:0.84rem;flex-wrap:wrap;">
        <span><strong>[${esc(d.direction)}]</strong> ${esc(d.docNumber || '(Chưa số)')} — ${esc(d.title)} <em style="color:#94a3b8;">(${esc(d.status)})</em>${d.duplicateWarning ? ' <span style="color:#f87171;">[TRÙNG SỐ]</span>' : ''}</span>
        <span style="display:flex;gap:6px;">
          <button type="button" data-done-doc="${esc(d.id)}" data-dir="${esc(d.direction)}" style="padding:4px 10px;border-radius:6px;background:#059669;color:#fff;border:none;cursor:pointer;">✓ Xong</button>
          <button type="button" data-del-doc="${esc(d.id)}" data-dir="${esc(d.direction)}" style="padding:4px 10px;border-radius:6px;background:#b91c1c;color:#fff;border:none;cursor:pointer;">✕ Xóa</button>
        </span>
      </div>
    `).join('');
    listEl.querySelectorAll('[data-done-doc]').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!ensureCanWriteLocal()) return;
        const id = btn.getAttribute('data-done-doc');
        const dDir = btn.getAttribute('data-dir');
        if (runtime.isLocal) {
          await apiJson(`/api/v4/admin/docs/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify({ direction: dDir, status: 'Hoàn thành' }) });
        } else if (global.VbtmAdminSuite) {
          global.VbtmAdminSuite.updateRegistryDoc(id, { status: 'Hoàn thành' });
        }
        refreshDocsList();
      });
    });
    listEl.querySelectorAll('[data-del-doc]').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!ensureCanWriteLocal()) return;
        if (!confirm('Xác nhận xóa công văn này khỏi sổ?')) return;
        const id = btn.getAttribute('data-del-doc');
        const dDir = btn.getAttribute('data-dir');
        if (runtime.isLocal) {
          await apiJson(`/api/v4/admin/docs/${encodeURIComponent(id)}?direction=${encodeURIComponent(dDir)}`, { method: 'DELETE' });
        } else if (global.VbtmAdminSuite) {
          global.VbtmAdminSuite.deleteRegistryDoc(id);
        }
        refreshDocsList();
      });
    });
  }

  async function refreshTasksList() {
    const listEl = document.getElementById('v4TaskList');
    if (!listEl) return;
    let tasks = [];
    if (runtime.isLocal) {
      if (!runtime.backendOnline) {
        listEl.innerHTML = '<div style="color:#fca5a5;">⚠️ Local Backend đang ngoại tuyến — chưa tải được danh sách Nhiệm vụ từ SQLite.</div>';
        return;
      }
      const res = await apiJson('/api/v4/admin/tasks');
      tasks = res.tasks || [];
    } else if (global.VbtmAdminSuite) {
      tasks = global.VbtmAdminSuite.listTasks();
    }
    runtime.lastTasks = tasks;
    if (!tasks.length) {
      listEl.innerHTML = '<div style="color:#94a3b8;font-size:0.86rem;">Chưa có nhiệm vụ nào.</div>';
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    listEl.innerHTML = tasks.map(t => {
      const isOverdue = t.status !== 'Hoàn thành' && t.dueDate && t.dueDate < today;
      return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;border-radius:8px;background:#0f172a;border:1px solid ${isOverdue ? '#ef4444' : '#334155'};font-size:0.84rem;flex-wrap:wrap;">
        <span><strong>${esc(t.title)}</strong> · ${esc(t.owner || 'Chưa phân công')} · Hạn: <code>${esc(t.dueDate || '—')}</code> · <em>${esc(t.status)}</em>${isOverdue ? ' <span style="color:#f87171;font-weight:700;">[QUÁ HẠN]</span>' : ''}</span>
        <span style="display:flex;gap:6px;">
          <button type="button" data-done-task="${esc(t.id)}" style="padding:4px 10px;border-radius:6px;background:#059669;color:#fff;border:none;cursor:pointer;">✓ Xong</button>
          <button type="button" data-del-task="${esc(t.id)}" style="padding:4px 10px;border-radius:6px;background:#b91c1c;color:#fff;border:none;cursor:pointer;">✕ Xóa</button>
        </span>
      </div>`;
    }).join('');
    listEl.querySelectorAll('[data-done-task]').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!ensureCanWriteLocal()) return;
        const id = btn.getAttribute('data-done-task');
        if (runtime.isLocal) await apiJson(`/api/v4/admin/tasks/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify({ status: 'Hoàn thành' }) });
        else if (global.VbtmAdminSuite) global.VbtmAdminSuite.updateTask(id, { status: 'Hoàn thành' });
        refreshTasksList();
      });
    });
    listEl.querySelectorAll('[data-del-task]').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!ensureCanWriteLocal()) return;
        const id = btn.getAttribute('data-del-task');
        if (runtime.isLocal) await apiJson(`/api/v4/admin/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' });
        else if (global.VbtmAdminSuite) global.VbtmAdminSuite.deleteTask(id);
        refreshTasksList();
      });
    });
  }

  async function refreshScheduleList() {
    const listEl = document.getElementById('v4ScheduleList');
    if (!listEl) return;
    let events = [];
    if (runtime.isLocal) {
      if (!runtime.backendOnline) {
        listEl.innerHTML = '<div style="color:#fca5a5;">⚠️ Local Backend đang ngoại tuyến.</div>';
        return;
      }
      const res = await apiJson('/api/v4/admin/events');
      events = res.events || [];
    } else if (global.VbtmAdminSuite) {
      events = global.VbtmAdminSuite.listSchedule();
    }
    runtime.lastEvents = events;
    if (!events.length) {
      listEl.innerHTML = '<div style="color:#94a3b8;font-size:0.86rem;">Chưa có lịch công tác nào.</div>';
      return;
    }
    listEl.innerHTML = events.map(ev => `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;border-radius:8px;background:#0f172a;border:1px solid #334155;font-size:0.84rem;flex-wrap:wrap;">
        <span><strong>${esc(ev.date)} ${esc(ev.time || '')}</strong> — ${esc(ev.title)} <em style="color:#94a3b8;">(${esc(ev.location || 'Phòng họp')})</em></span>
        <button type="button" data-del-evt="${esc(ev.id)}" style="padding:4px 10px;border-radius:6px;background:#b91c1c;color:#fff;border:none;cursor:pointer;">✕ Xóa</button>
      </div>
    `).join('');
    listEl.querySelectorAll('[data-del-evt]').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!ensureCanWriteLocal()) return;
        const id = btn.getAttribute('data-del-evt');
        if (runtime.isLocal) await apiJson(`/api/v4/admin/events/${encodeURIComponent(id)}`, { method: 'DELETE' });
        else if (global.VbtmAdminSuite) global.VbtmAdminSuite.deleteScheduleEvent(id);
        refreshScheduleList();
      });
    });
  }

  async function refreshKnowledgeDocs() {
    const listEl = document.getElementById('v4KbDocList');
    const noteEl = document.getElementById('v4KnowledgeEnvNote');
    if (!listEl) return;
    if (!runtime.isLocal) {
      if (noteEl) noteEl.textContent = '🌐 Web Public (GitHub Pages) không có máy chủ SQLite FTS5 & Ollama cục bộ. Hãy dùng bản VBTM Pro Desktop / Web Local để dùng Kho Tri thức RAG.';
      listEl.innerHTML = '<div style="color:#fde68a;">Khả dụng trên Web Local &amp; Desktop EXE.</div>';
      return;
    }
    if (!runtime.backendOnline) {
      listEl.innerHTML = '<div style="color:#fca5a5;">⚠️ Local Backend đang ngoại tuyến.</div>';
      return;
    }
    try {
      const res = await apiJson('/api/v4/knowledge/docs');
      const docs = res.docs || [];
      runtime.lastKnowledgeDocs = docs;
      listEl.innerHTML = docs.length
        ? ('<strong>Tài liệu đã lập chỉ mục (' + docs.length + '):</strong><ul style="margin:4px 0 0 16px;">' + docs.map(d => `<li>${esc(d.title || d.file_name)} (${esc(d.chunk_count || 0)} đoạn)</li>`).join('') + '</ul>')
        : '<div>Kho Tri thức đang trống — hãy nạp tài liệu ở trên.</div>';
    } catch (e) {
      listEl.innerHTML = `<div style="color:#fca5a5;">Lỗi tải danh sách Kho Tri thức: ${esc(e.message)}</div>`;
    }
  }

  async function refreshSecurityPanel() {
    const secModeEl = document.getElementById('v4SecMode');
    const lockEl = document.getElementById('v4OfflineLockdown');
    const clsEl = document.getElementById('v4DocClass');
    const gateEl = document.getElementById('v4CloudGateResult');
    if (!secModeEl || !global.VbtmSecurity) return;
    if (runtime.isLocal && runtime.backendOnline) {
      try {
        const res = await apiJson('/api/v4/security');
        if (res && res.policy) {
          global.VbtmSecurity.setMode(res.policy.mode);
          global.VbtmSecurity.setOfflineLockdown(Boolean(res.policy.offlineLockdown));
          global.VbtmSecurity.setClassification(res.policy.classification);
        }
      } catch (_) {}
    }
    const mode = global.VbtmSecurity.getMode();
    const locked = global.VbtmSecurity.isOfflineLockdown();
    const cls = global.VbtmSecurity.getClassification();
    secModeEl.value = mode;
    lockEl.checked = locked;
    clsEl.value = cls;
    const gate = global.VbtmSecurity.canCallCloud('Gemini/OCR Cloud');
    if (gateEl) {
      gateEl.textContent = gate.allowed ? '✅ Được phép gọi Cloud (nếu người dùng chủ động yêu cầu).' : ('🛡️ ĐÃ CHẶN CLOUD: ' + gate.reason);
      gateEl.style.color = gate.allowed ? '#86efac' : '#fca5a5';
    }
    refreshSecurityBadgeOnly();
  }

  function refreshStoragePanel() {
    const info = document.getElementById('v4StorageInfoBox');
    if (!info) return;
    if (runtime.isLocal && runtime.backendOnline) {
      info.innerHTML = `<strong>Trạng thái lưu trữ:</strong> <span style="color:#4ade80;">Đang dùng SQLite cục bộ (Single Source of Truth)</span><br/><strong>Đường dẫn CSDL:</strong> <code>${esc(runtime.dbPath)}</code>`;
    } else if (runtime.isLocal) {
      info.innerHTML = `<strong>Trạng thái lưu trữ:</strong> <span style="color:#fca5a5;">Mất kết nối Local Backend — SQLite chưa sẵn sàng</span>`;
    } else {
      info.innerHTML = `<strong>Trạng thái lưu trữ:</strong> <span style="color:#fde68a;">Web Public (GitHub Pages) — Lưu tạm localStorage trình duyệt</span>`;
    }
  }

  function mountWorkspace() {
    if (typeof document === 'undefined') return;
    const host = document.getElementById('vbtmUnifiedPanelHost');
    if (!host) return;
    host.innerHTML = buildUnifiedPanelsHtml();

    // Wire 5 primary group buttons
    document.querySelectorAll('.vbtm-group-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        navigate(btn.getAttribute('data-group'));
      });
    });

    // Retry backend button
    const retryBtn = document.getElementById('vbtmRetryBackendBtn');
    if (retryBtn) {
      retryBtn.addEventListener('click', async () => {
        await checkBackend();
        navigate(runtime.activeGroup, runtime.activeView);
      });
    }

    // Overview quick jumps
    host.querySelectorAll('[data-jump]').forEach(btn => {
      btn.addEventListener('click', () => {
        const parts = btn.getAttribute('data-jump').split(':');
        navigate(parts[0], parts[1]);
      });
    });
    const ovRef = document.getElementById('v4OverviewRefreshBtn');
    if (ovRef) ovRef.addEventListener('click', () => refreshOverview());

    // Wire Legal Rule Engine
    const ruleIn = document.getElementById('v4RuleInput');
    const ruleOut = document.getElementById('v4RuleOutput');
    const ruleMode = document.getElementById('v4RuleMode');
    document.getElementById('v4LoadRuleSampleBtn').addEventListener('click', () => {
      ruleIn.value = 'ĐẢNG ỦY PHƯỜNG TÂN SƠN NHẤT\nSố: 15-BC/ĐU\nTân Sơn Nhất, ngày 5 tháng 2 năm 2026\nBÁO CÁO\nTM. ĐẢNG ỦY\nNơi nhận:\n- Lưu: VT.';
    });
    document.getElementById('v4PullEditorRuleBtn').addEventListener('click', () => {
      const body = document.getElementById('vbtmDocBody');
      const issue = document.getElementById('vbtmIssueOrg');
      const num = document.getElementById('vbtmDocNum');
      const date = document.getElementById('vbtmDocDate');
      const typ = document.getElementById('vbtmDocType');
      const rec = document.getElementById('vbtmRecipients');
      ruleIn.value = [issue && issue.value, num && num.value, date && date.value, typ && typ.value, body && body.value, rec && rec.value].filter(Boolean).join('\n');
    });
    document.getElementById('v4RunRuleBtn').addEventListener('click', () => {
      if (!global.VbtmRuleEngine) return;
      const res = global.VbtmRuleEngine.evaluateDocument(ruleIn.value, { mode: ruleMode.value });
      ruleOut.innerHTML = `<div style="margin-bottom:6px;"><strong>Chuẩn:</strong> ${esc(res.standardName)} | <strong>Điểm tuân thủ:</strong> <span style="color:${res.score >= 85 ? '#4ade80' : '#facc15'};font-weight:700;">${res.score}/100</span> | Lỗi: ${res.counts.ERROR}, Cảnh báo: ${res.counts.WARNING}, Rà soát: ${res.counts.REVIEW_REQUIRED}</div>` +
        (res.findings.length === 0 ? '<div style="color:#4ade80;">✓ Không phát hiện sai phạm thể thức.</div>' :
          res.findings.map(f => `<div style="padding:6px;margin-top:4px;border-left:3px solid ${f.severity === 'ERROR' ? '#ef4444' : '#f59e0b'};background:#0f172a;"><strong>[${esc(f.ruleId)} · ${esc(f.severity)}]</strong> ${esc(f.component)}: <code>${esc(f.currentVal)}</code> → <strong style="color:#86efac;">${esc(f.suggestedVal)}</strong> <span style="color:#94a3b8;">(${esc(f.legalBasis)})</span></div>`).join(''));
    });

    // Wire Document Pro
    const docA = document.getElementById('v4DocA');
    const docB = document.getElementById('v4DocB');
    const docOut = document.getElementById('v4DocproOutput');
    document.getElementById('v4DiffBtn').addEventListener('click', () => {
      if (!global.VbtmDocumentPro) return;
      const r = global.VbtmDocumentPro.compareDocuments(docA.value, docB.value);
      docOut.textContent = JSON.stringify({ algorithm: r.algorithm, summary: r.summary, numberChanges: r.numberChanges, dateChanges: r.dateChanges, legalChanges: r.legalChanges }, null, 2);
    });
    document.getElementById('v4ConsistBtn').addEventListener('click', () => {
      if (!global.VbtmDocumentPro) return;
      docOut.textContent = JSON.stringify(global.VbtmDocumentPro.checkDocumentConsistency(docA.value), null, 2);
    });
    document.getElementById('v4ConvertEncBtn').addEventListener('click', () => {
      if (!global.VbtmDocumentPro) return;
      docOut.textContent = JSON.stringify(global.VbtmDocumentPro.convertVietnameseEncoding(docA.value, 'AUTO'), null, 2);
    });

    // Wire Report Engine
    const repIn = document.getElementById('v4ReportInput');
    const repOut = document.getElementById('v4ReportOutput');
    const csvFileInput = document.getElementById('v4ReportCsvFiles');
    if (csvFileInput) {
      csvFileInput.addEventListener('change', async () => {
        if (!global.VbtmReportEngine || !csvFileInput.files || !csvFileInput.files.length) return;
        const parsedUnits = [];
        for (const f of Array.from(csvFileInput.files)) {
          const txt = await f.text();
          parsedUnits.push(global.VbtmReportEngine.parseCsvUnitReport(txt, f.name, f.name.replace(/\.[^.]+$/, '')));
        }
        repIn.value = JSON.stringify(parsedUnits, null, 2);
      });
    }
    document.getElementById('v4RunReportBtn').addEventListener('click', () => {
      if (!global.VbtmReportEngine) return;
      try {
        const data = JSON.parse(repIn.value);
        runtime.lastReportResult = global.VbtmReportEngine.aggregateReports(data, { period: 'Kỳ hiện tại' });
        repOut.textContent = runtime.lastReportResult.narrativeText + '\n\n--- CHI TIẾT BẤT THƯỜNG / THIẾU / TRÙNG ---\n' + JSON.stringify(runtime.lastReportResult.anomalies, null, 2);
      } catch (e) {
        repOut.textContent = 'Lỗi JSON đầu vào: ' + e.message;
      }
    });
    document.getElementById('v4ExportReportCsvBtn').addEventListener('click', () => {
      if (!global.VbtmReportEngine || !runtime.lastReportResult) {
        repOut.textContent = 'Hãy bấm "Tổng hợp & Kiểm toán Số liệu" trước khi xuất CSV.';
        return;
      }
      const csv = global.VbtmReportEngine.exportReportCsv(runtime.lastReportResult);
      repOut.textContent = csv;
      downloadBlobText('vbtm-tong-hop-bao-cao.csv', csv, 'text/csv;charset=utf-8');
    });

    // Wire Admin Docs CRUD
    document.getElementById('v4AdmAddDocBtn').addEventListener('click', async () => {
      if (!ensureCanWriteLocal()) return;
      const payload = {
        direction: document.getElementById('v4AdmDocDir').value,
        docNumber: document.getElementById('v4AdmDocNum').value.trim(),
        title: document.getElementById('v4AdmDocTitle').value.trim() || 'Công văn mới',
        senderOrReceiver: document.getElementById('v4AdmDocParty').value.trim()
      };
      if (runtime.isLocal) {
        await apiJson('/api/v4/admin/docs', { method: 'POST', body: JSON.stringify(payload) });
      } else if (global.VbtmAdminSuite) {
        global.VbtmAdminSuite.addRegistryDoc(payload);
      }
      document.getElementById('v4AdmDocNum').value = '';
      document.getElementById('v4AdmDocTitle').value = '';
      refreshDocsList();
    });
    document.getElementById('v4AdmSearch').addEventListener('input', () => refreshDocsList());
    document.getElementById('v4AdmDirFilter').addEventListener('change', () => refreshDocsList());

    // Wire Admin Tasks CRUD
    document.getElementById('v4AdmAddTaskBtn').addEventListener('click', async () => {
      if (!ensureCanWriteLocal()) return;
      const payload = {
        title: document.getElementById('v4AdmTaskTitle').value.trim() || 'Nhiệm vụ mới',
        owner: document.getElementById('v4AdmTaskOwner').value.trim(),
        dueDate: document.getElementById('v4AdmTaskDue').value,
        priority: document.getElementById('v4AdmTaskPrio').value
      };
      if (runtime.isLocal) {
        await apiJson('/api/v4/admin/tasks', { method: 'POST', body: JSON.stringify(payload) });
      } else if (global.VbtmAdminSuite) {
        global.VbtmAdminSuite.addTask(payload);
      }
      document.getElementById('v4AdmTaskTitle').value = '';
      refreshTasksList();
    });

    // Wire Admin Schedule CRUD & .ICS
    document.getElementById('v4AdmAddEvtBtn').addEventListener('click', async () => {
      if (!ensureCanWriteLocal()) return;
      const payload = {
        title: document.getElementById('v4AdmEvtTitle').value.trim() || 'Họp giao ban',
        date: document.getElementById('v4AdmEvtDate').value || new Date().toISOString().slice(0, 10),
        time: document.getElementById('v4AdmEvtTime').value || '08:00',
        location: document.getElementById('v4AdmEvtLoc').value.trim()
      };
      if (runtime.isLocal) {
        await apiJson('/api/v4/admin/events', { method: 'POST', body: JSON.stringify(payload) });
      } else if (global.VbtmAdminSuite) {
        global.VbtmAdminSuite.addScheduleEvent(payload);
      }
      document.getElementById('v4AdmEvtTitle').value = '';
      refreshScheduleList();
    });
    document.getElementById('v4AdmIcsBtn').addEventListener('click', () => {
      const evs = runtime.lastEvents || [];
      const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//VBTM Pro 4.0//VN'];
      evs.forEach(ev => {
        const dt = String(ev.date || '2026-01-01').replace(/-/g, '') + 'T' + String(ev.time || '08:00').replace(':', '') + '00';
        lines.push('BEGIN:VEVENT', 'UID:' + (ev.id || Math.random()), 'DTSTART:' + dt, 'SUMMARY:' + (ev.title || ''), 'LOCATION:' + (ev.location || ''), 'END:VEVENT');
      });
      lines.push('END:VCALENDAR');
      downloadBlobText('vbtm-lich-tuan.ics', lines.join('\r\n'), 'text/calendar;charset=utf-8');
    });

    // Wire Knowledge Base & RAG UI
    const kbFile = document.getElementById('v4KbFile');
    if (kbFile) {
      kbFile.addEventListener('change', async () => {
        if (!kbFile.files || !kbFile.files[0]) return;
        const f = kbFile.files[0];
        document.getElementById('v4KbTitle').value = f.name;
        document.getElementById('v4KbContent').value = await f.text();
      });
    }
    const kbOut = document.getElementById('v4KbOutput');
    document.getElementById('v4KbIngestBtn').addEventListener('click', async () => {
      if (!runtime.isLocal || !ensureCanWriteLocal()) {
        kbOut.textContent = 'Kho Tri thức SQLite FTS5 chỉ khả dụng khi chạy Web Local / Desktop.';
        return;
      }
      try {
        const res = await apiJson('/api/v4/knowledge/docs', {
          method: 'POST',
          body: JSON.stringify({
            title: document.getElementById('v4KbTitle').value.trim() || 'tai-lieu.txt',
            content: document.getElementById('v4KbContent').value
          })
        });
        kbOut.textContent = '✅ Đã nạp tài liệu vào Kho Tri thức:\n' + JSON.stringify(res, null, 2);
        refreshKnowledgeDocs();
      } catch (e) {
        kbOut.textContent = '❌ Lỗi nạp tài liệu: ' + e.message;
      }
    });
    document.getElementById('v4KbSearchBtn').addEventListener('click', async () => {
      if (!runtime.isLocal || !runtime.backendOnline) { kbOut.textContent = 'Cần kết nối Local Backend.'; return; }
      const q = document.getElementById('v4KbQuery').value.trim();
      if (!q) return;
      try {
        const res = await apiJson('/api/v4/knowledge/search', { method: 'POST', body: JSON.stringify({ query: q }) });
        kbOut.textContent = JSON.stringify(res, null, 2);
      } catch (e) { kbOut.textContent = '❌ Lỗi tra cứu: ' + e.message; }
    });
    document.getElementById('v4KbAskBtn').addEventListener('click', async () => {
      if (!runtime.isLocal || !runtime.backendOnline) { kbOut.textContent = 'Cần kết nối Local Backend.'; return; }
      const q = document.getElementById('v4KbQuery').value.trim();
      if (!q) return;
      kbOut.textContent = '⏳ Đang truy xuất SQLite FTS5 & tổng hợp câu trả lời có trích dẫn từ Ollama Local...';
      try {
        const res = await apiJson('/api/v4/knowledge/ask', { method: 'POST', body: JSON.stringify({ question: q }) });
        kbOut.textContent = (res.answer || '') + '\n\n--- TRÍCH DẪN NGUỒN ---\n' + JSON.stringify(res.citations || [], null, 2);
      } catch (e) { kbOut.textContent = '❌ Lỗi hỏi đáp RAG: ' + e.message; }
    });

    // Wire Shared Security Policy (Syncs to SQLite in Web Local!)
    async function saveSecurityChange() {
      if (!global.VbtmSecurity) return;
      const payload = {
        mode: document.getElementById('v4SecMode').value,
        offlineLockdown: document.getElementById('v4OfflineLockdown').checked,
        classification: document.getElementById('v4DocClass').value
      };
      if (runtime.isLocal) {
        if (!ensureCanWriteLocal()) return;
        await apiJson('/api/v4/security', { method: 'PUT', body: JSON.stringify(payload) });
      }
      global.VbtmSecurity.setMode(payload.mode);
      global.VbtmSecurity.setOfflineLockdown(payload.offlineLockdown);
      global.VbtmSecurity.setClassification(payload.classification);
      refreshSecurityPanel();
    }
    document.getElementById('v4SecMode').addEventListener('change', saveSecurityChange);
    document.getElementById('v4OfflineLockdown').addEventListener('change', saveSecurityChange);
    document.getElementById('v4DocClass').addEventListener('change', saveSecurityChange);
    document.getElementById('v4CheckAuditBtn').addEventListener('click', () => {
      if (!global.VbtmSecurity) return;
      document.getElementById('v4SecurityOutput').textContent = JSON.stringify(global.VbtmSecurity.getAuditLog().slice(0, 10), null, 2);
    });

    // Wire Storage: Controlled Migration & SHA-256 SQLite Backup/Restore
    const storOut = document.getElementById('v4StorageOutput');
    function collectLegacyLocalStoragePayload() {
      const readJson = (k) => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch { return []; } };
      return {
        docs: readJson('vbtm4_admin_docs'),
        tasks: readJson('vbtm4_admin_tasks'),
        schedule: readJson('vbtm4_admin_schedule'),
        dossiers: readJson('vbtm4_admin_dossiers')
      };
    }
    document.getElementById('v4MigScanBtn').addEventListener('click', () => {
      const p = collectLegacyLocalStoragePayload();
      storOut.textContent = '📦 KIỂM KÊ DỮ LIỆU TRÌNH DUYỆT (localStorage):\n' +
        `- Công văn: ${p.docs.length}\n- Nhiệm vụ: ${p.tasks.length}\n- Lịch công tác: ${p.schedule.length}\n- Hồ sơ: ${p.dossiers.length}`;
    });
    document.getElementById('v4MigRunBtn').addEventListener('click', async () => {
      if (!runtime.isLocal || !ensureCanWriteLocal()) {
        storOut.textContent = 'Di chuyển sang SQLite chỉ thực hiện trên môi trường Web Local đang kết nối Backend.';
        return;
      }
      const p = collectLegacyLocalStoragePayload();
      const total = p.docs.length + p.tasks.length + p.schedule.length + p.dossiers.length;
      if (!confirm(`Chuẩn bị sao lưu ${total} bản ghi từ trình duyệt và di chuyển vào SQLite cục bộ (dữ liệu cũ trên trình duyệt vẫn được giữ nguyên làm dự phòng). Tiếp tục?`)) return;
      downloadBlobText('vbtm-pre-migration-localstorage-backup.json', JSON.stringify(p, null, 2), 'application/json');
      try {
        const res = await apiJson('/api/v4/admin/migrate', { method: 'POST', body: JSON.stringify(p) });
        storOut.textContent = '✅ DI CHUYỂN THÀNH CÔNG (ATOMIC TRANSACTION):\n' + JSON.stringify(res, null, 2);
      } catch (e) {
        storOut.textContent = '❌ Di chuyển thất bại (đã tự động rollback SQLite): ' + e.message;
      }
    });
    document.getElementById('v4ExportBackupBtn').addEventListener('click', async () => {
      if (runtime.isLocal && runtime.backendOnline) {
        const bk = await apiJson('/api/v4/backup/export');
        const txt = JSON.stringify(bk, null, 2);
        downloadBlobText('vbtm-sqlite-backup-sha256.json', txt, 'application/json');
        storOut.textContent = '✅ Đã xuất sao lưu SQLite có chữ ký SHA-256: ' + bk.sha256;
      } else if (global.VbtmSecurity) {
        const json = await global.VbtmSecurity.exportBackupJson();
        downloadBlobText('vbtm-browser-backup.json', json, 'application/json');
        storOut.textContent = '✅ Đã xuất sao lưu trình duyệt:\n' + json.slice(0, 600);
      }
    });
    const restoreFile = document.getElementById('v4RestoreBackupFile');
    if (restoreFile) {
      restoreFile.addEventListener('change', async () => {
        if (!restoreFile.files || !restoreFile.files[0]) return;
        if (!runtime.isLocal || !ensureCanWriteLocal()) return;
        const txt = await restoreFile.files[0].text();
        try {
          const obj = JSON.parse(txt);
          if (!confirm('Xác nhận khôi phục bản sao lưu SQLite (sẽ kiểm tra chữ ký SHA-256 trước khi ghi)?')) return;
          const res = await apiJson('/api/v4/backup/restore', { method: 'POST', body: JSON.stringify(obj) });
          storOut.textContent = '✅ Khôi phục SQLite thành công:\n' + JSON.stringify(res, null, 2);
        } catch (e) {
          storOut.textContent = '❌ Lỗi khôi phục (tệp hỏng hoặc sai SHA-256): ' + e.message;
        }
      });
    }

    // Initial render: default to Doc -> Editor (full existing workspace immediately usable!)
    renderSubNav('doc', 'editor');
    refreshSecurityBadgeOnly();
    checkBackend();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountWorkspace);
    else mountWorkspace();
  }

  global.VbtmV4Workspace = {
    mountWorkspace,
    navigate,
    checkBackend,
    getRuntimeState: () => Object.assign({}, runtime)
  };
})(typeof window !== 'undefined' ? window : globalThis);

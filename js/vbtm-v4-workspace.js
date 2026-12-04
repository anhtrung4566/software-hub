/**
 * VBTM.V4Workspace v4.0.2 — Giao diện tương tác thực cho hệ sinh thái VBTM Pro 4.0
 * Đấu nối trực tiếp: VbtmSecurity, VbtmRuleEngine (18 quy tắc), VbtmDocumentPro, VbtmReportEngine, VbtmAdminSuite.
 */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function mountWorkspace() {
    if (typeof document === 'undefined') return;
    let host = document.getElementById('vbtmV4WorkspaceRoot');
    if (!host) {
      host = document.createElement('section');
      host.id = 'vbtmV4WorkspaceRoot';
      host.style.cssText = 'position:relative;z-index:10;width:100%;max-width:1200px;margin:28px auto;padding:20px;border-radius:16px;background:rgba(15,23,42,0.96);border:1.5px solid rgba(56,189,248,0.65);color:#f8fafc;font-family:system-ui,-apple-system,sans-serif;box-shadow:0 18px 42px rgba(0,0,0,0.45);';
      const mainEl = document.querySelector('main');
      const footer = document.querySelector('footer');
      if (mainEl) mainEl.appendChild(host);
      else if (footer && footer.parentNode) footer.parentNode.insertBefore(host, footer);
      else document.body.appendChild(host);
    }

    host.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px;">
        <div>
          <span style="display:inline-block;padding:3px 10px;border-radius:999px;background:#0ea5e9;color:#082f49;font-weight:700;font-size:12px;">VBTM PRO 4.0.0-RC.6 WORKSPACE</span>
          <h2 style="margin:6px 0 2px;font-size:1.3rem;color:#f8fafc;">Hệ Sinh Thái Văn Phòng Thông Minh (100% Chạy Thực Cục Bộ)</h2>
          <div style="font-size:0.85rem;color:#94a3b8;">Mọi công cụ bên dưới vận hành trực tiếp trên trình duyệt không cần Cloud; tương thích Offline Lockdown.</div>
        </div>
        <div id="v4StatusBadge" style="font-size:0.82rem;padding:6px 12px;border-radius:10px;background:#1e293b;border:1px solid #334155;"></div>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px;" role="tablist">
        <button type="button" class="v4-tab-btn" data-tab="security" style="padding:8px 14px;border-radius:10px;border:1px solid #38bdf8;background:#0284c7;color:#fff;font-weight:600;cursor:pointer;">🔒 1. Bảo mật &amp; Offline</button>
        <button type="button" class="v4-tab-btn" data-tab="rules" style="padding:8px 14px;border-radius:10px;border:1px solid #475569;background:#1e293b;color:#e2e8f0;font-weight:600;cursor:pointer;">⚖️ 2. Kiểm tra Thể thức (18 quy tắc)</button>
        <button type="button" class="v4-tab-btn" data-tab="docpro" style="padding:8px 14px;border-radius:10px;border:1px solid #475569;background:#1e293b;color:#e2e8f0;font-weight:600;cursor:pointer;">📄 3. Document Pro</button>
        <button type="button" class="v4-tab-btn" data-tab="report" style="padding:8px 14px;border-radius:10px;border:1px solid #475569;background:#1e293b;color:#e2e8f0;font-weight:600;cursor:pointer;">📊 4. Tổng hợp Báo cáo</button>
        <button type="button" class="v4-tab-btn" data-tab="admin" style="padding:8px 14px;border-radius:10px;border:1px solid #475569;background:#1e293b;color:#e2e8f0;font-weight:600;cursor:pointer;">🗂️ 5. Quản trị Hành chính</button>
      </div>

      <div id="v4PanelSecurity" class="v4-panel">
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
            <label style="display:block;font-weight:600;margin-bottom:6px;">Phân loại Mức độ Mật Tài liệu Đang Soạn</label>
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
            <div style="font-weight:600;margin-bottom:8px;">Sao lưu &amp; Khôi phục (SHA-256 Verified)</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" id="v4ExportBackupBtn" style="padding:7px 12px;border-radius:8px;background:#10b981;color:#052e16;font-weight:700;border:none;cursor:pointer;">⬇ Xuất Backup JSON</button>
              <button type="button" id="v4CheckAuditBtn" style="padding:7px 12px;border-radius:8px;background:#334155;color:#fff;border:1px solid #475569;cursor:pointer;">📜 Xem Nhật ký An toàn</button>
            </div>
            <pre id="v4SecurityOutput" style="margin-top:8px;max-height:110px;overflow:auto;font-size:11px;background:#020617;padding:8px;border-radius:8px;color:#a5f3fc;white-space:pre-wrap;"></pre>
          </div>
        </div>
      </div>

      <div id="v4PanelRules" class="v4-panel" style="display:none;">
        <div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:10px;align-items:center;">
          <select id="v4RuleMode" style="padding:8px;border-radius:8px;background:#1e293b;color:#fff;border:1px solid #475569;">
            <option value="auto">Tự động nhận diện (05-HD/VPTW hoặc NĐ 30/2020)</option>
            <option value="HD05_VPTW">Ép chuẩn Văn bản Đảng (05-HD/VPTW &amp; 399-QĐ/TW)</option>
            <option value="ND30_2020">Ép chuẩn Hành chính (NĐ 30/2020/NĐ-CP)</option>
          </select>
          <button type="button" id="v4RunRuleBtn" style="padding:8px 16px;border-radius:8px;background:#2563eb;color:#fff;font-weight:700;border:none;cursor:pointer;">⚖️ Kiểm tra Thể thức Ngay</button>
          <button type="button" id="v4LoadRuleSampleBtn" style="padding:8px 12px;border-radius:8px;background:#334155;color:#fff;border:1px solid #475569;cursor:pointer;">Nạp mẫu có lỗi để thử</button>
        </div>
        <textarea id="v4RuleInput" rows="5" placeholder="Dán văn bản cần kiểm tra thể thức 05-HD/VPTW hoặc NĐ 30/2020..." style="width:100%;padding:10px;border-radius:10px;background:#0f172a;color:#fff;border:1px solid #475569;font-family:'Times New Roman',serif;font-size:14px;"></textarea>
        <div id="v4RuleOutput" style="margin-top:10px;padding:12px;border-radius:10px;background:#020617;border:1px solid #334155;font-size:0.88rem;"></div>
      </div>

      <div id="v4PanelDocpro" class="v4-panel" style="display:none;">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div>
            <label style="font-size:0.84rem;color:#94a3b8;">Văn bản A (Bản gốc / Bản TCVN3-VNI cần chuyển mã)</label>
            <textarea id="v4DocA" rows="5" style="width:100%;padding:8px;border-radius:8px;background:#0f172a;color:#fff;border:1px solid #475569;font-size:13px;" placeholder="Điều 1. Kinh phí 100 triệu đồng ngày 01/03/2026."></textarea>
          </div>
          <div>
            <label style="font-size:0.84rem;color:#94a3b8;">Văn bản B (Bản sửa đổi để so sánh Diff)</label>
            <textarea id="v4DocB" rows="5" style="width:100%;padding:8px;border-radius:8px;background:#0f172a;color:#fff;border:1px solid #475569;font-size:13px;" placeholder="Điều 1. Kinh phí 150 triệu đồng ngày 05/03/2026."></textarea>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;">
          <button type="button" id="v4DiffBtn" style="padding:7px 14px;border-radius:8px;background:#0284c7;color:#fff;font-weight:700;border:none;cursor:pointer;">🔍 So sánh A vs B</button>
          <button type="button" id="v4ConsistBtn" style="padding:7px 14px;border-radius:8px;background:#7c3aed;color:#fff;font-weight:700;border:none;cursor:pointer;">🧭 Rà soát Nhất quán (Văn bản A)</button>
          <button type="button" id="v4ConvertEncBtn" style="padding:7px 14px;border-radius:8px;background:#059669;color:#fff;font-weight:700;border:none;cursor:pointer;">🔤 Chuyển mã TCVN3/VNI → Unicode</button>
        </div>
        <pre id="v4DocproOutput" style="margin-top:10px;max-height:200px;overflow:auto;padding:10px;border-radius:10px;background:#020617;color:#e2e8f0;font-size:12px;white-space:pre-wrap;"></pre>
      </div>

      <div id="v4PanelReport" class="v4-panel" style="display:none;">
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:8px;">
          <label style="font-size:0.84rem;color:#cbd5e1;">Nhập tệp CSV đơn vị (hỗ trợ chọn nhiều tệp):</label>
          <input type="file" id="v4ReportCsvFiles" accept=".csv,.txt" multiple style="font-size:0.82rem;color:#e2e8f0;">
          <button type="button" id="v4ExportReportCsvBtn" style="padding:6px 12px;border-radius:8px;background:#10b981;color:#052e16;font-weight:700;border:none;cursor:pointer;">⬇ Xuất Báo cáo CSV</button>
        </div>
        <div style="font-size:0.84rem;color:#94a3b8;margin-bottom:6px;">Hoặc chỉnh trực tiếp dữ liệu JSON nhiều đơn vị (có so sánh kỳ trước, không gán thiếu=0):</div>
        <textarea id="v4ReportInput" rows="5" style="width:100%;padding:8px;border-radius:8px;background:#0f172a;color:#a5f3fc;border:1px solid #475569;font-family:monospace;font-size:12px;">[
  {"sourceFile":"BaoCao_KhuPho1.csv","unitName":"Khu phố 1","rows":[{"indicator":"Hồ sơ trực tuyến","planned":100,"actual":95,"prevActual":80,"unit":"hồ sơ"},{"indicator":"Thu ngân sách","planned":200,"actual":210,"prevActual":190,"unit":"triệu đồng"}]},
  {"sourceFile":"BaoCao_KhuPho2.csv","unitName":"Khu phố 2","rows":[{"indicator":"Hồ sơ trực tuyến","planned":100,"actual":30,"prevActual":70,"unit":"hồ sơ"},{"indicator":"Thu ngân sách","planned":150,"actual":"","prevActual":140,"unit":"triệu đồng"}]}
]</textarea>
        <button type="button" id="v4RunReportBtn" style="margin-top:8px;padding:8px 16px;border-radius:8px;background:#0ea5e9;color:#082f49;font-weight:700;border:none;cursor:pointer;">📊 Tổng hợp &amp; Kiểm toán Số liệu</button>
        <pre id="v4ReportOutput" style="margin-top:10px;max-height:220px;overflow:auto;padding:10px;border-radius:10px;background:#020617;color:#bbf7d0;font-size:12px;white-space:pre-wrap;"></pre>
      </div>

      <div id="v4PanelAdmin" class="v4-panel" style="display:none;">
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px;">
          <input id="v4AdmSearch" placeholder="🔍 Tìm công văn theo số hiệu / trích yếu..." style="flex:1;min-width:220px;padding:7px;border-radius:8px;background:#1e293b;color:#fff;border:1px solid #475569;">
          <select id="v4AdmDirFilter" style="padding:7px;border-radius:8px;background:#1e293b;color:#fff;border:1px solid #475569;">
            <option value="ALL">Tất cả (Đến &amp; Đi)</option>
            <option value="IN">Công văn đến</option>
            <option value="OUT">Công văn đi</option>
          </select>
          <button type="button" id="v4AdmExportJsonBtn" style="padding:7px 12px;border-radius:8px;background:#0ea5e9;color:#082f49;font-weight:700;border:none;cursor:pointer;">⬇ Xuất Backup Admin JSON</button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;">
          <div style="background:#0f172a;padding:12px;border-radius:12px;border:1px solid #334155;">
            <div style="font-weight:700;margin-bottom:6px;">📥 Sổ Công văn Đến / Đi (CRUD)</div>
            <select id="v4AdmDocDir" style="width:100%;margin-bottom:6px;padding:6px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
              <option value="IN">Công văn đến</option>
              <option value="OUT">Công văn đi</option>
            </select>
            <input id="v4AdmDocNum" placeholder="Số hiệu (VD: 125/UBND-VP)" style="width:100%;margin-bottom:6px;padding:6px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
            <input id="v4AdmDocTitle" placeholder="Trích yếu nội dung" style="width:100%;margin-bottom:6px;padding:6px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
            <button type="button" id="v4AdmAddDocBtn" style="padding:6px 12px;border-radius:6px;background:#2563eb;color:#fff;border:none;cursor:pointer;">+ Ghi sổ Công văn</button>
          </div>
          <div style="background:#0f172a;padding:12px;border-radius:12px;border:1px solid #334155;">
            <div style="font-weight:700;margin-bottom:6px;">✅ Theo dõi Nhiệm vụ &amp; Quá hạn</div>
            <input id="v4AdmTaskTitle" placeholder="Tên nhiệm vụ" style="width:100%;margin-bottom:6px;padding:6px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
            <input id="v4AdmTaskDue" type="date" value="2026-12-01" style="width:100%;margin-bottom:6px;padding:6px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
            <button type="button" id="v4AdmAddTaskBtn" style="padding:6px 12px;border-radius:6px;background:#059669;color:#fff;border:none;cursor:pointer;">+ Giao nhiệm vụ</button>
          </div>
          <div style="background:#0f172a;padding:12px;border-radius:12px;border:1px solid #334155;">
            <div style="font-weight:700;margin-bottom:6px;">📅 Lịch công tác Tuần (.ICS)</div>
            <input id="v4AdmEvtTitle" placeholder="Nội dung họp / công tác" style="width:100%;margin-bottom:6px;padding:6px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;">
            <div style="display:flex;gap:6px;">
              <button type="button" id="v4AdmAddEvtBtn" style="padding:6px 12px;border-radius:6px;background:#7c3aed;color:#fff;border:none;cursor:pointer;">+ Thêm lịch</button>
              <button type="button" id="v4AdmIcsBtn" style="padding:6px 12px;border-radius:6px;background:#334155;color:#fff;border:1px solid #475569;cursor:pointer;">⬇ Xuất .ICS</button>
            </div>
          </div>
        </div>
        <div id="v4AdminList" style="margin-top:10px;display:flex;flex-direction:column;gap:6px;"></div>
        <pre id="v4AdminSummary" style="margin-top:8px;max-height:160px;overflow:auto;padding:10px;border-radius:10px;background:#020617;color:#fde68a;font-size:12px;white-space:pre-wrap;"></pre>
      </div>
    `;

    // Tab switching
    const panels = {
      security: host.querySelector('#v4PanelSecurity'),
      rules: host.querySelector('#v4PanelRules'),
      docpro: host.querySelector('#v4PanelDocpro'),
      report: host.querySelector('#v4PanelReport'),
      admin: host.querySelector('#v4PanelAdmin')
    };
    host.querySelectorAll('.v4-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-tab');
        Object.keys(panels).forEach(k => { panels[k].style.display = k === key ? 'block' : 'none'; });
        host.querySelectorAll('.v4-tab-btn').forEach(b => {
          const active = b === btn;
          b.style.background = active ? '#0284c7' : '#1e293b';
          b.style.borderColor = active ? '#38bdf8' : '#475569';
          b.style.color = active ? '#fff' : '#e2e8f0';
        });
      });
    });

    // Wire Security Controls
    const secModeEl = host.querySelector('#v4SecMode');
    const lockEl = host.querySelector('#v4OfflineLockdown');
    const clsEl = host.querySelector('#v4DocClass');
    const gateEl = host.querySelector('#v4CloudGateResult');
    const badgeEl = host.querySelector('#v4StatusBadge');
    const secOut = host.querySelector('#v4SecurityOutput');

    function refreshSecurityUi() {
      if (!global.VbtmSecurity) return;
      const mode = global.VbtmSecurity.getMode();
      const locked = global.VbtmSecurity.isOfflineLockdown();
      const cls = global.VbtmSecurity.getClassification();
      secModeEl.value = mode;
      lockEl.checked = locked;
      clsEl.value = cls;
      const gate = global.VbtmSecurity.canCallCloud('Gemini/OCR Cloud');
      gateEl.textContent = gate.allowed ? '✅ Được phép gọi Cloud (nếu người dùng chủ động yêu cầu).' : ('🛡️ ĐÃ CHẶN CLOUD: ' + gate.reason);
      gateEl.style.color = gate.allowed ? '#86efac' : '#fca5a5';
      badgeEl.textContent = `Mode: ${mode} | Lockdown: ${locked ? 'BẬT' : 'TẮT'} | Mức mật: ${cls}`;
    }
    secModeEl.addEventListener('change', () => { global.VbtmSecurity && global.VbtmSecurity.setMode(secModeEl.value); refreshSecurityUi(); });
    lockEl.addEventListener('change', () => { global.VbtmSecurity && global.VbtmSecurity.setOfflineLockdown(lockEl.checked); refreshSecurityUi(); });
    clsEl.addEventListener('change', () => { global.VbtmSecurity && global.VbtmSecurity.setClassification(clsEl.value); refreshSecurityUi(); });
    host.querySelector('#v4ExportBackupBtn').addEventListener('click', async () => {
      if (!global.VbtmSecurity) return;
      const json = await global.VbtmSecurity.exportBackupJson();
      secOut.textContent = json.slice(0, 1200);
    });
    host.querySelector('#v4CheckAuditBtn').addEventListener('click', () => {
      if (!global.VbtmSecurity) return;
      secOut.textContent = JSON.stringify(global.VbtmSecurity.getAuditLog().slice(0, 10), null, 2);
    });
    refreshSecurityUi();

    // Wire Legal Rule Engine
    const ruleIn = host.querySelector('#v4RuleInput');
    const ruleOut = host.querySelector('#v4RuleOutput');
    const ruleMode = host.querySelector('#v4RuleMode');
    host.querySelector('#v4LoadRuleSampleBtn').addEventListener('click', () => {
      ruleIn.value = 'ĐẢNG ỦY PHƯỜNG TÂN SƠN NHẤT\nSố: 15-BC/ĐU\nTân Sơn Nhất, ngày 5 tháng 2 năm 2026\nBÁO CÁO\nTM. ĐẢNG ỦY\nNơi nhận:\n- Lưu: VT.';
    });
    host.querySelector('#v4RunRuleBtn').addEventListener('click', () => {
      if (!global.VbtmRuleEngine) return;
      const res = global.VbtmRuleEngine.evaluateDocument(ruleIn.value, { mode: ruleMode.value });
      ruleOut.innerHTML = `<div style="margin-bottom:6px;"><strong>Chuẩn:</strong> ${esc(res.standardName)} | <strong>Điểm tuân thủ:</strong> <span style="color:${res.score >= 85 ? '#4ade80' : '#facc15'};font-weight:700;">${res.score}/100</span> | Lỗi: ${res.counts.ERROR}, Cảnh báo: ${res.counts.WARNING}, Rà soát: ${res.counts.REVIEW_REQUIRED}</div>` +
        (res.findings.length === 0 ? '<div style="color:#4ade80;">✓ Không phát hiện sai phạm thể thức.</div>' :
          res.findings.map(f => `<div style="padding:6px;margin-top:4px;border-left:3px solid ${f.severity === 'ERROR' ? '#ef4444' : '#f59e0b'};background:#0f172a;"><strong>[${esc(f.ruleId)} · ${esc(f.severity)}]</strong> ${esc(f.component)}: <code>${esc(f.currentVal)}</code> → <strong style="color:#86efac;">${esc(f.suggestedVal)}</strong> <span style="color:#94a3b8;">(${esc(f.legalBasis)})</span></div>`).join(''));
    });

    // Wire Document Pro
    const docA = host.querySelector('#v4DocA');
    const docB = host.querySelector('#v4DocB');
    const docOut = host.querySelector('#v4DocproOutput');
    host.querySelector('#v4DiffBtn').addEventListener('click', () => {
      if (!global.VbtmDocumentPro) return;
      const r = global.VbtmDocumentPro.compareDocuments(docA.value, docB.value);
      docOut.textContent = JSON.stringify({ algorithm: r.algorithm, summary: r.summary, numberChanges: r.numberChanges, dateChanges: r.dateChanges, legalChanges: r.legalChanges }, null, 2);
    });
    host.querySelector('#v4ConsistBtn').addEventListener('click', () => {
      if (!global.VbtmDocumentPro) return;
      docOut.textContent = JSON.stringify(global.VbtmDocumentPro.checkDocumentConsistency(docA.value), null, 2);
    });
    host.querySelector('#v4ConvertEncBtn').addEventListener('click', () => {
      if (!global.VbtmDocumentPro) return;
      const r = global.VbtmDocumentPro.convertVietnameseEncoding(docA.value, 'AUTO');
      docOut.textContent = JSON.stringify(r, null, 2);
    });

    // Wire Report Engine (CSV file import + JSON + CSV Export)
    const repIn = host.querySelector('#v4ReportInput');
    const repOut = host.querySelector('#v4ReportOutput');
    let lastReportResult = null;
    const csvFileInput = host.querySelector('#v4ReportCsvFiles');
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
    host.querySelector('#v4RunReportBtn').addEventListener('click', () => {
      if (!global.VbtmReportEngine) return;
      try {
        const data = JSON.parse(repIn.value);
        lastReportResult = global.VbtmReportEngine.aggregateReports(data, { period: 'Kỳ hiện tại' });
        repOut.textContent = lastReportResult.narrativeText + '\n\n--- CHI TIẾT BẤT THƯỜNG / THIẾU / TRÙNG ---\n' + JSON.stringify(lastReportResult.anomalies, null, 2);
      } catch (e) {
        repOut.textContent = 'Lỗi JSON đầu vào: ' + e.message;
      }
    });
    const expCsvBtn = host.querySelector('#v4ExportReportCsvBtn');
    if (expCsvBtn) {
      expCsvBtn.addEventListener('click', () => {
        if (!global.VbtmReportEngine || !lastReportResult) {
          repOut.textContent = 'Hãy bấm "Tổng hợp & Kiểm toán Số liệu" trước khi xuất CSV.';
          return;
        }
        repOut.textContent = global.VbtmReportEngine.exportReportCsv(lastReportResult);
      });
    }

    // Wire Admin Suite (Full CRUD + Search/Filter + Delete confirmation + Storage Quota)
    const admOut = host.querySelector('#v4AdminSummary');
    const admList = host.querySelector('#v4AdminList');
    const admSearch = host.querySelector('#v4AdmSearch');
    const admDirFilter = host.querySelector('#v4AdmDirFilter');
    function refreshAdminUi() {
      if (!global.VbtmAdminSuite) return;
      const docs = global.VbtmAdminSuite.queryRegistryDocs({
        keyword: admSearch ? admSearch.value : '',
        direction: admDirFilter ? admDirFilter.value : 'ALL'
      });
      const tasks = global.VbtmAdminSuite.listTasks();
      const overdue = global.VbtmAdminSuite.getOverdueTasks();
      const sched = global.VbtmAdminSuite.listSchedule();
      const quota = global.VbtmAdminSuite.getStorageUsageBytes();
      if (admList) {
        admList.innerHTML = docs.slice(0, 6).map(d =>
          `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 10px;border-radius:8px;background:#0f172a;border:1px solid #334155;font-size:12px;">
            <span><strong>[${esc(d.direction)}]</strong> ${esc(d.docNumber || '(Chưa số)')} — ${esc(d.title)} <em style="color:#94a3b8;">(${esc(d.status)})</em>${d.duplicateWarning ? ' <span style="color:#f87171;">[TRÙNG SỐ]</span>' : ''}</span>
            <span style="display:flex;gap:6px;">
              <button type="button" data-done-doc="${esc(d.id)}" style="padding:3px 8px;border-radius:6px;background:#059669;color:#fff;border:none;cursor:pointer;">✓ Xong</button>
              <button type="button" data-del-doc="${esc(d.id)}" style="padding:3px 8px;border-radius:6px;background:#b91c1c;color:#fff;border:none;cursor:pointer;">✕ Xóa</button>
            </span>
          </div>`
        ).join('');
        admList.querySelectorAll('[data-done-doc]').forEach(b => {
          b.addEventListener('click', () => { global.VbtmAdminSuite.updateRegistryDoc(b.getAttribute('data-done-doc'), { status: 'Hoàn thành' }); refreshAdminUi(); });
        });
        admList.querySelectorAll('[data-del-doc]').forEach(b => {
          b.addEventListener('click', () => {
            if (typeof global.confirm !== 'function' || global.confirm('Xác nhận xóa công văn này khỏi sổ cục bộ?')) {
              global.VbtmAdminSuite.deleteRegistryDoc(b.getAttribute('data-del-doc'));
              refreshAdminUi();
            }
          });
        });
      }
      admOut.textContent = `Sổ Công văn (khớp lọc): ${docs.length} | Nhiệm vụ: ${tasks.length} (Quá hạn: ${overdue.length}) | Lịch tuần: ${sched.length} | Lưu trữ localStorage: ${(quota.bytes / 1024).toFixed(1)} KB / 5120 KB`;
    }
    if (admSearch) admSearch.addEventListener('input', refreshAdminUi);
    if (admDirFilter) admDirFilter.addEventListener('change', refreshAdminUi);
    host.querySelector('#v4AdmAddDocBtn').addEventListener('click', () => {
      if (!global.VbtmAdminSuite) return;
      const dirEl = host.querySelector('#v4AdmDocDir');
      global.VbtmAdminSuite.addRegistryDoc({
        direction: dirEl ? dirEl.value : 'IN',
        docNumber: host.querySelector('#v4AdmDocNum').value,
        title: host.querySelector('#v4AdmDocTitle').value
      });
      refreshAdminUi();
    });
    host.querySelector('#v4AdmExportJsonBtn').addEventListener('click', () => {
      if (!global.VbtmAdminSuite) return;
      admOut.textContent = global.VbtmAdminSuite.exportAllAdminJson().slice(0, 1500);
    });
    host.querySelector('#v4AdmAddTaskBtn').addEventListener('click', () => {
      if (!global.VbtmAdminSuite) return;
      global.VbtmAdminSuite.addTask({ title: host.querySelector('#v4AdmTaskTitle').value, dueDate: host.querySelector('#v4AdmTaskDue').value });
      refreshAdminUi();
    });
    host.querySelector('#v4AdmAddEvtBtn').addEventListener('click', () => {
      if (!global.VbtmAdminSuite) return;
      global.VbtmAdminSuite.addScheduleEvent({ title: host.querySelector('#v4AdmEvtTitle').value });
      refreshAdminUi();
    });
    host.querySelector('#v4AdmIcsBtn').addEventListener('click', () => {
      if (!global.VbtmAdminSuite) return;
      admOut.textContent = global.VbtmAdminSuite.exportScheduleIcs();
    });
    refreshAdminUi();
    if (global.location && global.location.hash === '#vbtmV4WorkspaceRoot' && host.scrollIntoView) {
      host.scrollIntoView({ behavior: 'instant', block: 'start' });
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountWorkspace);
    else mountWorkspace();
  }

  global.VbtmV4Workspace = { mountWorkspace };
})(typeof window !== 'undefined' ? window : globalThis);

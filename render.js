/* PRD Forge — render output (styles injected + DOM builders) */
const OUT_STYLES = `
.prd-section{background:var(--surface);border:1px solid var(--line);border-radius:14px;margin-bottom:24px;overflow:hidden}
.prd-section .panel-head h2{font-family:'JetBrains Mono',monospace}
.prd-body{padding:22px 24px}
.prd-body h3{font-size:16px;margin:18px 0 8px}
.prd-body h3:first-child{margin-top:0}
.prd-body p, .prd-body li{font-size:14.5px;color:#33321f}
.prd-body ul{padding-left:20px;margin:6px 0}
.prd-body li{margin-bottom:5px}
.meta-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px}
.meta-item{background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:12px 14px}
.meta-item .k{font-family:'JetBrains Mono',monospace;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:var(--muted)}
.meta-item .v{font-size:14px;font-weight:500;margin-top:3px}
table.stories{width:100%;border-collapse:collapse;font-size:13.5px}
table.stories th{font-family:'JetBrains Mono',monospace;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:var(--muted);text-align:left;padding:8px 10px;border-bottom:1px solid var(--line)}
table.stories td{padding:9px 10px;border-bottom:1px solid var(--line);vertical-align:top}
.badge{display:inline-block;font-family:'JetBrains Mono',monospace;font-size:11px;padding:2px 9px;border-radius:99px;background:var(--accent-soft);color:var(--accent)}
.badge.mst{background:#fdeee2;color:var(--amber)}
/* flow diagram */
.flow{display:flex;flex-direction:column;align-items:center;gap:0;padding:8px 0}
.fnode{background:var(--bg);border:1.5px solid var(--ink);border-radius:10px;padding:12px 18px;min-width:280px;max-width:520px;text-align:left}
.fnode .fl{font-family:'JetBrains Mono',monospace;font-size:10.5px;text-transform:uppercase;letter-spacing:1.5px;color:var(--accent);margin-bottom:4px}
.fnode .ft{font-weight:500;font-size:14px}
.fnode ul{list-style:none;margin:6px 0 0;padding:0}
.fnode ul li{font-size:12.5px;color:var(--muted);padding-left:14px;position:relative}
.fnode ul li::before{content:'·';position:absolute;left:2px;color:var(--accent);font-weight:700}
.farrow{height:34px;width:1.5px;background:var(--ink);position:relative}
.farrow::after{content:'';position:absolute;bottom:-1px;left:-4.25px;border:5px solid transparent;border-top-color:var(--ink)}
.arch-row{display:flex;gap:14px;flex-wrap:wrap;margin-top:8px}
.arch-box{flex:1;min-width:180px;background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:14px}
.arch-box b{display:block;font-size:13.5px;margin-bottom:6px}
.arch-box span{font-size:12.5px;color:var(--muted)}
/* modal popup prompt */
.modal-backdrop{position:fixed;inset:0;background:rgba(22,21,15,.65);display:none;align-items:center;justify-content:center;z-index:999;padding:20px}
.modal-card{background:var(--surface);border:1px solid var(--line);border-radius:14px;max-width:650px;width:100%;box-shadow:0 20px 40px rgba(0,0,0,.2);overflow:hidden}
.modal-head{display:flex;justify-content:space-between;align-items:center;padding:16px 20px;border-bottom:1px solid var(--line)}
.modal-body{padding:20px}
.modal-foot{display:flex;align-items:center;gap:14px;padding:14px 20px;background:var(--bg);border-top:1px solid var(--line)}
`;

function injectStyles(){
  if(!document.getElementById('outStyles')){
    const s=document.createElement('style'); s.id='outStyles'; s.textContent=OUT_STYLES;
    document.head.appendChild(s);
  }
}

function section(num, title, bodyHtml){
  return `<div class="prd-section">
    <div class="panel-head"><h2>${num} — ${title}</h2></div>
    <div class="prd-body">${bodyHtml}</div>
  </div>`;
}

async function generate(){
  const tasks = getTasks();
  const out = document.getElementById('output');
  const btn = document.getElementById('btnGen');
  const isAi = document.getElementById('useAiCheck').checked;

  if(tasks.length===0){ alert('Masukkan minimal satu task dulu ya.'); return; }
  injectStyles();

  if(isAi){
    btn.textContent = '⏳ Mengolah dengan AI...';
    btn.disabled = true;
    
    const endpoint = document.getElementById('aiEndpoint').value;
    const model = document.getElementById('aiModel').value;
    const apiKey = document.getElementById('aiKey').value;
    
    const prompt = `Berikut adalah daftar task/fitur software:\n${tasks.map(t=>"- "+t).join("\n")}\n\nBuatlah dokumen PRD lengkap dalam format JSON dengan skema persis seperti ini:
{
  "projectName": "Nama Proyek",
  "problemStatement": "Penjelasan masalah yang diselesaikan...",
  "goals": ["Goal 1", "Goal 2"],
  "nonGoals": ["Non goal 1", "Non goal 2"],
  "userStories": [
    {"role": "user/admin/system", "story": "Sebagai...", "priority": "Must / Nice"}
  ],
  "flowSteps": [
    {"layerName": "Layer 1 · Auth / Core / dll", "summary": "Deskripsi singkat alur", "details": ["Langkah A", "Langkah B"]}
  ],
  "architecture": [
    {"component": "Nama Komponen", "desc": "Penjelasan fungsi"}
  ],
  "milestones": [
    {"phase": "Sprint 1-2", "focus": "Penjelasan fokus"}
  ],
  "metrics": ["Metrik 1", "Metrik 2"]
}`;

    try {
      const aiData = await call9Router(prompt, endpoint, model, apiKey);
      const today = new Date().toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'});
      
      let html = '';
      // 02 Overview
      html += section('02', 'Overview & Meta (AI Powered)', `
        <div class="meta-grid">
          <div class="meta-item"><div class="k">Nama Proyek</div><div class="v">${esc(aiData.projectName || 'Software Platform')}</div></div>
          <div class="meta-item"><div class="k">Tanggal</div><div class="v">${today}</div></div>
          <div class="meta-item"><div class="k">Jumlah Fitur</div><div class="v">${tasks.length} fitur</div></div>
          <div class="meta-item"><div class="k">AI Engine</div><div class="v">${esc(model)}</div></div>
        </div>
        <h3>Problem Statement</h3>
        <p>${esc(aiData.problemStatement || '')}</p>
        <h3>Goals</h3>
        <ul>${(aiData.goals || []).map(g=>`<li>${esc(g)}</li>`).join('')}</ul>
        <h3>Non-Goals (v1)</h3>
        <ul>${(aiData.nonGoals || []).map(ng=>`<li>${esc(ng)}</li>`).join('')}</ul>
      `);

      // 03 Stories
      html += section('03', 'User Stories', `
        <table class="stories">
          <tr><th>#</th><th>Sebagai</th><th>Saya ingin</th><th>Prioritas</th></tr>
          ${(aiData.userStories || []).map((s,i)=>`<tr>
            <td class="mono">US-${String(i+1).padStart(2,'0')}</td>
            <td><span class="badge${s.role==='admin'?' mst':''}">${esc(s.role)}</span></td>
            <td>${esc(s.story)}</td>
            <td><span class="badge ${s.priority.toLowerCase().includes('must')?'mst':''}">${esc(s.priority)}</span></td>
          </tr>`).join('')}
        </table>
      `);

      // 04 Flow
      html += section('04', 'Flow Sistem & Sequence', `
        <div class="flow">
          ${(aiData.flowSteps || []).map((f,i)=>`
            <div class="fnode">
              <div class="fl">${esc(f.layerName)}</div>
              <div class="ft">${esc(f.summary)}</div>
              <ul>${(f.details || []).map(d=>`<li>${esc(d)}</li>`).join('')}</ul>
            </div>
            ${i < (aiData.flowSteps.length - 1) ? '<div class="farrow"></div>' : ''}
          `).join('')}
        </div>
      `);

      // 05 Architecture
      html += section('05', 'Arsitektur Komponen', `
        <div class="arch-row">
          ${(aiData.architecture || []).map(a=>`
            <div class="arch-box">
              <b>${esc(a.component)}</b>
              <span>${esc(a.desc)}</span>
            </div>
          `).join('')}
        </div>
      `);

      // 06 Milestones & Metrics
      html += section('06', 'Milestones & Success Metrics', `
        <h3>Milestones</h3>
        <ul>
          ${(aiData.milestones || []).map(m=>`<li><b>${esc(m.phase)}:</b> ${esc(m.focus)}</li>`).join('')}
        </ul>
        <h3>Success Metrics</h3>
        <ul>
          ${(aiData.metrics || []).map(me=>`<li>${esc(me)}</li>`).join('')}
        </ul>
      `);

      out.innerHTML = html;
      out.style.display = 'block';
      out.scrollIntoView({behavior:'smooth'});
    } catch(err) {
      alert('Gagal mengambil data dari 9router AI: ' + err.message + '\n\nPastikan 9router aktif di port yang sesuai.');
    } finally {
      btn.textContent = 'Susun PRD →';
      btn.disabled = false;
    }
    return;
  }

  // --- Fallback Template Offline/Lokal ---
  const today = new Date().toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'});
  const stories = userStories(tasks);
  const flow = flowNodes(tasks);
  const layers = [...new Set(flow.map(f=>f.layer))];

  let html = '';

  // 02 Overview
  html += section('02','Overview & Meta', `
    <div class="meta-grid">
      <div class="meta-item"><div class="k">Nama Proyek</div><div class="v">${esc(tasks[0].split(/[ ,]/)[0])} Platform</div></div>
      <div class="meta-item"><div class="k">Tanggal</div><div class="v">${today}</div></div>
      <div class="meta-item"><div class="k">Jumlah Fitur</div><div class="v">${tasks.length} fitur</div></div>
      <div class="meta-item"><div class="k">Modul Terdeteksi</div><div class="v">${layers.length} modul</div></div>
    </div>
    <h3>Problem Statement</h3>
    <p>Produk ini dibangun untuk menyelesaikan ${tasks.length} kebutuhan utama pengguna, mencakup ${layers.map(l=>({auth:'autentikasi',core:'manajemen data & transaksi',data:'pelaporan',notify:'notifikasi',integration:'integrasi eksternal'}[l]||l)).join(', ')}.</p>
    <h3>Goals</h3>
    <ul>${tasks.slice(0,4).map(t=>`<li>${esc(t)}</li>`).join('')}</ul>
    <h3>Non-Goals (v1)</h3>
    <ul><li>Native mobile app (web-first dulu)</li><li>Multi-bahasa / i18n</li><li>Integrasi payment gateway otomatis (jika belum ada di task list)</li></ul>
  `);

  // 03 User Stories
  html += section('03','User Stories', `
    <table class="stories">
      <tr><th>#</th><th>Sebagai</th><th>Saya ingin</th><th>Prioritas</th></tr>
      ${stories.map((s,i)=>`<tr>
        <td class="mono">US-${String(s.id).padStart(2,'0')}</td>
        <td><span class="badge${s.role==='admin'?' mst':''}">${s.role}</span></td>
        <td>${esc(s.text)}</td>
        <td>${i<Math.ceil(stories.length/2)?'<span class="badge mst">Must</span>':'<span class="badge">Nice</span>'}</td>
      </tr>`).join('')}
    </table>
  `);

  // 04 Flow
  html += section('04','Flow Sistem', `
    <div class="flow">
      ${flow.map((f,i)=>{
        const label = {auth:'Layer 1 · Auth',core:'Layer 2 · Core',integration:'Layer 3 · Integration',data:'Layer 4 · Data',notify:'Layer 5 · Notify'}[f.layer];
        return `<div class="fnode"><div class="fl">${label}</div><div class="ft">${f.items.length} proses</div><ul>${f.items.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>${i<flow.length-1?'<div class="farrow"></div>':''}`;
      }).join('')}
    </div>
  `);

  // 05 Arsitektur
  html += section('05','Arsitektur Komponen', `
    <p>Komponen minimum yang dibutuhkan berdasarkan task list:</p>
    <div class="arch-row">
      <div class="arch-box"><b>Frontend App</b><span>SPA / server-rendered UI untuk seluruh fitur user-facing.</span></div>
      ${layers.includes('auth')?'<div class="arch-box"><b>Auth Service</b><span>Login, session, OAuth provider.</span></div>':''}
      <div class="arch-box"><b>Core API</b><span>Business logic & CRUD untuk modul inti.</span></div>
      ${layers.includes('data')?'<div class="arch-box"><b>Reporting Engine</b><span>Agregasi data, export PDF/Excel.</span></div>':''}
      ${layers.includes('notify')?'<div class="arch-box"><b>Notification Worker</b><span>Queue email/WA/telegram async.</span></div>':''}
      <div class="arch-box"><b>Database</b><span>Relational store (PostgreSQL/MySQL).</span></div>
    </div>
  `);

  // 06 Metrics & Milestone
  html += section('06','Success Metrics & Milestones', `
    <h3>Milestones</h3>
    <ul>
      <li><b>Sprint 1–2:</b> Setup project, database schema, ${layers.includes('auth')?'autentikasi':'fondasi core'}.</li>
      <li><b>Sprint 3–4:</b> Fitur core (${esc(tasks.filter(t=>classify(t).layer==='core').slice(0,2).map(esc).join('; ')||tasks[0])}).</li>
      <li><b>Sprint 5:</b> ${layers.includes('data')?'Pelaporan & export.':'Penyempurnaan UX.'}</li>
      <li><b>Sprint 6:</b> ${layers.includes('notify')?'Notifikasi & integrasi.':'Testing & hardening.'}</li>
    </ul>
    <h3>Success Metrics</h3>
    <ul>
      <li>Seluruh fitur must-have lulus UAT tanpa bug kritis.</li>
      <li>Waktu respons API p95 &lt; 500ms.</li>
      <li>Adopsi: ≥ 80% target pengguna aktif mingguan dalam bulan pertama.</li>
    </ul>
  `);

  out.innerHTML = html;
  out.style.display='block';
  out.scrollIntoView({behavior:'smooth'});
}

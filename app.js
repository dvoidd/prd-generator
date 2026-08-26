/* PRD Forge — logic: parse tasks, build PRD doc, render flow diagram */
function getTasks(){
  return document.getElementById('taskInput').value
    .split('\n').map(t=>t.trim().replace(/^[-*•]\s*/,''))
    .filter(t=>t.length>0);
}

function updateCount(){
  document.getElementById('taskCount').textContent = getTasks().length + ' task';
}
document.getElementById('taskInput').addEventListener('input', updateCount);

function loadExample(){
  document.getElementById('taskInput').value =
`- Login & registrasi dengan email dan Google OAuth
- Dashboard admin menampilkan ringkasan penjualan harian
- Manajemen produk: tambah, edit, hapus, kategori
- Keranjang belanja & checkout dengan konfirmasi via WhatsApp
- Export laporan transaksi ke PDF dan Excel
- Notifikasi email otomatis saat order baru masuk`;
  updateCount();
}

function reset(){
  document.getElementById('taskInput').value='';
  document.getElementById('output').style.display='none';
  updateCount();
}

/* --- heuristics sederhana untuk klasifikasi task --- */
const PATTERNS = [
  {re:/login|registrasi|auth|daftar|masuk/i, layer:'auth', label:'Authentication'},
  {re:/dashboard|ringkasan|laporan|report|chart|grafik/i, layer:'data', label:'Data & Reporting'},
  {re:/export|pdf|excel|download|cetak/i, layer:'data', label:'Data & Reporting'},
  {re:/notifikasi|email|whatsapp|telegram|alert/i, layer:'notify', label:'Notification'},
  {re:/keranjang|checkout|bayar|payment|order|transaksi|belanja/i, layer:'core', label:'Core Transaction'},
  {re:/produk|manajemen|tambah|edit|hapus|crud|kategori|master/i, layer:'core', label:'Core Management'},
  {re:/api|integrasi|sync|sinkron|webhook/i, layer:'integration', label:'Integration'},
];
function classify(task){
  for(const p of PATTERNS){ if(p.re.test(task)) return p; }
  return {layer:'core', label:'Core Feature'};
}

function userStories(tasks){
  const roles = ['pengguna','admin','sistem'];
  let out = [];
  tasks.forEach((t,i)=>{
    const role = /admin|dashboard|manajemen/i.test(t) ? roles[1] : (/notifikasi|otomatis/i.test(t) ? roles[2] : roles[0]);
    out.push({id:i+1, role, text:t});
  });
  return out;
}

function flowNodes(tasks){
  // bangun alur: auth dulu, core, data, notify terakhir
  const order = ['auth','core','integration','data','notify'];
  const grouped = {};
  tasks.forEach(t=>{ const c = classify(t); (grouped[c.layer]=grouped[c.layer]||[]).push(t); });
  return order.filter(l=>grouped[l]).map(l=>({layer:l, items:grouped[l]}));
}

function esc(s){ return s.replace(/&/g,'&amp;').replace(/</g,'&lt;'); }

function toggleAiSettings(){
  const body = document.getElementById('aiSettingsBody');
  const txt = document.getElementById('aiToggleText');
  if(body.style.display==='none' || body.style.display===''){
    body.style.display='flex';
    txt.textContent='Sembunyikan ▲';
  } else {
    body.style.display='none';
    txt.textContent='Tampilkan ▼';
  }
}

function toggleAiMode(){
  const isAi = document.getElementById('useAiCheck').checked;
  const ind = document.getElementById('aiModeIndicator');
  if(isAi){
    ind.textContent='AI: ON (9router)';
    ind.style.background='#dcfce7';
    ind.style.color='#166534';
  } else {
    ind.textContent='AI: OFF (Template)';
    ind.style.background='var(--accent-soft)';
    ind.style.color='var(--accent)';
  }
}

async function call9Router(promptText){
  // Cek apakah sedang berjalan di GitHub Pages atau domain publik lain
  let apiUrl = '/api/generate';
  if (window.location.hostname.includes('github.io')) {
    apiUrl = 'https://isolation-subscriptions-homeless-misc.trycloudflare.com/api/generate';
  }

  const res = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'ag/gemini-3.7-flash-high',
      messages: [
        {
          role: 'system',
          content: 'Kamu adalah Software Product Architect senior. Tugasmu menyusun Product Requirement Document (PRD) yang sangat terstruktur, profesional, dan komprehensif dari daftar task/fitur yang diberikan. Jawablah langsung dalam format JSON valid tanpa formatting markdown ```json.'
        },
        {
          role: 'user',
          content: promptText
        }
      ],
      max_tokens: 4096
    })
  });
  
  if(!res.ok){
    const errText = await res.text();
    throw new Error(`AI Backend Error (${res.status}): ${errText}`);
  }
  
  const rawText = await res.text();
  let content = '';

  // Handle SSE streaming response from 9router proxy if returned
  if (rawText.includes('data:')) {
    const lines = rawText.split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('data:') && !trimmed.includes('[DONE]')) {
        try {
          const jsonChunk = JSON.parse(trimmed.slice(5).trim());
          const delta = jsonChunk.choices?.[0]?.delta?.content || jsonChunk.choices?.[0]?.message?.content || '';
          content += delta;
        } catch (e) {}
      }
    }
  } else {
    try {
      const data = JSON.parse(rawText);
      content = data.choices?.[0]?.message?.content || data.choices?.[0]?.delta?.content || '';
    } catch(e) {
      content = rawText;
    }
  }

  content = content.trim();
  // strip markdown codeblock if any
  content = content.replace(/^```json/i, '').replace(/^```/, '').replace(/```$/, '').trim();
  return JSON.parse(content);
}

function buildMetaPrompt(tasks){
  return `Bertindaklah sebagai Senior Software Architect & Lead Product Manager.
Saya ingin membangun sebuah software dengan rincian kebutuhan dan daftar task fitur sebagai berikut:

DAFTAR TASK / FITUR:
${tasks.map((t, i) => `${i + 1}. ${t}`).join('\n')}

Tolong buatkan dokumen teknis lengkap yang terdiri dari:
1. Product Requirements Document (PRD):
   - Project Overview & Background
   - Problem Statement
   - Primary Goals & Non-Goals
   - User Personas & Detailed User Stories (dengan kriteria acceptance)
   - Scope & Functional Requirements
2. System Flow & Sequence:
   - Alur proses dari awal (Auth / Onboarding) hingga transaksi & notifikasi
   - Diagram alur logika bisnis
3. Rekomendasi Arsitektur Software:
   - Frontend, Backend, Database, dan Third-party Service
   - Skema API & Data Model inti
4. Project Roadmap & Milestones (Sprint breakdown)`;
}

function createPromptModal(){
  const tasks = getTasks();
  if(tasks.length === 0){
    alert('Masukkan minimal satu task dulu ya untuk membuat prompt.');
    return;
  }
  
  injectStyles();
  const promptText = buildMetaPrompt(tasks);
  
  let modal = document.getElementById('promptModal');
  if(!modal){
    modal = document.createElement('div');
    modal.id = 'promptModal';
    modal.className = 'modal-backdrop';
    modal.innerHTML = `
      <div class="modal-card">
        <div class="modal-head">
          <div style="font-weight:700;font-size:15px;display:flex;align-items:center;gap:8px">
            <span>⚡ Ready-to-Use AI Prompt</span>
          </div>
          <button class="ghost" onclick="closePromptModal()" style="padding:4px 10px;font-size:12px">✕ Tutup</button>
        </div>
        <div class="modal-body">
          <p style="font-size:13px;color:var(--muted);margin-bottom:10px">
            Prompt ini siap kamu copy-paste langsung ke ChatGPT, Claude, Gemini, atau Hermes Agent untuk menghasilkan PRD mendalam:
          </p>
          <textarea id="promptContent" readonly style="min-height:220px;font-size:12.5px;background:var(--bg)"></textarea>
        </div>
        <div class="modal-foot">
          <button class="primary" id="copyPromptBtn" onclick="copyPromptText()">📋 Salin Prompt</button>
          <span id="copyPromptToast" class="mono" style="font-size:12px;color:var(--accent);display:none">Tersalin ke clipboard! ✓</span>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }
  
  document.getElementById('promptContent').value = promptText;
  modal.style.display = 'flex';
}

function closePromptModal(){
  const modal = document.getElementById('promptModal');
  if(modal) modal.style.display = 'none';
}

function copyPromptText(){
  const area = document.getElementById('promptContent');
  area.select();
  navigator.clipboard.writeText(area.value).then(() => {
    const toast = document.getElementById('copyPromptToast');
    const btn = document.getElementById('copyPromptBtn');
    toast.style.display = 'inline';
    btn.textContent = '✓ Tersalin!';
    setTimeout(() => {
      toast.style.display = 'none';
      btn.textContent = '📋 Salin Prompt';
    }, 2500);
  }).catch(() => {
    alert('Gagal menyalin otomatis, silakan copy manual.');
  });
}

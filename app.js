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

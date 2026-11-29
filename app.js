const $=id=>document.getElementById(id);
const localToday=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
let currentCardId=null;
let checkedMarks=[];
let activeRightTab='all';
let cardSearchQuery='';
let txSearchQuery='';
let txTypeFilter='ALL';
let txDateFilter='';
let compactPrintMode=false;
let currentWorkspaceTheme='sky';
let checklistExpanded=false;
let cardFormExpanded=false;
let lastReceiptHtml='';
let lastBackupAt='';
let appPassHash='';
let appPassEnabled=false;
let isAppUnlocked=false;

const WORKSPACE_THEMES={
  sky:{name:'Biru Langit',bg:'#cfe3fa',panel:'#e8f2fe',panelBorder:'#9ec2ec',inputBg:'#f7fbff',cardBg:'#eef6ff',accent:'#0b5da8',accentSoft:'#d4e6fc',accentText:'#0d3f73',metricBg:'#dcebfb',headGrad:'linear-gradient(120deg,#073b70,#0877bd)'},
  mint:{name:'Hijau Mint',bg:'#c7ebdc',panel:'#e4f6ee',panelBorder:'#8fd1b6',inputBg:'#f5fcf9',cardBg:'#ecf9f3',accent:'#0b7a55',accentSoft:'#cdeee0',accentText:'#094d36',metricBg:'#d5f1e5',headGrad:'linear-gradient(120deg,#06523b,#0e8c64)'},
  amber:{name:'Krem Hangat',bg:'#f3dfc0',panel:'#fbf0de',panelBorder:'#dfba82',inputBg:'#fffaf2',cardBg:'#fdf5e8',accent:'#b45309',accentSoft:'#f7e1be',accentText:'#6e3105',metricBg:'#f6e5c8',headGrad:'linear-gradient(120deg,#78350f,#c2590a)'},
  lavender:{name:'Ungu Lembut',bg:'#dfd4f7',panel:'#f1ebfc',panelBorder:'#b9a2eb',inputBg:'#faf7ff',cardBg:'#f5f0fe',accent:'#5b21b6',accentSoft:'#e2d5fa',accentText:'#3b127a',metricBg:'#e6dbfb',headGrad:'linear-gradient(120deg,#3b0764,#6d28d9)'},
  slate:{name:'Abu-Abu Modern',bg:'#cfd8e3',panel:'#e6ecf2',panelBorder:'#9fb0c4',inputBg:'#f6f8fb',cardBg:'#eef2f6',accent:'#1e293b',accentSoft:'#d5dee8',accentText:'#0f172a',metricBg:'#dce4ed',headGrad:'linear-gradient(120deg,#0f172a,#334155)'}
};
const BANK_LIST=['BRI','BCA','Mandiri','BNI','BSI (Bank Syariah Indonesia)','BTN','CIMB Niaga','Danamon','PermataBank','Bank Mega','SeaBank','Bank Jago','BJB','Bank Jateng','Bank Jatim','Bank DKI','Lainnya'];
const TX_META_CONFIG={
  'Transfer':{label1:'Bank tujuan',type1:'select',options1:BANK_LIST,label2:'No. rekening tujuan',placeholder2:'Contoh: 1234567890 a.n. Budi'},
  'Tarik tunai':{label1:'Bank / kartu sumber',type1:'select',options1:BANK_LIST,label2:'No. rekening / kartu (opsional)',placeholder2:'4 digit terakhir / no. rek'},
  'Setor tunai':{label1:'Bank sumber / tujuan setor',type1:'select',options1:BANK_LIST,label2:'No. rekening setor',placeholder2:'No. rekening tujuan setor'},
  'Pembayaran tagihan':{label1:'Jenis tagihan',type1:'select',options1:['Listrik PLN (Pascabayar)','PDAM / Air','BPJS Kesehatan','Cicilan / Multifinance','Internet / WiFi (IndiHome, dll)','Pajak / PBB / Samsat','Kartu Kredit / Pascabayar HP','Lainnya'],label2:'ID Pelanggan / No. Tagihan',placeholder2:'Nomor meter / ID pelanggan'},
  'Pembelian pulsa / token':{label1:'Produk pulsa / token',type1:'select',options1:['Token Listrik PLN','Pulsa Telkomsel','Pulsa Indosat','Pulsa XL / Axis','Pulsa Tri / Smartfren','Paket Data','Lainnya'],label2:'Nomor HP / ID Meter PLN',placeholder2:'08… atau nomor meter'},
  'Top up e-wallet':{label1:'Nama e-wallet',type1:'select',options1:['DANA','OVO','GoPay','ShopeePay','LinkAja','BRIZZI / e-Money','Lainnya'],label2:'Nomor HP / ID E-Wallet',placeholder2:'08… / nomor kartu'},
  'Lainnya':{label1:'Kategori keperluan',type1:'text',placeholder1:'Contoh: Kirim paket / administrasi',label2:'Nomor referensi / keterangan',placeholder2:'Nomor referensi / catatan'}
};
const fields=['storeName','agent','agentNo','address','customer','phone','count','theme','reward','slogan'];
let db;

async function hashPassword(plain){
  const text=String(plain||'');
  if(window.crypto&&window.crypto.subtle){
    const buf=new TextEncoder().encode('brilink-pass-v039:'+text);
    const digest=await window.crypto.subtle.digest('SHA-256',buf);
    return Array.from(new Uint8Array(digest)).map(b=>b.toString(16).padStart(2,'0')).join('');
  }
  let h=2166136261;
  for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619)}
  return 'fnv1a_'+(h>>>0).toString(16);
}

function loadPassConfig(){
  try{
    const raw=localStorage.getItem('brilink-app-lock');
    if(!raw){appPassHash='';appPassEnabled=false;isAppUnlocked=true;return}
    const cfg=JSON.parse(raw);
    appPassHash=String(cfg.hash||'');
    appPassEnabled=Boolean(cfg.enabled&&appPassHash);
    isAppUnlocked=!appPassEnabled;
  }catch(e){appPassHash='';appPassEnabled=false;isAppUnlocked=true}
}

function savePassConfig(enabled,hash){
  appPassEnabled=Boolean(enabled&&hash);
  appPassHash=appPassEnabled?String(hash):'';
  isAppUnlocked=!appPassEnabled;
  try{localStorage.setItem('brilink-app-lock',JSON.stringify({enabled:appPassEnabled,hash:appPassHash}))}catch(e){}
  updatePassUiState();
}

function showLockOverlay(show){
  const ov=$('lockOverlay');
  if(!ov)return;
  ov.classList.toggle('hidden',!show);
  if(show){
    if($('unlockPassInput')){$('unlockPassInput').value='';setTimeout(()=>$('unlockPassInput')?.focus(),60)}
    if($('unlockErrorMsg'))$('unlockErrorMsg').textContent='';
  }
}

function updatePassUiState(){
  const badge=$('passStatusBadge');
  const btnRemove=$('removePassBtn');
  const btnLockNow=$('lockAppNowBtn');
  if(badge){
    badge.textContent=appPassEnabled?'Kunci Password: AKTIF':'Kunci Password: NONAKTIF';
    badge.classList.toggle('pass-active',appPassEnabled);
  }
  if(btnRemove)btnRemove.classList.toggle('hidden',!appPassEnabled);
  if(btnLockNow)btnLockNow.classList.toggle('hidden',!appPassEnabled);
  showLockOverlay(appPassEnabled&&!isAppUnlocked);
}

async function handleSetOrChangePass(){
  const p1=($('newPassInput')?.value||'').trim();
  const p2=($('confirmPassInput')?.value||'').trim();
  if(p1.length<4){alert('Password minimal 4 karakter.');return}
  if(p1!==p2){alert('Konfirmasi password tidak sama.');return}
  const h=await hashPassword(p1);
  savePassConfig(true,h);
  isAppUnlocked=true;
  updatePassUiState();
  if($('newPassInput'))$('newPassInput').value='';
  if($('confirmPassInput'))$('confirmPassInput').value='';
  alert('Password aplikasi berhasil diaktifkan dan disimpan di perangkat ini.');
}

function handleRemovePass(){
  if(!appPassEnabled)return;
  if(!confirm('Nonaktifkan kunci password aplikasi di perangkat ini?'))return;
  savePassConfig(false,'');
  alert('Kunci password dinonaktifkan.');
}

function handleLockAppNow(){
  if(!appPassEnabled)return;
  isAppUnlocked=false;
  updatePassUiState();
}

async function handleUnlockSubmit(e){
  if(e)e.preventDefault();
  if(!appPassEnabled){isAppUnlocked=true;updatePassUiState();return}
  const entered=($('unlockPassInput')?.value||'').trim();
  if(!entered){if($('unlockErrorMsg'))$('unlockErrorMsg').textContent='Masukkan password terlebih dahulu.';return}
  const h=await hashPassword(entered);
  if(h===appPassHash){
    isAppUnlocked=true;
    updatePassUiState();
  }else{
    if($('unlockErrorMsg'))$('unlockErrorMsg').textContent='Password salah. Silakan coba lagi.';
    if($('unlockPassInput')){$('unlockPassInput').select()}
  }
}

function formatTxDetail(t){if(!t)return '';if(t.detailText)return t.detailText;const p=[t.detailPrimary,t.detailSecondary].filter(Boolean);return p.join(' · ')}
function renderTxDynamicFields(){const type=$('txType')?.value||'Transfer';const cfg=TX_META_CONFIG[type]||TX_META_CONFIG['Lainnya'];const box=$('txDynamicFields');if(!box)return;const f1=cfg.type1==='select'?`<select id="txDetail1">${cfg.options1.map(o=>`<option value="${esc(o)}">${esc(o)}</option>`).join('')}</select>`:`<input id="txDetail1" type="text" placeholder="${esc(cfg.placeholder1||'')}">`;box.innerHTML=`<div class="field"><label for="txDetail1">${esc(cfg.label1)}</label>${f1}</div><div class="field"><label for="txDetail2">${esc(cfg.label2)}</label><input id="txDetail2" type="text" placeholder="${esc(cfg.placeholder2||'')}"></div>`}
function applyWorkspaceTheme(themeKey){const t=WORKSPACE_THEMES[themeKey]||WORKSPACE_THEMES.sky;currentWorkspaceTheme=WORKSPACE_THEMES[themeKey]?themeKey:'sky';const root=document.documentElement.style;root.setProperty('--bg',t.bg);root.setProperty('--panel',t.panel);root.setProperty('--panel-border',t.panelBorder);root.setProperty('--input-bg',t.inputBg);root.setProperty('--card-bg',t.cardBg);root.setProperty('--accent',t.accent);root.setProperty('--accent-soft',t.accentSoft);root.setProperty('--accent-text',t.accentText);root.setProperty('--metric-bg',t.metricBg);root.setProperty('--head-grad',t.headGrad);const metaTheme=document.querySelector('meta[name="theme-color"]');if(metaTheme)metaTheme.setAttribute('content',t.accent);document.querySelectorAll('[data-ws-theme]').forEach(btn=>{const active=btn.dataset.wsTheme===currentWorkspaceTheme;btn.classList.toggle('active',active);btn.setAttribute('aria-pressed',String(active))});try{localStorage.setItem('brilink-ws-theme',currentWorkspaceTheme)}catch(e){}}
function setChecklistExpanded(expanded,forceForPrint=false){checklistExpanded=Boolean(expanded);const box=$('checklistCollapseBox');const btn=$('toggleChecklistBtn');if(box){const shouldShow=checklistExpanded||forceForPrint;box.classList.toggle('checklist-hidden',!shouldShow)}if(btn){btn.textContent=checklistExpanded?'Sembunyikan kotak checklist':'Tampilkan kotak checklist';btn.setAttribute('aria-expanded',String(checklistExpanded))}}
function setCardFormExpanded(expanded){cardFormExpanded=Boolean(expanded);const box=$('cardFormCollapseBox');const btn=$('toggleCardFormBtn');if(box){box.classList.toggle('card-form-hidden',!cardFormExpanded)}if(btn){btn.textContent=cardFormExpanded?'Sembunyikan form':'Tampilkan form data kartu nasabah';btn.setAttribute('aria-expanded',String(cardFormExpanded))}}

function openDB(){return new Promise((resolve,reject)=>{const r=indexedDB.open('brilink-smart-agent',2);r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('cards'))d.createObjectStore('cards',{keyPath:'id'});if(!d.objectStoreNames.contains('outbox'))d.createObjectStore('outbox',{keyPath:'id'});if(!d.objectStoreNames.contains('transactions'))d.createObjectStore('transactions',{keyPath:'id'});if(!d.objectStoreNames.contains('rates'))d.createObjectStore('rates',{keyPath:'type'});};r.onsuccess=()=>{db=r.result;resolve(db)};r.onerror=()=>reject(r.error)})}
function store(name,mode='readonly'){return db.transaction(name,mode).objectStore(name)}
function req(r){return new Promise((a,b)=>{r.onsuccess=()=>a(r.result);r.onerror=()=>b(r.error)})}
async function all(name){return req(store(name).getAll())}
async function put(name,v){return req(store(name,'readwrite').put(v))}
async function del(name,id){return req(store(name,'readwrite').delete(id))}

function values(){const result={};for(const k of fields){const el=document.getElementById(k);if(!el)throw new Error('Kolom tidak ditemukan: '+k);result[k]=String(el.value??'').trim()}return result}
function setRightTab(tab){const allowed=['all','cards','rates','transactions','report'];activeRightTab=allowed.includes(tab)?tab:'all';document.querySelectorAll('[data-right-tab]').forEach(btn=>{const isActive=btn.dataset.rightTab===activeRightTab;btn.classList.toggle('active',isActive);btn.setAttribute('aria-pressed',String(isActive))});const panels={cards:$('savedCardsPanel'),rates:$('commissionPanel'),transactions:$('transactionPanel'),report:$('reportPanel')};Object.entries(panels).forEach(([key,el])=>{if(!el)return;if(activeRightTab==='all'||activeRightTab===key){el.classList.remove('tab-hidden')}else{el.classList.add('tab-hidden')}})}

async function updateActiveCustomerBadge(){
  const rows=await all('cards');
  const found=currentCardId?rows.find(r=>r.id===currentCardId):null;
  const cycles=Number(found?.completedCycles)||0;
  const label=found?`Nasabah aktif: ${found.customer||'Tanpa nama'}${found.phone?` · ${found.phone}`:''}${cycles>0?` · Siklus ${cycles}x`:''}`:'Nasabah aktif: Belum dipilih';
  if($('activeCardBadge')){$('activeCardBadge').textContent=label;$('activeCardBadge').classList.toggle('has-active',Boolean(found))}
  if($('activeTxBadge')){$('activeTxBadge').textContent=label;$('activeTxBadge').classList.toggle('has-active',Boolean(found))}
}

function fill(v){
  currentCardId=v.id||null;
  const maxCount=Number(v.count||30);
  checkedMarks=Array.isArray(v.checkedMarks)?[...new Set(v.checkedMarks.map(Number).filter(n=>n>=1&&n<=maxCount))].sort((a,b)=>a-b):[];
  fields.forEach(k=>{const el=$(k);if(el)el.value=v[k]??(k==='count'?'30':k==='theme'?'classic':k==='reward'?'Kumpulkan tanda sesuai ketentuan agen':k==='slogan'?'Terima kasih telah menjadi nasabah kami':'')});
  render();
  updateChecklistStatus();
  fillCustomerOptions(currentCardId||'');
  updateActiveCustomerBadge();
  renderCustomerHistory();
}

function render(){
  const v=values();
  const max=Number(v.count)||30;
  const isFull=checkedMarks.length>=max;
  $('vStore').textContent=v.storeName||'NAMA TOKO';
  $('vAgent').textContent='Agen: '+(v.agent||'—');
  $('vAddress').textContent=v.address||'Alamat agen';
  $('vCustomer').textContent=v.customer||'Nama Nasabah';
  $('vAgentNo').textContent=v.agentNo||'—';
  $('vPhone').textContent=v.phone||'—';
  $('vCycleTarget').textContent=`${checkedMarks.length} / ${max} Transaksi`;
  $('vReward').textContent=v.reward;
  $('vSlogan').textContent=v.slogan;
  $('card').className='card '+(v.theme==='classic'?'':v.theme);
  if($('rewardClaimBanner')){
    $('rewardClaimBanner').classList.toggle('hidden',!(currentCardId&&isFull));
    if($('rewardClaimText')){
      $('rewardClaimText').textContent=`🎁 Target tercapai (${max}/${max} transaksi)! Reward "${v.reward||'sesuai ketentuan agen'}" siap diserahkan ke ${v.customer||'nasabah'}.`;
    }
  }
  $('marks').innerHTML=Array.from({length:max},(_,i)=>{const n=i+1,checked=checkedMarks.includes(n);return `<button type="button" class="mark ${checked?'checked locked':'auto-locked'}" data-mark="${n}" aria-pressed="${checked}" title="${checked?'Sudah terisi otomatis dari transaksi':'Terkunci — otomatis terisi 1 kotak setiap kali simpan transaksi'}">${checked?'✓':n}</button>`}).join('');
  $('checkedCount').textContent=`${checkedMarks.length} dari ${max} tanda`;
  if($('resetChecklistBtn')){$('resetChecklistBtn').classList.toggle('hidden',!(currentCardId&&isFull))}
  setChecklistExpanded(checklistExpanded);
  updateReportPrintHeader();
}

function updateChecklistStatus(){
  const el=$('checklistStatus');
  if(!el)return;
  const max=Number($('count').value)||30;
  if(!currentCardId){el.textContent='Simpan kartu nasabah terlebih dahulu. Setiap 1x simpan transaksi akan otomatis menandai 1 kotak checklist.';return}
  if(checkedMarks.length>=max){el.textContent=`🎉 Reward siap diklaim! Checklist sudah penuh (${checkedMarks.length}/${max} transaksi). Klik "Reset siklus baru" setelah reward diserahkan untuk mulai putaran baru.`;return}
  el.textContent=`Checklist otomatis & terkunci (${checkedMarks.length}/${max} tanda): 1x transaksi = 1 kotak terisi otomatis. Kotak tidak dapat diklik manual agar jumlah selalu sesuai transaksi.`;
}

async function toggleMark(n){
  const max=Number($('count').value)||30;
  if(!currentCardId){alert('Simpan kartu nasabah terlebih dahulu. Setiap 1x simpan transaksi akan otomatis menandai 1 kotak checklist.');return}
  if(checkedMarks.includes(n)){alert(`Kotak nomor ${n} sudah terisi dari transaksi dan terkunci permanen sampai mencapai ${max} transaksi.`);return}
  alert('Kotak checklist tidak bisa dicentang manual. Silakan simpan transaksi nasabah di panel "Catat transaksi nasabah" — setiap 1x transaksi otomatis mengisi 1 kotak checklist secara berurutan.');
}

async function resetCompletedCycle(){
  if(!currentCardId)return;
  const max=Number($('count').value)||30;
  if(checkedMarks.length<max){alert(`Checklist baru bisa di-reset setelah penuh mencapai ${max} transaksi.`);return}
  const card=await req(store('cards').get(currentCardId));
  if(!card)return;
  if(!confirm(`Kartu ${card.customer||'nasabah ini'} sudah penuh (${max}/${max} transaksi). Pastikan reward sudah diserahkan, lalu reset checklist untuk memulai siklus 1–${max} yang baru?`))return;
  checkedMarks=[];
  card.checkedMarks=[];
  card.completedCycles=(Number(card.completedCycles)||0)+1;
  card.updatedAt=Date.now();
  card.syncedAt=null;
  await put('cards',card);
  await put('outbox',{id:card.id,cardId:card.id,action:'upsert',createdAt:Date.now()});
  render();
  updateChecklistStatus();
  await refresh();
  await fillCustomerOptions(card.id);
  alert(`Siklus baru dimulai untuk ${card.customer||'nasabah ini'} (siklus selesai sebelumnya: ${card.completedCycles}x).`);
}

async function autoAdvanceCustomerMark(customerId){
  const card=await req(store('cards').get(customerId));
  if(!card)return null;
  const max=Number(card.count)||30;
  const existing=Array.isArray(card.checkedMarks)?[...new Set(card.checkedMarks.map(Number).filter(n=>n>=1&&n<=max))].sort((a,b)=>a-b):[];
  let addedMark=null;
  if(existing.length<max){for(let i=1;i<=max;i++){if(!existing.includes(i)){existing.push(i);addedMark=i;break}}}
  existing.sort((a,b)=>a-b);
  card.checkedMarks=existing;
  card.updatedAt=Date.now();
  card.syncedAt=null;
  await put('cards',card);
  await put('outbox',{id:card.id,cardId:card.id,action:'upsert',createdAt:Date.now()});
  if(currentCardId===card.id){checkedMarks=existing.slice();render();updateChecklistStatus()}
  return {card,addedMark,total:existing.length,max};
}

async function selectActiveCustomerById(id,switchToTx=false){
  if(!id)return;
  const c=await req(store('cards').get(id));
  if(!c)return;
  fill(c);
  if(switchToTx)setRightTab('transactions');
}

async function refresh(){
  const allRows=(await all('cards')).sort((a,b)=>b.updatedAt-a.updatedAt);
  const q=cardSearchQuery.trim().toLowerCase();
  const rows=q?allRows.filter(x=>(x.customer||'').toLowerCase().includes(q)||(x.phone||'').toLowerCase().includes(q)):allRows;
  $('savedCount').textContent=q?`${rows.length} dari ${allRows.length} kartu`:`${allRows.length} kartu`;
  $('savedList').innerHTML=rows.length?rows.map(x=>{
    const cnt=Array.isArray(x.checkedMarks)?x.checkedMarks.length:0;
    const max=Number(x.count)||30;
    const cycles=Number(x.completedCycles)||0;
    const isClaimReady=cnt>=max;
    return `<div class="record ${x.id===currentCardId?'active-record':''}"><div><strong>${esc(x.customer||'Tanpa nama')} ${x.id===currentCardId?'<span class="mini-tag">Aktif</span>':''} <span class="mini-tag cycle-tag">${cnt}/${max} tanda</span>${isClaimReady?' <span class="mini-tag claim-tag">Reward Siap Klaim</span>':''}${cycles>0?` <span class="mini-tag history-tag">${cycles}x Siklus Selesai</span>`:''}</strong><small>${esc(x.phone||'Tanpa HP')} · ${esc(x.storeName||'')} · Agen: ${esc(x.agent||'')} · ${new Date(x.updatedAt).toLocaleString('id-ID')}</small></div><div class="record-actions"><button data-load="${x.id}">Buka & Transaksi</button><button data-del="${x.id}">Hapus</button></div></div>`;
  }).join(''):(q?'<p class="hint">Tidak ada kartu nasabah yang cocok dengan pencarian.</p>':'<p class="hint">Belum ada kartu tersimpan.</p>');
  updateBackupStatusBanner();
  await updateActiveCustomerBadge();
}

function updateBackupStatusBanner(){
  if(!$('syncStatus'))return;
  const lastStr=lastBackupAt?`Terakhir backup JSON: ${new Date(lastBackupAt).toLocaleString('id-ID')}.`:'Belum ada backup JSON tercatat di perangkat ini — disarankan backup berkala.';
  $('syncStatus').textContent=`Data lokal aman di perangkat. ${lastStr} ${navigator.onLine?'Internet terdeteksi.':'Sedang offline.'}`;
}

function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

async function save(){
  const v=values();
  if(!v.storeName||!v.agent||!v.customer){const missing=[];if(!v.storeName)missing.push('Nama toko');if(!v.agent)missing.push('Nama agen');if(!v.customer)missing.push('Nama nasabah');setCardFormExpanded(true);alert('Mohon isi: '+missing.join(', ')+'.');return}
  const id=currentCardId||crypto.randomUUID();
  const old=await req(store('cards').get(id));
  const maxCount=Number(v.count||30);
  const oldMarks=Array.isArray(old?.checkedMarks)?old.checkedMarks.map(Number):[];
  const mergedMarks=[...new Set([...oldMarks,...checkedMarks])].filter(n=>n>=1&&n<=maxCount).sort((a,b)=>a-b);
  const item={...v,id,checkedMarks:mergedMarks,completedCycles:Number(old?.completedCycles)||0,updatedAt:Date.now(),syncedAt:null};
  await put('cards',item);
  await put('outbox',{id,cardId:id,action:'upsert',createdAt:Date.now()});
  currentCardId=id;
  checkedMarks=mergedMarks;
  render();
  updateChecklistStatus();
  await refresh();
  await fillCustomerOptions(id);
  await renderCustomerHistory();
  alert(old?'Perubahan kartu tersimpan. Checklist sebelumnya tetap terkunci aman.':'Kartu nasabah tersimpan. Setiap 1x simpan transaksi untuk nasabah ini akan otomatis menandai 1 kotak checklist.');
}

async function sync(){
  const cfg=JSON.parse(localStorage.getItem('brilink-supabase')||'{}');
  if(!cfg.url||!cfg.key){alert('Isi URL dan anon/publishable key Supabase terlebih dahulu.');return}
  if(!navigator.onLine){alert('Perangkat sedang offline. Antrean akan tetap tersimpan.');return}
  const queue=await all('outbox');
  if(!queue.length){alert('Tidak ada data dalam antrean.');return}
  let token=localStorage.getItem('brilink-access-token');
  if(!token){alert('Login Supabase belum dikonfigurasi pada versi ini. Siapkan autentikasi sesuai panduan; jangan menaruh service_role key di aplikasi.');return}
  let ok=0;
  for(const job of queue){
    const card=await req(store('cards').get(job.cardId));
    if(!card)continue;
    const payload={id:card.id,store_name:card.storeName,agent_name:card.agent,agent_number:card.agentNo,address:card.address,customer_name:card.customer,phone:card.phone,box_count:Number(card.count),theme:card.theme,reward_text:card.reward,slogan:card.slogan,checked_marks:card.checkedMarks||[],updated_at:new Date(card.updatedAt).toISOString()};
    try{
      const res=await fetch(cfg.url.replace(/\/$/,'')+'/rest/v1/customer_cards?on_conflict=id',{method:'POST',headers:{apikey:cfg.key,Authorization:'Bearer '+token,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(payload)});
      if(!res.ok)throw Error(await res.text());
      await del('outbox',job.id);
      card.syncedAt=Date.now();
      await put('cards',card);
      ok++;
    }catch(e){console.error(e);break}
  }
  await refresh();
  alert(`Sinkronisasi selesai: ${ok} data terkirim. Periksa dashboard Supabase untuk verifikasi.`);
}

async function exportBackupJson(){
  const nowIso=new Date().toISOString();
  const payload={app:'BRILink Smart Agent',version:'0.3.9',exportedAt:nowIso,cards:await all('cards'),transactions:await all('transactions'),rates:await all('rates'),outbox:await all('outbox')};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json;charset=utf-8;'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;
  a.download=`Backup_BRILink_Smart_Agent_${localToday()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
  lastBackupAt=nowIso;
  try{localStorage.setItem('brilink-last-backup',lastBackupAt)}catch(e){}
  updateBackupStatusBanner();
}

async function handleRestoreJsonFile(file){
  if(!file)return;
  try{
    const text=await file.text();
    const data=JSON.parse(text);
    if(!data||!Array.isArray(data.cards)||!Array.isArray(data.transactions)){alert('Format file backup JSON tidak sesuai.');return}
    if(!confirm(`Pulihkan ${data.cards.length} kartu, ${data.transactions.length} transaksi, dan tarif komisi dari file backup? Data dengan ID sama akan diperbarui.`))return;
    for(const c of data.cards){if(c&&c.id)await put('cards',c)}
    for(const t of data.transactions){if(t&&t.id)await put('transactions',t)}
    if(Array.isArray(data.rates)){for(const r of data.rates){if(r&&r.type)await put('rates',r)}}
    if(Array.isArray(data.outbox)){for(const o of data.outbox){if(o&&o.id)await put('outbox',o)}}
    await refresh();
    await initFinance();
    alert('Backup data berhasil dipulihkan ke perangkat ini.');
  }catch(err){console.error(err);alert('Gagal membaca file backup JSON. Pastikan file tidak rusak.')}
  finally{if($('restoreFileInput'))$('restoreFileInput').value=''}
}

const TX_TYPES=['Transfer','Tarik tunai','Setor tunai','Pembayaran tagihan','Pembelian pulsa / token','Top up e-wallet','Lainnya'];
const money=n=>'Rp'+(Number(n)||0).toLocaleString('id-ID');

async function initFinance(){
 const rates=await all('rates');
 const defaults=TX_TYPES.map(type=>({type,commission:0,adminFee:0}));
 for(const r of defaults)if(!rates.some(x=>x.type===r.type))await put('rates',r);
 $('txType').innerHTML=TX_TYPES.map(t=>`<option>${esc(t)}</option>`).join('');
 if($('txFilterType')){
   $('txFilterType').innerHTML='<option value="ALL">Semua jenis transaksi</option>'+TX_TYPES.map(t=>`<option value="${esc(t)}">${esc(t)}</option>`).join('');
 }
 $('rateRows').innerHTML=(await all('rates')).sort((a,b)=>TX_TYPES.indexOf(a.type)-TX_TYPES.indexOf(b.type)).map(r=>`<div class="rate-row"><strong class="rate-title">${esc(r.type)}</strong><div class="rate-inputs"><label class="rate-sub"><span>Komisi agen (Rp)</span><input type="number" min="0" step="100" data-rate-com="${esc(r.type)}" value="${Number(r.commission)||0}" aria-label="Komisi agen ${esc(r.type)}"></label><label class="rate-sub"><span>Biaya admin nasabah (Rp)</span><input type="number" min="0" step="100" data-rate-adm="${esc(r.type)}" value="${Number(r.adminFee)||0}" aria-label="Biaya admin nasabah ${esc(r.type)}"></label></div></div>`).join('');
 $('txDate').value=localToday();
 $('reportDate').value=localToday();
 renderTxDynamicFields();
 await fillCustomerOptions(currentCardId||'');
 await updateSuggestedRates();
 await renderTransactions();
 await renderCustomerHistory();
 await renderReport();
}

async function fillCustomerOptions(preferredId){
  const rows=await all('cards');
  const target=preferredId!==undefined?preferredId:currentCardId;
  $('txCustomer').innerHTML='<option value="">Pilih nasabah</option>'+rows.sort((a,b)=>(a.customer||'').localeCompare(b.customer||'')).map(c=>{
    const cnt=Array.isArray(c.checkedMarks)?c.checkedMarks.length:0;
    const max=Number(c.count)||30;
    const cycles=Number(c.completedCycles)||0;
    return `<option value="${c.id}">${esc(c.customer||'Tanpa nama')}${c.phone?` (${esc(c.phone)})`:''} · [${cnt}/${max}]${cycles>0?` (${cycles}x)`:''}</option>`;
  }).join('');
  if(target&&rows.some(r=>r.id===target)){$('txCustomer').value=target}
  else if(preferredId===''){ $('txCustomer').value='' }
  await updateActiveCustomerBadge();
}

async function getRateObj(type){
  const r=await req(store('rates').get(type));
  return {commission:Number(r?.commission)||0,adminFee:Number(r?.adminFee)||0};
}

async function updateSuggestedRates(){
  const r=await getRateObj($('txType').value);
  if($('txCommission'))$('txCommission').value=r.commission;
  if($('txAdminFee'))$('txAdminFee').value=r.adminFee;
}

async function saveRates(){
  const comMap={};
  const admMap={};
  for(const el of document.querySelectorAll('[data-rate-com]'))comMap[el.dataset.rateCom]=Math.max(0,Number(el.value)||0);
  for(const el of document.querySelectorAll('[data-rate-adm]'))admMap[el.dataset.rateAdm]=Math.max(0,Number(el.value)||0);
  for(const type of TX_TYPES){
    await put('rates',{type,commission:comMap[type]||0,adminFee:admMap[type]||0});
  }
  await updateSuggestedRates();
  alert('Tarif komisi agen & biaya admin nasabah berhasil disimpan.');
}

function buildReceiptHtml(item,card,markResult){
  const storeName=($('storeName')?.value||'').trim()||card.storeName||'BRILink Smart Agent';
  const agentName=($('agent')?.value||'').trim()||card.agent||'—';
  const agentNo=($('agentNo')?.value||'').trim()||card.agentNo||'';
  const address=($('address')?.value||'').trim()||card.address||'';
  const det=formatTxDetail(item);
  const totalBayar=(Number(item.amount)||0)+(Number(item.adminFee)||0);
  return `<div class="receipt-box"><div class="receipt-head"><strong>${esc(storeName)}</strong><small>Agen: ${esc(agentName)}${agentNo?` (${esc(agentNo)})`:''}</small>${address?`<small>${esc(address)}</small>`:''}<small>Bukti Catatan Transaksi · ${esc(item.date)}</small></div><div class="receipt-rows"><div><span>Nasabah</span><b>${esc(item.customerName||'—')}</b></div><div><span>Jenis</span><b>${esc(item.type)}</b></div>${det?`<div><span>Tujuan / Ket.</span><b>${esc(det)}</b></div>`:''}<div><span>Nominal</span><b>${money(item.amount)}</b></div><div><span>Biaya Admin</span><b>${money(item.adminFee)}</b></div><div class="receipt-total"><span>Total Nasabah</span><b>${money(totalBayar)}</b></div><div><span>Komisi Agen</span><b>${money(item.commission)}</b></div><div><span>Progres Kartu</span><b>${markResult?`${markResult.total}/${markResult.max}`:'—'}</b></div></div><p class="receipt-foot">Simpan bukti catatan ini bila diperlukan. Bukan struk resmi bank.</p></div>`;
}

function showReceiptPreview(html){
  lastReceiptHtml=html;
  if($('receiptCard')){$('receiptCard').innerHTML=html}
  if($('receiptPanel')){$('receiptPanel').classList.remove('hidden')}
}

function printReceipt(){
  if(!lastReceiptHtml){alert('Belum ada bukti transaksi yang dibuat.');return}
  applyCompactPrintClass();
  document.body.classList.remove('print-report');
  document.body.classList.add('print-receipt');
  const cleanup=()=>{document.body.classList.remove('print-receipt');window.removeEventListener('afterprint',cleanup)};
  window.addEventListener('afterprint',cleanup);
  window.print();
  setTimeout(cleanup,1000);
}

let isSavingTx=false;
async function addTransaction(){
  if(isSavingTx)return;
  isSavingTx=true;
  const btn=$('txSave');
  if(btn)btn.disabled=true;
  try{
    const customerId=$('txCustomer').value||currentCardId;
    const type=$('txType').value,date=$('txDate').value,amount=Number($('txAmount').value),commission=Number($('txCommission').value),adminFee=Number($('txAdminFee')?.value||0);
    const detailPrimary=($('txDetail1')?.value||'').trim();
    const detailSecondary=($('txDetail2')?.value||'').trim();
    const cfg=TX_META_CONFIG[type]||TX_META_CONFIG['Lainnya'];
    if(!customerId){alert('Pilih nasabah terlebih dahulu.');return}
    if(!date){alert('Isi tanggal transaksi.');return}
    if(!detailPrimary){alert(`Mohon isi ${cfg.label1.toLowerCase()}.`);return}
    if((type==='Transfer'||type==='Setor tunai'||type==='Pembayaran tagihan')&&!detailSecondary){alert(`Mohon isi ${cfg.label2.toLowerCase()} agar rincian transaksi jelas.`);return}
    if(!Number.isFinite(amount)||amount<=0){alert('Nominal transaksi harus diisi lebih dari 0.');return}
    if(!Number.isFinite(commission)||commission<0){alert('Komisi harus berupa angka 0 atau lebih.');return}
    if(!Number.isFinite(adminFee)||adminFee<0){alert('Biaya admin harus berupa angka 0 atau lebih.');return}
    const card=await req(store('cards').get(customerId));
    if(!card){alert('Data nasabah tidak ditemukan.');return}
    if(currentCardId!==customerId){fill(card)}
    const detailText=[detailPrimary,detailSecondary].filter(Boolean).join(' · ');
    const item={id:crypto.randomUUID(),customerId,customerName:card.customer||'',type,detailPrimary,detailSecondary,detailText,date,amount,adminFee,commission,createdAt:Date.now()};
    await put('transactions',item);
    const markResult=await autoAdvanceCustomerMark(customerId);
    showReceiptPreview(buildReceiptHtml(item,card,markResult));
    $('txAmount').value='';
    if($('txDetail2'))$('txDetail2').value='';
    await updateSuggestedRates();
    await refresh();
    await fillCustomerOptions(customerId);
    await renderTransactions();
    await renderCustomerHistory();
    await renderReport();
    if(markResult&&markResult.addedMark){
      const claimMsg=markResult.total>=markResult.max?`
🎁 Target tercapai ${markResult.total}/${markResult.max}! Reward "${card.reward||'sesuai ketentuan agen'}" siap diserahkan.`:'';
      alert(`Transaksi tersimpan (${type}: ${detailText})!
Checklist kotak nomor ${markResult.addedMark} otomatis ditandai & terkunci (${markResult.total}/${markResult.max}).${claimMsg}`);
    }else{
      alert(`Transaksi tersimpan! Checklist kartu sudah penuh (${markResult?.total||30}/${markResult?.max||30}). Klik "Reset siklus baru" pada kartu bila ingin memulai putaran baru.`);
    }
  }finally{isSavingTx=false;if(btn)btn.disabled=false}
}

async function renderTransactions(){
  const allRows=(await all('transactions')).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||b.createdAt-a.createdAt);
  const q=(txSearchQuery||'').trim().toLowerCase();
  const rows=allRows.filter(t=>{
    if(txTypeFilter&&txTypeFilter!=='ALL'&&t.type!==txTypeFilter)return false;
    if(txDateFilter&&t.date!==txDateFilter)return false;
    if(q){
      const hay=`${t.customerName||''} ${t.type||''} ${formatTxDetail(t)} ${t.date||''}`.toLowerCase();
      if(!hay.includes(q))return false;
    }
    return true;
  });
  $('txCount').textContent=rows.length===allRows.length?`${allRows.length} transaksi`:`${rows.length} dari ${allRows.length} transaksi`;
  $('txRows').innerHTML=rows.length?rows.slice(0,100).map(t=>{
    const det=formatTxDetail(t);
    const adm=Number(t.adminFee)||0;
    return `<tr><td>${esc(t.date)}</td><td>${esc(t.customerName)}</td><td><strong>${esc(t.type)}</strong>${det?`<small class="tx-sub">${esc(det)}</small>`:''}</td><td class="num">${money(t.amount)}</td><td class="num">${money(adm)}</td><td class="num"><b>${money(t.commission)}</b></td><td><button class="mini-danger" data-txdel="${t.id}">Hapus</button></td></tr>`;
  }).join(''):'<tr><td colspan="7" class="empty">Belum ada transaksi yang sesuai filter.</td></tr>';
}

async function renderCustomerHistory(){
  const box=$('customerHistoryBox');
  const titleEl=$('customerHistoryTitle');
  const bodyEl=$('customerHistoryRows');
  if(!box||!titleEl||!bodyEl)return;
  if(!currentCardId){
    box.classList.add('hidden');
    return;
  }
  const card=await req(store('cards').get(currentCardId));
  if(!card){box.classList.add('hidden');return}
  const rows=(await all('transactions')).filter(t=>t.customerId===currentCardId).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||b.createdAt-a.createdAt);
  const cycles=Number(card.completedCycles)||0;
  titleEl.textContent=`Riwayat Transaksi: ${card.customer||'Nasabah'} (${rows.length}x${cycles>0?` · ${cycles} siklus selesai`:''})`;
  box.classList.remove('hidden');
  bodyEl.innerHTML=rows.length?rows.slice(0,30).map(t=>{
    const det=formatTxDetail(t);
    return `<tr><td>${esc(t.date)}</td><td><strong>${esc(t.type)}</strong>${det?`<small class="tx-sub">${esc(det)}</small>`:''}</td><td class="num">${money(t.amount)}</td><td class="num">${money(t.adminFee||0)}</td><td class="num"><b>${money(t.commission)}</b></td></tr>`;
  }).join(''):'<tr><td colspan="5" class="empty">Belum ada transaksi tercatat untuk nasabah ini.</td></tr>';
}

function dateKey(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function weekBounds(dateStr){const d=new Date(dateStr+'T12:00:00');const day=(d.getDay()+6)%7;d.setDate(d.getDate()-day);const start=dateKey(d);d.setDate(d.getDate()+6);return [start,dateKey(d)]}
function getReportBounds(){const period=$('reportPeriod').value,anchor=$('reportDate').value||localToday();let start=anchor,end=anchor;if(period==='weekly')[start,end]=weekBounds(anchor);if(period==='monthly'){start=anchor.slice(0,7)+'-01';end=anchor.slice(0,7)+'-'+String(new Date(Number(anchor.slice(0,4)),Number(anchor.slice(5,7)),0).getDate()).padStart(2,'0')}return {period,anchor,start,end}}

function updateReportPrintHeader(){const storeEl=$('storeName'),agentEl=$('agent'),agentNoEl=$('agentNo'),periodEl=$('reportPeriod'),rangeEl=$('reportRange');if(!$('reportPrintTitle'))return;const storeName=(storeEl?.value||'').trim()||'BRILink Smart Agent';const agentName=(agentEl?.value||'').trim()||'—';const agentNo=(agentNoEl?.value||'').trim();const periodMap={daily:'Harian',weekly:'Mingguan',monthly:'Bulanan'};const periodLabel=periodMap[periodEl?.value||'daily']||'Harian';const rangeText=(rangeEl?.textContent||'').trim()||localToday();$('reportPrintTitle').textContent=`Laporan Transaksi & Komisi — ${storeName}`;$('reportPrintMeta').textContent=`Agen: ${agentName}${agentNo?` (${agentNo})`:''} · Periode ${periodLabel}: ${rangeText} · Dicetak: ${new Date().toLocaleString('id-ID')}`}
function applyCompactPrintClass(){document.body.classList.toggle('compact-print',Boolean($('compactPrintToggle')?.checked))}
function triggerPrint(mode){applyCompactPrintClass();document.body.classList.remove('print-report','print-receipt');if(mode==='card'){setChecklistExpanded(checklistExpanded,true)}if(mode==='report'){updateReportPrintHeader();document.body.classList.add('print-report')}const cleanup=()=>{document.body.classList.remove('print-report','print-receipt');setChecklistExpanded(checklistExpanded,false);window.removeEventListener('afterprint',cleanup)};window.addEventListener('afterprint',cleanup);window.print();setTimeout(cleanup,1000)}

async function exportReportExcel(){
  const {period,anchor,start,end}=getReportBounds();
  const rows=(await all('transactions')).filter(t=>t.date>=start&&t.date<=end).sort((a,b)=>(a.date||'').localeCompare(b.date||'')||a.createdAt-b.createdAt);
  if(!rows.length){alert('Belum ada transaksi pada periode ini untuk diekspor ke Excel.');return}
  const storeName=($('storeName')?.value||'').trim()||'BRILink Smart Agent';
  const agentName=($('agent')?.value||'').trim()||'—';
  const agentNo=($('agentNo')?.value||'').trim();
  const periodMap={daily:'Harian',weekly:'Mingguan',monthly:'Bulanan'};
  const periodLabel=periodMap[period]||'Harian';
  const rangeText=period==='daily'?`Tanggal ${start}`:period==='weekly'?`${start} s.d. ${end}`:`Bulan ${anchor.slice(0,7)}`;
  const totalVol=rows.reduce((a,t)=>a+(Number(t.amount)||0),0);
  const totalAdm=rows.reduce((a,t)=>a+(Number(t.adminFee)||0),0);
  const totalCom=rows.reduce((a,t)=>a+(Number(t.commission)||0),0);
  const groups={};
  for(const t of rows){const k=t.type;groups[k]??={count:0,commission:0,adminFee:0,amount:0};groups[k].count++;groups[k].amount+=Number(t.amount)||0;groups[k].adminFee+=Number(t.adminFee)||0;groups[k].commission+=Number(t.commission)||0}
  const summaryRows=Object.entries(groups).map(([k,v])=>`<tr><td>${esc(k)}</td><td style="text-align:right">${v.count}</td><td style="text-align:right">${v.amount}</td><td style="text-align:right">${v.adminFee}</td><td style="text-align:right">${v.commission}</td></tr>`).join('');
  const detailRows=rows.map((t,idx)=>{const det=formatTxDetail(t);return `<tr><td style="text-align:center">${idx+1}</td><td>${esc(t.date)}</td><td>${esc(t.customerName)}</td><td>${esc(t.type)}</td><td>${esc(det||'-')}</td><td style="text-align:right">${Number(t.amount)||0}</td><td style="text-align:right">${Number(t.adminFee)||0}</td><td style="text-align:right">${Number(t.commission)||0}</td></tr>`}).join('');
  const html=`<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><style>table{border-collapse:collapse;font-family:Arial,sans-serif;font-size:11pt}th,td{border:1px solid #94a3b8;padding:6px 8px}th{background:#0b4b8a;color:#ffffff;font-weight:bold}.title{font-size:14pt;font-weight:bold;border:none;padding:4px 0}.meta{font-size:10pt;color:#334155;border:none;padding:2px 0}.total td{background:#e2e8f0;font-weight:bold}</style></head><body><table><tr><td colspan="8" class="title">LAPORAN TRANSAKSI, ADMIN & KOMISI — ${esc(storeName)}</td></tr><tr><td colspan="8" class="meta">Agen: ${esc(agentName)}${agentNo?` (${esc(agentNo)})`:''} | Periode ${esc(periodLabel)}: ${esc(rangeText)}</td></tr><tr><td colspan="8" style="border:none">&nbsp;</td></tr><tr><th colspan="5">RINGKASAN PER JENIS TRANSAKSI</th></tr><tr><th>Jenis Transaksi</th><th>Jumlah</th><th>Nominal (Rp)</th><th>Biaya Admin (Rp)</th><th>Komisi Agen (Rp)</th></tr>${summaryRows}<tr class="total"><td>TOTAL</td><td style="text-align:right">${rows.length}</td><td style="text-align:right">${totalVol}</td><td style="text-align:right">${totalAdm}</td><td style="text-align:right">${totalCom}</td></tr><tr><td colspan="8" style="border:none">&nbsp;</td></tr><tr><th colspan="8">RINCIAN TRANSAKSI</th></tr><tr><th>No</th><th>Tanggal</th><th>Nama Nasabah</th><th>Jenis Transaksi</th><th>Tujuan / Keterangan</th><th>Nominal (Rp)</th><th>Biaya Admin (Rp)</th><th>Komisi Agen (Rp)</th></tr>${detailRows}<tr class="total"><td colspan="5">TOTAL KESELURUHAN</td><td style="text-align:right">${totalVol}</td><td style="text-align:right">${totalAdm}</td><td style="text-align:right">${totalCom}</td></tr></table></body></html>`;
  const blob=new Blob(['﻿'+html],{type:'application/vnd.ms-excel;charset=utf-8;'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;
  a.download=`Laporan_BRILink_${periodLabel.toLowerCase()}_${anchor}.xls`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}

async function renderReport(){
  const {period,anchor,start,end}=getReportBounds();
  const rows=(await all('transactions')).filter(t=>t.date>=start&&t.date<=end);
  const totalCom=rows.reduce((a,t)=>a+(Number(t.commission)||0),0);
  const totalAdm=rows.reduce((a,t)=>a+(Number(t.adminFee)||0),0);
  const volume=rows.reduce((a,t)=>a+(Number(t.amount)||0),0);
  $('reportRange').textContent=period==='daily'?`Tanggal ${start}`:period==='weekly'?`${start} s.d. ${end}`:`Bulan ${anchor.slice(0,7)}`;
  $('reportTransactions').textContent=rows.length.toLocaleString('id-ID');
  $('reportVolume').textContent=money(volume);
  if($('reportAdmin'))$('reportAdmin').textContent=money(totalAdm);
  $('reportCommission').textContent=money(totalCom);
  const groups={};
  for(const t of rows){const k=t.type;groups[k]??={count:0,commission:0,adminFee:0,amount:0};groups[k].count++;groups[k].amount+=Number(t.amount)||0;groups[k].adminFee+=Number(t.adminFee)||0;groups[k].commission+=Number(t.commission)||0}
  $('reportByType').innerHTML=Object.keys(groups).length?Object.entries(groups).map(([k,v])=>`<tr><td>${esc(k)}</td><td class="num">${v.count}</td><td class="num">${money(v.amount)}</td><td class="num">${money(v.adminFee)}</td><td class="num"><b>${money(v.commission)}</b></td></tr>`).join(''):'<tr><td colspan="5" class="empty">Belum ada transaksi pada periode ini.</td></tr>';
  const details=rows.slice().sort((a,b)=>(a.date||'').localeCompare(b.date||'')||a.createdAt-b.createdAt);
  $('reportDetails').innerHTML=details.length?details.map(t=>{const det=formatTxDetail(t);return `<tr><td>${esc(t.date)}</td><td>${esc(t.customerName)}</td><td><strong>${esc(t.type)}</strong>${det?`<small class="tx-sub">${esc(det)}</small>`:''}</td><td class="num">${money(t.amount)}</td><td class="num">${money(t.adminFee||0)}</td><td class="num"><b>${money(t.commission)}</b></td></tr>`}).join(''):'<tr><td colspan="6" class="empty">Belum ada transaksi pada periode ini.</td></tr>';
  updateReportPrintHeader();
}

fields.forEach(k=>{const el=document.getElementById(k);if(!el)return;const update=()=>{if(k==='count')checkedMarks=checkedMarks.filter(n=>n<=Number(el.value||30));render()};el.addEventListener('input',update);el.addEventListener('change',update)});
document.querySelectorAll('[data-ws-theme]').forEach(btn=>{btn.onclick=()=>applyWorkspaceTheme(btn.dataset.wsTheme)});
document.querySelectorAll('[data-right-tab]').forEach(btn=>{btn.onclick=()=>setRightTab(btn.dataset.rightTab)});
if($('toggleCardFormBtn')){$('toggleCardFormBtn').onclick=()=>setCardFormExpanded(!cardFormExpanded)}
if($('toggleChecklistBtn')){$('toggleChecklistBtn').onclick=()=>setChecklistExpanded(!checklistExpanded)}
if($('cardSearch')){$('cardSearch').oninput=async e=>{cardSearchQuery=e.target.value||'';await refresh()}}
if($('clearCardSearch')){$('clearCardSearch').onclick=async()=>{cardSearchQuery='';if($('cardSearch'))$('cardSearch').value='';await refresh()}}
if($('txSearch')){$('txSearch').oninput=async e=>{txSearchQuery=e.target.value||'';await renderTransactions()}}
if($('txFilterType')){$('txFilterType').onchange=async e=>{txTypeFilter=e.target.value||'ALL';await renderTransactions()}}
if($('txFilterDate')){$('txFilterDate').onchange=async e=>{txDateFilter=e.target.value||'';await renderTransactions()}}
if($('txFilterReset')){$('txFilterReset').onclick=async()=>{txSearchQuery='';txTypeFilter='ALL';txDateFilter='';if($('txSearch'))$('txSearch').value='';if($('txFilterType'))$('txFilterType').value='ALL';if($('txFilterDate'))$('txFilterDate').value='';await renderTransactions()}}
if($('printReceiptBtn')){$('printReceiptBtn').onclick=printReceipt}
if($('closeReceiptBtn')){$('closeReceiptBtn').onclick=()=>$('receiptPanel')?.classList.add('hidden')}
if($('compactPrintToggle')){$('compactPrintToggle').onchange=applyCompactPrintClass}
if($('backupJsonBtn')){$('backupJsonBtn').onclick=exportBackupJson}
if($('restoreJsonBtn')&&$('restoreFileInput')){$('restoreJsonBtn').onclick=()=>$('restoreFileInput').click();$('restoreFileInput').onchange=e=>handleRestoreJsonFile(e.target.files?.[0])}
if($('savePassBtn')){$('savePassBtn').onclick=handleSetOrChangePass}
if($('removePassBtn')){$('removePassBtn').onclick=handleRemovePass}
if($('lockAppNowBtn')){$('lockAppNowBtn').onclick=handleLockAppNow}
if($('unlockForm')){$('unlockForm').onsubmit=handleUnlockSubmit}
if($('unlockSubmitBtn')){$('unlockSubmitBtn').onclick=handleUnlockSubmit}
if($('resetChecklistBtn')){$('resetChecklistBtn').onclick=resetCompletedCycle}
$('txCustomer').onchange=async e=>{const id=e.target.value;if(id){await selectActiveCustomerById(id,false)}else{fill({count:'30',theme:'classic',reward:'Kumpulkan tanda sesuai ketentuan agen',slogan:'Terima kasih telah menjadi nasabah kami'})}};
$('saveBtn').onclick=save;
$('printBtn').onclick=()=>triggerPrint('card');
$('reportPrintBtn').onclick=()=>triggerPrint('report');
$('reportExcelBtn').onclick=exportReportExcel;
$('clearBtn').onclick=()=>{if(confirm('Mulai kartu nasabah baru? Checklist kartu yang sedang dibuka tetap tersimpan terkunci pada data nasabah sebelumnya.'))fill({count:'30',theme:'classic',reward:'Kumpulkan tanda sesuai ketentuan agen',slogan:'Terima kasih telah menjadi nasabah kami'});};
$('settingsBtn').onclick=()=>{$('settings').classList.toggle('hidden');const c=JSON.parse(localStorage.getItem('brilink-supabase')||'{}');$('sbUrl').value=c.url||'';$('sbKey').value=c.key||''};
$('settingsClose').onclick=()=>$('settings').classList.add('hidden');
$('settingsSave').onclick=()=>{const url=$('sbUrl').value.trim(),key=$('sbKey').value.trim();if(url&&!/^https:\/\/.+\.supabase\.co$/.test(url)){alert('URL Supabase harus berupa https://project.supabase.co');return}localStorage.setItem('brilink-supabase',JSON.stringify({url,key}));$('settings').classList.add('hidden');refresh();alert('Pengaturan disimpan di perangkat ini.')};
$('syncBtn').onclick=sync;
$('rateSave').onclick=saveRates;
$('txSave').onclick=addTransaction;
$('txType').onchange=()=>{renderTxDynamicFields();updateSuggestedRates()};
$('reportPeriod').onchange=renderReport;
$('reportDate').onchange=renderReport;
$('txRows').onclick=async e=>{const id=e.target.dataset.txdel;if(id&&confirm('Hapus catatan transaksi ini?')){await del('transactions',id);await renderTransactions();await renderCustomerHistory();await renderReport()}};
$('marks').onclick=e=>{const b=e.target.closest('[data-mark]');if(b)toggleMark(Number(b.dataset.mark))};
$('savedList').onclick=async e=>{const id=e.target.dataset.load||e.target.dataset.del;if(!id)return;if(e.target.dataset.load){await selectActiveCustomerById(id,true)}else if(confirm('Hapus kartu ini dari perangkat?')){await del('cards',id);await del('outbox',id);if(currentCardId===id)fill({count:'30',theme:'classic'});refresh();fillCustomerOptions();renderCustomerHistory()}};
function net(){ $('netStatus').textContent=navigator.onLine?'● Online':'● Offline';refresh()}
window.addEventListener('online',net);
window.addEventListener('offline',net);
(async()=>{
  loadPassConfig();
  updatePassUiState();
  try{lastBackupAt=localStorage.getItem('brilink-last-backup')||''}catch(e){}
  let savedWs='sky';
  try{savedWs=localStorage.getItem('brilink-ws-theme')||'sky'}catch(e){}
  applyWorkspaceTheme(savedWs);
  setCardFormExpanded(false);
  setChecklistExpanded(false);
  if($('txDate')&&!$('txDate').value)$('txDate').value=localToday();
  await openDB();
  if('serviceWorker'in navigator)navigator.serviceWorker.register('./service-worker.js').catch(console.error);
  setRightTab('all');
  net();
  render();
  await initFinance();
  await updateActiveCustomerBadge();
})();

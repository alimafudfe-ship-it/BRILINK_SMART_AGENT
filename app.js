const $=id=>document.getElementById(id);
const localToday=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
let currentCardId=null;
let checkedMarks=[];
let activeRightTab='all';
let cardSearchQuery='';
let txSearchQuery='';
let txTypeFilter='ALL';
let txDateFilter='';
let currentWorkspaceTheme='sky';
let checklistExpanded=false;
let cardFormExpanded=false;
let lastReceiptHtml='';
let lastBackupAt='';
let appPassHash='';
let appRecoveryHash='';
let appPassEnabled=false;
let isAppUnlocked=false;
let autoLockMinutes=0;
let idleTimerId=null;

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

function showToast(msg,type='info',ms=3600){
  const host=$('toastContainer');
  if(!host){console.log(msg);return}
  const item=document.createElement('div');
  item.className=`toast-item toast-${type}`;
  item.textContent=String(msg||'');
  host.appendChild(item);
  requestAnimationFrame(()=>item.classList.add('show'));
  setTimeout(()=>{item.classList.remove('show');setTimeout(()=>item.remove(),260)},ms);
}

async function hashSecret(plain,salt='brilink-v040'){
  const text=String(plain||'');
  if(window.crypto&&window.crypto.subtle){
    const buf=new TextEncoder().encode(`${salt}:${text}`);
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
    if(!raw){appPassHash='';appRecoveryHash='';autoLockMinutes=0;appPassEnabled=false;isAppUnlocked=true;return}
    const cfg=JSON.parse(raw);
    appPassHash=String(cfg.hash||'');
    appRecoveryHash=String(cfg.recoveryHash||'');
    autoLockMinutes=Math.max(0,Number(cfg.autoLockMinutes)||0);
    appPassEnabled=Boolean(cfg.enabled&&appPassHash);
    isAppUnlocked=!appPassEnabled;
  }catch(e){appPassHash='';appRecoveryHash='';autoLockMinutes=0;appPassEnabled=false;isAppUnlocked=true}
}

function savePassConfig(enabled,hash,recoveryHash,autoMins){
  appPassEnabled=Boolean(enabled&&hash);
  appPassHash=appPassEnabled?String(hash):'';
  appRecoveryHash=appPassEnabled?String(recoveryHash||''):'';
  autoLockMinutes=appPassEnabled?Math.max(0,Number(autoMins)||0):0;
  isAppUnlocked=!appPassEnabled;
  try{localStorage.setItem('brilink-app-lock',JSON.stringify({enabled:appPassEnabled,hash:appPassHash,recoveryHash:appRecoveryHash,autoLockMinutes}))}catch(e){}
  updatePassUiState();
  resetIdleTimer();
}

function resetIdleTimer(){
  if(idleTimerId){clearTimeout(idleTimerId);idleTimerId=null}
  if(!appPassEnabled||!isAppUnlocked||autoLockMinutes<=0)return;
  idleTimerId=setTimeout(()=>{
    if(appPassEnabled&&isAppUnlocked){
      isAppUnlocked=false;
      updatePassUiState();
      showToast(`Aplikasi terkunci otomatis setelah ${autoLockMinutes} menit tidak aktif.`,'warn',4000);
    }
  },autoLockMinutes*60*1000);
}

function showLockOverlay(show){
  const ov=$('lockOverlay');
  if(!ov)return;
  ov.classList.toggle('hidden',!show);
  if(show){
    if($('unlockPassInput')){$('unlockPassInput').value='';setTimeout(()=>$('unlockPassInput')?.focus(),60)}
    if($('unlockErrorMsg'))$('unlockErrorMsg').textContent='';
    if($('recoveryResetBox'))$('recoveryResetBox').classList.add('hidden');
  }
}

function updatePassUiState(){
  const badge=$('passStatusBadge');
  const btnRemove=$('removePassBtn');
  const btnLockNow=$('lockAppNowBtn');
  const autoSel=$('autoLockSelect');
  if(autoSel)autoSel.value=String(autoLockMinutes||0);
  if(badge){
    const autoTxt=appPassEnabled&&autoLockMinutes>0?` · Auto-lock ${autoLockMinutes} mnt`:'';
    badge.textContent=appPassEnabled?`Kunci Password: AKTIF${autoTxt}`:'Kunci Password: NONAKTIF';
    badge.classList.toggle('pass-active',appPassEnabled);
  }
  if(btnRemove)btnRemove.classList.toggle('hidden',!appPassEnabled);
  if(btnLockNow)btnLockNow.classList.toggle('hidden',!appPassEnabled);
  showLockOverlay(appPassEnabled&&!isAppUnlocked);
}

async function handleSetOrChangePass(){
  const p1=($('newPassInput')?.value||'').trim();
  const p2=($('confirmPassInput')?.value||'').trim();
  const rec=($('recoveryCodeInput')?.value||'').trim();
  const mins=Math.max(0,Number($('autoLockSelect')?.value)||0);
  if(p1.length<4){showToast('Password minimal 4 karakter.','error');return}
  if(p1!==p2){showToast('Konfirmasi password tidak sama.','error');return}
  if(rec.length<4){showToast('Kode pemulihan (lupa password) wajib diisi minimal 4 karakter.','error');return}
  const h=await hashSecret(p1,'brilink-pass');
  const rh=await hashSecret(rec.toLowerCase(),'brilink-recovery');
  savePassConfig(true,h,rh,mins);
  isAppUnlocked=true;
  updatePassUiState();
  resetIdleTimer();
  if($('newPassInput'))$('newPassInput').value='';
  if($('confirmPassInput'))$('confirmPassInput').value='';
  if($('recoveryCodeInput'))$('recoveryCodeInput').value='';
  showToast('Password & kode pemulihan berhasil diaktifkan.','success',4200);
}

function handleRemovePass(){
  if(!appPassEnabled)return;
  if(!confirm('Nonaktifkan kunci password aplikasi di perangkat ini?'))return;
  savePassConfig(false,'','',0);
  showToast('Kunci password dinonaktifkan.','info');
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
  const h=await hashSecret(entered,'brilink-pass');
  if(h===appPassHash){
    isAppUnlocked=true;
    updatePassUiState();
    resetIdleTimer();
    showToast('Aplikasi berhasil dibuka.','success',2400);
  }else{
    if($('unlockErrorMsg'))$('unlockErrorMsg').textContent='Password salah. Silakan coba lagi atau gunakan Kode Pemulihan.';
    if($('unlockPassInput'))$('unlockPassInput').select();
  }
}

async function handleRecoveryResetPass(){
  if(!appRecoveryHash){
    if($('unlockErrorMsg'))$('unlockErrorMsg').textContent='Kode pemulihan belum diatur pada perangkat ini.';
    return;
  }
  const code=($('unlockRecoveryInput')?.value||'').trim().toLowerCase();
  const newP=($('unlockNewPassInput')?.value||'').trim();
  if(!code){if($('unlockErrorMsg'))$('unlockErrorMsg').textContent='Masukkan kode pemulihan terlebih dahulu.';return}
  if(newP.length<4){if($('unlockErrorMsg'))$('unlockErrorMsg').textContent='Password baru minimal 4 karakter.';return}
  const rh=await hashSecret(code,'brilink-recovery');
  if(rh!==appRecoveryHash){
    if($('unlockErrorMsg'))$('unlockErrorMsg').textContent='Kode pemulihan tidak cocok.';
    return;
  }
  const nh=await hashSecret(newP,'brilink-pass');
  savePassConfig(true,nh,appRecoveryHash,autoLockMinutes);
  isAppUnlocked=true;
  updatePassUiState();
  resetIdleTimer();
  if($('unlockRecoveryInput'))$('unlockRecoveryInput').value='';
  if($('unlockNewPassInput'))$('unlockNewPassInput').value='';
  showToast('Password berhasil direset dengan kode pemulihan.','success',4000);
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
  if(!currentCardId){showToast('Simpan kartu nasabah terlebih dahulu.','warn');return}
  if(checkedMarks.includes(n)){showToast(`Kotak #${n} sudah terisi dari transaksi dan terkunci sampai penuh ${max}.`,'info');return}
  showToast('Kotak checklist terisi otomatis saat simpan transaksi nasabah.','info');
}

async function resetCompletedCycle(){
  if(!currentCardId)return;
  const max=Number($('count').value)||30;
  if(checkedMarks.length<max){showToast(`Checklist baru bisa di-reset setelah penuh mencapai ${max} transaksi.`,'warn');return}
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
  showToast(`Siklus baru dimulai untuk ${card.customer||'nasabah'} (siklus selesai: ${card.completedCycles}x).`,'success',4200);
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
    const demoBadge=x.isDemo?' <span class="mini-tag demo-tag">Demo</span>':'';
    return `<div class="record ${x.id===currentCardId?'active-record':''}"><div><strong>${esc(x.customer||'Tanpa nama')} ${x.id===currentCardId?'<span class="mini-tag">Aktif</span>':''}${demoBadge} <span class="mini-tag cycle-tag">${cnt}/${max} tanda</span>${isClaimReady?' <span class="mini-tag claim-tag">Reward Siap Klaim</span>':''}${cycles>0?` <span class="mini-tag history-tag">${cycles}x Siklus Selesai</span>`:''}</strong><small>${esc(x.phone||'Tanpa HP')} · ${esc(x.storeName||'')} · Agen: ${esc(x.agent||'')} · ${new Date(x.updatedAt).toLocaleString('id-ID')}</small></div><div class="record-actions"><button data-load="${x.id}">Buka & Transaksi</button><button data-del="${x.id}">Hapus</button></div></div>`;
  }).join(''):(q?'<p class="hint">Tidak ada kartu nasabah yang cocok dengan pencarian.</p>':'<p class="hint">Belum ada kartu tersimpan. Buka form Data kartu nasabah atau klik "Muat Data Contoh" untuk mencoba.</p>');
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
  if(!v.storeName||!v.agent||!v.customer){const missing=[];if(!v.storeName)missing.push('Nama toko');if(!v.agent)missing.push('Nama agen');if(!v.customer)missing.push('Nama nasabah');setCardFormExpanded(true);showToast('Mohon isi: '+missing.join(', ')+'.','error');return}
  const id=currentCardId||crypto.randomUUID();
  const old=await req(store('cards').get(id));
  const maxCount=Number(v.count||30);
  const oldMarks=Array.isArray(old?.checkedMarks)?old.checkedMarks.map(Number):[];
  const mergedMarks=[...new Set([...oldMarks,...checkedMarks])].filter(n=>n>=1&&n<=maxCount).sort((a,b)=>a-b);
  const item={...v,id,checkedMarks:mergedMarks,completedCycles:Number(old?.completedCycles)||0,isDemo:Boolean(old?.isDemo),updatedAt:Date.now(),syncedAt:null};
  await put('cards',item);
  await put('outbox',{id,cardId:id,action:'upsert',createdAt:Date.now()});
  currentCardId=id;
  checkedMarks=mergedMarks;
  render();
  updateChecklistStatus();
  await refresh();
  await fillCustomerOptions(id);
  await renderCustomerHistory();
  showToast(old?'Perubahan kartu tersimpan. Checklist sebelumnya tetap terkunci aman.':'Kartu nasabah tersimpan. Setiap 1x transaksi otomatis menandai 1 kotak.','success');
}

async function loadDemoSampleData(){
  const today=localToday();
  const demoCards=[
    {id:'demo-card-01',storeName:'Toko Berkah Mandiri',agent:'Budi Santoso',agentNo:'BRI-108',address:'Jl. Raya Pondok Cabe No. 12',customer:'Siti Aminah',phone:'081234567890',count:'10',theme:'classic',reward:'Gratis 1x biaya admin transfer s.d. Rp6.500',slogan:'Terima kasih telah bertransaksi bersama kami',checkedMarks:[1,2,3,4,5,6,7,8,9,10],completedCycles:1,isDemo:true,updatedAt:Date.now()-300000,syncedAt:null},
    {id:'demo-card-02',storeName:'Toko Berkah Mandiri',agent:'Budi Santoso',agentNo:'BRI-108',address:'Jl. Raya Pondok Cabe No. 12',customer:'Ahmad Fauzi',phone:'085711223344',count:'30',theme:'modern',reward:'Kumpulkan 30 transaksi gratis voucher belanja Rp15.000',slogan:'Cepat, aman & terpercaya',checkedMarks:[1,2,3],completedCycles:0,isDemo:true,updatedAt:Date.now()-120000,syncedAt:null}
  ];
  const demoRates=[
    {type:'Transfer',commission:3000,adminFee:6500},
    {type:'Tarik tunai',commission:2500,adminFee:5000},
    {type:'Setor tunai',commission:2500,adminFee:5000},
    {type:'Pembayaran tagihan',commission:2000,adminFee:3500},
    {type:'Pembelian pulsa / token',commission:1500,adminFee:2000},
    {type:'Top up e-wallet',commission:1500,adminFee:2500},
    {type:'Lainnya',commission:1000,adminFee:2000}
  ];
  const demoTxs=[
    {id:'demo-tx-01',customerId:'demo-card-01',customerName:'Siti Aminah',type:'Transfer',detailPrimary:'BCA',detailSecondary:'7310293847 a.n. Rina',detailText:'BCA · 7310293847 a.n. Rina',date:today,amount:1500000,adminFee:6500,commission:3000,isDemo:true,createdAt:Date.now()-240000},
    {id:'demo-tx-02',customerId:'demo-card-01',customerName:'Siti Aminah',type:'Pembelian pulsa / token',detailPrimary:'Token Listrik PLN',detailSecondary:'56123498710',detailText:'Token Listrik PLN · 56123498710',date:today,amount:100000,adminFee:2000,commission:1500,isDemo:true,createdAt:Date.now()-180000},
    {id:'demo-tx-03',customerId:'demo-card-02',customerName:'Ahmad Fauzi',type:'Top up e-wallet',detailPrimary:'DANA',detailSecondary:'085711223344',detailText:'DANA · 085711223344',date:today,amount:250000,adminFee:2500,commission:1500,isDemo:true,createdAt:Date.now()-60000}
  ];
  for(const c of demoCards)await put('cards',c);
  for(const r of demoRates)await put('rates',r);
  for(const t of demoTxs)await put('transactions',t);
  await initFinance();
  await selectActiveCustomerById('demo-card-01',false);
  await refresh();
  showToast('Data contoh berhasil dimuat (2 nasabah & 3 transaksi contoh).','success',4000);
}

async function clearDemoSampleData(){
  if(!confirm('Hapus seluruh data contoh (Demo) dari perangkat ini? Data asli Anda tetap aman.'))return;
  const cards=await all('cards');
  const txs=await all('transactions');
  let removed=0;
  for(const c of cards){
    if(c.isDemo||String(c.id).startsWith('demo-')){
      await del('cards',c.id);
      await del('outbox',c.id);
      removed++;
    }
  }
  for(const t of txs){
    if(t.isDemo||String(t.id).startsWith('demo-')){
      await del('transactions',t.id);
    }
  }
  if(currentCardId&&String(currentCardId).startsWith('demo-')){
    fill({count:'30',theme:'classic',reward:'Kumpulkan tanda sesuai ketentuan agen',slogan:'Terima kasih telah menjadi nasabah kami'});
  }
  await refresh();
  await fillCustomerOptions('');
  await renderTransactions();
  await renderCustomerHistory();
  await renderReport();
  showToast(removed?`Data contoh (${removed} kartu demo) berhasil dibersihkan.`:'Tidak ada data contoh tersisa.','info');
}

async function sync(){
  const cfg=JSON.parse(localStorage.getItem('brilink-supabase')||'{}');
  if(!cfg.url||!cfg.key){showToast('Isi URL dan anon/publishable key Supabase terlebih dahulu.','warn');return}
  if(!navigator.onLine){showToast('Perangkat sedang offline. Antrean tetap tersimpan lokal.','warn');return}
  const queue=await all('outbox');
  if(!queue.length){showToast('Tidak ada data dalam antrean sinkronisasi.','info');return}
  let token=localStorage.getItem('brilink-access-token');
  if(!token){showToast('Login Supabase belum dikonfigurasi pada versi ini.','warn',4200);return}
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
  showToast(`Sinkronisasi selesai: ${ok} data terkirim.`,'success');
}

async function exportBackupJson(){
  const nowIso=new Date().toISOString();
  const payload={app:'BRILink Smart Agent',version:'0.4.0',exportedAt:nowIso,cards:await all('cards'),transactions:await all('transactions'),rates:await all('rates'),outbox:await all('outbox')};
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
  showToast('File Backup JSON berhasil diunduh.','success');
}

async function handleRestoreJsonFile(file){
  if(!file)return;
  try{
    const text=await file.text();
    const data=JSON.parse(text);
    if(!data||!Array.isArray(data.cards)||!Array.isArray(data.transactions)){showToast('Format file backup JSON tidak sesuai.','error');return}
    if(!confirm(`Pulihkan ${data.cards.length} kartu, ${data.transactions.length} transaksi, dan tarif komisi dari file backup? Data dengan ID sama akan diperbarui.`))return;
    for(const c of data.cards){if(c&&c.id)await put('cards',c)}
    for(const t of data.transactions){if(t&&t.id)await put('transactions',t)}
    if(Array.isArray(data.rates)){for(const r of data.rates){if(r&&r.type)await put('rates',r)}}
    if(Array.isArray(data.outbox)){for(const o of data.outbox){if(o&&o.id)await put('outbox',o)}}
    await refresh();
    await initFinance();
    showToast('Backup data berhasil dipulihkan ke perangkat ini.','success');
  }catch(err){console.error(err);showToast('Gagal membaca file backup JSON. Pastikan file tidak rusak.','error')}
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
  showToast('Tarif komisi agen & biaya admin nasabah berhasil disimpan.','success');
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
  if(!lastReceiptHtml){showToast('Belum ada bukti transaksi yang dibuat.','warn');return}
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
    if(!customerId){showToast('Pilih nasabah terlebih dahulu.','error');return}
    if(!date){showToast('Isi tanggal transaksi.','error');return}
    if(!detailPrimary){showToast(`Mohon isi ${cfg.label1.toLowerCase()}.`,'error');return}
    if((type==='Transfer'||type==='Setor tunai'||type==='Pembayaran tagihan')&&!detailSecondary){showToast(`Mohon isi ${cfg.label2.toLowerCase()} agar rincian transaksi jelas.`,'error');return}
    if(!Number.isFinite(amount)||amount<=0){showToast('Nominal transaksi harus diisi lebih dari 0.','error');return}
    if(!Number.isFinite(commission)||commission<0){showToast('Komisi harus berupa angka 0 atau lebih.','error');return}
    if(!Number.isFinite(adminFee)||adminFee<0){showToast('Biaya admin harus berupa angka 0 atau lebih.','error');return}
    const card=await req(store('cards').get(customerId));
    if(!card){showToast('Data nasabah tidak ditemukan.','error');return}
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
      const claimMsg=markResult.total>=markResult.max?` · 🎁 Target tercapai ${markResult.total}/${markResult.max}! Reward siap diklaim.`:'';
      showToast(`Transaksi tersimpan! Kotak #${markResult.addedMark} terisi (${markResult.total}/${markResult.max})${claimMsg}`,'success',4800);
    }else{
      showToast(`Transaksi tersimpan! Kartu penuh (${markResult?.total||30}/${markResult?.max||30}). Klik "Reset siklus baru" bila reward sudah diserahkan.`,'warn',4800);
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
  if(!rows.length){showToast('Belum ada transaksi pada periode ini untuk diekspor ke Excel.','warn');return}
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
  showToast('File Excel laporan berhasil diunduh.','success');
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
if($('loadDemoBtn')){$('loadDemoBtn').onclick=loadDemoSampleData}
if($('clearDemoBtn')){$('clearDemoBtn').onclick=clearDemoSampleData}
if($('savePassBtn')){$('savePassBtn').onclick=handleSetOrChangePass}
if($('removePassBtn')){$('removePassBtn').onclick=handleRemovePass}
if($('lockAppNowBtn')){$('lockAppNowBtn').onclick=handleLockAppNow}
if($('unlockForm')){$('unlockForm').onsubmit=handleUnlockSubmit}
if($('unlockSubmitBtn')){$('unlockSubmitBtn').onclick=handleUnlockSubmit}
if($('toggleRecoveryBtn')){$('toggleRecoveryBtn').onclick=()=>$('recoveryResetBox')?.classList.toggle('hidden')}
if($('recoveryResetBtn')){$('recoveryResetBtn').onclick=handleRecoveryResetPass}
if($('resetChecklistBtn')){$('resetChecklistBtn').onclick=resetCompletedCycle}
$('txCustomer').onchange=async e=>{const id=e.target.value;if(id){await selectActiveCustomerById(id,false)}else{fill({count:'30',theme:'classic',reward:'Kumpulkan tanda sesuai ketentuan agen',slogan:'Terima kasih telah menjadi nasabah kami'})}};
$('saveBtn').onclick=save;
$('printBtn').onclick=()=>triggerPrint('card');
$('reportPrintBtn').onclick=()=>triggerPrint('report');
$('reportExcelBtn').onclick=exportReportExcel;
$('clearBtn').onclick=()=>{if(confirm('Mulai kartu nasabah baru? Checklist kartu yang sedang dibuka tetap tersimpan terkunci pada data nasabah sebelumnya.')){fill({count:'30',theme:'classic',reward:'Kumpulkan tanda sesuai ketentuan agen',slogan:'Terima kasih telah menjadi nasabah kami'});showToast('Form dikosongkan untuk nasabah baru.','info')}};
$('settingsBtn').onclick=()=>{$('settings').classList.toggle('hidden');const c=JSON.parse(localStorage.getItem('brilink-supabase')||'{}');$('sbUrl').value=c.url||'';$('sbKey').value=c.key||''};
$('settingsClose').onclick=()=>$('settings').classList.add('hidden');
$('settingsSave').onclick=()=>{const url=$('sbUrl').value.trim(),key=$('sbKey').value.trim();if(url&&!/^https:\/\/.+\.supabase\.co$/.test(url)){showToast('URL Supabase harus berupa https://project.supabase.co','error');return}localStorage.setItem('brilink-supabase',JSON.stringify({url,key}));$('settings').classList.add('hidden');refresh();showToast('Pengaturan Supabase disimpan di perangkat ini.','success')};
$('syncBtn').onclick=sync;
$('rateSave').onclick=saveRates;
$('txSave').onclick=addTransaction;
$('txType').onchange=()=>{renderTxDynamicFields();updateSuggestedRates()};
$('reportPeriod').onchange=renderReport;
$('reportDate').onchange=renderReport;
$('txRows').onclick=async e=>{const id=e.target.dataset.txdel;if(id&&confirm('Hapus catatan transaksi ini?')){await del('transactions',id);await renderTransactions();await renderCustomerHistory();await renderReport();showToast('Catatan transaksi dihapus.','info')}};
$('marks').onclick=e=>{const b=e.target.closest('[data-mark]');if(b)toggleMark(Number(b.dataset.mark))};
$('savedList').onclick=async e=>{const id=e.target.dataset.load||e.target.dataset.del;if(!id)return;if(e.target.dataset.load){await selectActiveCustomerById(id,true)}else if(confirm('Hapus kartu ini dari perangkat?')){await del('cards',id);await del('outbox',id);if(currentCardId===id)fill({count:'30',theme:'classic'});refresh();fillCustomerOptions();renderCustomerHistory();showToast('Kartu nasabah dihapus.','info')}};
function net(){ $('netStatus').textContent=navigator.onLine?'● Online':'● Offline';refresh()}
window.addEventListener('online',net);
window.addEventListener('offline',net);
['pointerdown','keydown','touchstart'].forEach(evt=>window.addEventListener(evt,resetIdleTimer,{passive:true}));
(async()=>{
  loadPassConfig();
  updatePassUiState();
  resetIdleTimer();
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

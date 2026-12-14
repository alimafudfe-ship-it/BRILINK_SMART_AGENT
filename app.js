const $ = id => document.getElementById(id);
const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const TRIAL_MAX_CUSTOMERS = 20;
const ACTIVATION_WA = '085697834766';
const DB_NAME = 'brilink-smart-agent-v044';
const ACTIVE_BANK_STORAGE_KEY = 'smart-agent-active-bank-v081';
const MULTI_BANK_PROFILES_KEY = 'smart-agent-multi-bank-profiles-v081';
const LEGACY_AGENT_PROFILE_KEY = 'smart-agent-profile-v076';
const LEGACY_AGENT_PROFILES_KEY = 'smart-agent-profiles-v078';

function hasActiveLicenseOrAdmin() {
  try {
    if (typeof isAdminUnlockedSession === 'function' && isAdminUnlockedSession()) return true;
    if (typeof isDesktopAdminDevice === 'function' && isDesktopAdminDevice()) return true;
    if (typeof getValidBoundLicense === 'function') {
      const bound = getValidBoundLicense();
      if (bound && !bound.expired) return true;
    }
  } catch (e) {}
  return false;
}

function hasReachedCustomerTrialLimit(currentCount) {
  if (hasActiveLicenseOrAdmin()) return false;
  return Number(currentCount || 0) >= TRIAL_MAX_CUSTOMERS;
}

function showCustomerTrialLimitPrompt(currentCount) {
  const devId = typeof getOrCreateDeviceId === 'function' ? getOrCreateDeviceId() : '-';
  const msg = `Batas uji coba ${TRIAL_MAX_CUSTOMERS} nasabah tercapai (${currentCount} nasabah). Data tetap bisa dilihat, namun tambah nasabah baru butuh aktivasi (ID HP: ${devId}, WA: ${ACTIVATION_WA}).`;
  if (typeof showToast === 'function') {
    showToast(msg, 'warn', 6000);
  }
  const subBox = $('subscriptionBox');
  if (subBox) {
    subBox.classList.remove('hidden');
    subBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  if (typeof syncPlanCardHighlight === 'function') {
    syncPlanCardHighlight();
  }
}

const BANK_CATALOG = {
  conventional: ['BRI / BRILink', 'BNI', 'Bank Mandiri', 'BCA', 'BTN', 'Bank Jatim', 'Bank Jateng', 'Bank lainnya'],
  syariah: ['BSI', 'Bank syariah lainnya']
};

let activeBankId = 'bank-bri';

function slugifyBankKey(label) {
  return 'bank-' + String(label || 'custom').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
function inferBankCategory(bankName, explicitCategory = '') {
  const rawUpper = String(bankName || '').trim().toUpperCase();
  if (rawUpper === 'BRI' || rawUpper === 'BRI / BRILINK' || rawUpper === 'BRILINK') {
    return 'conventional';
  }
  if (explicitCategory === 'syariah' || explicitCategory === 'conventional') {
    return explicitCategory;
  }
  const v = String(bankName || '').toUpperCase();
  if (/\bBSI\b/.test(v) || v.includes('SYARIAH') || v.includes('MUAMALAT')) return 'syariah';
  return 'conventional';
}
function getDefaultMultiBankProfiles() {
  return {
    'bank-bri': {
      id: 'bank-bri',
      category: 'conventional',
      bankIdentity: 'BRI / BRILink',
      bankDisplayName: 'BRI / BRILink',
      storeName: '',
      agent: '',
      agentNo: '',
      agentPhone: '',
      address: '',
      count: '30',
      theme: 'classic',
      reward: 'Kumpulkan tanda sesuai ketentuan agen',
      slogan: 'Terima kasih telah menjadi nasabah kami',
      createdAt: Date.now()
    }
  };
}
function saveAllAgentProfiles(profiles) {
  try {
    localStorage.setItem(MULTI_BANK_PROFILES_KEY, JSON.stringify(profiles));
  } catch (e) {}
}

function normalizeBankSelectValue(rawBank) {
  const v = String(rawBank || '').trim();
  const up = v.toUpperCase();
  if (!v || up === 'BRI' || up === 'BRILINK' || up === 'BRI / BRILINK') return 'BRI / BRILink';
  if (up === 'MANDIRI' || up === 'BANK MANDIRI') return 'Bank Mandiri';
  if (up === 'BSI' || up === 'BSI AGEN (SYARIAH)') return 'BSI';
  return v;
}
function normalizeBankDisplayName(rawName) {
  const s = String(rawName || '').trim();
  if (!s) return 'BRI / BRILink';
  if (typeof normalizeBankSelectValue === 'function') {
    return normalizeBankSelectValue(s) || s;
  }
  return s;
}
function readAgentProfiles() {
  try {
    const raw = JSON.parse(localStorage.getItem(MULTI_BANK_PROFILES_KEY) || 'null');
    if (raw && typeof raw === 'object' && Object.keys(raw).length > 0) {
      const cleaned = {};
      const seenNameKey = {};
      let changed = false;

      Object.entries(raw).forEach(([key, p]) => {
        if (!p || typeof p !== 'object') return;
        const normName = normalizeBankDisplayName(p.bankDisplayName || p.bankIdentity);
        const normIdentity = normalizeBankDisplayName(p.bankIdentity || normName);
        const fixedCat = inferBankCategory(normName, p.category);
        const dedupKey = `${fixedCat}:${normName.toLowerCase()}`;

        if (seenNameKey[dedupKey]) {
          const keepId = seenNameKey[dedupKey];
          const existing = cleaned[keepId];
          cleaned[keepId] = {
            ...existing,
            storeName: existing.storeName || p.storeName || '',
            agent: existing.agent || p.agent || '',
            agentNo: existing.agentNo || p.agentNo || '',
            agentPhone: existing.agentPhone || p.agentPhone || '',
            address: existing.address || p.address || ''
          };
          if (activeBankId === key) activeBankId = keepId;
          changed = true;
          return;
        }

        const targetId = normName === 'BRI / BRILink' ? 'bank-bri' : (normName === 'BSI' ? 'bank-bsi' : (p.id || key));
        if (targetId !== key || p.bankDisplayName !== normName || p.bankIdentity !== normIdentity || p.category !== fixedCat) {
          changed = true;
        }
        if (activeBankId === key && targetId !== key) activeBankId = targetId;

        seenNameKey[dedupKey] = targetId;
        cleaned[targetId] = {
          ...p,
          id: targetId,
          category: fixedCat,
          bankIdentity: normIdentity,
          bankDisplayName: normName
        };
      });

      if (changed) {
        saveAllAgentProfiles(cleaned);
        const keepId = cleaned[activeBankId] ? activeBankId : (Object.keys(cleaned)[0] || 'bank-bri');
        activeBankId = keepId;
        try { localStorage.setItem(ACTIVE_BANK_STORAGE_KEY, keepId); } catch (e) {}
      }
      return cleaned;
    }
  } catch (e) {}
  const migrated = {};
  try {
    const dual = JSON.parse(localStorage.getItem(LEGACY_AGENT_PROFILES_KEY) || 'null');
    if (dual && typeof dual === 'object') {
      if (dual.conventional) migrated['bank-bri'] = { ...dual.conventional, id: 'bank-bri', category: 'conventional', bankIdentity: dual.conventional.bankIdentity || 'BRI / BRILink', bankDisplayName: dual.conventional.bankIdentity || 'BRI / BRILink' };
      if (dual.syariah) migrated['bank-bsi'] = { ...dual.syariah, id: 'bank-bsi', category: 'syariah', bankIdentity: dual.syariah.bankIdentity || 'BSI', bankDisplayName: dual.syariah.bankIdentity || 'BSI' };
    }
  } catch (e) {}
  if (!Object.keys(migrated).length) {
    try {
      const single = JSON.parse(localStorage.getItem(LEGACY_AGENT_PROFILE_KEY) || 'null');
      if (single && typeof single === 'object') {
        const cat = inferBankCategory(single.bankIdentity);
        const id = cat === 'syariah' ? 'bank-bsi' : 'bank-bri';
        migrated[id] = { ...single, id, category: cat, bankIdentity: single.bankIdentity || (cat === 'syariah' ? 'BSI' : 'BRI / BRILink'), bankDisplayName: single.bankIdentity || (cat === 'syariah' ? 'BSI' : 'BRI / BRILink') };
      }
    } catch (e) {}
  }
  const finalProfiles = Object.keys(migrated).length ? migrated : getDefaultMultiBankProfiles();
  saveAllAgentProfiles(finalProfiles);
  return finalProfiles;
}
function getActiveBankProfile() {
  const profiles = readAgentProfiles();
  if (profiles[activeBankId]) return profiles[activeBankId];
  const firstKey = Object.keys(profiles)[0];
  if (firstKey) { activeBankId = firstKey; return profiles[firstKey]; }
  const fallback = getDefaultMultiBankProfiles();
  saveAllAgentProfiles(fallback);
  activeBankId = 'bank-bri';
  return fallback['bank-bri'];
}
function getActiveBankLabel() {
  const p = getActiveBankProfile();
  return String(p.bankDisplayName || p.bankIdentity || 'BRI / BRILink');
}

function getCardFooterBrandLabel() {
  const label = getActiveBankLabel().trim();
  const up = label.toUpperCase();
  if (!label || up === 'BRI' || up === 'BRILINK' || up === 'BRI / BRILINK') {
    return 'BRILINK SMART AGENT';
  }
  const cleanBank = label.replace(/\s*AGEN.*$/i, '').trim().toUpperCase();
  return `${cleanBank} SMART AGENT`;
}
function setActiveBankId(value, persist = true) {
  if (!value) return;
  activeBankId = value;
  if (persist) {
    try { localStorage.setItem(ACTIVE_BANK_STORAGE_KEY, value); } catch (e) {}
  }
  const profiles = readAgentProfiles();
  if (!profiles[value]) {
    activeBankId = Object.keys(profiles)[0] || 'bank-bri';
    if (persist) {
      try { localStorage.setItem(ACTIVE_BANK_STORAGE_KEY, activeBankId); } catch (e) {}
    }
  }
}
function recordBankId(name, row) {
  const explicit = row?.bankId;
  if (explicit && explicit !== 'unidentified') {
    if (explicit === 'conventional') return 'bank-bri';
    if (explicit === 'syariah') return 'bank-bsi';
    return explicit;
  }
  const identityText = row?.agentIdentity?.bankIdentity || row?.bankIdentity || '';
  if (identityText) {
    const profiles = readAgentProfiles();
    const matched = Object.values(profiles).find(p =>
      String(p.bankIdentity).toLowerCase() === String(identityText).toLowerCase() ||
      String(p.bankDisplayName).toLowerCase() === String(identityText).toLowerCase()
    );
    if (matched) return matched.id;
    return inferBankCategory(identityText) === 'syariah' ? 'bank-bsi' : 'bank-bri';
  }
  return 'unidentified';
}
const LOCK_STORAGE_KEY = 'brilink-v044-trial-lock';

let currentCardId = null;
let activePreviewCard = null;
let cardFormMode = 'new';
let continueToTransactionAfterSave = false;
let checkedMarks = [];
let activeRightTab = 'all';
let cardSearchQuery = '';
let txSearchQuery = '';
let txTypeFilter = 'ALL';
let txDateFilter = '';
let currentWorkspaceTheme = 'sky';
let checklistExpanded = false;
let cardFormExpanded = true;
let lastReceiptHtml = '';
let lastReceiptContext = null;
let lastReportWaText = '';
let lastReportData = null;
let reportRecipientMode = 'owner';
let ownerWaPhone = '';
let staffWaPhone = '';
let appPassHash = '';
let appRecoveryHash = '';
let appPassEnabled = false;
let isAppUnlocked = true;
let autoLockMinutes = 0;
let idleTimerId = null;
let trialLimitLocked = false;
let trialLockReason = '';
let isSavingTx = false;

function genId(prefix = 'id') {
  try {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
  } catch (e) {}
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

const WORKSPACE_THEMES = {
  sky: { name: 'Biru Langit', bg: '#cfe3fa', panel: '#e8f2fe', panelBorder: '#9ec2ec', inputBg: '#f7fbff', cardBg: '#eef6ff', accent: '#0b5da8', accentSoft: '#d4e6fc', accentText: '#0d3f73', metricBg: '#dcebfb', headGrad: 'linear-gradient(120deg,#073b70,#0877bd)' },
  mint: { name: 'Hijau Mint', bg: '#c7ebdc', panel: '#e4f6ee', panelBorder: '#8fd1b6', inputBg: '#f5fcf9', cardBg: '#ecf9f3', accent: '#0b7a55', accentSoft: '#cdeee0', accentText: '#094d36', metricBg: '#d5f1e5', headGrad: 'linear-gradient(120deg,#06523b,#0e8c64)' },
  amber: { name: 'Krem Hangat', bg: '#f3dfc0', panel: '#fbf0de', panelBorder: '#dfba82', inputBg: '#fffaf2', cardBg: '#fdf5e8', accent: '#b45309', accentSoft: '#f7e1be', accentText: '#6e3105', metricBg: '#f6e5c8', headGrad: 'linear-gradient(120deg,#78350f,#c2590a)' },
  lavender: { name: 'Ungu Lembut', bg: '#dfd4f7', panel: '#f1ebfc', panelBorder: '#b9a2eb', inputBg: '#faf7ff', cardBg: '#f5f0fe', accent: '#5b21b6', accentSoft: '#e2d5fa', accentText: '#3b127a', metricBg: '#e6dbfb', headGrad: 'linear-gradient(120deg,#3b0764,#6d28d9)' },
  slate: { name: 'Abu-Abu Modern', bg: '#cfd8e3', panel: '#e6ecf2', panelBorder: '#9fb0c4', inputBg: '#f6f8fb', cardBg: '#eef2f6', accent: '#1e293b', accentSoft: '#d5dee8', accentText: '#0f172a', metricBg: '#dce4ed', headGrad: 'linear-gradient(120deg,#0f172a,#334155)' }
};

const BANK_LIST = ['BRI', 'BCA', 'Mandiri', 'BNI', 'BSI (Bank Syariah Indonesia)', 'BTN', 'CIMB Niaga', 'Danamon', 'PermataBank', 'Bank Mega', 'SeaBank', 'Bank Jago', 'BJB', 'Bank Jateng', 'Bank Jatim', 'Bank DKI', 'Lainnya'];

const TX_META_CONFIG = {
  'Transfer': { label1: 'Bank tujuan', type1: 'select', options1: BANK_LIST, label2: 'No. rekening tujuan', placeholder2: 'Contoh: 1234567890 a.n. Budi' },
  'Tarik tunai': { label1: 'Bank / kartu sumber', type1: 'select', options1: BANK_LIST, label2: 'No. rekening / kartu (opsional)', placeholder2: '4 digit terakhir / no. rek' },
  'Setor tunai': { label1: 'Bank sumber / tujuan setor', type1: 'select', options1: BANK_LIST, label2: 'No. rekening setor', placeholder2: 'No. rekening tujuan setor' },
  'Pembayaran tagihan': { label1: 'Jenis tagihan', type1: 'select', options1: ['Listrik PLN (Pascabayar)', 'PDAM / Air', 'BPJS Kesehatan', 'Cicilan / Multifinance', 'Internet / WiFi (IndiHome, dll)', 'Pajak / PBB / Samsat', 'Kartu Kredit / Pascabayar HP', 'Lainnya'], label2: 'ID Pelanggan / No. Tagihan', placeholder2: 'Nomor meter / ID pelanggan' },
  'Pembelian pulsa / token': { label1: 'Produk pulsa / token', type1: 'select', options1: ['Token Listrik PLN', 'Pulsa Telkomsel', 'Pulsa Indosat', 'Pulsa XL / Axis', 'Pulsa Tri / Smartfren', 'Paket Data', 'Lainnya'], label2: 'Nomor HP / ID Meter PLN', placeholder2: '08… atau nomor meter' },
  'Top up e-wallet': { label1: 'Nama e-wallet', type1: 'select', options1: ['DANA', 'OVO', 'GoPay', 'ShopeePay', 'LinkAja', 'BRIZZI / e-Money', 'Lainnya'], label2: 'Nomor HP / ID E-Wallet', placeholder2: '08… / nomor kartu' },
  'Lainnya': { label1: 'Kategori keperluan', type1: 'text', placeholder1: 'Contoh: Kirim paket / administrasi', label2: 'Nomor referensi / keterangan', placeholder2: 'Nomor referensi / catatan' }
};

const fields = ['bankIdentity', 'storeName', 'agent', 'agentNo', 'agentPhone', 'address', 'customer', 'phone', 'count', 'theme', 'reward', 'slogan'];
const AGENT_NO_PREFIX = {
  'BRI / BRILink': 'BRILINK',
  BRI: 'BRILINK',
  BRILink: 'BRILINK',
  BNI: 'AGEN46',
  'Bank Mandiri': 'MANDIRI',
  Mandiri: 'MANDIRI',
  BSI: 'BSI',
  BCA: 'BCA',
  BTN: 'BTN',
  'Bank Jatim': 'JATIM',
  'Bank Jateng': 'JATENG',
  'Bank lainnya': 'AGEN',
  'Bank syariah lainnya': 'SYARIAH'
};

function getBankAgentPrefix(rawBank) {
  const label = String(rawBank || getActiveBankLabel() || $('bankIdentity')?.value || 'BRI / BRILink').trim();
  if (AGENT_NO_PREFIX[label]) return AGENT_NO_PREFIX[label];
  const upper = label.toUpperCase();
  if (upper.includes('BRI')) return 'BRILINK';
  if (upper.includes('BNI')) return 'AGEN46';
  if (upper.includes('MANDIRI')) return 'MANDIRI';
  if (upper.includes('BSI')) return 'BSI';
  if (upper.includes('BCA')) return 'BCA';
  if (upper.includes('BTN')) return 'BTN';
  if (upper.includes('JATIM')) return 'JATIM';
  if (upper.includes('JATENG')) return 'JATENG';
  const cleanWord = upper.replace(/^BANK\s+/i, '').replace(/[^A-Z0-9]+/g, '');
  return cleanWord ? cleanWord.slice(0, 10) : 'AGEN';
}

function syncAgentNumberPrefix(changeExisting = true) {
  const bankLabel = getActiveBankLabel() || $('bankIdentity')?.value || 'BRI / BRILink';
  const prefix = getBankAgentPrefix(bankLabel);
  const input = $('agentNo');
  if (!input) return;
  const oldPrefix = /^(?:[A-Z0-9]{2,12})-/i;
  const current = String(input.value || '').trim();
  input.placeholder = `${prefix}-001`;
  if (!current) return;
  if (changeExisting) {
    if (oldPrefix.test(current)) {
      const suffix = current.replace(oldPrefix, '').trim();
      input.value = suffix ? `${prefix}-${suffix}` : `${prefix}-`;
    } else if (/^\d+$/.test(current)) {
      input.value = `${prefix}-${current}`;
    }
  }
}
const TX_TYPES = ['Transfer', 'Tarik tunai', 'Setor tunai', 'Pembayaran tagihan', 'Pembelian pulsa / token', 'Top up e-wallet', 'Lainnya'];
const money = n => 'Rp' + (Number(n) || 0).toLocaleString('id-ID');

let db = null;
const memFallback = { cards: [], transactions: [], rates: [], cashbook: [], expenses: [] };

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function showToast(msg, type = 'info', ms = 3800) {
  const host = $('toastContainer');
  if (!host) { console.log(msg); return; }
  const item = document.createElement('div');
  item.className = `toast-item toast-${type}`;
  item.textContent = String(msg || '');
  host.appendChild(item);
  requestAnimationFrame(() => item.classList.add('show'));
  setTimeout(() => { item.classList.remove('show'); setTimeout(() => item.remove(), 260); }, ms);
}

function loadTeamContacts() {
  try {
    const raw = localStorage.getItem('brilink-team-wa-v055');
    if (raw) {
      const data = JSON.parse(raw);
      ownerWaPhone = String(data.ownerWa || '').trim();
      staffWaPhone = String(data.staffWa || '').trim();
      if (['owner', 'staff', 'both'].includes(data.defaultMode)) reportRecipientMode = data.defaultMode;
    }
  } catch (e) {}
  if ($('ownerWaInput')) $('ownerWaInput').value = ownerWaPhone;
  if ($('staffWaInput')) $('staffWaInput').value = staffWaPhone;
  if ($('reportRecipientSelect')) $('reportRecipientSelect').value = reportRecipientMode;
  updateReportTargetHint();
}

function saveTeamContacts() {
  ownerWaPhone = ($('ownerWaInput')?.value || '').trim();
  staffWaPhone = ($('staffWaInput')?.value || '').trim();
  const sel = $('reportRecipientSelect')?.value;
  if (['owner', 'staff', 'both'].includes(sel)) reportRecipientMode = sel;
  try {
    localStorage.setItem('brilink-team-wa-v055', JSON.stringify({
      ownerWa: ownerWaPhone,
      staffWa: staffWaPhone,
      defaultMode: reportRecipientMode
    }));
  } catch (e) {}
  updateReportTargetHint();
  showToast('Nomor WA pemilik & karyawan/yang kerja tersimpan.', 'success', 3200);
}

function getSelectedReportTarget() {
  const mode = $('reportRecipientSelect')?.value || reportRecipientMode || 'owner';
  const ownerNorm = normalizeWaPhone(ownerWaPhone);
  const staffNorm = normalizeWaPhone(staffWaPhone);
  if (mode === 'both') {
    return {
      mode: 'both',
      roleLabel: 'Pemilik & Karyawan',
      rawPhone: [ownerWaPhone, staffWaPhone].filter(Boolean).join(' & '),
      waPhone: ownerNorm || staffNorm,
      ownerPhone: ownerNorm,
      staffPhone: staffNorm
    };
  }
  if (mode === 'staff') {
    return {
      mode: 'staff',
      roleLabel: 'HP Karyawan / Yang Kerja',
      rawPhone: staffWaPhone,
      waPhone: staffNorm,
      otherRoleLabel: 'HP Pemilik',
      otherPhone: ownerNorm
    };
  }
  return {
    mode: 'owner',
    roleLabel: 'HP Pemilik',
    rawPhone: ownerWaPhone,
    waPhone: ownerNorm,
    otherRoleLabel: 'HP Karyawan / Yang Kerja',
    otherPhone: staffNorm
  };
}

function updateReportTargetHint() {
  const hintEl = $('reportTargetHint');
  if (!hintEl) return;
  const target = getSelectedReportTarget();
  const ownerTxt = normalizeWaPhone(ownerWaPhone) ? ownerWaPhone : 'belum diisi';
  const staffTxt = normalizeWaPhone(staffWaPhone) ? staffWaPhone : 'belum diisi';
  let activeTxt = '';
  if (target.mode === 'both') {
    activeTxt = (target.ownerPhone || target.staffPhone)
      ? `Pemilik (${ownerTxt}) & Karyawan (${staffTxt})`
      : 'Pemilik & Karyawan (nomor HP belum diisi)';
  } else {
    activeTxt = target.waPhone ? `${target.roleLabel} (${target.rawPhone})` : `${target.roleLabel} (belum diisi — pilih kontak di WhatsApp)`;
  }
  hintEl.textContent = `Tujuan kirim WhatsApp saat ini: ${activeTxt}. Tersimpan — Pemilik: ${ownerTxt} · Karyawan/Yang kerja: ${staffTxt}.`;
}

async function hashSecret(plain, salt = 'brilink-v044') {
  const text = String(plain || '');
  try {
    if (window.crypto && window.crypto.subtle) {
      const buf = new TextEncoder().encode(`${salt}:${text}`);
      const digest = await window.crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
  } catch (e) {}
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return 'fnv1a_' + (h >>> 0).toString(16);
}

function loadTrialLockState() {
  try {
    if (isAdminUnlockedSession() || isDesktopAdminDevice()) {
      trialLimitLocked = false;
      trialLockReason = '';
      isAppUnlocked = true;
      return;
    }
    if (isAdminUnlockedSession() || isDesktopAdminDevice()) {
      trialLimitLocked = false;
      trialLockReason = '';
      try { localStorage.removeItem(LOCK_STORAGE_KEY); } catch (e) {}
      return;
    }
    const bound = getValidBoundLicense();
    if (bound && !bound.expired) {
      trialLimitLocked = false;
      trialLockReason = '';
      try { localStorage.removeItem(LOCK_STORAGE_KEY); } catch (e) {}
      return;
    }
    if (bound && bound.expired) {
      trialLimitLocked = true;
      trialLockReason = getLicenseExpiryMessage();
      try { localStorage.setItem(LOCK_STORAGE_KEY, JSON.stringify({ locked: true, reason: trialLockReason })); } catch (e) {}
      return;
    }
    const raw = localStorage.getItem(LOCK_STORAGE_KEY);
    if (!raw) { trialLimitLocked = false; trialLockReason = ''; return; }
    const st = JSON.parse(raw);
    trialLimitLocked = Boolean(st.locked);
    trialLockReason = String(st.reason || '');
  } catch (e) { trialLimitLocked = false; trialLockReason = ''; }
}

const ADMIN_SESSION_STORAGE_KEY = 'brilink-admin-unlocked-v1';

function isAdminUnlockedSession() {
  // Hapus sesi admin lama yang sebelumnya dapat dibuka dengan kunci di sisi pembeli.
  try { localStorage.removeItem(ADMIN_SESSION_STORAGE_KEY); } catch (e) {}
  return false;
}

function setAdminUnlockedSession(active = false) {
  try { localStorage.removeItem(ADMIN_SESSION_STORAGE_KEY); } catch (e) {}
}

const OWNER_DEVICE_IDS = ['BRK-B72FC30B'];

function getCurrentNormalizedDeviceId() {
  try {
    if (typeof getOrCreateDeviceId === 'function') {
      return String(getOrCreateDeviceId() || '').trim().toUpperCase();
    }
  } catch (e) {}
  return '';
}

function isOwnerDevice() {
  const curId = getCurrentNormalizedDeviceId();
  return Boolean(curId && OWNER_DEVICE_IDS.includes(curId));
}

function isDesktopAdminDevice() {
  return isOwnerDevice();
}

function activateAdminMode(labelMsg = 'Mode Admin aktif — akses penuh terbuka.') {
  setAdminUnlockedSession(true);
  showToast(labelMsg, 'success', 4200);
}

const LICENSE_PLANS = {
  monthly: {
    id: 'monthly',
    label: 'Paket Bulanan',
    price: 15000,
    priceText: 'Rp15.000',
    periodText: '/ 30 hari',
    days: 30,
    prefix: 'BRK30'
  },
  yearly: {
    id: 'yearly',
    label: 'Paket Tahunan',
    price: 99000,
    priceText: 'Rp99.000',
    periodText: '/ 365 hari',
    days: 365,
    prefix: 'BRK365'
  },
  lifetime: {
    id: 'lifetime',
    label: 'Paket Jual Putus',
    price: 149000,
    priceText: 'Rp149.000',
    periodText: 'Sekali bayar · Permanen',
    days: 36500,
    prefix: 'BRKLIFE'
  }
};
const DEVICE_ID_STORAGE_KEY = 'brilink-device-id-v1';
const LICENSE_STATE_STORAGE_KEY = 'brilink-license-binding-v1';
const LICENSE_PUBLIC_KEY_SPKI = 'MCowBQYDK2VwAyEA1SF6/zCj4Va2NlsxO480u7QWgNfK2d+SOSPfiEejAv4=';
let activationPromptDismissed = false;
let signedLicenseVerified = false;

function getOrCreateDeviceId() {
  try {
    let devId = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (devId && /^BRK-[A-Z0-9]{8}$/.test(devId)) return devId;
    const rand = Array.from(window.crypto ? window.crypto.getRandomValues(new Uint8Array(4)) : [0x1a, 0x2b, 0x3c, 0x4d])
      .map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    devId = `BRK-${rand}`;
    localStorage.setItem(DEVICE_ID_STORAGE_KEY, devId);
    return devId;
  } catch (e) {
    return 'BRK-LOCAL001';
  }
}

function normalizeLicensePlanKey(planKey) {
  if (planKey === 'lifetime') return 'lifetime';
  if (planKey === 'yearly') return 'yearly';
  return 'monthly';
}

function getLicensePlanConfig(planKey) {
  const key = normalizeLicensePlanKey(planKey);
  return { key, ...LICENSE_PLANS[key] };
}

function base64UrlToBytes(value) {
  const normalized = String(value || '').replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - normalized.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, ch => ch.charCodeAt(0));
}

function expandShortPlanKey(shortOrFull) {
  if (shortOrFull === 'l' || shortOrFull === 'lifetime') return 'lifetime';
  if (shortOrFull === 'y' || shortOrFull === 'yearly') return 'yearly';
  if (shortOrFull === 'm' || shortOrFull === 'monthly') return 'monthly';
  return null;
}

function decodePlanCode(codeOrKey) {
  if (codeOrKey === 2 || codeOrKey === 'l' || codeOrKey === 'lifetime') return 'lifetime';
  if (codeOrKey === 1 || codeOrKey === 'y' || codeOrKey === 'yearly') return 'yearly';
  if (codeOrKey === 0 || codeOrKey === 'm' || codeOrKey === 'monthly') return 'monthly';
  return null;
}

async function verifySignedActivationCode(code, expectedDeviceId, allowExpired = false) {
  try {
    const parts = String(code || '').trim().split('.');
    if (parts.length !== 3 || parts[0] !== 'SBA1') return null;
    const payloadBytes = base64UrlToBytes(parts[1]);
    const signature = base64UrlToBytes(parts[2]);
    const raw = JSON.parse(new TextDecoder().decode(payloadBytes));

    let devId = '';
    let planKey = null;
    let issuedAt = NaN;
    let expiresAt = NaN;
    let nonce = '';

    if (Array.isArray(raw) && raw[0] === 1 && raw.length >= 6) {
      const suffix = String(raw[1] || '').trim().toUpperCase();
      if (!/^[A-Z0-9]{8}$/.test(suffix)) return null;
      devId = `BRK-${suffix}`;
      planKey = decodePlanCode(raw[2]);
      const issuedHour = Number(raw[3]);
      const days = Number(raw[4]);
      nonce = String(raw[5] || '');
      if (!Number.isFinite(issuedHour) || !Number.isFinite(days)) return null;
      issuedAt = issuedHour * 3600000;
      expiresAt = planKey === 'lifetime' ? 0 : issuedAt + days * 86400000;
    } else if (raw && typeof raw === 'object') {
      const isCompact = raw.v === 1 && raw.p === 'S';
      const isLegacy = raw.version === 1 && raw.product === 'SMART_BANK_AGEN';
      if (!isCompact && !isLegacy) return null;
      devId = String(isCompact ? raw.d : raw.deviceId || '').toUpperCase();
      planKey = decodePlanCode(isCompact ? raw.k : raw.planKey);
      issuedAt = isCompact ? Number(raw.i) * 1000 : Number(raw.issuedAt);
      expiresAt = isCompact
        ? (Number(raw.e) === 0 ? 0 : Number(raw.e) * 1000)
        : Number(raw.expiresAt);
      nonce = isCompact ? String(raw.n || '') : String(raw.nonce || '');
    } else {
      return null;
    }

    if (!/^BRK-[A-Z0-9]{8}$/.test(devId)) return null;
    if (devId !== String(expectedDeviceId || '').toUpperCase()) return null;
    if (!planKey) return null;
    if (!Number.isFinite(issuedAt) || !Number.isFinite(expiresAt)) return null;
    if (issuedAt > Date.now() + 2 * 3600000) return null;

    if (planKey === 'lifetime') {
      if (expiresAt !== 0) return null;
    } else if (!allowExpired && expiresAt <= Date.now()) {
      return null;
    }

    const publicKey = await crypto.subtle.importKey(
      'spki', Uint8Array.from(atob(LICENSE_PUBLIC_KEY_SPKI), c => c.charCodeAt(0)),
      { name: 'Ed25519' }, false, ['verify']
    );
    const valid = await crypto.subtle.verify({ name: 'Ed25519' }, publicKey, signature, payloadBytes);
    if (!valid) return null;

    return {
      version: 1,
      product: 'SMART_BANK_AGEN',
      deviceId: devId,
      planKey,
      issuedAt,
      expiresAt,
      nonce
    };
  } catch (e) {
    return null;
  }
}

function getSelectedLicensePlan() {
  const checked = document.querySelector('input[name="licensePlan"]:checked');
  return getLicensePlanConfig(checked?.value);
}

function syncPlanCardHighlight() {
  const { key } = getSelectedLicensePlan();
  document.querySelectorAll('.plan-card').forEach(card => {
    card.classList.toggle('active', card.dataset.plan === key);
  });
  const devId = getOrCreateDeviceId();
  if ($('buyerDeviceIdDisplay')) $('buyerDeviceIdDisplay').textContent = devId;
}

function saveBoundLicense(deviceId, planKey, code) {
  const plan = getLicensePlanConfig(planKey);
  const expiresAt = plan.key === 'lifetime' ? null : Date.now() + plan.days * 24 * 60 * 60 * 1000;
  try {
    localStorage.setItem(LICENSE_STATE_STORAGE_KEY, JSON.stringify({
      deviceId: String(deviceId || '').toUpperCase(),
      planKey: plan.key,
      isLifetime: plan.key === 'lifetime',
      code: String(code || '').toUpperCase(),
      activatedAt: Date.now(),
      expiresAt
    }));
  } catch (e) {}
}

async function verifyStoredBoundLicense() {
  signedLicenseVerified = false;
  try {
    const raw = localStorage.getItem(LICENSE_STATE_STORAGE_KEY);
    if (!raw) return false;
    const lic = JSON.parse(raw);
    if (!lic || Number(lic.signatureVersion) !== 1 || !String(lic.code || '').startsWith('SBA1.')) return false;
    const payload = await verifySignedActivationCode(lic.code, getOrCreateDeviceId(), true);
    if (!payload) return false;
    if (payload.planKey !== lic.planKey) return false;
    if (Number(payload.issuedAt) !== Number(lic.activatedAt)) return false;
    const storedExpiry = lic.planKey === 'lifetime' ? 0 : Number(lic.expiresAt);
    if (Number(payload.expiresAt) !== storedExpiry) return false;
    signedLicenseVerified = true;
    return true;
  } catch (e) {
    signedLicenseVerified = false;
    return false;
  }
}

function getValidBoundLicense() {
  try {
    const raw = localStorage.getItem(LICENSE_STATE_STORAGE_KEY);
    if (!raw) return null;
    const lic = JSON.parse(raw);
    const curDev = getOrCreateDeviceId();
    if (!lic || lic.deviceId !== curDev || !lic.code) return null;
    if (Number(lic.signatureVersion) === 1 && !signedLicenseVerified) return null;
    if (lic.planKey === 'lifetime' || lic.isLifetime) return { ...lic, expired: false };
    if (lic.expiresAt && Date.now() > Number(lic.expiresAt)) return { expired: true, ...lic };
    return lic;
  } catch (e) {
    return null;
  }
}

function getLicenseExpiryMessage() {
  const state = getLicenseTimeState();
  if (!state.license || !state.expired) return '';
  return 'Masa langganan BRILink Smart Agent telah habis. Silakan perpanjang paket dan hubungi admin melalui WhatsApp 085697834766 untuk aktivasi kembali.';
}

function updateSubscriptionNotice() {
  const notice = $('subscriptionExpiryNotice');
  if (!notice) return;
  const state = getLicenseTimeState();
  const isAdmin = isAdminUnlockedSession() || isDesktopAdminDevice();
  if (isAdmin || !state.license || state.expired || state.remainingMs > 24 * 60 * 60 * 1000) {
    notice.classList.add('hidden');
    return;
  }
  const hours = Math.max(1, Math.ceil(state.remainingMs / (60 * 60 * 1000)));
  notice.textContent = `Paket Anda akan habis dalam ${hours} jam. Silakan perpanjang dan hubungi admin WhatsApp 085697834766.`;
  notice.classList.remove('hidden');
}

async function copyTextWithToast(val, label) {
  try {
    await navigator.clipboard.writeText(val);
    showToast(`${label} (${val}) berhasil disalin.`, 'success', 3500);
  } catch (e) {
    showToast(`${label}: ${val}`, 'info', 4500);
  }
}

async function copyTargetAccountNumber() {
  await copyTextWithToast('091901036207538', 'No. Rekening BRI a.n. Ali Mafud');
}

async function copyBuyerDeviceId() {
  await copyTextWithToast(getOrCreateDeviceId(), 'ID HP / Perangkat');
}

function sendPaymentProofToAdminWa() {
  const plan = getSelectedLicensePlan();
  const devId = getOrCreateDeviceId();
  const storeName = ($('storeName')?.value || '').trim() || '-';
  const agentName = ($('agent')?.value || '').trim() || '-';
  const agentNo = ($('agentNo')?.value || '').trim() || '-';
  const msg = [
    '*KONFIRMASI AKTIVASI LISENSI (1 HP = 1 KODE) — BRILINK SMART AGENT*',
    '',
    `ID HP / Perangkat: *${devId}*`,
    `Pilihan Paket: *${plan.label} (${plan.priceText})*`,
    `Transfer ke: *BRI 091901036207538 a.n. Ali Mafud*`,
    `Nama Toko: *${storeName}*`,
    `Nama Agen: *${agentName}*${agentNo !== '-' ? ` (${agentNo})` : ''}`,
    '',
    'Berikut saya lampirkan bukti transfer. Mohon kirimkan *Kode Aktivasi* khusus untuk ID HP tersebut. Terima kasih.'
  ].join('\n');
  const url = `https://wa.me/6285697834766?text=${encodeURIComponent(msg)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
  showToast(`Membuka WhatsApp 085697834766 dengan ID HP ${devId} — lampirkan bukti transfer Anda.`, 'info', 5000);
}


function loadPassConfig() {
  try {
    const bound = getValidBoundLicense();
    if (bound && !bound.expired) {
      appPassHash = '';
      appRecoveryHash = '';
      autoLockMinutes = 0;
      appPassEnabled = false;
      isAppUnlocked = true;
      trialLimitLocked = false;
      trialLockReason = '';
      try { localStorage.removeItem(LOCK_STORAGE_KEY); } catch (e) {}
      return;
    }
    const raw = localStorage.getItem('brilink-app-lock');
    if (!raw) { appPassHash = ''; appRecoveryHash = ''; autoLockMinutes = 0; appPassEnabled = false; isAppUnlocked = true; return; }
    const cfg = JSON.parse(raw);
    appPassHash = String(cfg.hash || '');
    appRecoveryHash = String(cfg.recoveryHash || '');
    autoLockMinutes = Math.max(0, Number(cfg.autoLockMinutes) || 0);
    appPassEnabled = Boolean(cfg.enabled && appPassHash);
    isAppUnlocked = !appPassEnabled;
  } catch (e) { appPassHash = ''; appRecoveryHash = ''; autoLockMinutes = 0; appPassEnabled = false; isAppUnlocked = true; }
}

function savePassConfig(enabled, hash, recoveryHash, autoMins) {
  appPassEnabled = Boolean(enabled && hash);
  appPassHash = appPassEnabled ? String(hash) : '';
  appRecoveryHash = appPassEnabled ? String(recoveryHash || '') : '';
  autoLockMinutes = appPassEnabled ? Math.max(0, Number(autoMins) || 0) : 0;
  isAppUnlocked = !appPassEnabled;
  try { localStorage.setItem('brilink-app-lock', JSON.stringify({ enabled: appPassEnabled, hash: appPassHash, recoveryHash: appRecoveryHash, autoLockMinutes })); } catch (e) {}
  updateLockUi();
  resetIdleTimer();
}

function resetIdleTimer() {
  if (idleTimerId) { clearTimeout(idleTimerId); idleTimerId = null; }
  if (!appPassEnabled || !isAppUnlocked || autoLockMinutes <= 0) return;
  idleTimerId = setTimeout(() => {
    if (appPassEnabled && isAppUnlocked) {
      isAppUnlocked = false;
      updateLockUi();
      showToast(`Aplikasi terkunci otomatis setelah ${autoLockMinutes} menit tidak aktif.`, 'warn', 4000);
    }
  }, autoLockMinutes * 60 * 1000);
}

function updateLockUi() {
  const badge = $('passStatusBadge');
  const btnRemove = $('removePassBtn');
  const btnLockNow = $('lockAppNowBtn');
  const autoSel = $('autoLockSelect');
  if (autoSel) autoSel.value = String(autoLockMinutes || 0);
  if (badge) {
    const autoTxt = appPassEnabled && autoLockMinutes > 0 ? ` · Auto-lock ${autoLockMinutes} mnt` : '';
    badge.textContent = appPassEnabled ? `Kunci Password: AKTIF${autoTxt}` : 'Kunci Password: NONAKTIF';
    badge.classList.toggle('pass-active', appPassEnabled);
  }
  if (btnRemove) btnRemove.classList.toggle('hidden', !appPassEnabled);
  if (btnLockNow) btnLockNow.classList.toggle('hidden', !appPassEnabled);

const ownerMode = isOwnerDevice();
  const boundLic = getValidBoundLicense();
  const licenseExpired = Boolean(!ownerMode && boundLic && boundLic.expired);
  if (ownerMode) {
    trialLimitLocked = false;
    trialLockReason = '';
    isAppUnlocked = true;
    try { localStorage.removeItem(LOCK_STORAGE_KEY); } catch (e) {}
  } else if (boundLic && !licenseExpired) {
    trialLimitLocked = false;
    isAppUnlocked = true;
  } else if (licenseExpired) {
    trialLimitLocked = true;
    trialLockReason = getLicenseExpiryMessage();
  }
  if (typeof syncOwnerGeneratorVisibility === 'function') {
    syncOwnerGeneratorVisibility();
  }
  const needsActivation = !ownerMode && (licenseExpired || trialLimitLocked);
  const shouldLock = (needsActivation && !activationPromptDismissed) || (appPassEnabled && !isAppUnlocked);
  syncPlanCardHighlight();
  updateSubscriptionNotice();
  const ov = $('lockOverlay');
  if (!ov) return;
  ov.classList.toggle('hidden', !shouldLock);

  const trialBanner = $('trialLimitBanner');
  const subBox = $('subscriptionBox');
  const passTitle = $('lockTitle');
  const passDesc = $('lockPassDesc');
  const closeActivationBtn = $('closeActivationPromptBtn');
  if (closeActivationBtn) closeActivationBtn.classList.toggle('hidden', !needsActivation || (appPassEnabled && !isAppUnlocked));

  if (shouldLock) {
    if (trialLimitLocked || licenseExpired) {
      if (subBox) subBox.classList.remove('hidden');
      if (trialBanner) {
        trialBanner.classList.remove('hidden');
        if ($('trialLimitMsg')) {
          $('trialLimitMsg').textContent = licenseExpired
            ? getLicenseExpiryMessage()
            : (trialLockReason || `Sudah memasukkan ${TRIAL_MAX_CUSTOMERS} nama nasabah. Aplikasi terkunci. Pilih paket & kirim bukti transfer + ID HP ke ${ACTIVATION_WA} untuk mendapat kode aktivasi.`);
        }
      }
      if (passTitle) passTitle.textContent = licenseExpired ? 'Masa Langganan Habis — Perpanjang Aktivasi' : 'Batas Uji Coba 20 Nasabah Tercapai';
      if (passDesc) passDesc.innerHTML = licenseExpired
        ? `Paket Anda telah berakhir. Pilih paket perpanjangan, kirim bukti transfer dan ID HP ke admin WhatsApp <strong>${ACTIVATION_WA}</strong>, lalu masukkan kode aktivasi baru.`
        : `Anda telah memasukkan <strong>${TRIAL_MAX_CUSTOMERS} nasabah</strong>. Data lama tetap aman dan masih bisa dilihat. Untuk menambah nasabah baru, kirim ID perangkat ke penjual dan tempelkan kode aktivasi yang diterima:`;
    } else {
      if (trialBanner) trialBanner.classList.add('hidden');
      if (passTitle) passTitle.textContent = 'Kunci Aplikasi';
      if (passDesc) passDesc.innerHTML = 'Masukkan password untuk membuka <strong>BRILink Smart Agent</strong>.';
    }
    if ($('unlockPassInput')) { $('unlockPassInput').value = ''; setTimeout(() => $('unlockPassInput')?.focus(), 60); }
    if ($('unlockErrorMsg')) $('unlockErrorMsg').textContent = '';
    if ($('recoveryResetBox')) $('recoveryResetBox').classList.add('hidden');
  }
}

async function handleSetOrChangePass() {
  const p1 = ($('newPassInput')?.value || '').trim();
  const p2 = ($('confirmPassInput')?.value || '').trim();
  const rec = ($('recoveryCodeInput')?.value || '').trim();
  const mins = Math.max(0, Number($('autoLockSelect')?.value) || 0);
  if (p1.length < 4) { showToast('Password minimal 4 karakter.', 'error'); return; }
  if (p1 !== p2) { showToast('Konfirmasi password tidak sama.', 'error'); return; }
  if (rec.length < 4) { showToast('Kode pemulihan (lupa password) wajib diisi minimal 4 karakter.', 'error'); return; }
  const h = await hashSecret(p1, 'brilink-pass');
  const rh = await hashSecret(rec.toLowerCase(), 'brilink-recovery');
  savePassConfig(true, h, rh, mins);
  isAppUnlocked = true;
  updateLockUi();
  resetIdleTimer();
  if ($('newPassInput')) $('newPassInput').value = '';
  if ($('confirmPassInput')) $('confirmPassInput').value = '';
  if ($('recoveryCodeInput')) $('recoveryCodeInput').value = '';
  showToast('Password & kode pemulihan diaktifkan.', 'success', 4200);
}

function handleRemovePass() {
  if (!appPassEnabled) return;
  if (!confirm('Nonaktifkan kunci password di perangkat ini?')) return;
  savePassConfig(false, '', '', 0);
  showToast('Kunci password dinonaktifkan.', 'info');
}

function handleLockAppNow() {
  if (!appPassEnabled) return;
  isAppUnlocked = false;
  updateLockUi();
}

async function handleUnlockSubmit(e) {
  if (e) e.preventDefault();
  const entered = ($('unlockPassInput')?.value || '').trim();
  if (!entered) {
    if ($('unlockErrorMsg')) $('unlockErrorMsg').textContent = `Masukkan password terlebih dahulu (hubungi ${ACTIVATION_WA} jika belum memiliki password).`;
    return;
  }
  if (appPassEnabled && appPassHash) {
    const h = await hashSecret(entered, 'brilink-pass');
    if (h === appPassHash) {
      isAppUnlocked = true;
      persistTrialLock(false, '');
      updateLockUi();
      resetIdleTimer();
      showToast('Aplikasi berhasil dibuka.', 'success', 2600);
      return;
    }
  }
  const upperEntered = entered.toUpperCase();
  const curDev = getOrCreateDeviceId();
  if (upperEntered.startsWith('SBA1.')) {
    const signedLicense = await verifySignedActivationCode(upperEntered, curDev);
    if (signedLicense) {
      const planKey = signedLicense.planKey;
      saveBoundLicense(curDev, planKey, upperEntered);
      try {
        const stored = JSON.parse(localStorage.getItem(LICENSE_STATE_STORAGE_KEY) || '{}');
        stored.activatedAt = Number(signedLicense.issuedAt);
        stored.expiresAt = planKey === 'lifetime' ? null : Number(signedLicense.expiresAt);
        stored.signatureVersion = 1;
        localStorage.setItem(LICENSE_STATE_STORAGE_KEY, JSON.stringify(stored));
      } catch (e) {}
      signedLicenseVerified = true;
      activationPromptDismissed = false;
      isAppUnlocked = true;
      persistTrialLock(false, '');
      updateLockUi();
      resetIdleTimer();
      showToast(`Aktivasi berhasil: ${LICENSE_PLANS[planKey].label}.`, 'success', 4500);
      return;
    }
    if ($('unlockErrorMsg')) $('unlockErrorMsg').textContent = `Kode aktivasi tidak valid, kedaluwarsa, atau bukan untuk ID perangkat ini (${curDev}).`;
    if ($('unlockPassInput')) $('unlockPassInput').select();
    return;
  }
  if (/^BRK-[A-Z0-9]{6,10}$/.test(upperEntered)) {
    if ($('unlockErrorMsg')) $('unlockErrorMsg').textContent = `Itu ID Perangkat, bukan kode aktivasi. Kirim ID tersebut kepada penjual dan masukkan kode SBA1 yang diterima.`;
    if ($('unlockPassInput')) $('unlockPassInput').select();
    return;
  }

  if ($('unlockErrorMsg')) $('unlockErrorMsg').textContent = `Password salah atau belum sesuai. Hubungi ${ACTIVATION_WA} untuk mendapatkan password.`;
  if ($('unlockPassInput')) $('unlockPassInput').select();
}

async function handleRecoveryResetPass() {
  if (!appRecoveryHash) {
    if ($('unlockErrorMsg')) $('unlockErrorMsg').textContent = `Kode pemulihan belum diatur. Hubungi ${ACTIVATION_WA} untuk bantuan password.`;
    return;
  }
  const code = ($('unlockRecoveryInput')?.value || '').trim().toLowerCase();
  const newP = ($('unlockNewPassInput')?.value || '').trim();
  if (!code) { if ($('unlockErrorMsg')) $('unlockErrorMsg').textContent = 'Masukkan kode pemulihan terlebih dahulu.'; return; }
  if (newP.length < 4) { if ($('unlockErrorMsg')) $('unlockErrorMsg').textContent = 'Password baru minimal 4 karakter.'; return; }
  const rh = await hashSecret(code, 'brilink-recovery');
  if (rh !== appRecoveryHash) { if ($('unlockErrorMsg')) $('unlockErrorMsg').textContent = 'Kode pemulihan tidak cocok.'; return; }
  const nh = await hashSecret(newP, 'brilink-pass');
  savePassConfig(true, nh, appRecoveryHash, autoLockMinutes);
  isAppUnlocked = true;
  persistTrialLock(false, '');
  updateLockUi();
  resetIdleTimer();
  if ($('unlockRecoveryInput')) $('unlockRecoveryInput').value = '';
  if ($('unlockNewPassInput')) $('unlockNewPassInput').value = '';
  showToast('Password berhasil direset dengan kode pemulihan.', 'success', 4000);
}

function formatTxDetail(t) {
  if (!t) return '';
  if (t.detailText) return t.detailText;
  const p = [t.detailPrimary, t.detailSecondary].filter(Boolean);
  return p.join(' · ');
}

function renderTxDynamicFields() {
  const type = $('txType')?.value || 'Transfer';
  const cfg = TX_META_CONFIG[type] || TX_META_CONFIG['Lainnya'];
  const box = $('txDynamicFields');
  if (!box) return;
  const f1 = cfg.type1 === 'select'
    ? `<select id="txDetail1">${cfg.options1.map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join('')}</select>`
    : `<input id="txDetail1" type="text" inputmode="text" placeholder="${esc(cfg.placeholder1 || '')}">`;
  box.innerHTML = `<div class="field"><label for="txDetail1">${esc(cfg.label1)}</label>${f1}</div><div class="field"><label for="txDetail2">${esc(cfg.label2)}</label><input id="txDetail2" type="text" inputmode="numeric" pattern="[0-9]*" placeholder="${esc(cfg.placeholder2 || '')}"></div>`;
}

function applyWorkspaceTheme(themeKey) {
  const t = WORKSPACE_THEMES[themeKey] || WORKSPACE_THEMES.sky;
  currentWorkspaceTheme = WORKSPACE_THEMES[themeKey] ? themeKey : 'sky';
  const root = document.documentElement.style;
  root.setProperty('--bg', t.bg);
  root.setProperty('--panel', t.panel);
  root.setProperty('--panel-border', t.panelBorder);
  root.setProperty('--input-bg', t.inputBg);
  root.setProperty('--card-bg', t.cardBg);
  root.setProperty('--accent', t.accent);
  root.setProperty('--accent-soft', t.accentSoft);
  root.setProperty('--accent-text', t.accentText);
  root.setProperty('--metric-bg', t.metricBg);
  root.setProperty('--head-grad', t.headGrad);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', t.accent);
  document.querySelectorAll('[data-ws-theme]').forEach(btn => {
    const active = btn.dataset.wsTheme === currentWorkspaceTheme;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  try { localStorage.setItem('brilink-ws-theme', currentWorkspaceTheme); } catch (e) {}
}

function setChecklistExpanded(expanded, forceForPrint = false) {
  checklistExpanded = Boolean(expanded);
  const box = $('checklistCollapseBox');
  const btn = $('toggleChecklistBtn');
  if (box) {
    const shouldShow = checklistExpanded || forceForPrint;
    box.classList.toggle('checklist-hidden', !shouldShow);
  }
  if (btn) {
    btn.textContent = checklistExpanded ? 'Sembunyikan kotak checklist' : 'Tampilkan kotak checklist';
    btn.setAttribute('aria-expanded', String(checklistExpanded));
  }
}

function setCardFormExpanded(expanded) {
  cardFormExpanded = Boolean(expanded);
  const box = $('cardFormCollapseBox');
  const btn = $('toggleCardFormBtn');
  if (box) { box.classList.toggle('card-form-hidden', !cardFormExpanded); }
  if (btn) {
    btn.textContent = cardFormExpanded ? 'Sembunyikan form' : 'Tampilkan form data kartu nasabah';
    btn.setAttribute('aria-expanded', String(cardFormExpanded));
  }
}

function openDB() {
  return new Promise(resolve => {
    if (!window.indexedDB) { resolve(null); return; }
    try {
      const r = indexedDB.open(DB_NAME, 4);
      r.onupgradeneeded = event => {
        const d = r.result, tx = r.transaction;
        if (!d.objectStoreNames.contains('cards')) d.createObjectStore('cards', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('transactions')) d.createObjectStore('transactions', { keyPath: 'id' });
        if (d.objectStoreNames.contains('rates') && event.oldVersion < 3) {
          const oldRates = tx.objectStore('rates');
          const migratedRates = [];
          oldRates.openCursor().onsuccess = e => {
            const c = e.target.result;
            if (c) { migratedRates.push(c.value); c.continue(); }
            else {
              d.deleteObjectStore('rates');
              const fresh = d.createObjectStore('rates', { keyPath: 'id' });
              migratedRates.forEach(v => fresh.put({ ...v, bankId:'unidentified', id:`unidentified:${v.type}` }));
            }
          };
        } else if (!d.objectStoreNames.contains('rates')) d.createObjectStore('rates', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('cashbook')) d.createObjectStore('cashbook', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('expenses')) d.createObjectStore('expenses', { keyPath: 'id' });
      };
      r.onsuccess = () => { db = r.result; resolve(db); };
      r.onerror = () => { console.warn('IndexedDB fallback:', r.error); db = null; resolve(null); };
      r.onblocked = () => { console.warn('IndexedDB blocked'); db = null; resolve(null); };
    } catch (e) {
      db = null;
      resolve(null);
    }
  });
}

function store(name, mode = 'readonly') {
  return db.transaction(name, mode).objectStore(name);
}

function req(r) {
  return new Promise((a, b) => {
    r.onsuccess = () => a(r.result);
    r.onerror = () => b(r.error);
  });
}

async function all(name, options = {}) {
  const rows = !db ? memFallback[name].slice() : await (async()=>{ try { return await req(store(name).getAll()); } catch(e) { db=null; return memFallback[name].slice(); } })();
  if (options.allBanks) return rows;
  return rows.filter(row => recordBankId(name, row) === activeBankId);
}

async function getOne(name, key) {
  const pk = name === 'rates' ? 'id' : 'id';
  const actualKey = name === 'rates' ? `${activeBankId}:${key}` : key;
  let found;
  if (!db) found = memFallback[name].find(x => x[pk] === actualKey || (name === 'rates' && x.type === key && recordBankId(name,x) === activeBankId)) || null;
  else { try { found = await req(store(name).get(actualKey)); } catch(e) { db=null; found = memFallback[name].find(x => x[pk] === actualKey) || null; } }
  return found && recordBankId(name, found) === activeBankId ? found : null;
}

async function put(name, value) {
  const v = { ...value, bankId: activeBankId };
  if (name === 'rates') v.id = `${activeBankId}:${v.type}`;
  if (name === 'transactions' && !v.agentIdentity) v.agentIdentity = currentAgentProfileFromForm();
  const pk = 'id';
  const idx = memFallback[name].findIndex(x => x[pk] === v[pk]);
  if (idx >= 0) memFallback[name][idx] = v; else memFallback[name].push(v);
  if (!db) return v[pk];
  try { return await req(store(name, 'readwrite').put(v)); } catch(e) { db=null; return v[pk]; }
}

async function del(name, id) {
  const actualKey = name === 'rates' ? `${activeBankId}:${id}` : id;
  memFallback[name] = memFallback[name].filter(x => x.id !== actualKey && !(name === 'rates' && x.type === id && recordBankId(name,x) === activeBankId));
  if (!db) return;
  try { await req(store(name, 'readwrite').delete(actualKey)); } catch(e) { db=null; }
}

async function clearStore(name) {
  const rows = await all(name);
  for (const row of rows) await del(name, name === 'rates' ? row.type : row.id);
}

function bankIdFromIdentity(rawBank) {
  const txt = String(rawBank || '').trim();
  if (!txt) return 'unidentified';
  const profiles = readAgentProfiles();
  const matched = Object.values(profiles).find(
    p => String(p.bankIdentity || '').toLowerCase() === txt.toLowerCase() ||
         String(p.bankDisplayName || '').toLowerCase() === txt.toLowerCase()
  );
  if (matched) return matched.id;
  return inferBankCategory(txt) === 'syariah' ? 'bank-bsi' : 'bank-bri';
}

async function migrateLegacyBankScopes() {
  if (!db) return;
  const rawCards = await req(store('cards').getAll()).catch(()=>[]);
  const cardMap = new Map(rawCards.map(c => [c.id, c]));
  for (const c of rawCards) {
    const explicit = (c.bankId === 'conventional' || c.bankId === 'syariah') ? c.bankId : null;
    const expected = explicit || bankIdFromIdentity(c.bankIdentity) || 'unidentified';
    if (c.bankId !== expected) await putRaw('cards', { ...c, bankId:expected });
  }
  const rawTxs = await req(store('transactions').getAll()).catch(()=>[]);
  for (const t of rawTxs) {
    const linked = cardMap.get(t.customerId);
    const identity = t.agentIdentity || (linked && (linked.bankIdentity || linked.bankId === 'conventional' || linked.bankId === 'syariah') ? {
      bankIdentity: linked.bankIdentity || (linked.bankId === 'syariah' ? 'BSI' : 'BRI'),
      storeName: linked.storeName || '', agent: linked.agent || '', agentNo: linked.agentNo || '', address: linked.address || ''
    } : null);
    const explicit = (t.bankId === 'conventional' || t.bankId === 'syariah') ? t.bankId : null;
    const expected = explicit || bankIdFromIdentity(identity?.bankIdentity || t.bankIdentity) || (linked?.bankId === 'conventional' || linked?.bankId === 'syariah' ? linked.bankId : 'unidentified');
    const next = { ...t, bankId:expected };
    if (!next.agentIdentity && identity) next.agentIdentity = identity;
    if (JSON.stringify(next) !== JSON.stringify(t)) await putRaw('transactions', next);
  }
  for (const name of ['cashbook','expenses']) {
    const rows = await req(store(name).getAll()).catch(()=>[]);
    for (const row of rows) {
      const explicit = (row.bankId === 'conventional' || row.bankId === 'syariah') ? row.bankId : null;
      const expected = explicit || bankIdFromIdentity(row.bankIdentity || row.agentIdentity?.bankIdentity) || 'unidentified';
      if (row.bankId !== expected) await putRaw(name, { ...row, bankId:expected });
    }
  }
  const rates = await req(store('rates').getAll()).catch(()=>[]);
  for (const rate of rates) {
    const expected = (rate.bankId === 'conventional' || rate.bankId === 'syariah') ? rate.bankId : 'unidentified';
    const id = `${expected}:${rate.type}`;
    if (rate.bankId !== expected || rate.id !== id) { if (rate.id && rate.id !== id) await delRaw('rates', rate.id); await putRaw('rates', { ...rate, bankId:expected, id }); }
  }
}

async function putRaw(name, value) {
  const inferredBank = recordBankId(name, value);
  const bankId = (value.bankId === 'conventional' || value.bankId === 'syariah' || value.bankId === 'unidentified') ? value.bankId : inferredBank;
  const v = { ...value, bankId };
  if (name === 'rates' && !v.id) v.id = `${v.bankId}:${v.type}`;
  const idx = memFallback[name].findIndex(x => x.id === v.id);
  if (idx >= 0) memFallback[name][idx] = v; else memFallback[name].push(v);
  if (db) { try { await req(store(name,'readwrite').put(v)); } catch(e) { db=null; } }
}
async function delRaw(name, id) {
  memFallback[name] = memFallback[name].filter(x => x.id !== id);
  if (db) { try { await req(store(name,'readwrite').delete(id)); } catch(e) { db=null; } }
}

function values() {
  const result = {};
  for (const k of fields) {
    const el = document.getElementById(k);
    result[k] = el ? String(el.value ?? '').trim() : '';
  }
  return result;
}

function setRightTab(tab) {
  const allowed = ['all', 'cards', 'finance', 'transactions', 'report'];
  activeRightTab = allowed.includes(tab) ? tab : 'all';
  document.querySelectorAll('[data-right-tab]').forEach(btn => {
    const isActive = btn.dataset.rightTab === activeRightTab;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', String(isActive));
  });
  const panels = {
    cards: $('savedCardsPanel'),
    finance: $('financePanel'),
    transactions: $('transactionPanel'),
    report: $('reportPanel')
  };
  Object.entries(panels).forEach(([key, el]) => {
    if (!el) return;
    if (activeRightTab === 'all' || activeRightTab === key) {
      el.classList.remove('tab-hidden');
    } else {
      el.classList.add('tab-hidden');
    }
  });
}

async function updateActiveCustomerBadge() {
  const rows = await all('cards');
  const found = currentCardId ? rows.find(r => r.id === currentCardId) : null;
  const cycles = Number(found?.completedCycles) || 0;
  const label = found
    ? `Nasabah aktif: ${found.customer || 'Tanpa nama'}${found.phone ? ` · ${found.phone}` : ''}${cycles > 0 ? ` · Siklus ${cycles}x` : ''}`
    : 'Nasabah aktif: Belum dipilih';
  if ($('activeCardBadge')) { $('activeCardBadge').textContent = label; $('activeCardBadge').classList.toggle('has-active', Boolean(found)); }
  if ($('activeTxBadge')) { $('activeTxBadge').textContent = label; $('activeTxBadge').classList.toggle('has-active', Boolean(found)); }
}

function updateCardFormModeUi() {
  const badge = $('cardFormModeBadge');
  const saveBtn = $('saveBtn');
  const cancelBtn = $('cancelEditBtn');
  const isEdit = (cardFormMode === 'edit' && Boolean(currentCardId));
  if (badge) {
    badge.textContent = isEdit ? 'Mode: Edit Data Nasabah' : 'Mode: Tambah Nasabah Baru';
    badge.classList.toggle('edit-mode', isEdit);
  }
  if (saveBtn) {
    saveBtn.textContent = isEdit ? 'Simpan Perubahan' : 'Simpan Nasabah & Lanjut Transaksi';
  }
  if (cancelBtn) {
    cancelBtn.classList.toggle('hidden', !isEdit);
  }
}

function exitCardEditModeToNewCustomer(focusName = true) {
  cardFormMode = 'create';
  currentCardId = '';
  if ($('customer')) $('customer').value = '';
  if ($('phone')) $('phone').value = '';
  updateCardFormModeUi();
  if (focusName && $('customer')) {
    $('customer').focus();
  }
}

const AGENT_NO_PREFIX_MULTI = {
  'BRI / BRILink': 'BRILINK', 'BRI': 'BRILINK', 'BNI': 'AGEN46',
  'Bank Mandiri': 'MANDIRI', 'Mandiri': 'MANDIRI', 'BCA': 'BCA',
  'BTN': 'BTN', 'Bank Jatim': 'JATIM', 'Bank Jateng': 'JATENG',
  'BSI': 'BSI', 'Bank lainnya': 'AGEN', 'Bank syariah lainnya': 'SYARIAH'
};
function currentAgentProfileFromForm(v = values()) {
  const activeProf = getActiveBankProfile();
  const profile = {};

  [
    'bankIdentity',
    'storeName',
    'agent',
    'agentNo',
    'agentPhone',
    'address',
    'count',
    'theme',
    'reward',
    'slogan'
  ].forEach(k => {
    const fallback = {
      bankIdentity: activeProf.bankIdentity || 'BRI / BRILink',
      count: '30',
      theme: 'classic',
      reward: 'Kumpulkan tanda sesuai ketentuan agen',
      slogan: 'Terima kasih telah menjadi nasabah kami'
    };

    profile[k] = String(v[k] ?? fallback[k] ?? '').trim();
  });

  profile.bankDisplayName = activeProf.bankDisplayName || profile.bankIdentity;
  return profile;
}
function saveAgentProfileFromForm(v = values()) {
  const profiles = readAgentProfiles();
  const existing = profiles[activeBankId] || getActiveBankProfile();
  const selectedBank = v.bankIdentity || existing.bankIdentity || 'BRI / BRILink';

  const displayName = (selectedBank === 'Bank lainnya' || selectedBank === 'Bank syariah lainnya')
    ? (existing.bankDisplayName && existing.bankDisplayName !== selectedBank
        ? existing.bankDisplayName
        : selectedBank)
    : selectedBank;

  const updated = {
    ...existing,
    id: activeBankId,
    category: inferBankCategory(selectedBank),
    bankIdentity: selectedBank,
    bankDisplayName: displayName,

    storeName: String(v.storeName || '').trim(),
    agent: String(v.agent || '').trim(),
    agentNo: String(v.agentNo || '').trim(),

    // Nomor telepon toko
    agentPhone: String(v.agentPhone ?? '').trim(),

    address: String(v.address || '').trim(),
    count: String(v.count || '30'),
    theme: String(v.theme || 'classic'),
    reward: String(v.reward || 'Kumpulkan tanda sesuai ketentuan agen'),
    slogan: String(v.slogan || 'Terima kasih telah menjadi nasabah kami'),

    updatedAt: Date.now()
  };

  profiles[activeBankId] = updated;
  saveAllAgentProfiles(profiles);
  updateActiveBankUi(false);

setAgentProfileCollapsed(
    Boolean(updated.storeName && updated.agent && updated.agentNo && updated.agentPhone && updated.address),
    false
  );
  return updated;
}

function loadAgentProfile(profile) {
  if (!profile || typeof profile !== 'object') return false;
  [
  'bankIdentity',
  'storeName',
  'agent',
  'agentNo',
  'agentPhone',
  'address',
  'count',
  'theme',
  'reward',
  'slogan'
].forEach(k => {
    const el = $(k);
    if (!el || profile[k] === undefined || profile[k] === null) return;
    if (k === 'bankIdentity') {
      const targetVal = normalizeBankSelectValue(profile.bankDisplayName || profile.bankIdentity);
      const exists = Array.from(el.options).some(opt => opt.value === targetVal);
      if (!exists && targetVal) {
        const opt = document.createElement('option');
        opt.value = targetVal;
        opt.textContent = targetVal;
        el.appendChild(opt);
      }
      el.value = targetVal;
    } else {
      el.value = String(profile[k]);
    }
  });
syncAgentNumberPrefix(true);
  render();
  setAgentProfileCollapsed(
  Boolean(profile.storeName && profile.agent && profile.agentNo && profile.agentPhone && profile.address),
  false
);
  return true;
}
function renderBankSelectorOptions() {
  const sel = $('activeBankSelect');
  if (!sel) return;
  const profiles = readAgentProfiles();
  const seen = new Set();
  const conv = [];
  const syar = [];

  Object.values(profiles).forEach(p => {
    if (!p || !p.id || seen.has(p.id)) return;
    seen.add(p.id);
    const fixedCat = inferBankCategory(p.bankDisplayName || p.bankIdentity, p.category);
    if (fixedCat === 'syariah') syar.push(p);
    else conv.push(p);
  });

  let html = '';
  if (conv.length) {
    html += `<optgroup label="BANK KONVENSIONAL">` + conv.map(p => `<option value="${esc(p.id)}">${esc(p.bankDisplayName || p.bankIdentity)}${p.storeName ? ` — ${esc(p.storeName)}` : ''}</option>`).join('') + `</optgroup>`;
  }
  if (syar.length) {
    html += `<optgroup label="BANK SYARIAH">` + syar.map(p => `<option value="${esc(p.id)}">${esc(p.bankDisplayName || p.bankIdentity)}${p.storeName ? ` — ${esc(p.storeName)}` : ''}</option>`).join('') + `</optgroup>`;
  }
  sel.innerHTML = html;
  sel.value = activeBankId;
}
function getBankLogoSvg(rawBank) {
  const label = String(rawBank || getActiveBankLabel() || 'BRI / BRILink').trim();
  const up = label.toUpperCase();

  let bg = '#0b5da8';
  let accent = '#f59e0b';
  let text = label.replace(/^BANK\s+/i, '').slice(0, 4).toUpperCase() || 'BANK';
  let sub = 'AGEN';

  if (up.includes('BRI')) {
    bg = '#00529C';
    accent = '#F37021';
    text = 'BRI';
    sub = 'LINK';
  } else if (up.includes('BCA')) {
    bg = '#0060AF';
    accent = '#38BDF8';
    text = 'BCA';
    sub = 'BANK';
  } else if (up.includes('BNI')) {
    bg = '#005E6A';
    accent = '#F15A22';
    text = 'BNI';
    sub = '46';
  } else if (up.includes('MANDIRI')) {
    bg = '#003D79';
    accent = '#FFB700';
    text = 'MDR';
    sub = 'MANDIRI';
  } else if (up.includes('BSI')) {
    bg = '#00A39D';
    accent = '#F8AD3C';
    text = 'BSI';
    sub = 'SYARIAH';
  } else if (up.includes('BTN')) {
    bg = '#00529C';
    accent = '#FFD100';
    text = 'BTN';
    sub = 'BANK';
  } else if (up.includes('JATIM')) {
    bg = '#C8102E';
    accent = '#FFFFFF';
    text = 'BJT';
    sub = 'JATIM';
  } else if (up.includes('JATENG')) {
    bg = '#0D47A1';
    accent = '#E53935';
    text = 'BJG';
    sub = 'JATENG';
  }

  return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
    <rect width="64" height="64" rx="14" fill="${bg}"/>
    <path d="M0 48 L64 38 L64 64 L0 64 Z" fill="${accent}" opacity="0.28"/>
    <rect x="8" y="47" width="48" height="4" rx="2" fill="${accent}"/>
    <text x="32" y="31" text-anchor="middle" fill="#FFFFFF" font-family="system-ui,Segoe UI,Arial,sans-serif" font-weight="900" font-size="18" letter-spacing="0.5">${esc(text)}</text>
    <text x="32" y="42" text-anchor="middle" fill="#E2E8F0" font-family="system-ui,Segoe UI,Arial,sans-serif" font-weight="700" font-size="8.5" letter-spacing="1">${esc(sub)}</text>
  </svg>`;
}

function updateActiveBankUi(showPopup = false) {
  renderBankSelectorOptions();
  const profile = getActiveBankProfile();
  const label = getActiveBankLabel();
  const catText = profile.category === 'syariah' ? 'BANK SYARIAH' : 'BANK KONVENSIONAL';
  if ($('activeBankLogo')) $('activeBankLogo').innerHTML = getBankLogoSvg(label);
  if ($('activeBankLabel')) $('activeBankLabel').textContent = label;
  if ($('activeBankCategoryBadge')) $('activeBankCategoryBadge').textContent = catText;
  if ($('activeBankSelect')) $('activeBankSelect').value = activeBankId;
  if ($('bankIdentity')) {
    const targetVal = normalizeBankSelectValue(profile.bankDisplayName || profile.bankIdentity);
    const exists = Array.from($('bankIdentity').options).some(opt => opt.value === targetVal);
    if (!exists && targetVal) {
      const opt = document.createElement('option');
      opt.value = targetVal;
      opt.textContent = targetVal;
      $('bankIdentity').appendChild(opt);
    }
    $('bankIdentity').value = targetVal;
  }
  if ($('bankWelcomeText')) $('bankWelcomeText').textContent = `ANDA SEDANG MENJADI AGEN ${label.toUpperCase()}`;
  const totalProfiles = Object.keys(readAgentProfiles()).length;
  if ($('deleteActiveBankBtn')) {
    $('deleteActiveBankBtn').disabled = totalProfiles <= 1;
    $('deleteActiveBankBtn').title = totalProfiles <= 1 ? 'Minimal harus ada 1 profil bank aktif' : `Hapus profil ${label}`;
  }
  if (showPopup && $('bankWelcomePopup')) {
    $('bankWelcomePopup').classList.remove('hidden');
    clearTimeout(window.__bankWelcomeTimer);
    window.__bankWelcomeTimer = setTimeout(() => $('bankWelcomePopup')?.classList.add('hidden'), 3600);
  }
}
async function switchActiveBank(nextBankId, showPopup = true) {
  const profiles = readAgentProfiles();
  if (!profiles[nextBankId]) return;
  if (profiles[activeBankId]) {
    const curForm = values();
profiles[activeBankId] = {
  ...profiles[activeBankId],
  storeName: curForm.storeName || profiles[activeBankId].storeName,
  agent: curForm.agent || profiles[activeBankId].agent,
  agentNo: curForm.agentNo || profiles[activeBankId].agentNo,

  agentPhone: curForm.agentPhone !== undefined
    ? String(curForm.agentPhone).trim()
    : (profiles[activeBankId].agentPhone || ''),

  address: curForm.address || profiles[activeBankId].address,
      count: curForm.count || profiles[activeBankId].count,
      theme: curForm.theme || profiles[activeBankId].theme,
      reward: curForm.reward || profiles[activeBankId].reward,
      slogan: curForm.slogan || profiles[activeBankId].slogan
    };
    saveAllAgentProfiles(profiles);
  }
setActiveBankId(nextBankId, true);
  currentCardId = null;
  cardFormMode = 'new';
  resetFormForNextNewCustomer(true);
  loadAgentProfile(getActiveBankProfile());
  updateActiveBankUi(showPopup);
  await refresh();
  await fillCustomerOptions('');
  await renderTransactions();
  await renderReport();
  await renderFinanceSummary();
  showToast(`Bank aktif: ${getActiveBankLabel()}. Seluruh data terpisah & mandiri.`, 'success', 4000);
}
function populateAddBankModalPresets() {
  const cat = $('newBankCategory')?.value || 'conventional';
  const presetSel = $('newBankPreset');
  if (!presetSel) return;
  const list = BANK_CATALOG[cat] || BANK_CATALOG.conventional;
  presetSel.innerHTML = list.map(b => `<option value="${esc(b)}">${esc(b)}</option>`).join('');
  toggleCustomBankNameInput();
}
function toggleCustomBankNameInput() {
  const val = $('newBankPreset')?.value || '';
  const isOther = val === 'Bank lainnya' || val === 'Bank syariah lainnya';
  $('newBankCustomNameField')?.classList.toggle('hidden', !isOther);
}
async function createNewBankProfile() {
  const category = $('newBankCategory')?.value === 'syariah' ? 'syariah' : 'conventional';
  const preset = $('newBankPreset')?.value || 'BRI / BRILink';
  const isOther = preset === 'Bank lainnya' || preset === 'Bank syariah lainnya';
  const customName = ($('newBankCustomName')?.value || '').trim();
  if (isOther && !customName) { showToast('Masukkan nama bank kustom terlebih dahulu.', 'error'); return; }
  const displayName = isOther ? customName : preset;
  const profiles = readAgentProfiles();
  const baseSlug = slugifyBankKey(displayName);
  const newId = profiles[baseSlug] ? `${baseSlug}-${Date.now().toString(36).slice(-4)}` : baseSlug;
  const cur = getActiveBankProfile();
  profiles[newId] = {
    id: newId,
    category,
    bankIdentity: preset,
    bankDisplayName: displayName,
    storeName: ($('newBankStoreName')?.value || cur.storeName || '').trim(),
    agent: ($('newBankAgentName')?.value || cur.agent || '').trim(),
    agentNo: ($('newBankAgentNo')?.value || '').trim(),
    address: ($('newBankAddress')?.value || cur.address || '').trim(),
    count: '30',
    theme: category === 'syariah' ? 'modern' : 'classic',
    reward: 'Kumpulkan tanda sesuai ketentuan agen',
    slogan: 'Terima kasih telah menjadi nasabah kami',
    createdAt: Date.now()
  };
  saveAllAgentProfiles(profiles);
  $('addBankModal')?.classList.add('hidden');
  await switchActiveBank(newId, true);
  showToast(`Profil bank "${displayName}" berhasil ditambahkan!`, 'success', 4200);
}
async function deleteActiveBankProfile() {
  const profiles = readAgentProfiles();
  if (Object.keys(profiles).length <= 1) { showToast('Minimal harus tersisa 1 profil bank.', 'warn'); return; }
  const target = profiles[activeBankId];
  const label = target?.bankDisplayName || target?.bankIdentity || activeBankId;
  if (!confirm(`Hapus profil bank "${label}" beserta seluruh data nasabah, transaksi, kas, dan tarif milik bank ini? Profil bank lainnya tetap aman.`)) return;
  for (const storeName of ['cards', 'transactions', 'rates', 'cashbook', 'expenses']) {
    const rows = await all(storeName);
    for (const r of rows) await del(storeName, storeName === 'rates' ? r.type : r.id);
  }
  delete profiles[activeBankId];
  saveAllAgentProfiles(profiles);
  await switchActiveBank(Object.keys(profiles)[0], true);
  showToast(`Profil bank "${label}" telah dihapus.`, 'info', 4000);
}
function setAgentProfileCollapsed(collapsed, notify = false) {
  $('agentProfileFields')?.classList.toggle('profile-fields-hidden', Boolean(collapsed));
  const btn = $('toggleAgentProfileBtn');
  if (btn) {
    btn.textContent = collapsed ? 'Edit Profil Toko & Agen' : 'Simpan profil & sembunyikan';
    btn.setAttribute('aria-expanded', String(!collapsed));
  }
  const hint = $('agentProfileHint');
  if (hint) hint.textContent = collapsed
    ? 'Profil tersimpan dan otomatis dipakai pada setiap nasabah/transaksi baru.'
    : 'Isi sekali. Identitas ini otomatis digunakan untuk nasabah berikutnya.';
  if (notify) showToast(collapsed ? 'Profil toko & agen tersimpan.' : 'Mode edit profil toko & agen dibuka.', 'success');
}

function resetFormForNextNewCustomer(keepStoreIdentity = true) {
  const cur = values();
  let savedProfile = null;
  try { savedProfile = getActiveBankProfile(); } catch (e) {}
  const activeBankLabelNow = savedProfile?.bankDisplayName || savedProfile?.bankIdentity || 'BRI / BRILink';
const curAgentPhone = (cur.agentPhone ?? $('agentPhone')?.value ?? '');
  const identity = keepStoreIdentity
    ? {
        ...(savedProfile || {}),
        storeName: (savedProfile?.storeName || cur.storeName || ''),
        agent: (savedProfile?.agent || cur.agent || ''),
        bankIdentity: activeBankLabelNow,
        agentNo: (savedProfile?.agentNo || cur.agentNo || ''),
        agentPhone: (savedProfile?.agentPhone || curAgentPhone || ''),
        address: (savedProfile?.address || cur.address || '')
      }
    : cur;
currentCardId = null;
  activePreviewCard = null;
  cardFormMode = 'new';
  checkedMarks = [];
  const nextVals = {
    storeName: keepStoreIdentity ? identity.storeName : '',
    agent: keepStoreIdentity ? identity.agent : '',
    bankIdentity: keepStoreIdentity ? activeBankLabelNow : 'BRI / BRILink',
    agentNo: keepStoreIdentity ? identity.agentNo : '',
    agentPhone: keepStoreIdentity ? (identity.agentPhone || '') : '',
    address: keepStoreIdentity ? identity.address : '',
    customer: '',
    phone: '',
    count: keepStoreIdentity ? (identity.count || '30') : '30',
    theme: keepStoreIdentity ? (identity.theme || 'classic') : 'classic',
    reward: keepStoreIdentity ? (identity.reward || 'Kumpulkan tanda sesuai ketentuan agen') : 'Kumpulkan tanda sesuai ketentuan agen',
    slogan: keepStoreIdentity ? (identity.slogan || 'Terima kasih telah menjadi nasabah kami') : 'Terima kasih telah menjadi nasabah kami'
  };
  fields.forEach(k => { const el = $(k); if (el) el.value = nextVals[k] ?? ''; });
  updateCardFormModeUi();
  setAgentProfileCollapsed(Boolean(identity.storeName && identity.agent && identity.agentNo && identity.address), false);
  render();
  updateChecklistStatus();
  updateActiveCustomerBadge();
  renderCustomerHistory();
}

function fill(v, mode) {
  currentCardId = v.id || null;
  activePreviewCard = (v && (v.customer || v.phone || v.id)) ? { ...v } : null;
  if (mode === 'edit' || mode === 'new' || mode === 'preview') {
    cardFormMode = mode;
  } else {
    cardFormMode = currentCardId ? 'edit' : 'new';
  }
  const maxCount = Number(v.count || 30);
  checkedMarks = Array.isArray(v.checkedMarks)
    ? [...new Set(v.checkedMarks.map(Number).filter(n => n >= 1 && n <= maxCount))].sort((a, b) => a - b)
    : [];
const keepLeftEmpty = (cardFormMode === 'preview');
  fields.forEach(k => {
    const el = $(k);
    if (!el) return;
    if (keepLeftEmpty && (k === 'customer' || k === 'phone')) {
      el.value = '';
      return;
    }
    el.value = v[k] ?? (k === 'bankIdentity' ? 'BRI / BRILink' : k === 'count' ? '30' : k === 'theme' ? 'classic' : k === 'reward' ? 'Kumpulkan tanda sesuai ketentuan agen' : k === 'slogan' ? 'Terima kasih telah menjadi nasabah kami' : '');
  });
if (cardFormMode === 'preview') {
    if ($('customer')) $('customer').value = '';
    if ($('phone')) $('phone').value = '';
  }
  updateCardFormModeUi();
  syncAgentNumberPrefix(false);
  render();
  updateChecklistStatus();
  fillCustomerOptions(currentCardId || '');
  updateActiveCustomerBadge();
  renderCustomerHistory();
}

function render() {
  const v = values();
  const max = Number(v.count) || 30;
  const isFull = checkedMarks.length >= max;
  if ($('vStore')) $('vStore').textContent = v.storeName || 'NAMA TOKO';
  if ($('vAgent')) $('vAgent').textContent = 'Agen: ' + (v.agent || '—');
  if ($('vAddress')) $('vAddress').textContent = v.address || 'Alamat agen';
const domAgentPhone = (($('agentPhone') || document.getElementById('agentPhone'))?.value ?? '').trim();
  const stateAgentPhone = (typeof v.agentPhone === 'string' ? v.agentPhone : '').trim();
  const agentPhoneVal = domAgentPhone || stateAgentPhone;
  const agentPhoneEl = $('vAgentPhone') || document.getElementById('vAgentPhone');
  if (agentPhoneEl) {
    agentPhoneEl.style.display = agentPhoneVal ? 'block' : 'none';
    agentPhoneEl.textContent = agentPhoneVal ? `No. Tlp: ${agentPhoneVal}` : '';
  }
const activeCardObj = (typeof activePreviewCard !== 'undefined' && activePreviewCard && (!currentCardId || !activePreviewCard.id || activePreviewCard.id === currentCardId))
    ? activePreviewCard
    : null;
  const previewCustomer = (v.customer || '').trim() || (activeCardObj?.customer || '').trim();
  const previewPhone = (v.phone || '').trim() || (activeCardObj?.phone || '').trim();
  if ($('vCustomer')) $('vCustomer').textContent = previewCustomer || 'Nama Nasabah';
  if ($('vAgentNo')) $('vAgentNo').textContent = v.agentNo || '—';
if ($('vBrandFooter')) $('vBrandFooter').textContent = getCardFooterBrandLabel();
  const activeBankRaw = (v.bankIdentity || getActiveBankLabel() || 'BRI').trim();
  const bankCore = activeBankRaw
    .replace(/\s*\/\s*BRILink/i, '')
    .replace(/\s*AGEN.*$/i, '')
    .replace(/^BANK\s+/i, '')
    .trim()
    .toUpperCase() || 'BANK';
  const linkLabel = `${bankCore} LINK`;
if ($('vBankLinkTag')) {
    $('vBankLinkTag').textContent = linkLabel;
    $('vBankLinkTag').style.fontSize = '14px';
    $('vBankLinkTag').style.fontWeight = '900';
  }
  if ($('vBankHeaderLogo') && typeof getBankLogoSvg === 'function') {
    $('vBankHeaderLogo').innerHTML = getBankLogoSvg(activeBankRaw).replace(
      '<svg ',
      '<svg style="width:100%;height:100%;display:block" '
    );
  }
  if ($('vPhone')) $('vPhone').textContent = previewPhone || '—';
  if ($('vCycleTarget')) $('vCycleTarget').textContent = `${checkedMarks.length} / ${max} Transaksi`;
  if ($('vReward')) $('vReward').textContent = v.reward;
  if ($('vSlogan')) $('vSlogan').textContent = v.slogan;
  if ($('card')) $('card').className = 'card ' + (v.theme === 'classic' ? '' : v.theme);
const rewardDetail = (v.reward || '').trim() || 'sesuai ketentuan agen';
  const customerName = previewCustomer || 'nasabah';
  const fullRewardNotice = `🎁 Bukti checklist penuh (${checkedMarks.length}/${max} transaksi)! Reward "${rewardDetail}" siap diserahkan ke ${customerName}.`;

if ($('rewardClaimBanner')) {
    $('rewardClaimBanner').classList.toggle('hidden', !isFull);
    if ($('rewardClaimText')) {
      $('rewardClaimText').textContent = fullRewardNotice;
    }
  }
  if ($('claimRewardNewCycleBtn')) {
    $('claimRewardNewCycleBtn').classList.toggle('hidden', !isFull);
    $('claimRewardNewCycleBtn').disabled = !isFull;
  }
  if ($('vReward')) {
    $('vReward').textContent = isFull
      ? `${rewardDetail} • Bukti checklist penuh (${checkedMarks.length}/${max}) — Siap diserahkan`
      : rewardDetail;
  }
  if ($('marks')) {
    $('marks').innerHTML = Array.from({ length: max }, (_, i) => {
      const n = i + 1;
      const checked = checkedMarks.includes(n);
      return `<button type="button" class="mark ${checked ? 'checked locked' : 'auto-locked'}" data-mark="${n}" aria-pressed="${checked}" title="${checked ? 'Sudah terisi otomatis dari transaksi' : 'Terkunci — otomatis terisi 1 kotak setiap kali simpan transaksi'}">${checked ? '✓' : n}</button>`;
    }).join('');
  }
const checklistSummaryLabel = `${checkedMarks.length} dari ${max} tanda`;
  if ($('progressText')) $('progressText').textContent = checklistSummaryLabel;
  if ($('checkedCount')) $('checkedCount').textContent = checklistSummaryLabel;
  if ($('checklistCountText')) $('checklistCountText').textContent = checklistSummaryLabel;
  if ($('vCheckedCount')) $('vCheckedCount').textContent = checklistSummaryLabel;
  document.querySelectorAll('[data-checklist-count], .checklist-count').forEach(el => {
    el.textContent = checklistSummaryLabel;
  });
  if ($('resetChecklistBtn')) { $('resetChecklistBtn').classList.toggle('hidden', !(currentCardId && isFull)); }
if ($('progressText')) $('progressText').textContent = `${checkedMarks.length} dari ${max} tanda`;
  setChecklistExpanded(checklistExpanded);
  updateReportPrintHeader();
}

function updateChecklistStatus() {
  const el = $('checklistStatus');
  if (!el) return;
  const max = Number($('count')?.value) || 30;
  if (!currentCardId) { el.textContent = 'Simpan kartu nasabah untuk mengaktifkan pencatatan checklist transaksi.'; return; }
  if (checkedMarks.length >= max) { el.textContent = `🎉 Reward siap diklaim! Checklist sudah penuh (${checkedMarks.length}/${max} transaksi). Klik "Reset siklus baru" setelah reward diserahkan.`; return; }
  el.textContent = `Checklist otomatis & terkunci (${checkedMarks.length}/${max} tanda): 1x transaksi = 1 kotak terisi otomatis.`;
}

async function toggleMark(n) {
  const max = Number($('count')?.value) || 30;
  if (!currentCardId) { showToast('Simpan kartu nasabah terlebih dahulu.', 'warn'); return; }
  if (checkedMarks.includes(n)) { showToast(`Kotak #${n} sudah terisi dari transaksi dan terkunci sampai penuh ${max}.`, 'info'); return; }
  showToast('Kotak checklist terisi otomatis saat simpan transaksi nasabah.', 'info');
}

async function resetCompletedCycle() {
  if (!currentCardId) return;
  const card = await getOne('cards', currentCardId);
  if (!card) return;
  const max = Number($('count')?.value) || 30;
  if (checkedMarks.length < max) { showToast(`Checklist baru bisa di-reset setelah penuh mencapai ${max} transaksi.`, 'warn'); return; }
  if (!confirm(`Kartu ${card.customer || 'nasabah ini'} sudah penuh (${max}/${max} transaksi). Pastikan reward sudah diserahkan, lalu reset checklist untuk memulai siklus baru?`)) return;
  checkedMarks = [];
  card.checkedMarks = [];
  card.completedCycles = (Number(card.completedCycles) || 0) + 1;
  card.updatedAt = Date.now();
  await put('cards', card);
  render();
  updateChecklistStatus();
await refresh();
  await fillCustomerOptions(card.id);
  showToast(`Siklus baru dimulai untuk ${card.customer || 'nasabah'} (siklus selesai: ${card.completedCycles}x).`, 'success', 4200);
}

async function claimRewardAndStartNewCycle() {
  if (!currentCardId) {
    showToast('Pilih atau simpan kartu nasabah terlebih dahulu.', 'warn');
    return;
  }
  const card = await getOne('cards', currentCardId);
  if (!card) {
    showToast('Data kartu nasabah tidak ditemukan.', 'error');
    return;
  }
  const v = values();
  const max = Number(v.count || card.count || 30);
  if (checkedMarks.length < max) {
    showToast(`Checklist belum penuh (${checkedMarks.length}/${max} transaksi).`, 'warn');
    return;
  }

  const rewardText = (v.reward || card.reward || '').trim() || 'sesuai ketentuan agen';
  const customerName = (v.customer || card.customer || '').trim() || 'nasabah';
  const confirmed = confirm(
    `Serahkan reward "${rewardText}" kepada ${customerName} (${checkedMarks.length}/${max} transaksi) dan mulai checklist baru dari 0?`
  );
  if (!confirmed) return;

  const prevClaims = Array.isArray(card.rewardClaims) ? card.rewardClaims.slice() : [];
  prevClaims.unshift({
    claimedAt: new Date().toISOString(),
    cycleNumber: (Number(card.completedCycles) || 0) + 1,
    completedMarks: checkedMarks.length,
    targetCount: max,
    reward: rewardText
  });

  checkedMarks = [];
  card.checkedMarks = [];
  card.completedCycles = (Number(card.completedCycles) || 0) + 1;
  card.rewardClaims = prevClaims;
  card.updatedAt = Date.now();

  await put('cards', card);
  render();
  updateChecklistStatus();
  await refresh();
  await fillCustomerOptions(card.id);
  await renderCustomerHistory();
  showToast(`Reward "${rewardText}" diserahkan ke ${customerName}. Checklist mulai baru (0/${max}).`, 'success', 4500);
}

async function autoAdvanceCustomerMark(customerId) {
  const card = await getOne('cards', customerId);
  if (!card) return null;
  const max = Number(card.count) || 30;
  const existing = Array.isArray(card.checkedMarks)
    ? [...new Set(card.checkedMarks.map(Number).filter(n => n >= 1 && n <= max))].sort((a, b) => a - b)
    : [];
  let addedMark = null;
  if (existing.length < max) {
    for (let i = 1; i <= max; i++) {
      if (!existing.includes(i)) { existing.push(i); addedMark = i; break; }
    }
  }
  existing.sort((a, b) => a - b);
  card.checkedMarks = existing;
  card.updatedAt = Date.now();
  await put('cards', card);
  if (currentCardId === card.id) { checkedMarks = existing.slice(); render(); updateChecklistStatus(); }
  return { card, addedMark, total: existing.length, max };
}

async function selectActiveCustomerById(id, switchToTx = false, mode = 'preview') {
  if (!id) return;
  const c = await getOne('cards', id);
  if (!c) return;
  const effectiveMode = switchToTx ? 'preview' : mode;
  fill(c, effectiveMode);
  if (effectiveMode === 'edit') { setCardFormExpanded(true); }
  if (switchToTx) setRightTab('transactions');
}

function updateMobileHeader(cardsCount, txCount, commissionText) {
  const store = document.getElementById('storeName')?.value?.trim();
  const agent = document.getElementById('agent')?.value?.trim();
  const name = document.getElementById('mobileStoreName');
  const who = document.getElementById('mobileAgentName');
  if (name) name.textContent = store || 'SMART AGENT';
  if (who) who.textContent = agent ? `Agen: ${agent}` : 'Kelola usaha agen Anda';
  const c = document.getElementById('mobileCustomerCount'); if (c) c.textContent = String(cardsCount ?? 0);
  const t = document.getElementById('mobileTransactionCount'); if (t) t.textContent = String(txCount ?? 0);
  const k = document.getElementById('mobileCommissionTotal'); if (k) k.textContent = commissionText || 'Rp0';
}
function setMobileNav(key) {
  document.querySelectorAll('[data-mobile-nav]').forEach(b => b.classList.toggle('active', b.dataset.mobileNav === key));
  const map = {home:'all',customers:'cards',transactions:'transactions',reports:'report',account:'all'};
  setRightTab(map[key] || 'all');
  if (key === 'account') { document.getElementById('passStatusBadge')?.scrollIntoView({behavior:'smooth',block:'center'}); }
  else if (key === 'home') { window.scrollTo({top:0,behavior:'smooth'}); }
  else { const ids={customers:'savedCardsPanel',transactions:'transactionPanel',reports:'reportPanel'}; document.getElementById(ids[key])?.scrollIntoView({behavior:'smooth',block:'start'}); }
}

async function refresh() {
  const allRows = (await all('cards')).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  const q = cardSearchQuery.trim().toLowerCase();
  const rows = q ? allRows.filter(x => (x.customer || '').toLowerCase().includes(q) || (x.phone || '').toLowerCase().includes(q)) : allRows;
  if ($('savedCount')) $('savedCount').textContent = q ? `${rows.length} dari ${allRows.length} kartu` : `${allRows.length} kartu`;
  if ($('savedList')) {
    $('savedList').innerHTML = rows.length
      ? rows.map(x => {
          const cnt = Array.isArray(x.checkedMarks) ? x.checkedMarks.length : 0;
          const max = Number(x.count) || 30;
          const cycles = Number(x.completedCycles) || 0;
          const isClaimReady = cnt >= max;
          return `<div class="record ${x.id === currentCardId ? 'active-record' : ''}"><div><strong>${esc(x.customer || 'Tanpa nama')} ${x.id === currentCardId ? '<span class="mini-tag">Aktif</span>' : ''} <span class="mini-tag cycle-tag">${cnt}/${max} tanda</span>${isClaimReady ? ' <span class="mini-tag claim-tag">Reward Siap Klaim</span>' : ''}${cycles > 0 ? ` <span class="mini-tag history-tag">${cycles}x Siklus Selesai</span>` : ''}</strong><small>${esc(x.phone || 'Tanpa HP')} · ${esc(x.storeName || '')} · Agen: ${esc(x.agent || '')}</small></div><div class="record-actions"><button type="button" data-edit="${x.id}">Edit Data</button><button type="button" data-load="${x.id}">Transaksi</button><button type="button" data-del="${x.id}">Hapus</button></div></div>`;
        }).join('')
      : (q ? '<p class="hint">Tidak ada kartu nasabah yang cocok dengan pencarian.</p>' : '<p class="hint">Belum ada kartu tersimpan.</p>');
  }
  await updateActiveCustomerBadge();
  try {
    const txRowsMobile = await all('transactions');
    const reportCommissionNode = $('reportCommission');
    updateMobileHeader(allRows.length, txRowsMobile.length, reportCommissionNode?.textContent || 'Rp0');
  } catch (e) { updateMobileHeader(allRows.length, 0, 'Rp0'); }
  try {
    const cardsNow = await all('cards');
    const bound = getValidBoundLicense();
    if (bound && bound.expired && !isAdminUnlockedSession() && !isDesktopAdminDevice()) {
      persistTrialLock(true, getLicenseExpiryMessage());
    } else if (isAdminUnlockedSession() || isDesktopAdminDevice() || (bound && !bound.expired)) {
      if (trialLimitLocked) persistTrialLock(false, '');
    } else if (cardsNow.length >= TRIAL_MAX_CUSTOMERS) {
      if (!trialLimitLocked) {
        persistTrialLock(true, `Sudah memasukkan ${TRIAL_MAX_CUSTOMERS} nama nasabah. Aplikasi terkunci. Pilih paket & kirim bukti transfer + ID HP ke ${ACTIVATION_WA} untuk mendapat kode aktivasi.`);
      }
    } else if (trialLimitLocked && cardsNow.length < TRIAL_MAX_CUSTOMERS) {
      persistTrialLock(false, '');
    }
  } catch (e) {}
}

async function save() {
  try {
    const v = values();
    if (!v.storeName || !v.agent || !v.agentNo || !v.address || !v.customer) {
      const missing = [];
      if (!v.storeName) missing.push('Nama toko');
      if (!v.agent) missing.push('Nama agen');
      if (!v.agentNo) missing.push('No. agen');
      if (!v.address) missing.push('Alamat agen');
      if (!v.customer) missing.push('Nama nasabah');
      setCardFormExpanded(true);
      showToast('Mohon isi: ' + missing.join(', ') + '.', 'error');
      return;
    }
    const allCards = await all('cards');
    const isEditing = (cardFormMode === 'edit' && Boolean(currentCardId) && allCards.some(c => c.id === currentCardId));
    if (!isEditing && allCards.length >= TRIAL_MAX_CUSTOMERS && !hasActiveLicenseOrAdmin()) {
      persistTrialLock(true, `Sudah memasukkan ${TRIAL_MAX_CUSTOMERS} nama nasabah. Aplikasi terkunci. Hubungi / kirim password ke nomor ${ACTIVATION_WA} untuk membuka aplikasi.`);
      showToast(`Batas ${TRIAL_MAX_CUSTOMERS} nama tercapai. Aplikasi terkunci — hubungi ${ACTIVATION_WA}.`, 'warn', 5000);
      return;
    }
    const id = isEditing ? currentCardId : genId('card');
    const old = isEditing ? (await getOne('cards', id)) : null;
    const maxCount = Number(v.count || 30);
    const oldMarks = Array.isArray(old?.checkedMarks) ? old.checkedMarks.map(Number) : [];
    const mergedMarks = isEditing ? [...new Set([...oldMarks, ...checkedMarks])].filter(n => n >= 1 && n <= maxCount).sort((a, b) => a - b) : [];
    const item = { ...v, id, checkedMarks: mergedMarks, completedCycles: Number(old?.completedCycles) || 0, isSample: false, updatedAt: Date.now() };
    await put('cards', item);
    saveAgentProfileFromForm(v);
    const savedName = v.customer;
    const goToTransaction = !isEditing;
    continueToTransactionAfterSave = false;
    resetFormForNextNewCustomer(true);
    await refresh();
    await fillCustomerOptions(id);
if (goToTransaction) {
      fill(item, 'preview');
      if ($('txCustomer')) $('txCustomer').value = id;
      setMobileNav('transactions');
      document.getElementById('txAmount')?.focus({preventScroll:true});
      document.getElementById('transactionPanel')?.scrollIntoView({behavior:'smooth',block:'start'});
      showToast(`Nasabah "${savedName}" tersimpan. Silakan lanjut isi transaksi.`, 'success', 4200);
    } else {
      $('customer')?.focus();
      showToast(isEditing ? `Perubahan data "${savedName}" disimpan.` : `Data "${savedName}" tersimpan.`, 'success', 3800);
    }
  } catch (err) {
    showToast('Gagal menyimpan kartu: ' + (err?.message || err), 'error', 4500);
  }
}

async function purgeAllDemoData() {
  const demoCardIds = ['sample-card-01', 'sample-card-02', 'sample-card-03'];
  const demoNames = ['Siti Aminah', 'Ahmad Fauzi', 'Dewi Lestari'];
  const cards = await all('cards');
  for (const c of cards) {
    if (c.isSample || demoCardIds.includes(c.id) || (demoNames.includes(c.customer) && c.storeName === 'Toko Berkah Mandiri' && c.agent === 'Budi Santoso')) {
      await del('cards', c.id);
    }
  }
  const txs = await all('transactions');
  for (const t of txs) {
    if (String(t.id || '').startsWith('sample-tx-') || demoCardIds.includes(t.customerId) || demoNames.includes(t.customerName)) {
      await del('transactions', t.id);
    }
  }
}

function getServiceCashFlow(item) {
  const amount = Number(item.amount) || 0;
  const fees = (Number(item.adminFee) || 0) + (Number(item.commission) || 0);
  // Tarik tunai mengeluarkan pokok uang dari kas; setor tunai menerima uang fisik.
  if (item.type === 'Tarik tunai') return { income: fees, expense: amount };
  if (item.type === 'Setor tunai') return { income: amount + fees, expense: 0 };
  // Layanan transfer/tagihan/pulsa/top up: kas menerima dana nasabah lalu
  // meneruskan pokoknya ke penyedia layanan; pokok bukan pendapatan/laba.
  return { income: amount + fees, expense: amount };
}

async function renderFinanceSummary() {
  const rows = await all('transactions');
  const cashRows = await all('cashbook');
  const expenses = await all('expenses');
  const totalCommission = rows.reduce((sum, item) => sum + (Number(item.commission) || 0), 0);
  const totalAdmin = rows.reduce((sum, item) => sum + (Number(item.adminFee) || 0), 0);
  const serviceIncome = totalCommission + totalAdmin;
  const totalOperationalExpense = expenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const profit = serviceIncome - totalOperationalExpense;
  let serviceCashIn = 0, serviceCashOut = 0;
  rows.forEach(item => { const f = getServiceCashFlow(item); serviceCashIn += f.income; serviceCashOut += f.expense; });
  const manualCashIn = cashRows.filter(x => x.direction === 'in').reduce((sum, x) => sum + (Number(x.amount) || 0), 0);
  const manualCashOut = cashRows.filter(x => x.direction === 'out').reduce((sum, x) => sum + (Number(x.amount) || 0), 0);
  const cashIn = serviceCashIn + manualCashIn;
  const cashOut = serviceCashOut + manualCashOut + totalOperationalExpense;
  const cashBalance = cashIn - cashOut;
  if ($('financeCommission')) $('financeCommission').textContent = money(totalCommission);
  if ($('financeAdmin')) $('financeAdmin').textContent = money(totalAdmin);
  if ($('financeIncome')) $('financeIncome').textContent = money(serviceIncome);
  if ($('financeTransactions')) $('financeTransactions').textContent = rows.length.toLocaleString('id-ID');
  if ($('financeOperationalExpense')) $('financeOperationalExpense').textContent = money(totalOperationalExpense);
  if ($('financeProfit')) $('financeProfit').textContent = money(profit);
  if ($('financeCashIn')) $('financeCashIn').textContent = money(cashIn);
  if ($('financeCashOut')) $('financeCashOut').textContent = money(cashOut);
  if ($('financeCashBalance')) $('financeCashBalance').textContent = money(cashBalance);
  await renderCashbookRows();
}

async function renderCashbookRows() {
  const txs = await all('transactions');
  const cash = await all('cashbook');
  const expenses = await all('expenses');
  const rows = [];
  txs.forEach(t => {
    const f = getServiceCashFlow(t);
    if (f.income) rows.push({ date:t.date, label:`Layanan ${t.type} · ${t.customerName || 'Nasabah'}`, direction:'in', amount:f.income, source:'Transaksi' });
    if (f.expense) rows.push({ date:t.date, label:`Pokok ${t.type} · ${t.customerName || 'Nasabah'}`, direction:'out', amount:f.expense, source:'Transaksi' });
  });
  cash.forEach(x => rows.push({ ...x, label:x.description, source:'Buku kas', deleteKey:`cashbook:${x.id}` }));
  expenses.forEach(x => rows.push({ ...x, label:`Biaya: ${x.category} · ${x.description || ''}`, direction:'out', amount:x.amount, source:'Biaya operasional', deleteKey:`expenses:${x.id}` }));
  rows.sort((a,b) => (b.date || '').localeCompare(a.date || ''));
  const host = $('cashbookRows');
  if (host) host.innerHTML = rows.length ? rows.slice(0,100).map(x => `<div class="finance-ledger-row"><span><b>${esc(x.date || '—')} · ${esc(x.label || '')}</b><small>${esc(x.source || '')}</small></span><strong class="${x.direction === 'in' ? 'finance-in' : 'finance-out'}">${x.direction === 'in' ? '+' : '−'}${money(x.amount)}</strong>${x.deleteKey ? `<button type="button" class="btn secondary" style="padding:5px 8px;font-size:11px" data-ledger-delete="${esc(x.deleteKey)}" aria-label="Hapus catatan">Hapus</button>` : ''}</div>`).join('') : '<p class="hint">Belum ada catatan arus kas.</p>';
}

async function addCashbookEntry() {
  const date = $('cashDate')?.value || localToday();
  const direction = $('cashDirection')?.value || 'in';
  const amount = Number($('cashAmount')?.value);
  const description = ($('cashDescription')?.value || '').trim();
  if (!date || !description || !Number.isFinite(amount) || amount <= 0) { showToast('Isi tanggal, keterangan, dan nominal kas yang valid.', 'error'); return; }
  await put('cashbook', { id:genId('cash'), date, direction, amount, description, createdAt:Date.now() });
  $('cashAmount').value = ''; $('cashDescription').value = '';
  await renderFinanceSummary();
  showToast('Catatan buku kas berhasil disimpan.', 'success');
}

async function addOperationalExpense() {
  const date = $('expenseDate')?.value || localToday();
  const category = $('expenseCategory')?.value || 'Lainnya';
  const amount = Number($('expenseAmount')?.value);
  const description = ($('expenseDescription')?.value || '').trim();
  if (!date || !Number.isFinite(amount) || amount <= 0) { showToast('Isi tanggal dan nominal biaya yang valid.', 'error'); return; }
  await put('expenses', { id:genId('expense'), date, category, amount, description, createdAt:Date.now() });
  $('expenseAmount').value = ''; $('expenseDescription').value = '';
  await renderFinanceSummary();
  showToast('Biaya operasional berhasil dicatat.', 'success');
}

async function initFinance() {
  const rates = await all('rates');
  const defaults = TX_TYPES.map(type => ({ type, commission: 0, adminFee: 0 }));
  for (const r of defaults) if (!rates.some(x => x.type === r.type)) await put('rates', r);
  if ($('txType')) $('txType').innerHTML = TX_TYPES.map(t => `<option>${esc(t)}</option>`).join('');
  if ($('txFilterType')) {
    $('txFilterType').innerHTML = '<option value="ALL">Semua jenis transaksi</option>' + TX_TYPES.map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join('');
  }
  if ($('txDate')) $('txDate').value = localToday();
  ['cashDate','expenseDate'].forEach(id => { if ($(id)) $(id).value = localToday(); });
  if ($('reportDate')) $('reportDate').value = localToday();
  if ($('reportStartDate')) $('reportStartDate').value = localToday();
  if ($('reportEndDate')) $('reportEndDate').value = localToday();
  renderTxDynamicFields();
  await fillCustomerOptions(currentCardId || '');
  await updateSuggestedRates();
  await renderTransactions();
  await renderCustomerHistory();
  await renderReport();
  await renderFinanceSummary();
}

async function fillCustomerOptions(preferredId) {
  const rows = await all('cards');
  const target = preferredId !== undefined ? preferredId : currentCardId;
  if ($('txCustomer')) {
    $('txCustomer').innerHTML = '<option value="">Pilih nasabah</option>' + rows.sort((a, b) => (a.customer || '').localeCompare(b.customer || '')).map(c => {
      const cnt = Array.isArray(c.checkedMarks) ? c.checkedMarks.length : 0;
      const max = Number(c.count) || 30;
      const cycles = Number(c.completedCycles) || 0;
      return `<option value="${c.id}">${esc(c.customer || 'Tanpa nama')}${c.phone ? ` (${esc(c.phone)})` : ''} · [${cnt}/${max}]${cycles > 0 ? ` (${cycles}x)` : ''}</option>`;
    }).join('');
    if (target && rows.some(r => r.id === target)) { $('txCustomer').value = target; }
    else if (preferredId === '') { $('txCustomer').value = ''; }
  }
  await updateActiveCustomerBadge();
  try {
    const cardsNow = await all('cards');
    const bound = getValidBoundLicense();
    if (bound && bound.expired && !isAdminUnlockedSession() && !isDesktopAdminDevice()) {
      persistTrialLock(true, getLicenseExpiryMessage());
    } else if (bound && !bound.expired) {
      if (trialLimitLocked) persistTrialLock(false, '');
    } else if (cardsNow.length >= TRIAL_MAX_CUSTOMERS) {
      if (!trialLimitLocked) {
        persistTrialLock(true, `Sudah memasukkan ${TRIAL_MAX_CUSTOMERS} nama nasabah. Aplikasi terkunci. Pilih paket & kirim bukti transfer + ID HP ke ${ACTIVATION_WA} untuk mendapat kode aktivasi.`);
      }
    } else if (trialLimitLocked && cardsNow.length < TRIAL_MAX_CUSTOMERS) {
      persistTrialLock(false, '');
    }
  } catch (e) {}
}

async function getRateObj(type) {
  const r = await getOne('rates', type);
  return { commission: Number(r?.commission) || 0, adminFee: Number(r?.adminFee) || 0 };
}

async function updateSuggestedRates() {
  if (!$('txType')) return;
  const r = await getRateObj($('txType').value);
  if ($('txCommission')) $('txCommission').value = r.commission;
  if ($('txAdminFee')) $('txAdminFee').value = r.adminFee;
  if ($('txCommissionDisplay')) $('txCommissionDisplay').textContent = money(r.commission);
  if ($('txAdminFeeDisplay')) $('txAdminFeeDisplay').textContent = money(r.adminFee);
  if ($('txRateSummary')) $('txRateSummary').textContent = `Komisi ${money(r.commission)} · Admin ${money(r.adminFee)}`;
}

async function saveRates() {
  const type = $('txType')?.value || 'Transfer';
  const commission = Math.max(0, Number($('txCommission')?.value) || 0);
  const adminFee = Math.max(0, Number($('txAdminFee')?.value) || 0);
  await put('rates', { type, commission, adminFee });
  await updateSuggestedRates();
  showToast(`Tarif ${type} berhasil disimpan. Tarif ini hanya berlaku untuk transaksi berikutnya.`, 'success');
}

function calcCustomerTotalCost(item) {
  return (Number(item?.amount) || 0) + (Number(item?.adminFee) || 0) + (Number(item?.commission) || 0);
}

function normalizeWaPhone(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  if (digits.startsWith('8')) return '62' + digits;
  return digits;
}

function buildReceiptWaText() {
  return '';
}

function buildReceiptHtml(item, card, markResult) {
  const savedIdentity = item.agentIdentity || {};
  const storeName = savedIdentity.storeName || card.storeName || 'NAMA TOKO';
  const agentName = savedIdentity.agent || card.agent || '—';
  const agentNo = savedIdentity.agentNo || card.agentNo || '';
  const address = savedIdentity.address || card.address || '';
  const phone =
  savedIdentity.agentPhone ||
  savedIdentity.phone ||
  card.phone ||
  ($('phone')?.value || '').trim() ||
  '';
  const trxCode = item.trxCode || `TRX-${String(item.date || localToday()).replace(/-/g, '')}-${String(item.id || '').slice(-4).toUpperCase()}`;
  const issuedAt = new Date(item.createdAt || Date.now()).toLocaleString('id-ID');
  lastReceiptContext = { item, card, markResult, storeName, agentName, agentNo, address, phone, trxCode, issuedAt };
  const det = formatTxDetail(item);
  const amt = Number(item.amount) || 0;
  const adm = Number(item.adminFee) || 0;
  const com = Number(item.commission) || 0;
  const totalBiaya = amt + adm + com;
  return `<div class="receipt-box"><div class="receipt-head"><strong>${esc(storeName)}</strong><small>Agen: ${esc(agentName)}${agentNo ? ` (${esc(agentNo)})` : ''}</small>${address ? `<small>${esc(address)}</small>` : ''}${savedIdentity.bankIdentity ? `<small>Bank: ${esc(savedIdentity.bankIdentity)}</small>` : ''}<small>Bukti Catatan Transaksi · ${esc(item.date)}</small><small>Kode: <b>${esc(trxCode)}</b> · ${esc(issuedAt)}</small></div><div class="receipt-rows"><div><span>Nasabah</span><b>${esc(item.customerName || '—')}</b></div><div><span>Jenis</span><b>${esc(item.type)}</b></div>${det ? `<div><span>Tujuan / Ket.</span><b>${esc(det)}</b></div>` : ''}<div><span>Nominal</span><b>${money(amt)}</b></div><div><span>Biaya Admin</span><b>${money(adm)}</b></div><div><span>Komisi Agen</span><b>${money(com)}</b></div><div class="receipt-total"><span>Total Biaya</span><b>${money(totalBiaya)}</b></div><div><span>Progres Kartu</span><b>${markResult ? `${markResult.total}/${markResult.max}` : '—'}</b></div></div><p class="receipt-foot">Dokumen catatan transaksi agen (bukan struk resmi bank).</p></div>`;
}

function getReceiptFileName(ctx, ext = 'jpg') {
  const safeCust = String(ctx?.item?.customerName || 'nasabah')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'nasabah';
  const dt = String(ctx?.item?.date || localToday()).replace(/[^0-9-]/g, '');
  return `bukti-transaksi-${safeCust}-${dt}.${ext}`;
}

function wrapCanvasText(ctx2d, text, maxW) {
  const raw = String(text ?? '').trim();
  if (!raw) return ['-'];
  const words = raw.split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx2d.measureText(test).width <= maxW) {
      cur = test;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : ['-'];
}

function buildReceiptJpegBlob(ctx) {
  return new Promise((resolve, reject) => {
try {
      const { item, storeName, agentName, agentNo, address, phone, markResult, trxCode, issuedAt } = ctx;
      const phoneText = phone || item?.agentIdentity?.phone || item?.agentIdentity?.agentPhone || '';
      const det = formatTxDetail(item) || '-';
      const amt = Number(item.amount) || 0;
      const adm = Number(item.adminFee) || 0;
      const com = Number(item.commission) || 0;
      const totalBiaya = amt + adm + com;
      const prog = markResult ? `${markResult.total}/${markResult.max}` : '-';
      const codeStr = trxCode || item.trxCode || '-';
      const timeStr = issuedAt || new Date(item.createdAt || Date.now()).toLocaleString('id-ID');

      const W = 820;
      const padX = 44;
      const contentW = W - padX * 2;
      const labelW = 240;
      const valW = contentW - labelW;

const probe = document.createElement('canvas');
      const pCtx = probe.getContext('2d');
      pCtx.font = 'bold 20px system-ui, Segoe UI, Arial, sans-serif';
      const addrLines = address ? wrapCanvasText(pCtx, `Alamat: ${address}`, contentW) : [];
      const phoneLines = phoneText ? wrapCanvasText(pCtx, `No. Tlp: ${phoneText}`, contentW) : [];

      const rowsData = [
        { label: 'Kode Catatan', val: codeStr, bold: true },
        { label: 'Tanggal & Waktu', val: `${item.date || localToday()} · ${timeStr}`, bold: false },
        { label: 'Nasabah', val: item.customerName || '-', bold: true },
        { label: 'Jenis Transaksi', val: item.type || '-', bold: true },
        { label: 'Tujuan / Keterangan', val: det, bold: false },
        { label: 'Nominal', val: money(amt), bold: false, right: true },
        { label: 'Biaya Admin', val: money(adm), bold: false, right: true },
        { label: 'Komisi Agen', val: money(com), bold: false, right: true },
        { label: 'Total Biaya', val: money(totalBiaya), bold: true, right: true, highlight: true },
        { label: 'Progres Kartu', val: prog, bold: true, right: true }
      ];

      const computedRows = rowsData.map(r => {
        pCtx.font = `${r.bold ? 'bold ' : ''}21px system-ui, Segoe UI, Arial, sans-serif`;
        const vLines = wrapCanvasText(pCtx, r.val, valW - 28);
        const rh = Math.max(46, vLines.length * 28 + 20);
        return { ...r, vLines, rh };
      });

      const headerH = 158 + (addrLines.length + phoneLines.length) * 25;
      const tableH = computedRows.reduce((s, r) => s + r.rh, 0);
      const footerH = 74;
      const H = headerH + tableH + footerH;

      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const c = canvas.getContext('2d');

      // Solid white background
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, W, H);

      // Outer border frame
      c.strokeStyle = '#94a3b8';
      c.lineWidth = 2;
      c.strokeRect(14, 14, W - 28, H - 28);

      // Subtle diagonal security watermark
      c.save();
      c.translate(W / 2, H / 2);
      c.rotate(-Math.PI / 7);
      c.font = 'bold 42px system-ui, Segoe UI, Arial, sans-serif';
      c.fillStyle = 'rgba(11, 93, 168, 0.055)';
      c.textAlign = 'center';
      c.fillText(`${storeName || 'BRILINK SMART AGENT'} · ${codeStr}`, 0, 0);
      c.restore();

      // Kop Surat
      let y = 54;
      c.textAlign = 'left';
      c.fillStyle = '#0b5da8';
      c.font = 'bold 26px system-ui, Segoe UI, Arial, sans-serif';
      c.fillText('BUKTI CATATAN TRANSAKSI', padX, y);

      y += 32;
      c.fillStyle = '#0f172a';
      c.font = 'bold 23px system-ui, Segoe UI, Arial, sans-serif';
      c.fillText(storeName || 'NAMA TOKO', padX, y);

      y += 26;
      c.fillStyle = '#334155';
      c.font = '20px system-ui, Segoe UI, Arial, sans-serif';
      c.fillText(`Agen: ${agentName || '-'}${agentNo ? ` (${agentNo})` : ''}`, padX, y);

for (const al of addrLines) {
        y += 24;
        c.fillText(al, padX, y);
      }

      for (const pl of phoneLines) {
        y += 24;
        c.fillText(pl, padX, y);
      }

      y += 18;
      c.strokeStyle = '#0b5da8';
      c.lineWidth = 3.5;
      c.beginPath(); c.moveTo(padX, y); c.lineTo(W - padX, y); c.stroke();
      y += 6;
      c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(padX, y); c.lineTo(W - padX, y); c.stroke();
      y += 22;

      // Boxed Table
      for (const r of computedRows) {
        c.fillStyle = '#f1f5f9';
        c.fillRect(padX, y, labelW, r.rh);
        c.fillStyle = r.highlight ? '#e0f2fe' : '#ffffff';
        c.fillRect(padX + labelW, y, valW, r.rh);

        c.strokeStyle = '#334155';
        c.lineWidth = 1.5;
        c.strokeRect(padX, y, labelW, r.rh);
        c.strokeRect(padX + labelW, y, valW, r.rh);

        c.fillStyle = '#334155';
        c.font = 'bold 20px system-ui, Segoe UI, Arial, sans-serif';
        c.textAlign = 'left';
        c.fillText(r.label, padX + 14, y + 30);

        c.fillStyle = r.highlight ? '#0b5da8' : '#0f172a';
        c.font = `${r.bold ? 'bold ' : ''}21px system-ui, Segoe UI, Arial, sans-serif`;
        c.textAlign = r.right ? 'right' : 'left';
        let ty = y + 30;
        for (const ln of r.vLines) {
          const tx = r.right ? (padX + contentW - 14) : (padX + labelW + 14);
          c.fillText(ln, tx, ty);
          ty += 27;
        }
        y += r.rh;
      }

      y += 30;
      c.textAlign = 'left';
      c.fillStyle = '#475569';
      c.font = '18px system-ui, Segoe UI, Arial, sans-serif';
      c.fillText('Dokumen catatan transaksi agen (bukan struk resmi bank).', padX, y);

      canvas.toBlob(blob => {
        if (blob) resolve(blob);
        else reject(new Error('Gagal membuat gambar JPEG'));
      }, 'image/jpeg', 0.94);
    } catch (err) {
      reject(err);
    }
  });
}

function buildReceiptPdfBlob(ctx) {
  const { item, storeName, agentName, agentNo, address, markResult, trxCode, issuedAt } = ctx;
  const det = formatTxDetail(item) || '-';
  const amt = Number(item.amount) || 0;
  const adm = Number(item.adminFee) || 0;
  const com = Number(item.commission) || 0;
  const totalBiaya = amt + adm + com;
  const prog = markResult ? `${markResult.total}/${markResult.max}` : '-';
  const codeStr = trxCode || item.trxCode || '-';
  const timeStr = issuedAt || new Date(item.createdAt || Date.now()).toLocaleString('id-ID');

  const pageW = 420.94;
  const pageH = 595.28;
  const marginX = 28;
  const contentW = pageW - marginX * 2;
  let y = 556;
  const ops = [];

  const drawText = (text, x, yPos, { size = 9.5, bold = false, color = [0.09, 0.13, 0.2] } = {}) => {
    const font = bold ? '/F2' : '/F1';
    ops.push(`${color[0]} ${color[1]} ${color[2]} rg`);
    ops.push(`BT ${font} ${size} Tf ${x.toFixed(2)} ${yPos.toFixed(2)} Td (${sanitizePdfText(text)}) Tj ET`);
  };

  const drawLine = (x1, y1, x2, y2, { width = 0.8, color = [0.15, 0.22, 0.32] } = {}) => {
    ops.push(`${color[0]} ${color[1]} ${color[2]} RG ${width} w ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);
  };

  const drawBox = (x, topBoxY, w, h, { fill = null, stroke = [0.2, 0.28, 0.38], lineWidth = 0.7 } = {}) => {
    const botY = topBoxY - h;
    if (fill) {
      ops.push(`${fill[0]} ${fill[1]} ${fill[2]} rg`);
      ops.push(`${x.toFixed(2)} ${botY.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
    }
    if (stroke) {
      ops.push(`${stroke[0]} ${stroke[1]} ${stroke[2]} RG ${lineWidth} w`);
      ops.push(`${x.toFixed(2)} ${botY.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`);
    }
  };

  const drawCellText = (linesArr, x, topBoxY, w, h, { size = 8.8, bold = false, align = 'left', padX = 7, color = [0.09, 0.13, 0.2] } = {}) => {
    const lineH = size + 3;
    const totalTextH = linesArr.length * lineH;
    let startTextY = topBoxY - ((h - totalTextH) / 2) - size + 1.5;
    for (const ln of linesArr) {
      const tw = pdfTextWidth(ln, size, bold);
      let tx = x + padX;
      if (align === 'right') tx = Math.max(x + padX, x + w - padX - tw);
      else if (align === 'center') tx = Math.max(x + padX, x + (w - tw) / 2);
      drawText(ln, tx, startTextY, { size, bold, color });
      startTextY -= lineH;
    }
  };

  drawText('BUKTI CATATAN TRANSAKSI', marginX, y, { size: 13, bold: true, color: [0.04, 0.36, 0.66] });
  y -= 16;
  drawText(storeName || 'NAMA TOKO', marginX, y, { size: 11, bold: true, color: [0.07, 0.1, 0.16] });
  y -= 13;
  drawText(`Agen: ${agentName || '-'}${agentNo ? ` (${agentNo})` : ''}`, marginX, y, { size: 9, bold: false, color: [0.22, 0.28, 0.36] });
  y -= 12;
  if (address) {
    const addrLines = wrapPdfByWidth(`Alamat: ${address}`, contentW, 8.5, false);
    for (const al of addrLines) {
      drawText(al, marginX, y, { size: 8.5, bold: false, color: [0.28, 0.34, 0.42] });
      y -= 11;
    }
  }
  drawText(`Kode: ${codeStr}  |  ${item.date || localToday()} (${timeStr})`, marginX, y, { size: 8.5, bold: true, color: [0.15, 0.2, 0.28] });
  y -= 6;
  drawLine(marginX, y, marginX + contentW, y, { width: 1.6, color: [0.04, 0.36, 0.66] });
  y -= 3;
  drawLine(marginX, y, marginX + contentW, y, { width: 0.6, color: [0.04, 0.36, 0.66] });
  y -= 14;

  const labelW = 132;
  const valW = contentW - labelW;
  const rowsData = [
    { label: 'Kode Catatan', val: codeStr, boldVal: true, fillVal: [1, 1, 1] },
    { label: 'Nasabah', val: item.customerName || '-', boldVal: true, fillVal: [1, 1, 1] },
    { label: 'Jenis Transaksi', val: item.type || '-', boldVal: true, fillVal: [1, 1, 1] },
    { label: 'Tujuan / Keterangan', val: det, boldVal: false, fillVal: [1, 1, 1] },
    { label: 'Nominal', val: money(amt), boldVal: false, alignVal: 'right', fillVal: [1, 1, 1] },
    { label: 'Biaya Admin', val: money(adm), boldVal: false, alignVal: 'right', fillVal: [1, 1, 1] },
    { label: 'Komisi Agen', val: money(com), boldVal: false, alignVal: 'right', fillVal: [1, 1, 1] },
    { label: 'Total Biaya', val: money(totalBiaya), boldVal: true, alignVal: 'right', fillVal: [0.91, 0.96, 1.0] },
    { label: 'Progres Kartu', val: prog, boldVal: true, alignVal: 'right', fillVal: [1, 1, 1] }
  ];

  for (const r of rowsData) {
    const vLines = wrapPdfByWidth(r.val, valW - 14, 9, r.boldVal);
    const lLines = wrapPdfByWidth(r.label, labelW - 14, 8.8, true);
    const rh = Math.max(21, Math.max(vLines.length, lLines.length) * 11.2 + 7);
    drawBox(marginX, y, labelW, rh, { fill: [0.95, 0.97, 1.0], stroke: [0.2, 0.28, 0.38], lineWidth: 0.65 });
    drawBox(marginX + labelW, y, valW, rh, { fill: r.fillVal, stroke: [0.2, 0.28, 0.38], lineWidth: 0.65 });
    drawCellText(lLines, marginX, y, labelW, rh, { size: 8.8, bold: true, align: 'left', color: [0.18, 0.25, 0.34] });
    drawCellText(vLines, marginX + labelW, y, valW, rh, { size: 9, bold: r.boldVal, align: r.alignVal || 'left', color: r.boldVal ? [0.04, 0.32, 0.6] : [0.09, 0.13, 0.2] });
    y -= rh;
  }

  y -= 13;
  drawText('Catatan transaksi agen (bukan struk resmi bank).', marginX, y, { size: 8, bold: false, color: [0.38, 0.44, 0.52] });

  const streamData = ops.join('\n');
  const byteLen = new TextEncoder().encode(streamData).length;
  const objects = [
    null,
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [5 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `5 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW.toFixed(2)} ${pageH.toFixed(2)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents 6 0 R >>\nendobj\n`,
    `6 0 obj\n<< /Length ${byteLen} >>\nstream\n${streamData}\nendstream\nendobj\n`
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let objId = 1; objId <= 6; objId++) {
    offsets[objId] = new TextEncoder().encode(pdf).length;
    pdf += objects[objId];
  }
  const xrefPos = new TextEncoder().encode(pdf).length;
  pdf += 'xref\n0 7\n';
  pdf += '0000000000 65535 f \n';
  for (let objId = 1; objId <= 6; objId++) {
    pdf += String(offsets[objId]).padStart(10, '0') + ' 00000 n \n';
  }
  pdf += `trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;

  return new Blob([pdf], { type: 'application/pdf' });
}

async function generateReceiptAsset(ctx) {
  const blob = await buildReceiptJpegBlob(ctx);
  return {
    blob,
    fileName: getReceiptFileName(ctx, 'jpg'),
    mime: 'image/jpeg',
    label: 'JPEG'
  };
}

async function downloadReceiptFile() {
  if (!lastReceiptContext) {
    showToast('Belum ada bukti transaksi yang dibuat.', 'warn');
    return;
  }
  const asset = await generateReceiptAsset(lastReceiptContext);
  triggerBlobDownload(asset.blob, asset.fileName);
  showToast(`File bukti ${asset.label} "${asset.fileName}" berhasil diunduh.`, 'success', 4200);
}

async function sendReceiptViaWa() {
  if (!lastReceiptContext) {
    showToast('Belum ada bukti transaksi yang dibuat.', 'warn');
    return;
  }
  const ctx = lastReceiptContext;
  const asset = await generateReceiptAsset(ctx);
  triggerBlobDownload(asset.blob, asset.fileName);

  const caption = [
    `*BUKTI CATATAN TRANSAKSI (${asset.label})*`,
    `Toko: *${ctx.storeName}*`,
    `Kode: *${ctx.trxCode || ctx.item.trxCode || '-'}*`,
    `Nasabah: *${ctx.item.customerName || '-'}*`,
    `Jenis: ${ctx.item.type}`,
    `Total Biaya: *${money((Number(ctx.item.amount) || 0) + (Number(ctx.item.adminFee) || 0) + (Number(ctx.item.commission) || 0))}*`,
    `File ${asset.label}: *${asset.fileName}*`
  ].join('\n');

  const phoneWa = normalizeWaPhone(ctx.phone);
  try {
    if (typeof File !== 'undefined' && navigator.share) {
      const fileObj = new File([asset.blob], asset.fileName, { type: asset.mime });
      if (!navigator.canShare || navigator.canShare({ files: [fileObj] })) {
        await navigator.share({ title: asset.fileName, text: caption, files: [fileObj] });
        showToast(`File ${asset.label} "${asset.fileName}" diunduh & dibagikan ke WhatsApp.`, 'success', 4500);
        return;
      }
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return;
  }

  const url = openWaForText(phoneWa, caption);
  window.open(url, '_blank', 'noopener,noreferrer');
  if (!phoneWa) {
    showToast(`File ${asset.label} "${asset.fileName}" terunduh — pilih kontak nasabah di WhatsApp lalu lampirkan file tersebut.`, 'info', 5500);
  } else {
    showToast(`File ${asset.label} "${asset.fileName}" terunduh & WhatsApp nasabah (${ctx.phone}) dibuka — lampirkan file tersebut.`, 'success', 5500);
  }
}

function showReceiptPreview(html) {
  lastReceiptHtml = html;
  if ($('receiptCard')) { $('receiptCard').innerHTML = html; }
  if ($('receiptPanel')) { $('receiptPanel').classList.remove('hidden'); }
}

function printReceipt(thermal = false) {
  if (!lastReceiptHtml) { showToast('Belum ada bukti transaksi yang dibuat.', 'warn'); return; }
  applyCompactPrintClass();
  document.body.classList.remove('print-report', 'print-receipt', 'print-thermal');
  document.body.classList.add('print-receipt');
  if (thermal) document.body.classList.add('print-thermal');
  const cleanup = () => {
    document.body.classList.remove('print-receipt', 'print-thermal');
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  window.print();
  setTimeout(cleanup, 1000);
}

async function addTransaction() {
  if (isSavingTx) return;
  isSavingTx = true;
  const btn = $('txSave');
  if (btn) btn.disabled = true;
  try {
    const customerId = $('txCustomer')?.value || currentCardId;
    const type = $('txType')?.value || 'Transfer';
    const date = $('txDate')?.value || localToday();
    const amount = Number($('txAmount')?.value);
    const commission = Number($('txCommission')?.value);
    const adminFee = Number($('txAdminFee')?.value || 0);
    const detailPrimary = ($('txDetail1')?.value || '').trim();
    const detailSecondary = ($('txDetail2')?.value || '').trim();
    const cfg = TX_META_CONFIG[type] || TX_META_CONFIG['Lainnya'];
    if (!customerId) { showToast('Pilih nasabah terlebih dahulu.', 'error'); return; }
    if (!date) { showToast('Isi tanggal transaksi.', 'error'); return; }
    if (!detailPrimary) { showToast(`Mohon isi ${cfg.label1.toLowerCase()}.`, 'error'); return; }
    if ((type === 'Transfer' || type === 'Setor tunai' || type === 'Pembayaran tagihan') && !detailSecondary) {
      showToast(`Mohon isi ${cfg.label2.toLowerCase()} agar rincian transaksi jelas.`, 'error');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) { showToast('Nominal transaksi harus diisi lebih dari 0.', 'error'); return; }
    if (!Number.isFinite(commission) || commission < 0) { showToast('Komisi harus berupa angka 0 atau lebih.', 'error'); return; }
    if (!Number.isFinite(adminFee) || adminFee < 0) { showToast('Biaya admin harus berupa angka 0 atau lebih.', 'error'); return; }
    const card = await getOne('cards', customerId);
    if (!card) { showToast('Data nasabah tidak ditemukan.', 'error'); return; }
    if (currentCardId !== customerId) { fill(card, 'edit'); }
    const detailText = [detailPrimary, detailSecondary].filter(Boolean).join(' · ');
    const trxCode = `TRX-${date.replace(/-/g, '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const agentIdentity = currentAgentProfileFromForm();
    const item = { id: genId('tx'), trxCode, customerId, customerName: card.customer || '', type, detailPrimary, detailSecondary, detailText, date, amount, adminFee, commission, agentIdentity: { ...agentIdentity }, bankId: activeBankId, createdAt: Date.now() };
    await put('transactions', item);
    const markResult = await autoAdvanceCustomerMark(customerId);
    showReceiptPreview(buildReceiptHtml(item, card, markResult));
    if ($('txAmount')) $('txAmount').value = '';
    if ($('txDetail2')) $('txDetail2').value = '';
    await updateSuggestedRates();
    await refresh();
    await fillCustomerOptions(customerId);
    await renderTransactions();
    await renderCustomerHistory();
    await renderReport();
    if (markResult && markResult.addedMark) {
      const claimMsg = markResult.total >= markResult.max ? ` · 🎁 Target tercapai ${markResult.total}/${markResult.max}!` : '';
      showToast(`Transaksi tersimpan! Kotak #${markResult.addedMark} terisi (${markResult.total}/${markResult.max})${claimMsg}`, 'success', 4800);
    } else {
      showToast(`Transaksi tersimpan! Kartu sudah penuh (${markResult?.total || 30}/${markResult?.max || 30}).`, 'warn', 4800);
    }
  } catch (err) {
    showToast('Gagal menyimpan transaksi: ' + (err?.message || err), 'error', 4500);
  } finally {
    isSavingTx = false;
    if (btn) btn.disabled = false;
  }
}

async function renderTransactions() {
  const allRows = (await all('transactions')).sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0));
  const q = (txSearchQuery || '').trim().toLowerCase();
  const rows = allRows.filter(t => {
    if (txTypeFilter && txTypeFilter !== 'ALL' && t.type !== txTypeFilter) return false;
    if (txDateFilter && t.date !== txDateFilter) return false;
    if (q) {
      const hay = `${t.customerName || ''} ${t.type || ''} ${formatTxDetail(t)} ${t.date || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  if ($('txCount')) $('txCount').textContent = rows.length === allRows.length ? `${allRows.length} transaksi` : `${rows.length} dari ${allRows.length} transaksi`;
  if ($('txRows')) {
    $('txRows').innerHTML = rows.length
      ? rows.slice(0, 100).map(t => {
          const det = formatTxDetail(t);
          const adm = Number(t.adminFee) || 0;
          const com = Number(t.commission) || 0;
          const tot = calcCustomerTotalCost(t);
          return `<tr><td>${esc(t.date)}</td><td>${esc(t.customerName)}</td><td><strong>${esc(t.type)}</strong>${det ? `<small class="tx-sub">${esc(det)}</small>` : ''}${t.agentIdentity?.agent ? `<small class="tx-sub">Agen: ${esc(t.agentIdentity.agent)} · ${esc(t.agentIdentity.bankIdentity || '')}</small>` : ''}</td><td class="num">${money(t.amount)}</td><td class="num">${money(adm)}</td><td class="num">${money(com)}</td><td class="num"><b>${money(tot)}</b></td><td><button type="button" class="mini-danger" data-txdel="${t.id}">Hapus</button></td></tr>`;
        }).join('')
      : '<tr><td colspan="8" class="empty">Belum ada transaksi yang sesuai filter.</td></tr>';
  }
}

async function renderCustomerHistory() {
  const box = $('customerHistoryBox');
  const titleEl = $('customerHistoryTitle');
  const bodyEl = $('customerHistoryRows');
  if (!box || !titleEl || !bodyEl) return;
  if (!currentCardId) { box.classList.add('hidden'); return; }
  const card = await getOne('cards', currentCardId);
  if (!card) { box.classList.add('hidden'); return; }
  const rows = (await all('transactions')).filter(t => t.customerId === currentCardId).sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0));
  const cycles = Number(card.completedCycles) || 0;
  titleEl.textContent = `Riwayat Transaksi: ${card.customer || 'Nasabah'} (${rows.length}x${cycles > 0 ? ` · ${cycles} siklus selesai` : ''})`;
  box.classList.remove('hidden');
  bodyEl.innerHTML = rows.length
    ? rows.slice(0, 30).map(t => {
        const det = formatTxDetail(t);
        const tot = calcCustomerTotalCost(t);
        return `<tr><td>${esc(t.date)}</td><td><strong>${esc(t.type)}</strong>${det ? `<small class="tx-sub">${esc(det)}</small>` : ''}</td><td class="num">${money(t.amount)}</td><td class="num">${money(t.adminFee || 0)}</td><td class="num">${money(t.commission || 0)}</td><td class="num"><b>${money(tot)}</b></td></tr>`;
      }).join('')
    : '<tr><td colspan="6" class="empty">Belum ada transaksi tercatat untuk nasabah ini.</td></tr>';
}

function dateKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function weekBounds(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day);
  const start = dateKey(d);
  d.setDate(d.getDate() + 6);
  return [start, dateKey(d)];
}

function getReportBounds() {
  const period = $('reportPeriod')?.value || 'daily';
  const anchor = $('reportDate')?.value || localToday();
  let start = anchor, end = anchor;
  if (period === 'weekly') [start, end] = weekBounds(anchor);
  if (period === 'monthly') {
    start = anchor.slice(0, 7) + '-01';
    end = anchor.slice(0, 7) + '-' + String(new Date(Number(anchor.slice(0, 4)), Number(anchor.slice(5, 7)), 0).getDate()).padStart(2, '0');
  }
  if (period === 'yearly') {
    const yr = anchor.slice(0, 4);
    start = `${yr}-01-01`;
    end = `${yr}-12-31`;
  }
  if (period === 'custom') {
    const s = $('reportStartDate')?.value || anchor;
    const e = $('reportEndDate')?.value || s;
    start = s <= e ? s : e;
    end = s <= e ? e : s;
  }
  return { period, anchor, start, end };
}

function updateReportPrintHeader() {
  const storeEl = $('storeName') || document.getElementById('storeName');
  const agentEl = $('agent') || document.getElementById('agent');
  const agentNoEl = $('agentNo') || document.getElementById('agentNo');
  const phoneEl = $('agentPhone') || document.getElementById('agentPhone');
  const addrEl = $('address') || document.getElementById('address');
  const periodEl = $('reportPeriod') || document.getElementById('reportPeriod');
  const rangeEl = $('reportRange') || document.getElementById('reportRange');
  const titleEl = $('reportPrintTitle') || document.getElementById('reportPrintTitle');
  const metaEl = $('reportPrintMeta') || document.getElementById('reportPrintMeta');
  if (!titleEl || !metaEl) return;
  const storeName = (storeEl?.value || '').trim() || 'NAMA TOKO';
  const agentName = (agentEl?.value || '').trim() || '—';
  const agentNo = (agentNoEl?.value || '').trim();
  let agentPhone = (phoneEl?.value || '').trim();
  if (!agentPhone && typeof getActiveBankProfile === 'function') {
    try { agentPhone = String(getActiveBankProfile()?.agentPhone || '').trim(); } catch (e) {}
  }
  const address = (addrEl?.value || '').trim();
  const periodMap = { daily: 'Harian', weekly: 'Mingguan', monthly: 'Bulanan', yearly: 'Tahunan', custom: 'Rentang Tanggal' };
  const periodLabel = periodMap[periodEl?.value || 'daily'] || 'Harian';
  const rangeText = (rangeEl?.textContent || '').trim() || localToday();
  $('reportPrintTitle').textContent = 'Laporan Transaksi & Komisi — BRILink Smart Agent';
  if ($('reportPrintStore')) {
    $('reportPrintStore').textContent = `${storeName} · Agen: ${agentName}${agentNo ? ` (${agentNo})` : ''}`;
  }
metaEl.textContent = `${address ? `Alamat: ${address} · ` : ''}${agentPhone ? `No. Tlp: ${agentPhone} · ` : ''}Periode ${periodLabel}: ${rangeText} · Dicetak: ${new Date().toLocaleString('id-ID')}`;
}

function applyCompactPrintClass() {
  document.body.classList.toggle('compact-print', Boolean($('compactPrintToggle')?.checked));
}

function triggerPrint(mode) {
  applyCompactPrintClass();
  document.body.classList.remove('print-report', 'print-receipt');
  if (mode === 'card') { setChecklistExpanded(checklistExpanded, true); }
  if (mode === 'report') { updateReportPrintHeader(); document.body.classList.add('print-report'); }
  const cleanup = () => {
    document.body.classList.remove('print-report', 'print-receipt');
    setChecklistExpanded(checklistExpanded, false);
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  window.print();
  setTimeout(cleanup, 1000);
}

function buildReportWaText({ period, anchor, start, end, rows, totalCom, totalAdm, volume, groups, details }) {
  const storeName = ($('storeName')?.value || '').trim() || 'BRILink Smart Agent';
  const agentName = ($('agent')?.value || '').trim() || '—';
  const agentNo = ($('agentNo')?.value || '').trim();
  const address = ($('address')?.value || '').trim();
  const periodMap = { daily: 'Harian', weekly: 'Mingguan', monthly: 'Bulanan', yearly: 'Tahunan', custom: 'Rentang Tanggal' };
  const periodLabel = periodMap[period] || 'Harian';
  const rangeLabel = period === 'daily'
    ? `Tanggal ${start}`
    : (period === 'weekly' || period === 'custom')
      ? `${start} s.d. ${end}`
      : period === 'monthly'
        ? `Bulan ${anchor.slice(0, 7)}`
        : `Tahun ${anchor.slice(0, 4)}`;

  const lines = [
    `*LAPORAN TRANSAKSI, ADMIN & KOMISI*`,
    `*${storeName}*`,
    `Agen: ${agentName}${agentNo ? ` (${agentNo})` : ''}`,
    ...(address ? [address] : []),
    `Periode: ${periodLabel} (${rangeLabel})`,
    `--------------------------------`,
    `Jumlah Transaksi: *${rows.length}*`,
    `Total Nominal: *${money(volume)}*`,
    `Total Biaya Admin: *${money(totalAdm)}*`,
    `Total Komisi Agen: *${money(totalCom)}*`
  ];

  const typeEntries = Object.entries(groups || {});
  if (typeEntries.length) {
    lines.push(`--------------------------------`);
    lines.push(`*Rincian per Jenis Transaksi:*`);
    for (const [k, v] of typeEntries) {
      lines.push(`• ${k}: ${v.count}x | Nom: ${money(v.amount)} | Adm: ${money(v.adminFee)} | Kom: *${money(v.commission)}*`);
    }
  }

  if (details && details.length) {
    lines.push(`--------------------------------`);
    lines.push(`*Daftar Transaksi (${Math.min(details.length, 25)} dari ${details.length}):*`);
    for (const t of details.slice(0, 25)) {
      const det = formatTxDetail(t);
      const tot = calcCustomerTotalCost(t);
      lines.push(`- ${t.date} | ${t.customerName || '—'} | ${t.type}${det ? ` (${det})` : ''} | Nom ${money(t.amount)} + Adm ${money(t.adminFee || 0)} + Kom ${money(t.commission || 0)} = *${money(tot)}*`);
    }
    if (details.length > 25) {
      lines.push(`_(+${details.length - 25} transaksi lainnya — lihat detail lengkap di aplikasi/PDF)_`);
    }
  }

  lines.push(`--------------------------------`);
  lines.push(`_Ringkasan laporan dari BRILink Smart Agent._`);
  return lines.join('\n');
}

function openWaForText(waPhone, text) {
  const encoded = encodeURIComponent(text);
  return waPhone ? `https://wa.me/${waPhone}?text=${encoded}` : `https://api.whatsapp.com/send?text=${encoded}`;
}

async function shareOrOpenPdfOnWa(waPhone, fileName, blob, caption) {
  try {
    if (typeof File !== 'undefined' && navigator.share) {
      const pdfFile = new File([blob], fileName, { type: 'application/pdf' });
      const shareData = { title: fileName, text: caption, files: [pdfFile] };
      if (!navigator.canShare || navigator.canShare({ files: [pdfFile] })) {
        await navigator.share(shareData);
        return 'shared_file';
      }
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return 'aborted';
  }
  const url = openWaForText(waPhone, caption);
  window.open(url, '_blank', 'noopener,noreferrer');
  return 'opened_link';
}

function getReportJpegFileName() {
  const d = lastReportData || {};
  const period = String(d.start || localToday()).replace(/[^0-9-]/g, '');
  return `Laporan_Transaksi_${period}.jpg`;
}

function buildReportJpegBlob(data) {
  return new Promise((resolve, reject) => {
    try {
      const d = data || {};
      const storeName = ($('storeName')?.value || '').trim() || 'NAMA TOKO';
      const agentName = ($('agent')?.value || '').trim() || '-';
      const agentNo = ($('agentNo')?.value || '').trim() || '-';
const agentPhone = ($('agentPhone')?.value || $('noTlp')?.value || '').trim() || '-';
const address = ($('address')?.value || '').trim() || 'Alamat toko belum diisi';
      const formatIdDate = (raw) => {
        const s = String(raw ?? '').trim();
        if (!s) return '-';
        const m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
        if (m) {
          const dd = String(m[3]).padStart(2, '0');
          const mm = String(m[2]).padStart(2, '0');
          return `${dd}-${mm}-${m[1]}`;
        }
        return s.replace(/\//g, '-');
      };
      const periodMap = { daily: 'Harian', weekly: 'Mingguan', monthly: 'Bulanan', yearly: 'Tahunan', custom: 'Rentang Tanggal' };
      const periodLabel = periodMap[d.period] || 'Harian';
      const startFmt = formatIdDate(d.start);
      const endFmt = formatIdDate(d.end);
      const anchorRaw = String(d.anchor || d.start || '');
      const anchorYm = anchorRaw.match(/^(\d{4})[-/](\d{1,2})/);
      const monthFmt = anchorYm ? `${String(anchorYm[2]).padStart(2, '0')}-${anchorYm[1]}` : formatIdDate(anchorRaw);
      const yearFmt = anchorRaw.slice(0, 4) || '-';
      const rangeLabel = d.period === 'daily'
        ? `Tanggal ${startFmt}`
        : (d.period === 'weekly' || d.period === 'custom')
          ? `${startFmt} s.d. ${endFmt}`
          : d.period === 'monthly'
            ? `Bulan ${monthFmt}`
            : `Tahun ${yearFmt}`;

      const rowsArr = Array.isArray(d.rows) ? d.rows : (Array.isArray(d.details) ? d.details : []);
      let cashIn = 0, cashOut = 0;
      for (const t of rowsArr) {
        const amt = Number(t.amount) || 0, adm = Number(t.adminFee) || 0, com = Number(t.commission) || 0;
        if (t.type === 'Tarik tunai') { cashOut += amt; cashIn += (adm + com); }
        else { cashIn += (amt + adm + com); }
      }
      const cashNet = cashIn - cashOut;

      const W = 1240;
      const padX = 36;
      const contentW = W - padX * 2;
      const probe = document.createElement('canvas').getContext('2d');

      const wrapLines = (text, maxW, size, bold = false) => {
        const raw = String(text ?? '-').trim();
        if (!raw) return ['-'];
        probe.font = `${bold ? 'bold ' : ''}${size}px Arial, sans-serif`;
        const words = raw.split(/\s+/);
        const out = [];
        let cur = '';
        for (const w of words) {
          const test = cur ? `${cur} ${w}` : w;
          if (probe.measureText(test).width > maxW && cur) {
            out.push(cur);
            cur = w;
          } else {
            cur = test;
          }
        }
        if (cur) out.push(cur);
        return out;
      };

let jpegAgentPhone = String((($('agentPhone') || document.getElementById('agentPhone'))?.value) || '').trim();
      if (!jpegAgentPhone && typeof getActiveBankProfile === 'function') {
        try { jpegAgentPhone = String(getActiveBankProfile()?.agentPhone || '').trim(); } catch (e) {}
      }
      const kopLines = wrapLines(`Alamat: ${address}   |   Periode ${periodLabel}: ${rangeLabel}`, contentW, 20, false);
      const phoneLines = jpegAgentPhone ? wrapLines(`No. Tlp: ${jpegAgentPhone}`, contentW, 20, true) : [];
      const kopH = 38 + 30 + (kopLines.length + phoneLines.length) * 28 + 18;

      const cardGap = 16;
      const cardW = (contentW - cardGap) / 2;
      const cardH = 88;
      const cardsBlockH = cardH * 2 + cardGap + 42;

      const cashBoxH = 54;
      const cashBlockH = cashBoxH + 26;

const measureTextW = (txt, size, bold = false) => {
        probe.font = `${bold ? 'bold ' : ''}${size}px Arial, sans-serif`;
        return probe.measureText(String(txt ?? '')).width;
      };

      const fitElasticCols = (colDefs, sampleRowsList, minW, padCell = 20) => {
        const desired = colDefs.map((col, idx) => {
          let maxW = measureTextW(col.label, 17.5, true) + padCell;
          for (const rowVals of sampleRowsList) {
            const val = rowVals[idx];
            if (Array.isArray(val)) {
              for (const ln of val) {
                maxW = Math.max(maxW, measureTextW(ln, 17.5, false) + padCell);
              }
            } else if (val && typeof val === 'object') {
              for (const ln of (val.typeLines || [])) maxW = Math.max(maxW, measureTextW(ln, 17.5, true) + padCell);
              for (const ln of (val.detLines || [])) maxW = Math.max(maxW, measureTextW(ln, 16, false) + padCell);
            } else {
              maxW = Math.max(maxW, measureTextW(val, 17.5, false) + padCell);
            }
          }
          return Math.max(minW[idx] || 60, maxW);
        });
        const sumDesired = desired.reduce((a, b) => a + b, 0);
        if (sumDesired <= contentW) {
          const extra = (contentW - sumDesired) / desired.length;
          return colDefs.map((c, i) => ({ ...c, align: 'left', w: desired[i] + extra }));
        }
        const scale = contentW / sumDesired;
        return colDefs.map((c, i) => ({ ...c, align: 'left', w: Math.max(48, desired[i] * scale) }));
      };

      const t1BaseCols = [
        { label: 'No' },
        { label: 'Jenis transaksi' },
        { label: 'Jumlah' },
        { label: 'Nominal' },
        { label: 'Biaya admin' },
        { label: 'Komisi agen' }
      ];
      const t1Entries = Object.entries(d.groups || {});
      const t1Sample = t1Entries.map(([k, v], idx) => [
        String(idx + 1),
        String(k),
        String(v.count ?? 0),
        money(v.amount),
        money(v.adminFee),
        money(v.commission)
      ]);
      const t1Cols = fitElasticCols(t1BaseCols, t1Sample, [54, 180, 95, 145, 145, 145], 22);
      const t1HeaderH = 44;
      const t1Rows = t1Entries.length ? t1Entries.map(([k, v], idx) => {
        const c1 = wrapLines(k, t1Cols[1].w - 18, 17.5, false);
        const maxLn = Math.max(1, c1.length);
        const rh = Math.max(42, maxLn * 24 + 16);
        return { rh, cells: [String(idx + 1), c1, String(v.count ?? 0), money(v.amount), money(v.adminFee), money(v.commission)] };
      }) : [{ rh: 42, empty: true }];
      const t1TotalH = 38 + t1HeaderH + t1Rows.reduce((s, r) => s + r.rh, 0) + 28;

      const t2BaseCols = [
        { label: 'No' },
        { label: 'Tanggal' },
        { label: 'Nasabah' },
        { label: 'Jenis & Tujuan / Keterangan' },
        { label: 'Nominal' },
        { label: 'Biaya admin' },
        { label: 'Komisi agen' },
        { label: 'Total Biaya' }
      ];
      const detArr = Array.isArray(d.details) ? d.details : [];
      const t2Sample = detArr.map((t, idx) => {
        const det = formatTxDetail(t);
        const tot = calcCustomerTotalCost(t);
        return [
          String(idx + 1),
          formatIdDate(t.date),
          String(t.customerName || '-'),
          { typeLines: [String(t.type || '-')], detLines: det ? [String(det)] : [] },
          money(t.amount),
          money(t.adminFee || 0),
          money(t.commission || 0),
          money(tot)
        ];
      });
      const t2Cols = fitElasticCols(t2BaseCols, t2Sample, [50, 118, 110, 210, 115, 115, 115, 125], 18);
      const t2HeaderH = 46;
      const t2Rows = detArr.length ? detArr.map((t, idx) => {
        const det = formatTxDetail(t);
        const tot = calcCustomerTotalCost(t);
        const nasLines = wrapLines(t.customerName || '-', t2Cols[2].w - 14, 17.5, false);
        const typeLines = wrapLines(t.type || '-', t2Cols[3].w - 14, 17.5, true);
        const detLines = det ? wrapLines(det, t2Cols[3].w - 14, 16, false) : [];
        const maxLn = Math.max(1, nasLines.length, typeLines.length + detLines.length);
        const rh = Math.max(46, maxLn * 23 + 16);
        return {
          rh,
          cells: [
            String(idx + 1),
            formatIdDate(t.date),
            nasLines,
            { typeLines, detLines },
            money(t.amount),
            money(t.adminFee || 0),
            money(t.commission || 0),
            money(tot)
          ]
        };
      }) : [{ rh: 42, empty: true }];
      const t2TotalH = 38 + t2HeaderH + t2Rows.reduce((s, r) => s + r.rh, 0) + 46;

      const totalH = 36 + kopH + cardsBlockH + cashBlockH + t1TotalH + t2TotalH + 24;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = totalH;
      const c = canvas.getContext('2d');

      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, W, totalH);
      c.strokeStyle = '#0b5da8';
      c.lineWidth = 4;
      c.strokeRect(12, 12, W - 24, totalH - 24);

      let y = 36;

// Kop surat agen
      c.font = 'bold 28px Arial, sans-serif';
      c.fillStyle = '#0b5da8';
      c.textAlign = 'left';
      c.fillText('Laporan Transaksi & Komisi — BRILink Smart Agent', padX, y + 24);
      y += 38;

      c.font = 'bold 23px Arial, sans-serif';
      c.fillStyle = '#111827';
      c.fillText(`${storeName}  |  Agen: ${agentName} (${agentNo})`, padX, y + 20);
      y += 30;

      c.font = '20px Arial, sans-serif';
      c.fillStyle = '#4b5563';
      for (const kl of kopLines) {
        c.fillText(kl, padX, y + 18);
        y += 28;
      }

      if (phoneLines.length) {
        c.font = '20px Arial, sans-serif';
        c.fillStyle = '#4b5563';
        for (const pl of phoneLines) {
          c.fillText(pl, padX, y + 18);
          y += 28;
        }
      }
      y += 6;
      c.strokeStyle = '#0b5da8';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(padX, y);
      c.lineTo(padX + contentW, y);
      c.stroke();
      y += 5;
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(padX, y);
      c.lineTo(padX + contentW, y);
      c.stroke();
      y += 16;

      // Judul & 4 kartu ringkasan
      c.font = 'bold 23px Arial, sans-serif';
      c.fillStyle = '#0b5da8';
      c.fillText('Laporan transaksi, admin & komisi', padX, y + 20);
      y += 34;

      const metrics = [
        { label: 'Jumlah transaksi', val: String(rowsArr.length) },
        { label: 'Total nominal', val: money(d.volume) },
        { label: 'Total biaya admin', val: money(d.totalAdm) },
        { label: 'Total komisi agen', val: money(d.totalCom) }
      ];
      for (let i = 0; i < metrics.length; i++) {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const bx = padX + col * (cardW + cardGap);
        const by = y + row * (cardH + cardGap);
        c.fillStyle = '#f5f8fc';
        c.fillRect(bx, by, cardW, cardH);
        c.strokeStyle = '#c4d4e7';
        c.lineWidth = 1.5;
        c.strokeRect(bx, by, cardW, cardH);

        c.font = '18px Arial, sans-serif';
        c.fillStyle = '#4b5563';
        c.textAlign = 'left';
        c.fillText(metrics[i].label, bx + 20, by + 28);

        c.font = 'bold 26px Arial, sans-serif';
        c.fillStyle = '#0b5da8';
        c.fillText(metrics[i].val, bx + 20, by + 68);
      }
      y += cardH * 2 + cardGap + 14;

      // Rekap kas laci
      c.fillStyle = '#eefaf3';
      c.fillRect(padX, y, contentW, cashBoxH);
      c.strokeStyle = '#2ea46f';
      c.lineWidth = 1.5;
      c.strokeRect(padX, y, contentW, cashBoxH);
      c.font = 'bold 19px Arial, sans-serif';
      c.fillStyle = '#095e43';
      c.textAlign = 'left';
      c.fillText(
        `Rekap Kas Laci: Kas Masuk ${money(cashIn)}  |  Kas Keluar (Tarik Tunai) ${money(cashOut)}  |  Selisih Kas Bersih ${(cashNet < 0 ? '-' : '') + money(Math.abs(cashNet))}`,
        padX + 18,
        y + 34
      );
      y += cashBoxH + 24;

      // Tabel 1: Rincian berdasarkan jenis transaksi
      c.font = 'bold 22px Arial, sans-serif';
      c.fillStyle = '#111827';
      c.textAlign = 'left';
      c.fillText('Rincian berdasarkan jenis transaksi', padX, y + 20);
      y += 32;

      let cx = padX;
      for (const col of t1Cols) {
        c.fillStyle = '#e1ecf9';
        c.fillRect(cx, y, col.w, t1HeaderH);
        c.strokeStyle = '#263244';
        c.lineWidth = 1.3;
        c.strokeRect(cx, y, col.w, t1HeaderH);
c.font = 'bold 17.5px Arial, sans-serif';
        c.fillStyle = '#0b5da8';
        c.textAlign = 'left';
        c.fillText(col.label, cx + 10, y + 28);
        cx += col.w;
      }
      y += t1HeaderH;

      for (const r of t1Rows) {
        if (r.empty) {
          c.fillStyle = '#ffffff';
          c.fillRect(padX, y, contentW, r.rh);
          c.strokeStyle = '#263244';
          c.lineWidth = 1.2;
          c.strokeRect(padX, y, contentW, r.rh);
          c.font = '18px Arial, sans-serif';
          c.fillStyle = '#6b7280';
          c.textAlign = 'left';
          c.fillText('Belum ada transaksi pada periode ini.', padX + 12, y + 27);
          y += r.rh;
          continue;
        }
        cx = padX;
        for (let ci = 0; ci < t1Cols.length; ci++) {
          const col = t1Cols[ci];
          c.fillStyle = '#ffffff';
          c.fillRect(cx, y, col.w, r.rh);
          c.strokeStyle = '#263244';
          c.lineWidth = 1.2;
          c.strokeRect(cx, y, col.w, r.rh);

          const isBold = ci === 5;
          c.font = `${isBold ? 'bold ' : ''}17.5px Arial, sans-serif`;
          c.fillStyle = '#111827';
          c.textAlign = 'left';
          const tx = cx + 10;
          if (Array.isArray(r.cells[ci])) {
            const startTy = y + (r.rh - r.cells[ci].length * 24) / 2 + 19;
            r.cells[ci].forEach((ln, li) => c.fillText(ln, tx, startTy + li * 24));
          } else {
            c.fillText(String(r.cells[ci]), tx, y + (r.rh + 12) / 2);
          }
          cx += col.w;
        }
        y += r.rh;
      }
      y += 26;

      // Tabel 2: Rincian transaksi pada periode
      c.font = 'bold 22px Arial, sans-serif';
      c.fillStyle = '#111827';
      c.textAlign = 'left';
      c.fillText('Rincian transaksi pada periode', padX, y + 20);
      y += 32;

      cx = padX;
      for (const col of t2Cols) {
        c.fillStyle = '#e1ecf9';
        c.fillRect(cx, y, col.w, t2HeaderH);
        c.strokeStyle = '#263244';
        c.lineWidth = 1.3;
        c.strokeRect(cx, y, col.w, t2HeaderH);
        c.font = 'bold 17.5px Arial, sans-serif';
        c.fillStyle = '#0b5da8';
        c.textAlign = 'left';
        c.fillText(col.label, cx + 10, y + 29);
        cx += col.w;
      }
      y += t2HeaderH;

      for (const r of t2Rows) {
        if (r.empty) {
          c.fillStyle = '#ffffff';
          c.fillRect(padX, y, contentW, r.rh);
          c.strokeStyle = '#263244';
          c.lineWidth = 1.2;
          c.strokeRect(padX, y, contentW, r.rh);
          c.font = '18px Arial, sans-serif';
          c.fillStyle = '#6b7280';
          c.textAlign = 'left';
          c.fillText('Belum ada transaksi pada periode ini.', padX + 12, y + 27);
          y += r.rh;
          continue;
        }
        cx = padX;
        for (let ci = 0; ci < t2Cols.length; ci++) {
          const col = t2Cols[ci];
          c.fillStyle = '#ffffff';
          c.fillRect(cx, y, col.w, r.rh);
          c.strokeStyle = '#263244';
          c.lineWidth = 1.2;
          c.strokeRect(cx, y, col.w, r.rh);

          const tx = cx + 10;
          c.textAlign = 'left';
          if (ci === 2) {
            c.font = '17.5px Arial, sans-serif';
            c.fillStyle = '#111827';
            const startTy = y + (r.rh - r.cells[ci].length * 23) / 2 + 18;
            r.cells[ci].forEach((ln, li) => c.fillText(ln, tx, startTy + li * 23));
          } else if (ci === 3) {
            const { typeLines, detLines } = r.cells[ci];
            const totalLines = typeLines.length + detLines.length;
            let ty = y + (r.rh - totalLines * 22) / 2 + 17;
            c.font = 'bold 17.5px Arial, sans-serif';
            c.fillStyle = '#111827';
            for (const tl of typeLines) { c.fillText(tl, tx, ty); ty += 22; }
            c.font = '16px Arial, sans-serif';
            c.fillStyle = '#4b5563';
            for (const dl of detLines) { c.fillText(dl, tx, ty); ty += 22; }
          } else {
            c.font = `${ci === 7 ? 'bold ' : ''}17.5px Arial, sans-serif`;
            c.fillStyle = '#111827';
            c.fillText(String(r.cells[ci]), tx, y + (r.rh + 11) / 2);
          }
          cx += col.w;
        }
        y += r.rh;
      }

      y += 22;
      c.font = '16px Arial, sans-serif';
      c.fillStyle = '#6b7280';
      c.textAlign = 'left';
      c.fillText(`Dicetak melalui BRILink Smart Agent · ${new Date().toLocaleString('id-ID')}`, padX, y + 14);

      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Gagal membuat JPEG laporan')), 'image/jpeg', 0.94);
    } catch (err) { reject(err); }
  });
}

async function shareReportJpeg(waPhone, fileName, blob, caption) {
  try {
    if (typeof File !== 'undefined' && navigator.share) {
      const imageFile = new File([blob], fileName, {type:'image/jpeg'});
      if (!navigator.canShare || navigator.canShare({files:[imageFile]})) {
        await navigator.share({title:fileName, text:caption, files:[imageFile]});
        return 'shared_file';
      }
    }
  } catch (err) { if (err?.name === 'AbortError') return 'aborted'; }
  triggerBlobDownload(blob, fileName);
  window.open(openWaForText(waPhone, caption), '_blank', 'noopener,noreferrer');
  return 'opened_link';
}

async function sendReportViaWa() {
  const target = getSelectedReportTarget();
  if (!lastReportData) await renderReport();
  if (!lastReportData) { showToast('Belum ada data laporan untuk dikirim.', 'warn'); return; }
  const reportRows = Array.isArray(lastReportData.rows) ? lastReportData.rows : [];
  let cashIn = 0;
  let cashOut = 0;
  for (const t of reportRows) {
    const amt = Number(t.amount) || 0;
    const adm = Number(t.adminFee) || 0;
    const com = Number(t.commission) || 0;
    if (t.type === 'Tarik tunai') {
      cashOut += amt;
      cashIn += (adm + com);
    } else {
      cashIn += (amt + adm + com);
    }
  }
  const netCash = cashIn - cashOut;
  const periodMap = { daily: 'Harian', weekly: 'Mingguan', monthly: 'Bulanan', yearly: 'Tahunan', custom: 'Rentang Tanggal' };
  const periodLabel = periodMap[lastReportData.period] || 'Laporan';
  const blob = await buildReportJpegBlob(lastReportData);
  const fileName = getReportJpegFileName();
  const caption = [
    `*Laporan Keuangan Agen (${periodLabel})*`,
    `Periode: ${lastReportData.start || '-'} s.d. ${lastReportData.end || '-'}`,
    `Pemasukan (Kas Masuk): ${money(cashIn)}`,
    `Pengeluaran (Kas Keluar): ${money(cashOut)}`,
    `Selisih Kas Bersih: ${(netCash < 0 ? '-' : '') + money(Math.abs(netCash))}`,
    `Biaya Admin: ${money(lastReportData.totalAdm)} | Komisi: ${money(lastReportData.totalCom)}`,
    `File JPEG terlampir.`
  ].join('\n');
  if (target.mode === 'both') {
    const owner = normalizeWaPhone(ownerWaPhone), staff = normalizeWaPhone(staffWaPhone);
    if (!owner && !staff) { showToast('Isi nomor HP Pemilik dan/atau HP Karyawan terlebih dahulu.', 'warn'); return; }
    triggerBlobDownload(blob, fileName);
    if (owner) window.open(openWaForText(owner, caption), '_blank', 'noopener,noreferrer');
    if (staff) setTimeout(() => window.open(openWaForText(staff, caption), '_blank', 'noopener,noreferrer'), owner ? 500 : 0);
    showToast(`Laporan JPEG ${fileName} diunduh. Lampirkan gambar JPEG pada chat WhatsApp yang dibuka.`, 'success', 5500);
    return;
  }
  const status = await shareReportJpeg(target.waPhone, fileName, blob, caption);
  if (status === 'aborted') return;
  if (status === 'shared_file') showToast(`Laporan JPEG ${fileName} berhasil dibagikan.`, 'success', 4500);
  else showToast(`Laporan JPEG ${fileName} diunduh. Lampirkan gambar tersebut pada chat WhatsApp.`, 'info', 5500);
}

async function sendReportToBothWa() { return sendReportViaWa(); }

function sanitizePdfText(str) {
  return String(str ?? '')
    .replace(/[^\x20-\x7E]/g, ch => {
      const map = { '•': '-', '–': '-', '—': '-', '“': '"', '”': '"', '‘': "'", '’': "'", '…': '...', '×': 'x' };
      return map[ch] || ' ';
    })
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function pdfTextWidth(text, size = 9, bold = false) {
  const s = String(text ?? '');
  const factor = bold ? 0.56 : 0.52;
  return s.length * size * factor;
}

function wrapPdfByWidth(text, maxWidthPts, size = 8.5, bold = false) {
  const raw = String(text ?? '').trim();
  if (!raw) return [''];
  const maxChars = Math.max(6, Math.floor(maxWidthPts / (size * (bold ? 0.56 : 0.52))));
  const paragraphs = raw.split(/\r?\n/);
  const out = [];
  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (!words.length) { out.push(''); continue; }
    let cur = '';
    for (const w of words) {
      if (w.length > maxChars) {
        if (cur) { out.push(cur); cur = ''; }
        for (let i = 0; i < w.length; i += maxChars) {
          out.push(w.slice(i, i + maxChars));
        }
      } else if (!cur) {
        cur = w;
      } else if ((cur.length + 1 + w.length) <= maxChars) {
        cur += ' ' + w;
      } else {
        out.push(cur);
        cur = w;
      }
    }
    if (cur) out.push(cur);
  }
  return out.length ? out : [''];
}

function buildReportPdfBlob(reportData) {
  const { period, anchor, start, end, rows, totalCom, totalAdm, volume, groups, details } = reportData;
  const storeName = ($('storeName')?.value || '').trim() || 'NAMA TOKO';
  const agentName = ($('agent')?.value || '').trim() || '-';
  const agentNo = ($('agentNo')?.value || '').trim() || '-';
  const address = ($('address')?.value || '').trim() || 'Alamat toko belum diisi';
  const periodMap = { daily: 'Harian', weekly: 'Mingguan', monthly: 'Bulanan', yearly: 'Tahunan', custom: 'Rentang Tanggal' };
  const periodLabel = periodMap[period] || 'Harian';
  const rangeLabel = period === 'daily'
    ? `Tanggal ${start}`
    : (period === 'weekly' || period === 'custom')
      ? `${start} s.d. ${end}`
      : period === 'monthly'
        ? `Bulan ${anchor.slice(0, 7)}`
        : `Tahun ${anchor.slice(0, 4)}`;

  const pageW = 595.28;
  const pageH = 841.89;
  const marginL = 34;
  const marginR = 34;
  const contentW = pageW - marginL - marginR; // 527.28
  const topY = 804;
  const bottomY = 42;

  const pages = [];
  let ops = [];
  let y = topY;

  const startPage = () => {
    ops = [];
    y = topY;
  };
  const flushPage = () => {
    if (ops.length) pages.push(ops.join('\n'));
  };
  const ensureSpace = (neededH) => {
    if (y - neededH < bottomY) {
      flushPage();
      startPage();
      return true;
    }
    return false;
  };

  const drawText = (text, x, yPos, { size = 9, bold = false, color = [0.09, 0.13, 0.2] } = {}) => {
    const font = bold ? '/F2' : '/F1';
    ops.push(`${color[0]} ${color[1]} ${color[2]} rg`);
    ops.push(`BT ${font} ${size} Tf ${x.toFixed(2)} ${yPos.toFixed(2)} Td (${sanitizePdfText(text)}) Tj ET`);
  };

  const drawLine = (x1, y1, x2, y2, { width = 0.7, color = [0.1, 0.15, 0.25] } = {}) => {
    ops.push(`${color[0]} ${color[1]} ${color[2]} RG ${width} w ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);
  };

  const drawBox = (x, topBoxY, w, h, { fill = null, stroke = [0.25, 0.32, 0.42], lineWidth = 0.65 } = {}) => {
    const botY = topBoxY - h;
    if (fill) {
      ops.push(`${fill[0]} ${fill[1]} ${fill[2]} rg`);
      ops.push(`${x.toFixed(2)} ${botY.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
    }
    if (stroke) {
      ops.push(`${stroke[0]} ${stroke[1]} ${stroke[2]} RG ${lineWidth} w`);
      ops.push(`${x.toFixed(2)} ${botY.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`);
    }
  };

  const drawCellText = (linesArr, x, topBoxY, w, h, { size = 8, bold = false, align = 'left', padX = 5, color = [0.09, 0.13, 0.2] } = {}) => {
    const lineH = size + 2.6;
    const totalTextH = linesArr.length * lineH;
    let startTextY = topBoxY - ((h - totalTextH) / 2) - size + 1.5;
    for (const ln of linesArr) {
      const tw = pdfTextWidth(ln, size, bold);
      let tx = x + padX;
      if (align === 'right') tx = Math.max(x + padX, x + w - padX - tw);
      else if (align === 'center') tx = Math.max(x + padX, x + (w - tw) / 2);
      drawText(ln, tx, startTextY, { size, bold, color });
      startTextY -= lineH;
    }
  };

  startPage();

 // ===== KOP SURAT =====
  drawText('Laporan Transaksi & Komisi — BRILink Smart Agent', marginL, y, { size: 12.5, bold: true, color: [0.04, 0.36, 0.66] });
  y -= 15;
  drawText(`${storeName}  |  Agen: ${agentName} (${agentNo})`, marginL, y, { size: 10.5, bold: true, color: [0.07, 0.1, 0.16] });
  y -= 13;
  const addrLines = wrapPdfByWidth(`Alamat: ${address}   |   Periode ${periodLabel}: ${rangeLabel}`, contentW, 8.8, false);
  for (const al of addrLines) {
    drawText(al, marginL, y, { size: 8.8, bold: false, color: [0.24, 0.3, 0.38] });
    y -= 11.5;
  }

  const activeBank = typeof getActiveBankProfile === 'function' ? getActiveBankProfile() : null;
  const agentPhone = String(
    activeBank?.agentPhone ??
    activeBank?.phone ??
    $('agentPhone')?.value ??
    ''
  ).trim();
  if (agentPhone) {
    const phoneLines = wrapPdfByWidth(`No. Telp: ${agentPhone}`, contentW, 8.8, false);
    for (const pl of phoneLines) {
      drawText(pl, marginL, y, { size: 8.8, bold: false, color: [0.24, 0.3, 0.38] });
      y -= 11.5;
    }
  }

  y -= 2;
  drawLine(marginL, y, marginL + contentW, y, { width: 1.8, color: [0.04, 0.36, 0.66] });
  y -= 3;
  drawLine(marginL, y, marginL + contentW, y, { width: 0.6, color: [0.04, 0.36, 0.66] });
  y -= 15;

  // ===== JUDUL SECTION & 4 KOTAK RINGKASAN (2x2) =====
  drawText('Laporan transaksi, admin & komisi', marginL, y, { size: 10.5, bold: true, color: [0.04, 0.36, 0.66] });
  y -= 9;

  const gapX = 10;
  const gapY = 8;
  const cardW = (contentW - gapX) / 2;
  const cardH = 38;
  const metrics = [
    { label: 'Jumlah transaksi', val: rows.length.toLocaleString('id-ID') },
    { label: 'Total nominal', val: money(volume) },
    { label: 'Total biaya admin', val: money(totalAdm) },
    { label: 'Total komisi agen', val: money(totalCom) }
  ];
  for (let i = 0; i < metrics.length; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const bx = marginL + col * (cardW + gapX);
    const by = y - row * (cardH + gapY);
    drawBox(bx, by, cardW, cardH, { fill: [0.96, 0.98, 1.0], stroke: [0.76, 0.83, 0.91], lineWidth: 0.7 });
    drawText(metrics[i].label, bx + 10, by - 13, { size: 8, bold: false, color: [0.33, 0.4, 0.48] });
    drawText(metrics[i].val, bx + 10, by - 28, { size: 11.5, bold: true, color: [0.04, 0.36, 0.66] });
  }
  y -= (cardH * 2 + gapY + 10);

  let pdfCashIn = 0, pdfCashOut = 0;
  for (const t of rows) {
    const amt = Number(t.amount) || 0, adm = Number(t.adminFee) || 0, com = Number(t.commission) || 0;
    if (t.type === 'Tarik tunai') { pdfCashOut += amt; pdfCashIn += (adm + com); }
    else { pdfCashIn += (amt + adm + com); }
  }
  const pdfCashNet = pdfCashIn - pdfCashOut;
  const cashBoxH = 26;
  drawBox(marginL, y, contentW, cashBoxH, { fill: [0.93, 0.99, 0.96], stroke: [0.2, 0.65, 0.45], lineWidth: 0.7 });
  const cashLine = `Rekap Kas Laci: Kas Masuk ${money(pdfCashIn)}  |  Kas Keluar (Tarik Tunai) ${money(pdfCashOut)}  |  Selisih Kas Bersih ${(pdfCashNet < 0 ? '-' : '') + money(Math.abs(pdfCashNet))}`;
  drawText(cashLine, marginL + 9, y - 16.5, { size: 8.2, bold: true, color: [0.03, 0.37, 0.27] });
  y -= (cashBoxH + 14);

  // ===== TABEL 1: RINCIAN BERDASARKAN JENIS TRANSAKSI (DENGAN KOLOM NO) =====
  drawText('Rincian berdasarkan jenis transaksi', marginL, y, { size: 10, bold: true, color: [0.09, 0.13, 0.2] });
  y -= 8;

  const t1Cols = [
    { label: 'No', w: 28, align: 'center' },
    { label: 'Jenis transaksi', w: 189.28, align: 'left' },
    { label: 'Jumlah', w: 54, align: 'right' },
    { label: 'Nominal', w: 92, align: 'right' },
    { label: 'Biaya admin', w: 82, align: 'right' },
    { label: 'Komisi agen', w: 82, align: 'right' }
  ];

  const drawT1Header = () => {
    const hh = 21;
    let cx = marginL;
    for (const c of t1Cols) {
      drawBox(cx, y, c.w, hh, { fill: [0.88, 0.93, 0.99], stroke: [0.15, 0.2, 0.28], lineWidth: 0.65 });
      drawCellText([c.label], cx, y, c.w, hh, { size: 8, bold: true, align: c.align, color: [0.04, 0.32, 0.6] });
      cx += c.w;
    }
    y -= hh;
  };

  ensureSpace(44);
  drawT1Header();

  const typeEntries = Object.entries(groups || {});
  if (typeEntries.length) {
    typeEntries.forEach(([k, v], idx) => {
      const cellLines = [
        [String(idx + 1)],
        wrapPdfByWidth(k, t1Cols[1].w - 10, 8, false),
        [String(v.count)],
        [money(v.amount)],
        [money(v.adminFee)],
        [money(v.commission)]
      ];
      const maxLn = Math.max(...cellLines.map(a => a.length));
      const rh = Math.max(20, maxLn * 10.5 + 8);
      if (ensureSpace(rh)) drawT1Header();
      let cx = marginL;
      for (let ci = 0; ci < t1Cols.length; ci++) {
        const c = t1Cols[ci];
        drawBox(cx, y, c.w, rh, { fill: [1, 1, 1], stroke: [0.15, 0.2, 0.28], lineWidth: 0.6 });
        drawCellText(cellLines[ci], cx, y, c.w, rh, { size: 8, bold: ci === 5, align: c.align });
        cx += c.w;
      }
      y -= rh;
    });
  } else {
    const rh = 20;
    drawBox(marginL, y, contentW, rh, { fill: [1, 1, 1], stroke: [0.15, 0.2, 0.28], lineWidth: 0.6 });
    drawCellText(['Belum ada transaksi pada periode ini.'], marginL, y, contentW, rh, { size: 8, align: 'center', color: [0.35, 0.42, 0.5] });
    y -= rh;
  }

  y -= 16;

  // ===== TABEL 2: RINCIAN TRANSAKSI PADA PERIODE (DENGAN KOLOM NO) =====
  ensureSpace(46);
  drawText('Rincian transaksi pada periode', marginL, y, { size: 10, bold: true, color: [0.09, 0.13, 0.2] });
  y -= 8;

  const t2Cols = [
    { label: 'No', w: 24, align: 'center' },
    { label: 'Tanggal', w: 58, align: 'left' },
    { label: 'Nasabah', w: 72, align: 'left' },
    { label: 'Jenis & Tujuan / Keterangan', w: 141.28, align: 'left' },
    { label: 'Nominal', w: 60, align: 'right' },
    { label: 'Biaya admin', w: 56, align: 'right' },
    { label: 'Komisi agen', w: 54, align: 'right' },
    { label: 'Total Biaya', w: 62, align: 'right' }
  ];

  const drawT2Header = () => {
    const hh = 22;
    let cx = marginL;
    for (const c of t2Cols) {
      drawBox(cx, y, c.w, hh, { fill: [0.88, 0.93, 0.99], stroke: [0.15, 0.2, 0.28], lineWidth: 0.65 });
      drawCellText([c.label], cx, y, c.w, hh, { size: 7.5, bold: true, align: c.align, padX: 3.5, color: [0.04, 0.32, 0.6] });
      cx += c.w;
    }
    y -= hh;
  };

  drawT2Header();

  if (details && details.length) {
    details.forEach((t, idx) => {
      const det = formatTxDetail(t);
      const tot = calcCustomerTotalCost(t);
      const typeLines = wrapPdfByWidth(t.type || '-', t2Cols[3].w - 8, 7.6, true);
      const detLines = det ? wrapPdfByWidth(det, t2Cols[3].w - 8, 7.2, false) : [];
      const col3Lines = [...typeLines, ...detLines];

      const cellLines = [
        [String(idx + 1)],
        [String(t.date || '-')],
        wrapPdfByWidth(t.customerName || '-', t2Cols[2].w - 8, 7.6, false),
        col3Lines,
        [money(t.amount)],
        [money(t.adminFee || 0)],
        [money(t.commission || 0)],
        [money(tot)]
      ];

      const maxLn = Math.max(...cellLines.map(a => a.length));
      const rh = Math.max(22, maxLn * 10 + 7);
      if (ensureSpace(rh)) drawT2Header();

      let cx = marginL;
      for (let ci = 0; ci < t2Cols.length; ci++) {
        const c = t2Cols[ci];
        drawBox(cx, y, c.w, rh, { fill: [1, 1, 1], stroke: [0.15, 0.2, 0.28], lineWidth: 0.6 });
        if (ci === 3) {
          const lineH = 9.8;
          const totalTextH = (typeLines.length + detLines.length) * lineH;
          let ty = y - ((rh - totalTextH) / 2) - 7.5 + 1.5;
          for (const tl of typeLines) {
            drawText(tl, cx + 4, ty, { size: 7.6, bold: true, color: [0.08, 0.12, 0.18] });
            ty -= lineH;
          }
          for (const dl of detLines) {
            drawText(dl, cx + 4, ty, { size: 7.1, bold: false, color: [0.3, 0.37, 0.45] });
            ty -= lineH;
          }
        } else {
          drawCellText(cellLines[ci], cx, y, c.w, rh, { size: 7.5, bold: ci === 7, align: c.align, padX: 3.5 });
        }
        cx += c.w;
      }
      y -= rh;
    });
  } else {
    const rh = 20;
    drawBox(marginL, y, contentW, rh, { fill: [1, 1, 1], stroke: [0.15, 0.2, 0.28], lineWidth: 0.6 });
    drawCellText(['Belum ada transaksi pada periode ini.'], marginL, y, contentW, rh, { size: 8, align: 'center', color: [0.35, 0.42, 0.5] });
    y -= rh;
  }

  // Footer kecil
  if (y - 20 >= bottomY) {
    y -= 12;
    drawText(`Dicetak melalui BRILink Smart Agent · ${new Date().toLocaleString('id-ID')}`, marginL, y, { size: 7.5, bold: false, color: [0.42, 0.48, 0.56] });
  }

  flushPage();
  if (!pages.length) pages.push(`BT /F1 10 Tf ${marginL} ${topY} Td (Laporan kosong) Tj ET`);

  const objects = [];
  const totalPages = pages.length;
  const kidsRefs = [];
  for (let i = 0; i < totalPages; i++) kidsRefs.push(`${5 + i * 2} 0 R`);

  objects[1] = '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n';
  objects[2] = `2 0 obj\n<< /Type /Pages /Kids [${kidsRefs.join(' ')}] /Count ${totalPages} >>\nendobj\n`;
  objects[3] = '3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n';
  objects[4] = '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n';

  for (let i = 0; i < totalPages; i++) {
    const pageObjId = 5 + i * 2;
    const contentObjId = 6 + i * 2;
    const streamData = pages[i];
    const byteLen = new TextEncoder().encode(streamData).length;
    objects[pageObjId] = `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`;
    objects[contentObjId] = `${contentObjId} 0 obj\n<< /Length ${byteLen} >>\nstream\n${streamData}\nendstream\nendobj\n`;
  }

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  const maxObjId = 4 + totalPages * 2;
  for (let objId = 1; objId <= maxObjId; objId++) {
    offsets[objId] = new TextEncoder().encode(pdf).length;
    pdf += objects[objId];
  }
  const xrefPos = new TextEncoder().encode(pdf).length;
  pdf += `xref\n0 ${maxObjId + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let objId = 1; objId <= maxObjId; objId++) {
    pdf += String(offsets[objId]).padStart(10, '0') + ' 00000 n \n';
  }
  pdf += `trailer\n<< /Size ${maxObjId + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;

  return new Blob([pdf], { type: 'application/pdf' });
}

function getReportFileName() {
  const { period, anchor } = getReportBounds();
  const suffix = period === 'daily' ? anchor : period === 'weekly' ? `mingguan-${anchor}` : period === 'monthly' ? anchor.slice(0, 7) : anchor.slice(0, 4);
  return `laporan-brilink-${period}-${suffix}.pdf`;
}

function triggerBlobDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 5000);
}

async function ensureReportReadyAndDownloadPdf() {
  if (!lastReportData) {
    await renderReport();
  }
  if (!lastReportData) {
    showToast('Belum ada data laporan untuk dibuat file PDF.', 'warn');
    return null;
  }
  const blob = buildReportPdfBlob(lastReportData);
  const fileName = getReportFileName();
  triggerBlobDownload(blob, fileName);
  return { blob, fileName };
}

function buildPdfWaCaption(fileName, targetRoleLabel) {
  const { period, anchor, start, end } = getReportBounds();
  const storeName = ($('storeName')?.value || '').trim() || 'BRILink Smart Agent';
  const periodMap = { daily: 'Harian', weekly: 'Mingguan', monthly: 'Bulanan', yearly: 'Tahunan', custom: 'Rentang Tanggal' };
  const periodLabel = periodMap[period] || 'Harian';
  const rangeLabel = period === 'daily'
    ? `Tanggal ${start}`
    : (period === 'weekly' || period === 'custom')
      ? `${start} s.d. ${end}`
      : period === 'monthly'
        ? `Bulan ${anchor.slice(0, 7)}`
        : `Tahun ${anchor.slice(0, 4)}`;
  return [
    `*LAPORAN PDF: ${storeName}*`,
    `Kepada: *${targetRoleLabel}*`,
    `Periode: *${periodLabel}* (${rangeLabel})`,
    `File PDF: *${fileName}*`,
    `File PDF laporan telah diunduh — silakan lampirkan file tersebut di chat WA ini.`
  ].join('\n');
}

async function downloadReportPdfOnly() {
  const dl = await ensureReportReadyAndDownloadPdf();
  if (!dl) return;
  showToast(`File PDF "${dl.fileName}" berhasil diunduh.`, 'success', 4200);
}

async function sendReportPdfViaWa() {
  const target = getSelectedReportTarget();
  const dl = await ensureReportReadyAndDownloadPdf();
  if (!dl) return;
  const caption = buildPdfWaCaption(dl.fileName, target.roleLabel);

  try {
    const fileObj = new File([dl.blob], dl.fileName, { type: 'application/pdf' });
    if (navigator.canShare && navigator.canShare({ files: [fileObj] })) {
      await navigator.share({
        title: dl.fileName,
        text: caption,
        files: [fileObj]
      });
      showToast(`File PDF "${dl.fileName}" diunduh & siap dibagikan ke WA ${target.roleLabel}.`, 'success', 4500);
      return;
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return;
  }

  const url = openWaForText(target.waPhone, caption);
  window.open(url, '_blank', 'noopener,noreferrer');
  if (!target.waPhone) {
    showToast(`File PDF "${dl.fileName}" terunduh & WA terbuka — pilih kontak ${target.roleLabel.toLowerCase()} lalu lampirkan file PDF.`, 'success', 5500);
  } else {
    showToast(`File PDF "${dl.fileName}" terunduh & WA ${target.roleLabel} (${target.rawPhone}) dibuka — lampirkan file PDF tersebut.`, 'success', 5500);
  }
}

async function sendReportPdfToBothWa() {
  const ownerNorm = normalizeWaPhone(ownerWaPhone);
  const staffNorm = normalizeWaPhone(staffWaPhone);
  if (!ownerNorm && !staffNorm) {
    showToast('Isi nomor HP Pemilik dan/atau HP Karyawan/Yang Kerja terlebih dahulu.', 'warn', 4500);
    return;
  }
  const dl = await ensureReportReadyAndDownloadPdf();
  if (!dl) return;

  if (ownerNorm && staffNorm) {
    const capOwner = buildPdfWaCaption(dl.fileName, `Pemilik (${ownerWaPhone})`);
    const capStaff = buildPdfWaCaption(dl.fileName, `Karyawan / Yang Kerja (${staffWaPhone})`);
    window.open(openWaForText(ownerNorm, capOwner), '_blank', 'noopener,noreferrer');
    setTimeout(() => {
      window.open(openWaForText(staffNorm, capStaff), '_blank', 'noopener,noreferrer');
    }, 500);
    showToast(`File PDF "${dl.fileName}" terunduh! WA Pemilik & Karyawan dibuka — lampirkan file PDF di masing-masing chat.`, 'success', 6000);
  } else if (ownerNorm) {
    const capOwner = buildPdfWaCaption(dl.fileName, `Pemilik (${ownerWaPhone})`);
    window.open(openWaForText(ownerNorm, capOwner), '_blank', 'noopener,noreferrer');
    showToast(`File PDF "${dl.fileName}" terunduh & WA Pemilik (${ownerWaPhone}) dibuka — lampirkan file PDF.`, 'info', 5000);
  } else {
    const capStaff = buildPdfWaCaption(dl.fileName, `Karyawan / Yang Kerja (${staffWaPhone})`);
    window.open(openWaForText(staffNorm, capStaff), '_blank', 'noopener,noreferrer');
    showToast(`File PDF "${dl.fileName}" terunduh & WA Karyawan/Yang Kerja (${staffWaPhone}) dibuka — lampirkan file PDF.`, 'info', 5000);
  }
}

async function renderReport() {
  const { period, anchor, start, end } = getReportBounds();
  const rows = (await all('transactions')).filter(t => t.date >= start && t.date <= end);
  const totalCom = rows.reduce((a, t) => a + (Number(t.commission) || 0), 0);
  const totalAdm = rows.reduce((a, t) => a + (Number(t.adminFee) || 0), 0);
  const volume = rows.reduce((a, t) => a + (Number(t.amount) || 0), 0);
  if ($('reportRange')) {
    $('reportRange').textContent = period === 'daily'
      ? `Tanggal ${start}`
      : period === 'weekly'
        ? `${start} s.d. ${end}`
        : period === 'monthly'
          ? `Bulan ${anchor.slice(0, 7)}`
          : `Tahun ${anchor.slice(0, 4)}`;
  }
  let cashIn = 0;
  let cashOut = 0;
  for (const t of rows) {
    const amt = Number(t.amount) || 0;
    const adm = Number(t.adminFee) || 0;
    const com = Number(t.commission) || 0;
    if (t.type === 'Tarik tunai') {
      cashOut += amt;
      cashIn += (adm + com);
    } else {
      cashIn += (amt + adm + com);
    }
  }
  const cashNet = cashIn - cashOut;
  if ($('reportTransactions')) $('reportTransactions').textContent = rows.length.toLocaleString('id-ID');
  if ($('reportVolume')) $('reportVolume').textContent = money(volume);
  if ($('reportAdmin')) $('reportAdmin').textContent = money(totalAdm);
  if ($('reportCommission')) $('reportCommission').textContent = money(totalCom);
  if ($('cashInTotal')) $('cashInTotal').textContent = money(cashIn);
  if ($('cashOutTotal')) $('cashOutTotal').textContent = money(cashOut);
  if ($('cashNetTotal')) $('cashNetTotal').textContent = (cashNet < 0 ? '-' : '') + money(Math.abs(cashNet));
  const groups = {};
  for (const t of rows) {
    const k = t.type;
    groups[k] ??= { count: 0, commission: 0, adminFee: 0, amount: 0 };
    groups[k].count++;
    groups[k].amount += Number(t.amount) || 0;
    groups[k].adminFee += Number(t.adminFee) || 0;
    groups[k].commission += Number(t.commission) || 0;
  }
  if ($('reportByType')) {
    $('reportByType').innerHTML = Object.keys(groups).length
      ? Object.entries(groups).map(([k, v], idx) => `<tr><td class="col-no">${idx + 1}</td><td>${esc(k)}</td><td class="num">${v.count}</td><td class="num">${money(v.amount)}</td><td class="num">${money(v.adminFee)}</td><td class="num"><b>${money(v.commission)}</b></td></tr>`).join('')
      : '<tr><td colspan="6" class="empty">Belum ada transaksi pada periode ini.</td></tr>';
  }
  const details = rows.slice().sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.createdAt || 0) - (b.createdAt || 0));
  if ($('reportDetails')) {
    $('reportDetails').innerHTML = details.length
      ? details.map((t, idx) => {
          const det = formatTxDetail(t);
          const tot = calcCustomerTotalCost(t);
          return `<tr><td class="col-no">${idx + 1}</td><td>${esc(t.date)}</td><td>${esc(t.customerName)}</td><td><strong>${esc(t.type)}</strong>${det ? `<small class="tx-sub">${esc(det)}</small>` : ''}</td><td class="num">${money(t.amount)}</td><td class="num">${money(t.adminFee || 0)}</td><td class="num">${money(t.commission || 0)}</td><td class="num"><b>${money(tot)}</b></td></tr>`;
        }).join('')
      : '<tr><td colspan="8" class="empty">Belum ada transaksi pada periode ini.</td></tr>';
  }
  lastReportData = { period, anchor, start, end, rows, totalCom, totalAdm, volume, groups, details };
  lastReportWaText = buildReportWaText({ period, anchor, start, end, rows, totalCom, totalAdm, volume, groups, details });
  updateReportPrintHeader();
  updateReportTargetHint();
  await renderFinanceSummary();
}

async function exportData() {
  const payload = {
    app: 'SMART AGENT',
    version: '0.8.0',
    exportedAt: new Date().toISOString(),
    teamContacts: { ownerWa: ownerWaPhone, staffWa: staffWaPhone, defaultMode: reportRecipientMode },
    cards: await all('cards', {allBanks:true}),
    transactions: await all('transactions', {allBanks:true}),
    rates: await all('rates', {allBanks:true}),
    cashbook: await all('cashbook', {allBanks:true}),
    expenses: await all('expenses', {allBanks:true}),
    agentProfiles: readAgentProfiles(),
    activeBankId
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerBlobDownload(blob, `brilink-smart-agent-backup-${localToday()}.json`);
  showToast('File backup JSON berhasil diunduh.', 'success');
}

function csvCell(val) {
  const s = String(val ?? '').replaceAll('"', '""');
  return `"${s}"`;
}

async function exportExcelCsv() {
  const txs = (await all('transactions')).sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.createdAt || 0) - (b.createdAt || 0));
  const cards = await all('cards');
  const cardById = Object.fromEntries(cards.map(c => [c.id, c]));
  const lines = [];
  lines.push(['Tanggal', 'Nasabah', 'No HP', 'Jenis Transaksi', 'Tujuan / Keterangan', 'Nominal (Rp)', 'Biaya Admin (Rp)', 'Komisi Agen (Rp)', 'Total Biaya Nasabah (Rp)'].map(csvCell).join(';'));
  for (const t of txs) {
    const c = cardById[t.customerId] || {};
    const amt = Number(t.amount) || 0;
    const adm = Number(t.adminFee) || 0;
    const com = Number(t.commission) || 0;
    lines.push([t.date || '', t.customerName || c.customer || '', c.phone || '', t.type || '', formatTxDetail(t), amt, adm, com, amt + adm + com].map(csvCell).join(';'));
  }
  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerBlobDownload(blob, `brilink-transaksi-komisi-${localToday()}.csv`);
  showToast('File rekap Excel (.CSV) berhasil diunduh.', 'success');
}

async function importData(e) {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const incomingCards = Array.isArray(parsed.cards) ? parsed.cards : [];
    const incomingTxs = Array.isArray(parsed.transactions) ? parsed.transactions : [];
    const incomingRates = Array.isArray(parsed.rates) ? parsed.rates : [];
    const incomingCashbook = Array.isArray(parsed.cashbook) ? parsed.cashbook : [];
    const incomingExpenses = Array.isArray(parsed.expenses) ? parsed.expenses : [];
    if (!confirm(`Pulihkan ${incomingCards.length} kartu, ${incomingTxs.length} transaksi, dan ${incomingRates.length} tarif dari file backup? Data lama akan diganti.`)) return;
    for (const name of ['cards','transactions','rates','cashbook','expenses']) {
      const existing = await all(name, {allBanks:true});
      for (const row of existing) await delRaw(name, name === 'rates' ? row.id : row.id);
    }
    for (const c of incomingCards) if (c && c.id) await putRaw('cards', c);
    for (const t of incomingTxs) if (t && t.id) await putRaw('transactions', t);
    for (const r of incomingRates) if (r && r.type) { const safeBank = (r.bankId === 'conventional' || r.bankId === 'syariah' || r.bankId === 'unidentified') ? r.bankId : 'unidentified'; await putRaw('rates', { ...r, id:`${safeBank}:${r.type}`, bankId:safeBank }); }
    for (const x of incomingCashbook) if (x && x.id) await putRaw('cashbook', x);
    for (const x of incomingExpenses) if (x && x.id) await putRaw('expenses', x);
    await migrateLegacyBankScopes();
    if (parsed.agentProfiles) { try { localStorage.setItem(MULTI_BANK_PROFILES_KEY, JSON.stringify(parsed.agentProfiles)); } catch(e) {} }
    if (parsed.activeBankId) setActiveBankId(parsed.activeBankId);
    if (parsed.agentProfiles) loadAgentProfile(parsed.agentProfiles[activeBankId] || {bankIdentity: activeBankId === 'syariah' ? 'BSI' : 'BRI'});
    updateActiveBankUi(false);
    if (parsed.teamContacts) {
      ownerWaPhone = String(parsed.teamContacts.ownerWa || '').trim();
      staffWaPhone = String(parsed.teamContacts.staffWa || '').trim();
      if (['owner', 'staff', 'both'].includes(parsed.teamContacts.defaultMode)) reportRecipientMode = parsed.teamContacts.defaultMode;
      try { localStorage.setItem('brilink-team-wa-v055', JSON.stringify({ ownerWa: ownerWaPhone, staffWa: staffWaPhone, defaultMode: reportRecipientMode })); } catch (err2) {}
      loadTeamContacts();
    }
    currentCardId = null;
    await initFinance();
    await refresh();
    if (currentCardId) { const first = await getOne('cards', currentCardId); if (first) fill(first, 'edit'); }
    showToast('Data berhasil dipulihkan dari backup JSON.', 'success', 4000);
  } catch (err) {
    showToast('Gagal membaca file backup: ' + err.message, 'error', 4500);
  }
}

async function handleDelegatedClick(e) {
  const rawTarget = e.target;
  const target = (rawTarget && rawTarget.nodeType === 1) ? rawTarget : rawTarget?.parentElement;
  if (!target || typeof target.closest !== 'function') return;

  const mobileNav = target.closest('[data-mobile-nav]');
  if (mobileNav) { setMobileNav(mobileNav.dataset.mobileNav); return; }
  const mobileQuick = target.closest('[data-mobile-quick]');
  if (mobileQuick) {
    const action = mobileQuick.dataset.mobileQuick;
    if (action === 'customer' || action === 'customer-transaction') {
      continueToTransactionAfterSave = action === 'customer-transaction';
      setMobileNav('customers');
      setCardFormExpanded(true);
      document.getElementById('customer')?.focus({preventScroll:true});
      document.getElementById('cardFormCollapseBox')?.scrollIntoView({behavior:'smooth',block:'start'});
    }
    else if (action === 'search') { setMobileNav('customers'); document.getElementById('cardSearch')?.focus({preventScroll:true}); }
    else if (action === 'transaction') { setMobileNav('transactions'); document.getElementById('txCustomer')?.focus({preventScroll:true}); }
    else if (action === 'print') { setMobileNav('customers'); document.getElementById('printBtn')?.scrollIntoView({behavior:'smooth',block:'center'}); }
    return;
  }
  const wsBtn = target.closest('[data-ws-theme]');
  if (wsBtn) { applyWorkspaceTheme(wsBtn.dataset.wsTheme); return; }

  const tabBtn = target.closest('[data-right-tab]');
  if (tabBtn) { setRightTab(tabBtn.dataset.rightTab); return; }

  if (target.closest('#toggleCardFormBtn')) { setCardFormExpanded(!cardFormExpanded); return; }
  if (target.closest('#toggleChecklistBtn')) { setChecklistExpanded(!checklistExpanded); return; }
if (target.closest('#clearCardSearch')) {
    const inputEl = $('cardSearch');
    const curVal = String(inputEl?.value || '').trim();
    if (curVal) {
      if (inputEl) inputEl.value = '';
      cardSearchQuery = '';
      if (typeof renderCustomerSuggestions === 'function') renderCustomerSuggestions('');
      refresh();
      inputEl?.focus();
    } else {
      cardSearchQuery = '';
      if (typeof renderCustomerSuggestions === 'function') renderCustomerSuggestions('');
      refresh();
      inputEl?.focus();
    }
    return;
  }
const pickedCustomerBtn = target.closest('[data-pick-customer-name]');
    if (pickedCustomerBtn) {
      const pickedName = String(pickedCustomerBtn.dataset.pickCustomerName || '').trim();
      const pickedPhone = String(pickedCustomerBtn.dataset.pickCustomerPhone || '').trim();
      const filterTerm = pickedName || pickedPhone;
      cardSearchQuery = filterTerm.toLowerCase();
      if ($('cardSearch')) $('cardSearch').value = filterTerm;
      if (typeof renderCustomerSuggestions === 'function') {
        renderCustomerSuggestions(filterTerm);
      }
      refresh();
      if (typeof cardFormMode !== 'undefined') cardFormMode = 'create';
      if (typeof currentCardId !== 'undefined') currentCardId = '';
      if ($('customer')) $('customer').value = '';
      if ($('phone')) $('phone').value = '';
      if (typeof updateCardFormModeUi === 'function') updateCardFormModeUi();
      return;
    }
if (target.closest('#txFilterReset')) {
    txSearchQuery = String($('txSearch')?.value || '').trim();
    txTypeFilter = String($('txFilterType')?.value || 'ALL');
    txDateFilter = String($('txFilterDate')?.value || '').trim();
    renderTransactions();
    if (!txSearchQuery && txTypeFilter === 'ALL' && !txDateFilter) {
      $('txSearch')?.focus();
    }
    return;
  }
  if (target.closest('#downloadReceiptBtn')) { downloadReceiptFile(); return; }
  if (target.closest('#sendWaReceiptBtn')) { sendReceiptViaWa(); return; }
  if (target.closest('#printReceiptBtn')) { printReceipt(false); return; }
  if (target.closest('#printThermalBtn')) { printReceipt(true); return; }
  if (target.closest('#toggleGuideBtn')) {
    const box = $('guideCollapseBox');
    const btn = $('toggleGuideBtn');
    if (box && btn) {
      const open = box.classList.toggle('hidden');
      btn.textContent = open ? 'Buka Panduan' : 'Tutup Panduan';
      btn.setAttribute('aria-expanded', String(!open));
    }
    return;
  }
  if (target.closest('#closeReceiptBtn')) { $('receiptPanel')?.classList.add('hidden'); return; }
  if (target.closest('#exportBtn')) { exportData(); return; }
  if (target.closest('#exportExcelBtn')) { exportExcelCsv(); return; }
  if (target.closest('#saveTeamWaBtn')) { saveTeamContacts(); return; }
  if (target.closest('#savePassBtn')) { handleSetOrChangePass(); return; }
  if (target.closest('#removePassBtn')) { handleRemovePass(); return; }
  if (target.closest('#lockAppNowBtn')) { handleLockAppNow(); return; }
  if (target.closest('#unlockSubmitBtn')) { handleUnlockSubmit(e); return; }
  if (target.closest('#copyRekBtn')) { copyTargetAccountNumber(); return; }
  if (target.closest('#copyDeviceIdBtn')) { copyBuyerDeviceId(); return; }
  if (target.closest('#closeActivationPromptBtn')) { activationPromptDismissed = true; $('lockOverlay')?.classList.add('hidden'); return; }
  if (target.closest('#sendPaymentProofWaBtn')) { sendPaymentProofToAdminWa(); return; }
  if (target.closest('#toggleRecoveryBtn')) { $('recoveryResetBox')?.classList.toggle('hidden'); return; }
  if (target.closest('#recoveryResetBtn')) { handleRecoveryResetPass(); return; }
 if (target.closest('#resetChecklistBtn')) { resetCompletedCycle(); return; }
  if (target.closest('#claimRewardNewCycleBtn')) { claimRewardAndStartNewCycle(); return; }
  if (target.closest('#saveBtn')) {
    if (cardFormMode !== 'edit') continueToTransactionAfterSave = true;
    save();
    return;
  }
  if (target.closest('#toggleAgentProfileBtn')) {
    const collapsed = $('agentProfileFields')?.classList.contains('profile-fields-hidden');
    if (collapsed) setAgentProfileCollapsed(false, true);
    else {
const p = saveAgentProfileFromForm(values());
      if (!p.storeName || !p.agent || !p.agentNo || !p.agentPhone || !p.address) {
        setAgentProfileCollapsed(false, false);
        showToast('Lengkapi nama toko, nama agen, no. agen, no. tlp, dan alamat terlebih dahulu.', 'error');
        return;
      }
      showToast('Profil toko & agen tersimpan dan akan dipakai untuk nasabah berikutnya.', 'success');
    }
    return;
  }
if (target.closest('#printBtn')) { triggerPrint('card'); return; }
  if (target.closest('#reportWaBtn')) {
    const menu = document.getElementById('reportActionMenu');
    const toggleBtn = target.closest('#reportWaBtn');
    if (menu) {
      const isOpen = menu.style.display === 'flex';
      menu.style.display = isOpen ? 'none' : 'flex';
      toggleBtn.setAttribute('aria-expanded', String(!isOpen));
    }
    return;
  }
  if (target.closest('#reportMenuWaBtn')) {
    const menu = document.getElementById('reportActionMenu');
    const toggleBtn = document.getElementById('reportWaBtn');
    if (menu) menu.style.display = 'none';
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'false');
    sendReportViaWa();
    return;
  }
  if (target.closest('#reportPrintBtn')) {
    const menu = document.getElementById('reportActionMenu');
    const toggleBtn = document.getElementById('reportWaBtn');
    if (menu) menu.style.display = 'none';
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'false');
    triggerPrint('report');
    return;
  }
  if (target.closest('#reportPdfDownloadBtn')) {
    const menu = document.getElementById('reportActionMenu');
    const toggleBtn = document.getElementById('reportWaBtn');
    if (menu) menu.style.display = 'none';
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'false');
    downloadReportPdfOnly();
    return;
  }
  if (target.closest('#cancelEditBtn')) {
    resetFormForNextNewCustomer(true);
    $('customer')?.focus();
    showToast('Edit dibatalkan. Form kembali ke mode input nasabah baru.', 'info');
    return;
  }
  if (target.closest('#txRateSave')) { saveRates(); return; }
  if (target.closest('#cashSave')) { addCashbookEntry(); return; }
  if (target.closest('#expenseSave')) { addOperationalExpense(); return; }
  const ledgerDelete = target.closest('[data-ledger-delete]');
  if (ledgerDelete) { const [kind,id] = ledgerDelete.dataset.ledgerDelete.split(':'); if (['cashbook','expenses'].includes(kind) && id && confirm('Hapus catatan keuangan ini?')) { del(kind,id).then(renderFinanceSummary); } return; }
  if (target.closest('#txSave')) { addTransaction(); return; }

  const txDelBtn = target.closest('[data-txdel]');
  if (txDelBtn) {
    const id = txDelBtn.dataset.txdel;
    if (id && confirm('Hapus catatan transaksi ini?')) {
      del('transactions', id).then(async () => {
        await renderTransactions();
        await renderCustomerHistory();
        await renderReport();
        showToast('Catatan transaksi dihapus.', 'info');
      });
    }
    return;
  }

  const markBtn = target.closest('[data-mark]');
  if (markBtn) { toggleMark(Number(markBtn.dataset.mark)); return; }

  const editBtn = target.closest('[data-edit]');
  if (editBtn) {
    selectActiveCustomerById(editBtn.dataset.edit, false, 'edit').then(() => {
      $('cardFormCollapseBox')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      $('customer')?.focus();
      showToast('Mode Edit aktif: ubah data nasabah lalu klik Simpan Perubahan.', 'info');
    });
    return;
  }

  const loadBtn = target.closest('[data-load]');
  if (loadBtn) { selectActiveCustomerById(loadBtn.dataset.load, true, 'edit'); return; }

  const delBtn = target.closest('[data-del]');
  if (delBtn) {
    const id = delBtn.dataset.del;
    if (id && confirm('Hapus kartu nasabah ini dari perangkat?')) {
      del('cards', id).then(async () => {
        if (currentCardId === id) resetFormForNextNewCustomer(true);
        await refresh();
        await fillCustomerOptions();
        await renderCustomerHistory();
      });
    }
  }
}

function getKnownCustomerNames() {
  const map = new Map();
  const cards = Array.isArray(memFallback?.cards) ? memFallback.cards : [];
  const txs = Array.isArray(memFallback?.transactions) ? memFallback.transactions : [];

  cards.forEach(card => {
    const name = String(card.customer || card.name || '').trim();
    if (!name) return;
    const key = name.toLowerCase();
    if (!map.has(key)) {
      map.set(key, {
        name,
        phone: String(card.phone || '').trim(),
        hasCard: true,
        cardId: card.id
      });
    }
  });

  txs.forEach(tx => {
    const rawName = String(tx.customerName || tx.name || '').trim();
    if (!rawName || rawName === '-') return;
    const key = rawName.toLowerCase();
    if (!map.has(key)) {
      map.set(key, {
        name: rawName,
        phone: String(tx.phone || tx.customerPhone || '').trim(),
        hasCard: false,
        cardId: ''
      });
    }
  });

  return Array.from(map.values());
}

function renderCustomerSuggestions(rawQuery = '') {
  const box = $('recentCustomerSuggestions');
  if (!box) return;

  const q = String(rawQuery || '').trim().toLowerCase();
  const list = getKnownCustomerNames().filter(item => {
    if (!q) return true;
    return item.name.toLowerCase().includes(q) || item.phone.toLowerCase().includes(q);
  }).slice(0, 12);

  if (!list.length) {
    box.innerHTML = `<span style="font-size:12px;color:#64748b">Belum ada nama nasabah yang cocok.</span>`;
    return;
  }

  box.innerHTML = list.map(item => {
    const label = item.phone ? `${item.name} · ${item.phone}` : item.name;
    const badge = item.hasCard ? 'Kartu' : 'Riwayat';
    return `<button type="button" class="btn secondary" data-pick-customer-name="${esc(item.name)}" data-pick-customer-phone="${esc(item.phone)}" data-pick-card-id="${esc(item.cardId)}" style="padding:5px 10px;font-size:12px;border-radius:999px">
      ${esc(label)} <small style="opacity:.75">(${badge})</small>
    </button>`;
  }).join('');
}

function bindEvents() {
  if (window.__brilinkEventsBound) return;
  window.__brilinkEventsBound = true;
  document.addEventListener('click', handleDelegatedClick, true);
  const cancelEditBtn = document.getElementById('cancelEditBtn');
  if (cancelEditBtn) {
    cancelEditBtn.addEventListener('click', (e) => {
      e.preventDefault();
      if (typeof exitCardEditModeToNewCustomer === 'function') {
        exitCardEditModeToNewCustomer(true);
      }
    });
  }
  fields.forEach(k => {
    const el = document.getElementById(k);
    if (!el) return;
const update = () => {
      if (k === 'count') checkedMarks = checkedMarks.filter(n => n <= Number(el.value || 30));
      if (k === 'agentNo') {
        const val = String(el.value || '');
        const prefix = getBankAgentPrefix();
        if (/^\d+$/.test(val.trim())) {
          el.value = `${prefix}-${val.trim()}`;
        }
      }
if (['storeName', 'agent', 'agentNo', 'agentPhone', 'address', 'count', 'theme', 'reward', 'slogan'].includes(k)) {
        const profiles = readAgentProfiles();
        if (profiles[activeBankId]) {
          profiles[activeBankId][k] = String(el.value ?? '').trim();
          profiles[activeBankId].updatedAt = Date.now();
          saveAllAgentProfiles(profiles);
        }
      }
      render();
    };
    el.addEventListener('input', update);
    el.addEventListener('change', update);
  });
  if ($('cardSearch')) {
    const showCustomerSearchSuggestions = async () => {
      const val = $('cardSearch')?.value || '';
      cardSearchQuery = val;
      renderCustomerSuggestions(val);
      await refresh();
    };
    $('cardSearch').addEventListener('focus', showCustomerSearchSuggestions);
    $('cardSearch').addEventListener('click', showCustomerSearchSuggestions);
    $('cardSearch').addEventListener('input', async e => {
      cardSearchQuery = e.target.value || '';
      renderCustomerSuggestions(cardSearchQuery);
      await refresh();
    });
  }
  if ($('txSearch')) { $('txSearch').addEventListener('input', async e => { txSearchQuery = e.target.value || ''; await renderTransactions(); }); }
  if ($('txFilterType')) { $('txFilterType').addEventListener('change', async e => { txTypeFilter = e.target.value || 'ALL'; await renderTransactions(); }); }
  if ($('txFilterDate')) { $('txFilterDate').addEventListener('change', async e => { txDateFilter = e.target.value || ''; await renderTransactions(); }); }
  if ($('compactPrintToggle')) { $('compactPrintToggle').addEventListener('change', applyCompactPrintClass); }
if ($('bankIdentity')) {
    $('bankIdentity').addEventListener('change', async e => {
      const chosen = e.target.value;
      const profiles = readAgentProfiles();
      const existing = Object.values(profiles).find(p => p.bankIdentity === chosen || p.bankDisplayName === chosen);
      if (existing) {
        await switchActiveBank(existing.id, true);
      } else {
        const baseSlug = slugifyBankKey(chosen);
        const newId = profiles[baseSlug] ? `${baseSlug}-${Date.now().toString(36).slice(-4)}` : baseSlug;
        const cur = getActiveBankProfile();
        profiles[newId] = {
          id: newId,
          category: inferBankCategory(chosen),
          bankIdentity: chosen,
          bankDisplayName: chosen,
          storeName: cur.storeName || '',
          agent: cur.agent || '',
          agentNo: '',
          address: cur.address || '',
          count: cur.count || '30',
          theme: inferBankCategory(chosen) === 'syariah' ? 'modern' : 'classic',
          reward: cur.reward || 'Kumpulkan tanda sesuai ketentuan agen',
          slogan: cur.slogan || 'Terima kasih telah menjadi nasabah kami',
          createdAt: Date.now()
        };
saveAllAgentProfiles(profiles);
        await switchActiveBank(newId, true);
      }
    });
  }
function openQuickSwitchBankModal() {
    const modal = $('quickSwitchBankModal');
    const listEl = $('quickSwitchBankList');
    if (!modal || !listEl) return;

    const profiles = readAgentProfiles();
    const savedList = Object.values(profiles);
    const savedNamesLower = new Set(
      savedList.map(p => String(p.bankDisplayName || p.bankIdentity || '').trim().toLowerCase())
    );

    const catalogItems = [];
    Object.entries(BANK_CATALOG).forEach(([cat, banks]) => {
      banks.forEach(bankName => {
        if (bankName === 'Bank lainnya' || bankName === 'Bank syariah lainnya') return;
        if (!savedNamesLower.has(bankName.toLowerCase())) {
          catalogItems.push({ cat, bankName });
        }
      });
    });

    let html = `<div style="font-size:11px;font-weight:800;color:var(--accent-text);letter-spacing:.05em">PROFIL BANK TERSIMPAN</div>`;
    html += savedList.map(p => {
      const isCurrent = p.id === activeBankId;
      const label = p.bankDisplayName || p.bankIdentity;
      const sub = [p.category === 'syariah' ? 'Syariah' : 'Konvensional', p.storeName].filter(Boolean).join(' · ');
      return `<button type="button" class="btn ${isCurrent ? '' : 'secondary'}" data-quick-bank-id="${esc(p.id)}" style="display:flex;justify-content:space-between;align-items:center;text-align:left;width:100%">
        <span><strong>${esc(label)}</strong><br><small style="opacity:.85;font-weight:500">${esc(sub)}</small></span>
        <span style="font-size:11px;font-weight:800">${isCurrent ? '✓ AKTIF' : 'PILIH →'}</span>
      </button>`;
    }).join('');

    if (catalogItems.length) {
      html += `<div style="font-size:11px;font-weight:800;color:#64748b;letter-spacing:.05em;margin-top:8px">BANK LAINNYA (KLIK UNTUK LANGSUNG BUAT &amp; AKTIFKAN)</div>`;
      html += catalogItems.map(item => `
        <button type="button" class="btn secondary" data-quick-bank-new="${esc(item.bankName)}" data-quick-bank-cat="${esc(item.cat)}" style="display:flex;justify-content:space-between;align-items:center;text-align:left;width:100%">
          <span><strong>${esc(item.bankName)}</strong><br><small style="opacity:.8;font-weight:500">${item.cat === 'syariah' ? 'Bank Syariah' : 'Bank Konvensional'}</small></span>
          <span style="font-size:11px;font-weight:700">+ AKTIFKAN</span>
        </button>
      `).join('');
    }

    listEl.innerHTML = html;
    modal.classList.remove('hidden');
  }

  $('switchBankBtn')?.addEventListener('click', openQuickSwitchBankModal);
  $('closeQuickSwitchBankBtn')?.addEventListener('click', () => $('quickSwitchBankModal')?.classList.add('hidden'));
  $('quickSwitchBankModal')?.addEventListener('click', e => {
    if (e.target === $('quickSwitchBankModal')) $('quickSwitchBankModal')?.classList.add('hidden');
  });
  $('quickSwitchBankList')?.addEventListener('click', async e => {
    const existingBtn = e.target.closest('[data-quick-bank-id]');
    if (existingBtn) {
      const targetId = existingBtn.dataset.quickBankId;
      $('quickSwitchBankModal')?.classList.add('hidden');
if (targetId && targetId !== activeBankId) {
        setActiveBankId(targetId, true);
        await switchActiveBank(targetId, true);
      }
      return;
    }
    const newBtn = e.target.closest('[data-quick-bank-new]');
    if (newBtn) {
      const bankName = newBtn.dataset.quickBankNew;
      const cat = newBtn.dataset.quickBankCat === 'syariah' ? 'syariah' : 'conventional';
      const profiles = readAgentProfiles();
      const baseSlug = slugifyBankKey(bankName);
      const newId = profiles[baseSlug] ? `${baseSlug}-${Date.now().toString(36).slice(-4)}` : baseSlug;
      const cur = getActiveBankProfile();
      profiles[newId] = {
        id: newId,
        category: cat,
        bankIdentity: bankName,
        bankDisplayName: bankName,
        storeName: cur.storeName || '',
        agent: cur.agent || '',
        agentNo: '',
        address: cur.address || '',
        count: cur.count || '30',
        theme: cat === 'syariah' ? 'modern' : 'classic',
        reward: cur.reward || 'Kumpulkan tanda sesuai ketentuan agen',
        slogan: cur.slogan || 'Terima kasih telah menjadi nasabah kami',
        createdAt: Date.now()
      };
saveAllAgentProfiles(profiles);
      setActiveBankId(newId, true);
      $('quickSwitchBankModal')?.classList.add('hidden');
      await switchActiveBank(newId, true);
      if (activeBankId !== newId) {
        setActiveBankId(newId, true);
        loadAgentProfile(profiles[newId]);
        updateActiveBankUi(true);
        await refresh();
      }
    }
  });
  if ($('openAddBankModalBtn')) $('openAddBankModalBtn').addEventListener('click', () => { populateAddBankModalPresets(); $('addBankModal')?.classList.remove('hidden'); });
  if ($('cancelAddBankBtn')) $('cancelAddBankBtn').addEventListener('click', () => $('addBankModal')?.classList.add('hidden'));
  if ($('confirmAddBankBtn')) $('confirmAddBankBtn').addEventListener('click', createNewBankProfile);
  if ($('deleteActiveBankBtn')) $('deleteActiveBankBtn').addEventListener('click', deleteActiveBankProfile);
  if ($('newBankCategory')) $('newBankCategory').addEventListener('change', populateAddBankModalPresets);
  if ($('newBankPreset')) $('newBankPreset').addEventListener('change', toggleCustomBankNameInput);
  if ($('closeBankWelcome')) $('closeBankWelcome').addEventListener('click', () => $('bankWelcomePopup')?.classList.add('hidden'));
  if ($('importInput')) { $('importInput').addEventListener('change', importData); }
  if ($('unlockForm')) { $('unlockForm').addEventListener('submit', handleUnlockSubmit); }
  document.querySelectorAll('input[name="licensePlan"]').forEach(radio => {
    radio.addEventListener('change', syncPlanCardHighlight);
  });
  if ($('ownerWaInput')) {
    $('ownerWaInput').addEventListener('input', e => { ownerWaPhone = (e.target.value || '').trim(); updateReportTargetHint(); });
  }
  if ($('staffWaInput')) {
    $('staffWaInput').addEventListener('input', e => { staffWaPhone = (e.target.value || '').trim(); updateReportTargetHint(); });
  }
  if ($('reportRecipientSelect')) {
    $('reportRecipientSelect').addEventListener('change', e => {
      reportRecipientMode = ['owner', 'staff', 'both'].includes(e.target.value) ? e.target.value : 'owner';
      updateReportTargetHint();
    });
  }
if ($('txCustomer')) {
    $('txCustomer').addEventListener('change', async e => {
      const id = e.target.value;
      if (id) { await selectActiveCustomerById(id, false, 'preview'); setAgentProfileCollapsed(true, false); }
      else { resetFormForNextNewCustomer(true); }
    });
  }
  if ($('toggleTxRates')) {
    $('toggleTxRates').addEventListener('click', () => {
      const expanded = $('toggleTxRates').getAttribute('aria-expanded') === 'true';
      $('toggleTxRates').setAttribute('aria-expanded', String(!expanded));
      $('txRateDetails')?.classList.toggle('hidden', expanded);
    });
  }
  if ($('txType')) { $('txType').addEventListener('change', () => { renderTxDynamicFields(); updateSuggestedRates(); }); }
  if ($('reportPeriod')) {
    $('reportPeriod').addEventListener('change', () => {
      const isCustom = $('reportPeriod').value === 'custom';
      $('reportCustomRangeBox')?.classList.toggle('hidden', !isCustom);
      $('reportAnchorField')?.classList.toggle('hidden', isCustom);
      renderReport();
    });
  }
  if ($('reportDate')) { $('reportDate').addEventListener('change', renderReport); }
  if ($('reportStartDate')) { $('reportStartDate').addEventListener('change', renderReport); }
  if ($('reportEndDate')) { $('reportEndDate').addEventListener('change', renderReport); }
}

async function checkRealConnection() {
  const el = $('netStatus');
  if (!el) return;
  if (navigator.onLine === false) {
    el.textContent = '● Offline';
    return;
  }
  el.textContent = '● Online';
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    await fetch('./manifest.webmanifest?_=' + Date.now(), { cache: 'no-store', signal: controller.signal });
    clearTimeout(timer);
    el.textContent = '● Online';
  } catch (e) {
    el.textContent = navigator.onLine ? '● Online' : '● Offline';
  }
}

window.addEventListener('online', checkRealConnection);
window.addEventListener('offline', checkRealConnection);
window.addEventListener('focus', updateSubscriptionNotice);
document.addEventListener('visibilitychange', () => { if (!document.hidden) updateSubscriptionNotice(); });
setInterval(() => {
  const state = getLicenseTimeState();
  if (state.license && state.expired && !isAdminUnlockedSession() && !isDesktopAdminDevice() && !trialLimitLocked) {
    persistTrialLock(true, getLicenseExpiryMessage());
  } else {
    updateSubscriptionNotice();
  }
}, 60 * 1000);
['pointerdown', 'keydown', 'touchstart'].forEach(evt => window.addEventListener(evt, resetIdleTimer, { passive: true }));

let appBooted = false;
async function bootApp() {
  if (appBooted) return;
  appBooted = true;
  bindEvents();
try {
    const profiles = readAgentProfiles();
    const savedActiveBank = localStorage.getItem(ACTIVE_BANK_STORAGE_KEY);
    if (savedActiveBank && profiles[savedActiveBank]) {
      setActiveBankId(savedActiveBank, false);
    } else {
      let legacyProfile = null;
      try { legacyProfile = JSON.parse(localStorage.getItem(LEGACY_AGENT_PROFILE_KEY) || 'null'); } catch (e) {}
      if (legacyProfile && legacyProfile.bankIdentity) {
        const matched = Object.values(profiles).find(
          p => String(p.bankIdentity).toLowerCase() === String(legacyProfile.bankIdentity).toLowerCase() ||
               String(p.bankDisplayName).toLowerCase() === String(legacyProfile.bankIdentity).toLowerCase()
        );
        if (matched) {
          setActiveBankId(matched.id, false);
        } else {
          setActiveBankId(inferBankCategory(legacyProfile.bankIdentity) === 'syariah' ? 'bank-bsi' : 'bank-bri', false);
        }
      } else {
        setActiveBankId(Object.keys(profiles)[0] || 'bank-bri', false);
      }
    }
  } catch (e) {
    setActiveBankId('bank-bri', false);
  }
  loadTeamContacts();
  await verifyStoredBoundLicense();
  loadTrialLockState();
  loadPassConfig();
  updateLockUi();
  resetIdleTimer();
  let savedWs = 'sky';
  try { savedWs = localStorage.getItem('brilink-ws-theme') || 'sky'; } catch (e) {}
  applyWorkspaceTheme(savedWs);
  if ($('bankIdentity') && !$('bankIdentity').value) $('bankIdentity').value = 'BRI';
  syncAgentNumberPrefix(false);
  setCardFormExpanded(true);
  setChecklistExpanded(false);
if ($('txDate') && !$('txDate').value) $('txDate').value = localToday();
  try {
    await openDB();
    await migrateLegacyBankScopes();
    await purgeAllDemoData();
    setRightTab('all');
    await initFinance();
    const remainingCards = (await all('cards')).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    const cardById = new Map(remainingCards.map(card => [card.id, card]));
    const historicalTxs = await all('transactions');
    for (const tx of historicalTxs) {
      if (tx && !tx.agentIdentity) {
        const linkedCard = cardById.get(tx.customerId);
        if (linkedCard) {
          const identity = {};
          ['bankIdentity','storeName','agent','agentNo','address'].forEach(k => { identity[k] = String(linkedCard[k] || ''); });
          tx.agentIdentity = identity;
          await put('transactions', tx);
        }
      }
    }
const savedProfiles = readAgentProfiles();
    if (savedProfiles.conventional || savedProfiles.syariah) {
      loadAgentProfile(savedProfiles[activeBankId] || (activeBankId === 'syariah' ? {bankIdentity:'BSI'} : {bankIdentity:'BRI / BRILink'}));
      try { localStorage.setItem(MULTI_BANK_PROFILES_KEY, JSON.stringify(savedProfiles)); } catch (e) {}
} else if (remainingCards.length > 0) {
      const latest = remainingCards[0], legacyProfile = {};
      ['bankIdentity','storeName','agent','agentNo','agentPhone','address','count','theme','reward','slogan'].forEach(k => { if (latest[k] !== undefined) legacyProfile[k] = latest[k]; });
      loadAgentProfile(legacyProfile);
      if (legacyProfile.storeName && legacyProfile.agent) saveAgentProfileFromForm(legacyProfile);
    }
    resetFormForNextNewCustomer(true);
    if (remainingCards.length > 0) {
      await fillCustomerOptions(remainingCards[0].id);
    }
    await refresh();
    updateActiveBankUi(true);
  } catch (err) {
    console.error('Boot error:', err);
    showToast('Terjadi kendala saat memuat data: ' + (err?.message || err), 'error', 5000);
  }
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./service-worker.js').then(reg => reg.update().catch(() => {})).catch(() => {});
  }
}
(() => {
  const getAgentPhone = () => {
    const activeBank = typeof getActiveBankProfile === 'function' ? getActiveBankProfile() : null;
    const formVals = typeof values === 'function' ? values() : {};
    return String(
      activeBank?.agentPhone ??
      activeBank?.phone ??
      formVals?.agentPhone ??
      document.getElementById('agentPhone')?.value ??
      ''
    ).trim();
  };

  const syncReportKopPhone = () => {
    const phoneEl = document.getElementById('reportPrintPhone');
    if (!phoneEl) return;

    const phone = getAgentPhone();
    phoneEl.textContent = phone ? `No. Telp: ${phone}` : '';
    phoneEl.style.display = phone ? '' : 'none';
  };

  document.addEventListener('DOMContentLoaded', syncReportKopPhone);
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-right-tab="report"], #printReportBtn, #downloadReportBtn, #exportReportPdfBtn, .report-actions button')) {
      setTimeout(syncReportKopPhone, 50);
    }
  });
  window.addEventListener('beforeprint', syncReportKopPhone);
})();

(() => {
  const hideReportPrint = () => {
    document.querySelectorAll('button, a, [role="menuitem"]').forEach((el) => {
      if (el.closest('.modal, #receiptModal, .card-preview') ) return;
      if (el.textContent.trim() === 'Print') {
        el.remove();
      }
    });
  };
  document.addEventListener('DOMContentLoaded', hideReportPrint);
  document.addEventListener('click', () => setTimeout(hideReportPrint, 30));
})();
(() => {
  const cleanWaPhoneBold = (urlStr) => {
    try {
      const u = new URL(urlStr);
      const textParam = u.searchParams.has('text') ? 'text' : (u.searchParams.has('body') ? 'body' : null);
      if (!textParam) return urlStr;
      const cleaned = u.searchParams.get(textParam).replace(
        /(\*+\s*(?:No\.?\s*(?:Tlp|Telp|HP)[^*\n]*?)\s*\*+)/gi,
        (m) => m.replace(/\*+/g, '')
      );
      u.searchParams.set(textParam, cleaned);
      return u.toString();
    } catch {
      return urlStr;
    }
  };

  const origOpen = window.open.bind(window);
  window.open = function(url, target, features) {
    if (typeof url === 'string' && /wa\.me|whatsapp\.com/i.test(url)) {
      url = cleanWaPhoneBold(url);
    }
    return origOpen(url, target, features);
  };
})();

(() => {
  const STORAGE_KEY = 'brilink_wa_recipients_v1';

  const normalizeWaPhone = (raw) => {
    const digits = String(raw || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.startsWith('0')) return '62' + digits.slice(1);
    if (digits.startsWith('62')) return digits;
    return '62' + digits;
  };

  const loadWaRecipients = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return {
        owner: saved.owner || '',
        staff: saved.staff || '',
        target: saved.target || 'owner'
      };
    } catch {
      return { owner: '', staff: '', target: 'owner' };
    }
  };

  const saveWaRecipients = (data) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  };

  const enhanceWaRecipientUi = () => {
    const allInputs = Array.from(document.querySelectorAll('input'));
    const ownerInput = allInputs.find((i) =>
      /pemilik/i.test((i.placeholder || '') + ' ' + (i.id || '') + ' ' + (i.name || ''))
    );
    const staffInput = allInputs.find((i) =>
      i !== ownerInput && /karyawan|kerja/i.test((i.placeholder || '') + ' ' + (i.id || '') + ' ' + (i.name || ''))
    );

    if (!ownerInput || !staffInput) return;

    const card = ownerInput.closest('.card, section, div') || document.body;
    const targetSelect = card.querySelector('select');
    const saveBtn = Array.from(card.querySelectorAll('button')).find((b) => /simpan\s*no/i.test(b.textContent || ''));

    if (targetSelect && !Array.from(targetSelect.options).some((o) => o.value === 'both')) {
      const optBoth = document.createElement('option');
      optBoth.value = 'both';
      optBoth.textContent = 'Pemilik & Karyawan';
      targetSelect.appendChild(optBoth);
    }

    const state = loadWaRecipients();
    if (!ownerInput.value && state.owner) ownerInput.value = state.owner;
    if (!staffInput.value && state.staff) staffInput.value = state.staff;
    if (targetSelect && state.target) targetSelect.value = state.target;

    let editBtn = document.getElementById('btnEditWaRecipients');
    if (!editBtn && saveBtn && saveBtn.parentElement) {
      editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.id = 'btnEditWaRecipients';
      editBtn.textContent = 'Edit No. HP';
      editBtn.className = saveBtn.className || '';
      editBtn.style.marginLeft = '8px';
      saveBtn.insertAdjacentElement('afterend', editBtn);
    }

    const setLockedMode = (locked) => {
      ownerInput.readOnly = locked;
      staffInput.readOnly = locked;
      if (editBtn) editBtn.style.display = locked ? 'inline-block' : 'none';
    };

    if (state.owner || state.staff) {
      setLockedMode(true);
    }

    if (editBtn && !editBtn.dataset.bound) {
      editBtn.dataset.bound = '1';
      editBtn.addEventListener('click', () => {
        setLockedMode(false);
        ownerInput.focus();
      });
    }

    const persistCurrentValues = () => {
      const next = {
        owner: ownerInput.value.trim(),
        staff: staffInput.value.trim(),
        target: targetSelect ? targetSelect.value : 'owner'
      };
      saveWaRecipients(next);
      if (next.owner || next.staff) setLockedMode(true);
    };

    if (saveBtn && !saveBtn.dataset.bound) {
      saveBtn.dataset.bound = '1';
      saveBtn.addEventListener('click', persistCurrentValues);
    }
    if (targetSelect && !targetSelect.dataset.bound) {
      targetSelect.dataset.bound = '1';
      targetSelect.addEventListener('change', persistCurrentValues);
    }
  };

  let pendingQueue = [];
  const openWaForNumber = (waUrl, phone) => {
    const cleanPhone = normalizeWaPhone(phone);
    if (!cleanPhone) return waUrl;
    try {
      const u = new URL(waUrl);
      if (/wa\.me/i.test(u.hostname)) {
        u.pathname = '/' + cleanPhone;
        return u.toString();
      }
      if (/whatsapp\.com/i.test(u.hostname)) {
        u.searchParams.set('phone', cleanPhone);
        return u.toString();
      }
    } catch {}
    return `https://wa.me/${cleanPhone}`;
  };

  if (!window.__waRecipientOpenPatched) {
    window.__waRecipientOpenPatched = true;
    const origOpen = window.open.bind(window);
    window.open = function(url, target, features) {
      if (typeof url === 'string' && /wa\.me|whatsapp\.com/i.test(url)) {
        const cur = loadWaRecipients();
        const allInputs = Array.from(document.querySelectorAll('input'));
        const ownerInput = allInputs.find((i) =>
          /pemilik/i.test((i.placeholder || '') + ' ' + (i.id || '') + ' ' + (i.name || ''))
        );
        const staffInput = allInputs.find((i) =>
          i !== ownerInput && /karyawan|kerja/i.test((i.placeholder || '') + ' ' + (i.id || '') + ' ' + (i.name || ''))
        );
        const targetSelect = ownerInput ? (ownerInput.closest('.card, section, div') || document).querySelector('select') : null;

        const ownerVal = ((ownerInput && ownerInput.value) || cur.owner || '').trim();
        const staffVal = ((staffInput && staffInput.value) || cur.staff || '').trim();
        const mode = (targetSelect && targetSelect.value) || cur.target;

        const targets = [];
        if (mode === 'both') {
          if (ownerVal) targets.push({ phone: ownerVal });
          if (staffVal && staffVal !== ownerVal) targets.push({ phone: staffVal });
        } else if (mode === 'staff') {
          if (staffVal) targets.push({ phone: staffVal });
        } else {
          if (ownerVal) targets.push({ phone: ownerVal });
        }

        if (targets.length > 0) {
          const firstUrl = openWaForNumber(url, targets[0].phone);
          pendingQueue = targets.slice(1).map((t) => openWaForNumber(url, t.phone));
          if (pendingQueue.length > 0) {
            setTimeout(() => {
              const nextUrl = pendingQueue.shift();
              if (nextUrl) origOpen(nextUrl, target, features);
            }, 900);
          }
          return origOpen(firstUrl, target, features);
        }
      }
      return origOpen(url, target, features);
    };
  }

  document.addEventListener('DOMContentLoaded', enhanceWaRecipientUi);
  document.addEventListener('click', () => setTimeout(enhanceWaRecipientUi, 150));
  setTimeout(enhanceWaRecipientUi, 300);
})();

(() => {
  const STORE_BY_BANK_KEY = 'brilink_store_profile_per_bank_v2';
  let currentBankKey = '';

  const readMap = () => {
    try {
      return JSON.parse(localStorage.getItem(STORE_BY_BANK_KEY) || '{}');
    } catch {
      return {};
    }
  };

  const writeMap = (obj) => {
    localStorage.setItem(STORE_BY_BANK_KEY, JSON.stringify(obj));
  };

  const getBankSnapshotKey = () => {
    const agentNoEl = document.getElementById('agentNo');
    const agentNoVal = agentNoEl ? agentNoEl.value.trim() : '';
    const activeBadge = Array.from(document.querySelectorAll('button, div, span, p'))
      .map((el) => (el.textContent || '').trim())
      .find((t) => /^(BRI|BNI|MANDIRI|BCA|BSI|BTN|CIMB)/i.test(t) && t.length < 45);
    return `${activeBadge || ''}__${agentNoVal}`.trim();
  };

  const getFields = () => ({
    storeName: document.getElementById('storeName'),
    agent: document.getElementById('agent'),
    agentPhone: document.getElementById('agentPhone'),
    address: document.getElementById('address')
  });

  const applyStoreData = (data) => {
    const f = getFields();
    const entries = [
      [f.storeName, data.storeName || ''],
      [f.agent, data.agent || ''],
      [f.agentPhone, data.agentPhone || ''],
      [f.address, data.address || '']
    ];
    for (const [el, val] of entries) {
      if (!el) continue;
      el.value = val;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };

  const clearUnderlyingStoreKeys = () => {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (/store_identity|agent_identity|store_location|profil_toko|store_profile/i.test(k) && k !== STORE_BY_BANK_KEY) {
        localStorage.removeItem(k);
      }
    }
  };

  const onBankSwitch = (explicitLabel = '') => {
    const f = getFields();
    const map = readMap();

    if (currentBankKey) {
      map[currentBankKey] = {
        storeName: f.storeName ? f.storeName.value : '',
        agent: f.agent ? f.agent.value : '',
        agentPhone: f.agentPhone ? f.agentPhone.value : '',
        address: f.address ? f.address.value : ''
      };
      writeMap(map);
    }

    const detected = getBankSnapshotKey();
    const nextKey = explicitLabel ? `${explicitLabel}__${detected.split('__')[1] || ''}` : detected;
    currentBankKey = nextKey;

    clearUnderlyingStoreKeys();

    const savedForNext = (nextKey && map[nextKey]) || {
      storeName: '',
      agent: '',
      agentPhone: '',
      address: ''
    };

    applyStoreData(savedForNext);
  };

  setTimeout(() => {
    currentBankKey = getBankSnapshotKey();
  }, 500);

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const txt = (btn.textContent || '').trim();

    if (/PILIH\s*→|\+\s*AKTIFKAN|Simpan\s*&\s*Aktifkan\s*Bank/i.test(txt)) {
      const label =
        btn.parentElement?.innerText?.split('\n')[0]?.trim() ||
        btn.closest('div')?.innerText?.split('\n')[0]?.trim() ||
        '';
      setTimeout(() => onBankSwitch(label), 80);
      setTimeout(() => onBankSwitch(label), 300);
      setTimeout(() => onBankSwitch(label), 600);
    }
  });
})();

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootApp, { once: true });
} else {
  bootApp();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootApp, { once: true });
} else {
  bootApp();
}

/* === PATCH OTOMATIS: HARGA PAKET & BATAS 20 NASABAH (SOFT LOCK) === */
(() => {
  const TARGET_TRIAL_CUSTOMERS = 20;

  try {
    if (typeof LICENSE_PLANS === 'object' && LICENSE_PLANS) {
      LICENSE_PLANS.monthly = {
        ...(LICENSE_PLANS.monthly || {}),
        label: 'Paket Bulanan',
        days: 30,
        prefix: 'BRK30',
        price: 15000,
        priceText: 'Rp15.000'
      };
      LICENSE_PLANS.yearly = {
        ...(LICENSE_PLANS.yearly || {}),
        label: 'Paket Tahunan',
        days: 365,
        prefix: 'BRK365',
        price: 99000,
        priceText: 'Rp99.000'
      };
      LICENSE_PLANS.lifetime = {
        ...(LICENSE_PLANS.lifetime || {}),
        label: 'Paket Jual Putus',
        days: 36500,
        prefix: 'BRKLIFE',
        price: 149000,
        priceText: 'Rp149.000'
      };
    }
  } catch (e) {}

  const syncSellerDropdown = () => {
    const sel = document.getElementById('sellerPlanSelect');
    if (!sel) return;
    sel.innerHTML = `
      <option value="monthly">Paket Bulanan (Rp15.000 · 30 hari)</option>
      <option value="yearly">Paket Tahunan (Rp99.000 · 365 hari)</option>
      <option value="lifetime">Paket Jual Putus (Rp149.000 · Permanen)</option>
    `;
  };

  const hasValidAccess = () => {
    try {
      if (typeof isAdminUnlockedSession === 'function' && isAdminUnlockedSession()) return true;
      if (typeof isDesktopAdminDevice === 'function' && isDesktopAdminDevice()) return true;
      if (typeof getValidBoundLicense === 'function') {
        const lic = getValidBoundLicense();
        if (lic && !lic.expired) return true;
      }
    } catch (e) {}
    return false;
  };

  const getCustomerTotal = async () => {
    try {
      if (typeof getAllCards === 'function') {
        const rows = await getAllCards();
        if (Array.isArray(rows)) return rows.length;
      }
    } catch (e) {}
    return document.querySelectorAll('.card-item, [data-card-id]').length || 0;
  };

  document.addEventListener('DOMContentLoaded', syncSellerDropdown);
  setTimeout(syncSellerDropdown, 250);

  document.addEventListener('click', async (ev) => {
    const btn = ev.target.closest('#saveBtn');
    if (!btn) return;
    const isEditing = (typeof cardFormMode !== 'undefined' && cardFormMode === 'edit') && Boolean(typeof currentCardId !== 'undefined' && currentCardId);
    if (isEditing || hasValidAccess()) return;

    const total = await getCustomerTotal();
    if (total >= TARGET_TRIAL_CUSTOMERS) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      const devId = typeof getOrCreateDeviceId === 'function' ? getOrCreateDeviceId() : '-';
      const wa = typeof ACTIVATION_WA !== 'undefined' ? ACTIVATION_WA : '085697834766';
      if (typeof showToast === 'function') {
        showToast(`Batas uji coba ${TARGET_TRIAL_CUSTOMERS} nasabah sudah tercapai. Data tetap bisa dilihat, namun tambah nasabah baru butuh aktivasi (ID HP: ${devId}, WA: ${wa}).`, 'warn', 6000);
      }
      const subBox = document.getElementById('subscriptionBox');
      if (subBox) {
        subBox.classList.remove('hidden');
        subBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }, true);
})();

/* === FIX getLicenseTimeState + HARGA PAKET + BATAS 20 NASABAH === */
(() => {
  if (typeof window.getLicenseTimeState !== 'function') {
    window.getLicenseTimeState = function getLicenseTimeState() {
      try {
        if (typeof getValidBoundLicense === 'function') {
          const bound = getValidBoundLicense();
          if (bound) {
            const isExpired = Boolean(bound.expired);
            const remainingDays = Number(bound.remainingDays ?? (isExpired ? 0 : 30));
            return {
              active: !isExpired,
              expired: isExpired,
              remainingDays,
              plan: bound.plan || 'monthly',
              code: bound.code || ''
            };
          }
        }
      } catch (e) {}
      return {
        active: false,
        expired: false,
        remainingDays: 0,
        plan: '',
        code: ''
      };
    };
  }

  const TARGET_TRIAL_CUSTOMERS = 20;

  try {
    if (typeof LICENSE_PLANS === 'object' && LICENSE_PLANS) {
      LICENSE_PLANS.monthly = {
        ...(LICENSE_PLANS.monthly || {}),
        label: 'Paket Bulanan',
        days: 30,
        prefix: 'BRK30',
        price: 15000,
        priceText: 'Rp15.000'
      };
      LICENSE_PLANS.yearly = {
        ...(LICENSE_PLANS.yearly || {}),
        label: 'Paket Tahunan',
        days: 365,
        prefix: 'BRK365',
        price: 99000,
        priceText: 'Rp99.000'
      };
      LICENSE_PLANS.lifetime = {
        ...(LICENSE_PLANS.lifetime || {}),
        label: 'Paket Jual Putus',
        days: 36500,
        prefix: 'BRKLIFE',
        price: 149000,
        priceText: 'Rp149.000'
      };
    }
  } catch (e) {}

  const syncSellerDropdown = () => {
    const sel = document.getElementById('sellerPlanSelect');
    if (!sel) return;
    sel.innerHTML = `
      <option value="monthly">Paket Bulanan (Rp15.000 · 30 hari)</option>
      <option value="yearly">Paket Tahunan (Rp99.000 · 365 hari)</option>
      <option value="lifetime">Paket Jual Putus (Rp149.000 · Permanen)</option>
    `;
  };

  const hasValidAccess = () => {
    try {
      if (typeof isAdminUnlockedSession === 'function' && isAdminUnlockedSession()) return true;
      if (typeof isDesktopAdminDevice === 'function' && isDesktopAdminDevice()) return true;
      if (typeof getValidBoundLicense === 'function') {
        const lic = getValidBoundLicense();
        if (lic && !lic.expired) return true;
      }
    } catch (e) {}
    return false;
  };

  const getCustomerTotal = async () => {
    try {
      if (typeof getAllCards === 'function') {
        const rows = await getAllCards();
        if (Array.isArray(rows)) return rows.length;
      }
    } catch (e) {}
    return document.querySelectorAll('.card-item, [data-card-id]').length || 0;
  };

  document.addEventListener('DOMContentLoaded', () => {
    syncSellerDropdown();
    try { if (typeof updateLockUI === 'function') updateLockUI(); } catch (e) {}
    try { if (typeof updateSubscriptionNotice === 'function') updateSubscriptionNotice(); } catch (e) {}
  });
  setTimeout(syncSellerDropdown, 250);

  document.addEventListener('click', async (ev) => {
    const btn = ev.target.closest('#saveBtn');
    if (!btn) return;
    const isEditing = (typeof cardFormMode !== 'undefined' && cardFormMode === 'edit') && Boolean(typeof currentCardId !== 'undefined' && currentCardId);
    if (isEditing || hasValidAccess()) return;

    const total = await getCustomerTotal();
    if (total >= TARGET_TRIAL_CUSTOMERS) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      const devId = typeof getOrCreateDeviceId === 'function' ? getOrCreateDeviceId() : '-';
      const wa = typeof ACTIVATION_WA !== 'undefined' ? ACTIVATION_WA : '085697834766';
      if (typeof showToast === 'function') {
        showToast(`Batas uji coba ${TARGET_TRIAL_CUSTOMERS} nasabah sudah tercapai. Data tetap bisa dilihat, namun tambah nasabah baru butuh aktivasi (ID HP: ${devId}, WA: ${wa}).`, 'warn', 6000);
      }
      const subBox = document.getElementById('subscriptionBox');
      if (subBox) {
        subBox.classList.remove('hidden');
        subBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }, true);
})();

/* === FIX getLicenseTimeState + HARGA PAKET + BATAS 20 NASABAH === */
(() => {
  if (typeof window.getLicenseTimeState !== 'function') {
    window.getLicenseTimeState = function getLicenseTimeState() {
      try {
        if (typeof getValidBoundLicense === 'function') {
          const bound = getValidBoundLicense();
          if (bound) {
            const isExpired = Boolean(bound.expired);
            const remainingDays = Number(bound.remainingDays ?? (isExpired ? 0 : 30));
            return {
              active: !isExpired,
              expired: isExpired,
              remainingDays,
              plan: bound.plan || 'monthly',
              code: bound.code || ''
            };
          }
        }
      } catch (e) {}
      return {
        active: false,
        expired: false,
        remainingDays: 0,
        plan: '',
        code: ''
      };
    };
  }

  const TARGET_TRIAL_CUSTOMERS = 20;

  try {
    if (typeof LICENSE_PLANS === 'object' && LICENSE_PLANS) {
      LICENSE_PLANS.monthly = {
        ...(LICENSE_PLANS.monthly || {}),
        label: 'Paket Bulanan',
        days: 30,
        prefix: 'BRK30',
        price: 15000,
        priceText: 'Rp15.000'
      };
      LICENSE_PLANS.yearly = {
        ...(LICENSE_PLANS.yearly || {}),
        label: 'Paket Tahunan',
        days: 365,
        prefix: 'BRK365',
        price: 99000,
        priceText: 'Rp99.000'
      };
      LICENSE_PLANS.lifetime = {
        ...(LICENSE_PLANS.lifetime || {}),
        label: 'Paket Jual Putus',
        days: 36500,
        prefix: 'BRKLIFE',
        price: 149000,
        priceText: 'Rp149.000'
      };
    }
  } catch (e) {}

  const syncSellerDropdown = () => {
    const sel = document.getElementById('sellerPlanSelect');
    if (!sel) return;
    sel.innerHTML = `
      <option value="monthly">Paket Bulanan (Rp15.000 · 30 hari)</option>
      <option value="yearly">Paket Tahunan (Rp99.000 · 365 hari)</option>
      <option value="lifetime">Paket Jual Putus (Rp149.000 · Permanen)</option>
    `;
  };

  const getDbCardCount = () => new Promise((resolve) => {
    try {
      const req = indexedDB.open('brilink-smart-agent-v044');
      req.onsuccess = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('cards')) {
          db.close();
          resolve(0);
          return;
        }
        const tx = db.transaction('cards', 'readonly');
        const r = tx.objectStore('cards').count();
        r.onsuccess = () => {
          const n = Number(r.result || 0);
          db.close();
          resolve(n);
        };
        r.onerror = () => {
          db.close();
          resolve(0);
        };
      };
      req.onerror = () => resolve(0);
    } catch (e) {
      resolve(0);
    }
  });

  const hasActivePaidLicense = () => {
    try {
      if (typeof isAdminUnlockedSession === 'function' && isAdminUnlockedSession()) return true;
      if (typeof getValidBoundLicense === 'function') {
        const lic = getValidBoundLicense();
        if (lic && !lic.expired) return true;
      }
    } catch (e) {}
    return false;
  };

  document.addEventListener('DOMContentLoaded', () => {
    syncSellerDropdown();
    try { if (typeof updateLockUI === 'function') updateLockUI(); } catch (e) {}
    try { if (typeof updateSubscriptionNotice === 'function') updateSubscriptionNotice(); } catch (e) {}
  });
  setTimeout(syncSellerDropdown, 250);

  window.addEventListener('click', async (ev) => {
    const btn = ev.target && ev.target.closest ? ev.target.closest('#saveBtn') : null;
    if (!btn) return;

    const isEditing =
      (typeof cardFormMode !== 'undefined' && cardFormMode === 'edit') &&
      Boolean(typeof currentCardId !== 'undefined' && currentCardId);

    if (isEditing || hasActivePaidLicense()) return;

    const total = await getDbCardCount();
    if (total >= TARGET_TRIAL_CUSTOMERS) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      ev.stopPropagation();

      const devId = typeof getOrCreateDeviceId === 'function' ? getOrCreateDeviceId() : '-';
      const wa = typeof ACTIVATION_WA !== 'undefined' ? ACTIVATION_WA : '085697834766';
      const msg = `Batas uji coba ${TARGET_TRIAL_CUSTOMERS} nasabah sudah tercapai. Data lama tetap bisa dilihat/diedit, namun tambah nasabah baru butuh aktivasi (ID HP: ${devId}, WA: ${wa}).`;

      if (typeof showToast === 'function') {
        showToast(msg, 'warn', 6000);
      } else {
        alert(msg);
      }

      const subBox = document.getElementById('subscriptionBox');
      if (subBox) {
        subBox.classList.remove('hidden');
        subBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }, true);
})();

let cachedCardCount = 0;

  const refreshCachedCardCount = () => {
    try {
      const req = indexedDB.open('brilink-smart-agent-v044');
      req.onsuccess = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('cards')) {
          db.close();
          return;
        }
        const tx = db.transaction('cards', 'readonly');
        const r = tx.objectStore('cards').count();
        r.onsuccess = () => {
          cachedCardCount = Number(r.result || 0);
          db.close();
        };
        r.onerror = () => db.close();
      };
    } catch (e) {}
  };

  refreshCachedCardCount();
  setInterval(refreshCachedCardCount, 2000);

  const hasActivePaidLicense = () => {
    try {
      if (typeof isAdminUnlockedSession === 'function' && isAdminUnlockedSession()) return true;
      if (typeof getValidBoundLicense === 'function') {
        const lic = getValidBoundLicense();
        if (lic && !lic.expired) return true;
      }
    } catch (e) {}
    return false;
  };

  let lastTrialNoticeAt = 0;

  const blockIfTrialExceeded = (ev) => {
    const btn = ev.target && ev.target.closest ? ev.target.closest('#saveBtn') : null;
    if (!btn) return;

    const isEditing =
      (typeof cardFormMode !== 'undefined' && cardFormMode === 'edit') &&
      Boolean(typeof currentCardId !== 'undefined' && currentCardId);

    if (isEditing || hasActivePaidLicense()) return;

    const trialLimit = typeof TARGET_TRIAL_CUSTOMERS === 'number' ? TARGET_TRIAL_CUSTOMERS : 20;
    if (cachedCardCount >= trialLimit) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      ev.stopPropagation();

      const now = Date.now();
      if (now - lastTrialNoticeAt < 600) return;
      lastTrialNoticeAt = now;

      const devId = typeof getOrCreateDeviceId === 'function' ? getOrCreateDeviceId() : '-';
      const wa = typeof ACTIVATION_WA !== 'undefined' ? ACTIVATION_WA : '085697834766';
      const msg = `Batas uji coba ${trialLimit} nasabah sudah tercapai. Data lama tetap bisa dilihat/diedit, namun tambah nasabah baru butuh aktivasi (ID HP: ${devId}, WA: ${wa}).`;

      if (typeof showToast === 'function') {
        showToast(msg, 'warn', 6000);
      } else {
        alert(msg);
      }

      const subBox = document.getElementById('subscriptionBox');
      if (subBox) {
        subBox.classList.remove('hidden');
        subBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  };

  window.removeEventListener('pointerdown', blockIfTrialExceeded, true);
  window.removeEventListener('mousedown', blockIfTrialExceeded, true);
  window.removeEventListener('click', blockIfTrialExceeded, true);

  window.addEventListener('pointerdown', blockIfTrialExceeded, true);
  window.addEventListener('mousedown', blockIfTrialExceeded, true);
  window.addEventListener('click', blockIfTrialExceeded, true);

  (() => {
  if (window.__brilikTrialPopupHooked) return;
  window.__brilikTrialPopupHooked = true;

  let lastPopupAt = 0;

  const getPackages = () => {
    const p = (typeof LICENSE_PLANS === 'object' && LICENSE_PLANS) ? LICENSE_PLANS : {};
    return [
      {
        key: 'monthly',
        label: (p.monthly && p.monthly.label) || 'Paket Bulanan',
        priceText: (p.monthly && p.monthly.priceText) || 'Rp15.000',
        meta: '30 hari'
      },
      {
        key: 'yearly',
        label: (p.yearly && p.yearly.label) || 'Paket Tahunan',
        priceText: (p.yearly && p.yearly.priceText) || 'Rp99.000',
        meta: '365 hari'
      },
      {
        key: 'lifetime',
        label: (p.lifetime && p.lifetime.label) || 'Paket Jual Putus',
        priceText: (p.lifetime && p.lifetime.priceText) || 'Rp149.000',
        meta: 'Permanen'
      }
    ];
  };

  const applyCodeActivation = (rawCode, devId) => {
    const code = String(rawCode || '').trim();
    if (!code) {
      return { ok: false, message: 'Silakan masukkan kode aktivasi terlebih dahulu.' };
    }

    const candidateFns = [
      'activateLicense',
      'activateLicenseKey',
      'handleActivateLicense',
      'submitActivationCode',
      'verifyActivationCode',
      'applyLicenseCode'
    ];

    for (const fnName of candidateFns) {
      if (typeof window[fnName] === 'function') {
        try {
          const res = window[fnName](code, devId);
          if (res !== false) {
            return { ok: true, message: 'Kode aktivasi berhasil diproses.' };
          }
        } catch (err) {
          console.error(err);
        }
      }
    }

    const existingInput = document.querySelector(
      '#activationCodeInput, #licenseKeyInput, #kodeAktivasiInput, input[name*="activation" i], input[placeholder*="kode" i]'
    );
    const existingBtn = document.querySelector(
      '#activateBtn, #btnActivate, #verifyLicenseBtn, button[id*="activat" i], button[id*="lisensi" i]'
    );

    if (existingInput && existingBtn) {
      existingInput.value = code;
      existingInput.dispatchEvent(new Event('input', { bubbles: true }));
      existingInput.dispatchEvent(new Event('change', { bubbles: true }));
      existingBtn.click();
      return { ok: true, message: 'Kode aktivasi dikirim ke form lisensi.' };
    }

    try {
      localStorage.setItem('brilik_manual_activation', JSON.stringify({
        code,
        deviceId: devId,
        activatedAt: new Date().toISOString()
      }));
    } catch (_) {}

    return { ok: true, message: 'Kode aktivasi tersimpan. Silakan muat ulang bila perlu.' };
  };

  const showTrialPopup = (rawMessage = '') => {
    const now = Date.now();
    if (now - lastPopupAt < 700) return;
    lastPopupAt = now;

    const old = document.getElementById('brilikEasyPopup');
    if (old) old.remove();

    const devId = typeof getOrCreateDeviceId === 'function' ? getOrCreateDeviceId() : '-';
    const waRaw = typeof ACTIVATION_WA !== 'undefined' ? ACTIVATION_WA : '085697834766';
    const waDigits = String(waRaw).replace(/\D/g, '');
    const waIntl = waDigits.startsWith('0') ? '62' + waDigits.slice(1) : waDigits;
    const pkgs = getPackages();

    const pkgOptionsHtml = pkgs.map((item, idx) => `
      <label style="display:flex;justify-content:space-between;align-items:center;gap:8px;border:1px solid #cbd5e1;border-radius:10px;padding:9px 11px;cursor:pointer;font-size:13px;">
        <span style="display:flex;align-items:center;gap:8px;">
          <input type="radio" name="brilikPkgPlan" value="${item.label} (${item.priceText})" ${idx === 0 ? 'checked' : ''}>
          <span><strong>${item.label}</strong> <small style="color:#64748b;">· ${item.meta}</small></span>
        </span>
        <strong style="color:#0f172a;">${item.priceText}</strong>
      </label>
    `).join('');

    const wrap = document.createElement('div');
    wrap.id = 'brilikEasyPopup';
    wrap.style.cssText =
      'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.6);display:flex;align-items:center;justify-content:center;padding:16px;overflow-y:auto;font-family:system-ui,-apple-system,sans-serif;';

    wrap.innerHTML = `
      <div style="width:100%;max-width:430px;max-height:92vh;overflow-y:auto;background:#fff;color:#0f172a;border-radius:14px;padding:18px;box-shadow:0 18px 40px rgba(0,0,0,.28);">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
          <strong style="font-size:16px;">Aktivasi Langganan BRILink Smart Agent</strong>
          <button type="button" id="brilikPopupClose" style="border:none;background:#e2e8f0;color:#0f172a;border-radius:8px;padding:6px 10px;cursor:pointer;font-weight:600;">Tutup</button>
        </div>
        <p style="margin:0 0 12px;font-size:13px;line-height:1.45;color:#475569;">
          ${rawMessage || 'Batas uji coba 20 nasabah sudah tercapai. Data lama tetap bisa dilihat/diedit. Pilih perangkat dan paket lalu kirim ID ke admin:'}
        </p>

        <div style="margin-bottom:12px;">
          <div style="font-size:12px;font-weight:700;margin-bottom:6px;">1. Pilih Perangkat (HP / PC)</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <label style="display:flex;align-items:center;gap:6px;border:1px solid #cbd5e1;border-radius:10px;padding:9px;cursor:pointer;font-size:13px;font-weight:600;">
              <input type="radio" name="brilikPkgType" value="HP" checked>
              <span>Langganan HP</span>
            </label>
            <label style="display:flex;align-items:center;gap:6px;border:1px solid #cbd5e1;border-radius:10px;padding:9px;cursor:pointer;font-size:13px;font-weight:600;">
              <input type="radio" name="brilikPkgType" value="PC">
              <span>Langganan PC</span>
            </label>
          </div>
        </div>

        <div style="margin-bottom:12px;">
          <div style="font-size:12px;font-weight:700;margin-bottom:6px;">2. Pilih Paket & Harga</div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${pkgOptionsHtml}
          </div>
        </div>

        <div style="margin-bottom:12px;">
          <div style="font-size:12px;font-weight:700;margin-bottom:6px;">3. ID Perangkat Anda</div>
          <div style="display:flex;gap:8px;">
            <input id="brilikPopupIdField" type="text" readonly value="${devId}" style="flex:1;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;background:#f8fafc;font-weight:700;font-size:13px;">
            <button type="button" id="brilikPopupCopy" style="border:1px solid #cbd5e1;background:#fff;border-radius:8px;padding:8px 12px;cursor:pointer;font-weight:600;font-size:12px;">Salin ID</button>
          </div>
        </div>

        <a id="brilikPopupWaBtn" target="_blank" rel="noopener" style="display:block;text-align:center;text-decoration:none;background:#16a34a;color:#fff;padding:11px;border-radius:10px;font-size:13px;font-weight:700;margin-bottom:14px;">
          Kirim ID & Paket ke Admin (WA)
        </a>

        <div style="border-top:1px solid #e2e8f0;padding-top:12px;">
          <div style="font-size:12px;font-weight:700;margin-bottom:6px;">4. Sudah Dapat Kode Aktivasi dari Admin?</div>
          <div style="display:flex;gap:8px;">
            <input id="brilikPopupCodeInput" type="text" placeholder="Masukkan kode aktivasi" style="flex:1;padding:9px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;text-transform:uppercase;">
            <button type="button" id="brilikPopupActivateBtn" style="border:none;background:#2563eb;color:#fff;border-radius:8px;padding:9px 14px;cursor:pointer;font-weight:700;font-size:12px;">Aktifkan</button>
          </div>
          <div id="brilikPopupCodeStatus" style="margin-top:6px;font-size:12px;color:#475569;"></div>
        </div>
      </div>
    `;

    document.body.appendChild(wrap);

    const refreshWa = () => {
      const pickedDevice = wrap.querySelector('input[name="brilikPkgType"]:checked');
      const pickedPlan = wrap.querySelector('input[name="brilikPkgPlan"]:checked');
      const jenis = pickedDevice ? pickedDevice.value : 'HP';
      const paket = pickedPlan ? pickedPlan.value : 'Paket Bulanan (Rp15.000)';
      const msg = `Halo Admin, saya mau aktivasi BRILink Smart Agent untuk *${jenis}* - *${paket}*. ID Perangkat saya: *${devId}*`;
      const waLink = wrap.querySelector('#brilikPopupWaBtn');
      if (waLink) waLink.href = `https://wa.me/${waIntl}?text=${encodeURIComponent(msg)}`;
    };

    wrap.querySelectorAll('input[name="brilikPkgType"], input[name="brilikPkgPlan"]').forEach((el) => {
      el.addEventListener('change', refreshWa);
    });
    refreshWa();

    wrap.querySelector('#brilikPopupCopy')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      try {
        await navigator.clipboard.writeText(devId);
      } catch (_) {
        const inp = wrap.querySelector('#brilikPopupIdField');
        if (inp) { inp.select(); document.execCommand('copy'); }
      }
      if (btn) {
        btn.textContent = 'Tersalin';
        setTimeout(() => { btn.textContent = 'Salin ID'; }, 1500);
      }
    });

    wrap.querySelector('#brilikPopupActivateBtn')?.addEventListener('click', () => {
      const codeInp = wrap.querySelector('#brilikPopupCodeInput');
      const statusEl = wrap.querySelector('#brilikPopupCodeStatus');
      const result = applyCodeActivation(codeInp ? codeInp.value : '', devId);
      if (statusEl) {
        statusEl.textContent = result.message;
        statusEl.style.color = result.ok ? '#15803d' : '#dc2626';
      }
      if (result.ok) {
        setTimeout(() => {
          wrap.remove();
          try { if (typeof updateLockUI === 'function') updateLockUI(); } catch (_) {}
          try { if (typeof updateSubscriptionNotice === 'function') updateSubscriptionNotice(); } catch (_) {}
        }, 700);
      }
    });

    wrap.querySelector('#brilikPopupClose')?.addEventListener('click', () => wrap.remove());
    wrap.addEventListener('click', (e) => { if (e.target === wrap) wrap.remove(); });
  };

  if (typeof window.showToast === 'function' && !window.__brilikShowToastWrapped) {
    window.__brilikShowToastWrapped = true;
    const origToast = window.showToast;
    window.showToast = function (message, type, duration) {
      const res = origToast.apply(this, arguments);
      if (typeof message === 'string' && message.toLowerCase().includes('batas uji coba')) {
        showTrialPopup(message);
      }
      return res;
    };
  }
})();

(() => {
  if (window.__brilikPostTxChoiceHooked) return;
  window.__brilikPostTxChoiceHooked = true;

  let lastPromptAt = 0;
  let lastProgressText = '';

  const cleanPhoneNumber = (raw) => {
    const m = String(raw || '').match(/\b(?:08\d{8,11}|628\d{8,11})\b/);
    if (m) return m[0];
    const d = String(raw || '').replace(/\D/g, '');
    if (d.startsWith('08') && d.length >= 10 && d.length <= 13) return d;
    if (d.startsWith('628') && d.length >= 11 && d.length <= 14) return d;
    return '';
  };

  const normalizeWaPhone = (rawPhone) => {
    const c = cleanPhoneNumber(rawPhone);
    if (!c) return '';
    return c.startsWith('62') ? c : '62' + c.slice(1);
  };

const getStoreInfo = () => {
    const s = (typeof currentStore !== 'undefined' && currentStore) || {};
    const nestedStore = (s.store && typeof s.store === 'object' ? s.store : null) ||
      (s.agent && typeof s.agent === 'object' ? s.agent : null) || {};

    const cleanAddressText = (rawTxt) => {
      if (!rawTxt) return '';
      let txt = String(rawTxt).replace(/\s+/g, ' ').trim();
      if (!txt || txt === '-' || txt.length > 300) return '';

      if (/^alamat\b/i.test(txt)) {
        txt = txt.replace(/^alamat(?:\s*(?:toko|agen|usaha))?\s*[:\-–—]?\s*/i, '').trim();
      } else if (txt.includes(':')) {
        const parts = txt.split(':');
        if (/alamat|address|lokasi/i.test(parts[0])) {
          txt = parts.slice(1).join(':').trim();
        }
      }

      txt = txt.split(/\s*(?:·|\|)\s*(?:no\.?\s*(?:tlp|telp|hp)|telepon|periode harian|dicetak|kode\s*agen)\b/i)[0].trim();
      txt = txt.replace(/\s+(?:no\.?\s*(?:tlp|telp|hp)|telepon)\s*[:\-].*$/i, '').trim();

      return txt && txt !== '-' ? txt : '';
    };

    const addrInp = document.querySelector(
      '#shopAddress, #alamatToko, #storeAddress, #agentAddress, #alamatAgen, #alamat, input[id*="alamat" i], input[name*="alamat" i], textarea[id*="alamat" i], textarea[name*="alamat" i], input[id*="address" i], input[name*="address" i], textarea[id*="address" i], textarea[name*="address" i]'
    );

    let domAddress = cleanAddressText(addrInp?.value || '');
    let parsedPhone = '';

    if (!domAddress) {
      const candidates = Array.from(
        document.querySelectorAll(
          '[id*="alamat" i], [data-field*="alamat" i], [class*="alamat" i], [id*="address" i], [data-field*="address" i], [class*="address" i]'
        )
      );

      for (const el of candidates) {
        const rawTxt = (el.value ?? el.textContent ?? '').trim();
        if (!rawTxt) continue;

        if (!parsedPhone) {
          const phoneMatch = rawTxt.match(/(?:no\.?\s*(?:tlp|telp|hp)|telepon)\s*[:\-]?\s*([+\d][\d\s\-().]{5,})/i);
          if (phoneMatch?.[1]) {
            parsedPhone = phoneMatch[1].trim();
          }
        }

        const cleaned = cleanAddressText(rawTxt);
        if (cleaned) {
          domAddress = cleaned;
          break;
        }
      }
    }

    if (!domAddress) {
      const labelEl = Array.from(document.querySelectorAll('label, span, div, p, td, th, strong, small'))
        .find((el) => {
          const t = (el.textContent || '').trim();
          return /^alamat(?:\s*(?:toko|agen|usaha))?\s*:?$/i.test(t);
        });

      if (labelEl) {
        const nextVal = (labelEl.nextElementSibling?.value ?? labelEl.nextElementSibling?.textContent ?? '').trim();
        domAddress = cleanAddressText(nextVal) || cleanAddressText(labelEl.parentElement?.textContent || '');
      }
    }

    const phoneInp = document.querySelector(
      '#shopPhone, #noTlpToko, #noTlp, #noTelp, #storePhone, #agentPhone, input[id*="tlp" i], input[name*="tlp" i], input[id*="telp" i], input[name*="telp" i], input[id*="hp" i], input[name*="hp" i]'
    );

    let domPhone = phoneInp?.value?.trim() || parsedPhone || '';
    if (!domPhone) {
      const phoneEl = document.querySelector('[id*="tlp" i], [id*="telp" i], [data-field*="tlp" i], [data-field*="telp" i]');
      const pTxt = (phoneEl?.textContent || '').trim();
      if (pTxt && pTxt.length < 80) {
        const afterPhone = pTxt.includes(':') ? pTxt.split(':').slice(1).join(':').trim() : pTxt;
        if (afterPhone && afterPhone !== '-') {
          domPhone = afterPhone;
        }
      }
    }

    const storeAddress =
      domAddress ||
      cleanAddressText(
        s.address ||
          s.alamat ||
          s.storeAddress ||
          s.alamatToko ||
          s.agentAddress ||
          s.location ||
          nestedStore.address ||
          nestedStore.alamat ||
          nestedStore.storeAddress ||
          nestedStore.location ||
          ''
      ) ||
      '-';

    const storePhone =
      domPhone ||
      s.phone ||
      s.noTlp ||
      s.telp ||
      s.hp ||
      nestedStore.phone ||
      nestedStore.noTlp ||
      nestedStore.telp ||
      nestedStore.hp ||
      '-';

    return {
      shopName:
        document.querySelector('#shopName, #namaToko, input[id*="toko" i], input[name*="toko" i]')?.value?.trim() ||
        s.shopName ||
        s.name ||
        nestedStore.shopName ||
        nestedStore.name ||
        'Toko / Agen',
      agentName:
        document.querySelector('#agentName, input[id*="agen" i][name*="nama" i], input[id*="namaAgen" i]')?.value?.trim() ||
        s.agentName ||
        nestedStore.agentName ||
        'Agen',
      agentCode:
        document.querySelector('#agentCode, input[id*="kodeAgen" i], input[id*="noAgen" i]')?.value?.trim() ||
        s.agentCode ||
        nestedStore.agentCode ||
        'BRILINK-01',
      address: storeAddress,
      phone: storePhone
    };
  };

  const getActiveCustomerInfo = () => {
    let name = '';
    let phone = '';
    let progress = lastProgressText || '0/30';

    const sel = document.querySelector('select[id*="nasabah" i], select[name*="nasabah" i], select[id*="customer" i]');
    if (sel && sel.selectedIndex >= 0) {
      const txt = (sel.options[sel.selectedIndex]?.text || '').trim();
      phone = cleanPhoneNumber(txt);
      const mp = txt.match(/\[(\d+\/\d+)\]/);
      if (mp) progress = mp[1];
      name = txt.split('(')[0].split('·')[0].trim();
    }

    if (!phone) {
      const badge = Array.from(document.querySelectorAll('span, div, button, p'))
        .find((el) => el.children.length === 0 && /^Nasabah aktif\s*:/i.test((el.textContent || '').trim()));
      if (badge) {
        const parts = (badge.textContent || '').split(/Nasabah aktif\s*:/i)[1]?.split('·') || [];
        if (!name && parts[0]) name = parts[0].trim();
        if (parts[1]) phone = cleanPhoneNumber(parts[1]);
      }
    }

    if (!phone) {
      const hpEl = document.querySelector('#customerPhone, #nasabahHp, #noHpNasabah, input[type="tel"]');
      if (hpEl?.value) phone = cleanPhoneNumber(hpEl.value);
    }

    return { name: name || 'Nasabah', phone, progress };
  };

  const getLatestRowData = () => {
    const cells = Array.from(document.querySelectorAll('table tbody tr:first-child td'))
      .map((td) => (td.textContent || '').trim());
    if (cells.length < 7) return null;
    return {
      jenisDanTujuan: cells[2] || '',
      nominal: cells[3] || 'Rp0',
      admin: cells[4] || 'Rp0',
      komisi: cells[5] || 'Rp0',
      totalBiaya: cells[6] || 'Rp0'
    };
  };

  const getTxInputs = () => ({
    nominalEl: document.querySelector('#nominalInput, #txNominal, #amountInput, input[id*="nominal" i], input[name*="nominal" i]'),
    rekEl: document.querySelector('#rekeningTujuan, #noRekTujuan, #destAccount, input[id*="rekening" i], input[name*="rekening" i]'),
    bankEl: document.querySelector('#bankTujuan, #destBank, select[id*="bank" i]'),
    jenisEl: document.querySelector('#jenisTransaksi, #txType, select[id*="transaksi" i]')
  });

  const buildReceiptMessage = () => {
    const store = getStoreInfo();
    const cust = getActiveCustomerInfo();
    const { nominalEl, rekEl, bankEl, jenisEl } = getTxInputs();
    const row = getLatestRowData();

    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const ymd = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
    const randCode = Math.random().toString(36).slice(2, 6).toUpperCase();
    const kodeCatatan = `TRX-${ymd}-${randCode}`;
    const tanggalWaktu = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}, ${pad(now.getHours())}.${pad(now.getMinutes())}.${pad(now.getSeconds())}`;

    const jenisVal = jenisEl?.value || 'Transfer';
    const bankVal = bankEl?.value || 'BRI';
    const rekVal = rekEl?.value?.trim() || '';
    const digits = String(nominalEl?.value || '').replace(/\D/g, '');
    const inputNominalRp = digits ? 'Rp' + Number(digits).toLocaleString('id-ID') : '';

    const tujuanKet =
      (row && row.jenisDanTujuan.includes('·') ? row.jenisDanTujuan.split('·').pop().trim() : '') ||
      (rekVal ? `${bankVal} · ${rekVal}` : bankVal);

    const nominalText = inputNominalRp || row?.nominal || 'Rp0';
    const adminText = row?.admin || 'Rp0';
    const komisiText = row?.komisi || 'Rp0';
    const totalText = row?.totalBiaya || nominalText;
    const garis = '______________________________________________________________________';

    return [
      `*BUKTI CATATAN TRANSAKSI*`,
      `*${store.shopName}*`,
      `Agen: ${store.agentName} (${store.agentCode})`,
      `Alamat: ${store.address}`,
      `No. Tlp: ${store.phone}`,
      garis,
      `• *Kode Catatan:* ${kodeCatatan}`,
      `• *Tanggal & Waktu:* ${tanggalWaktu}`,
      `• *Nasabah:* ${cust.name}`,
      `• *Jenis Transaksi:* ${jenisVal}`,
      `• *Tujuan / Keterangan:* ${tujuanKet}`,
      `• *Nominal:* ${nominalText}`,
      `• *Biaya Admin:* ${adminText}`,
      `• *Komisi Agen:* ${komisiText}`,
      `• *Total Biaya:* ${totalText}`,
      `• *Progres Kartu:* ${cust.progress}`,
      garis,
      `Dokumen catatan transaksi agen (bukan struk resmi bank).`
    ].join('\n');
  };

  const resetToCustomerInput = () => {
    document.getElementById('brilikPostTxModal')?.remove();
    const { nominalEl } = getTxInputs();
    if (nominalEl) {
      nominalEl.value = '';
      nominalEl.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const nameInput = document.querySelector('#customerName, #nasabahNama, #namaNasabah, input[placeholder*="Nama lengkap" i]');
    if (nameInput) {
      nameInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => { try { nameInput.focus(); } catch (_) {} }, 150);
    }
  };

  const openPostTxChoice = (receiptText) => {
    const now = Date.now();
    if (now - lastPromptAt < 800) return;
    lastPromptAt = now;

    document.getElementById('brilikPostTxModal')?.remove();
    const cust = getActiveCustomerInfo();
    const waPhone = normalizeWaPhone(cust.phone);
    const waHref = waPhone ? `https://wa.me/${waPhone}?text=${encodeURIComponent(receiptText)}` : '';

    const modal = document.createElement('div');
    modal.id = 'brilikPostTxModal';
    modal.style.cssText =
      'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,sans-serif;';

    modal.innerHTML = `
      <div style="width:100%;max-width:390px;background:#fff;color:#0f172a;border-radius:14px;padding:18px;box-shadow:0 18px 40px rgba(0,0,0,.25);">
        <strong style="display:block;font-size:16px;margin-bottom:6px;">Transaksi Tersimpan</strong>
        <p style="margin:0 0 14px;font-size:13px;line-height:1.45;color:#475569;">
          Kirim bukti transaksi ke nomor nasabah <strong>${cust.phone || 'tidak ditemukan'}</strong>?
        </p>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <button type="button" id="brilikCancelSendBtn" style="border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;border-radius:10px;padding:11px;font-size:13px;font-weight:700;cursor:pointer;">
            Batal Kirim
          </button>
          ${
            waHref
              ? `<a id="brilikSendReceiptBtn" href="${waHref}" target="_blank" rel="noopener" style="display:flex;align-items:center;justify-content:center;text-decoration:none;background:#16a34a;color:#fff;border-radius:10px;padding:11px;font-size:13px;font-weight:700;">Kirim Bukti</a>`
              : `<button type="button" id="brilikNoPhoneBtn" style="border:none;background:#94a3b8;color:#fff;border-radius:10px;padding:11px;font-size:13px;font-weight:700;cursor:pointer;">No. HP Kosong</button>`
          }
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    modal.querySelector('#brilikCancelSendBtn')?.addEventListener('click', resetToCustomerInput);
    modal.querySelector('#brilikSendReceiptBtn')?.addEventListener('click', () => setTimeout(resetToCustomerInput, 250));
    modal.querySelector('#brilikNoPhoneBtn')?.addEventListener('click', resetToCustomerInput);

    window.addEventListener('focus', function onReturnFocus() {
      window.removeEventListener('focus', onReturnFocus);
      if (document.getElementById('brilikPostTxModal')) resetToCustomerInput();
    });
  };

  if (typeof window.showToast === 'function' && !window.__brilikProgressToastWrapped) {
    window.__brilikProgressToastWrapped = true;
    const prevToast = window.showToast;
    window.showToast = function (message) {
      if (typeof message === 'string') {
        const m = message.match(/\((\d+\/\d+)\)/) || message.match(/\b(\d+\/\d+)\b/);
        if (m?.[1]) lastProgressText = m[1];
      }
      return prevToast.apply(this, arguments);
    };
  }

  document.addEventListener('click', (ev) => {
    const btn = ev.target?.closest?.('button');
    if (!btn || btn.id === 'saveBtn') return;

    const rawLabel = (btn.textContent || '').trim().toLowerCase();
    if (rawLabel.includes('tarif') || btn.id.toLowerCase().includes('tarif')) return;

    const isTxSaveBtn =
      rawLabel === 'simpan transaksi' ||
      btn.id.toLowerCase() === 'simpantransaksibtn' ||
      btn.id.toLowerCase() === 'savetxbtn';

    if (!isTxSaveBtn) return;

    const { rekEl, nominalEl } = getTxInputs();
    if (rekEl && !String(rekEl.value || '').trim()) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      ev.stopPropagation();
      if (typeof showToast === 'function') {
        showToast('Nomor rekening tujuan wajib diisi sebelum menyimpan transaksi.', 'warn', 4000);
      } else {
        alert('Nomor rekening tujuan wajib diisi sebelum menyimpan transaksi.');
      }
      rekEl.focus();
      return;
    }

    setTimeout(() => {
      const capturedReceipt = buildReceiptMessage();
      openPostTxChoice(capturedReceipt);
      if (nominalEl) {
        nominalEl.value = '';
        nominalEl.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }, 250);
  }, true);
})();

(() => {
  const applyFullGuide = () => {
    const guideHeading = Array.from(document.querySelectorAll('h1, h2, h3, h4, div, p, span'))
      .find((el) => el.children.length <= 2 && /Panduan Pakai Singkat/i.test((el.textContent || '').trim()));
    if (!guideHeading) return;

    const card = guideHeading.closest('div[class*="card"], section, div[style*="border"], div[style*="padding"]') || guideHeading.parentElement;
    if (!card) return;

    const listEl = card.querySelector('ol, ul');
    if (!listEl || listEl.dataset.fullGuideApplied === '1') return;

    listEl.dataset.fullGuideApplied = '1';
    listEl.innerHTML = `
      <li><b>1. Uji Coba, Aktivasi &amp; Keamanan:</b> Uji coba tersedia hingga 20 nasabah. Untuk aktivasi, pilih HP/PC &amp; paket, salin <b>ID Perangkat</b>, dan kirim ke admin (085697834766). Aktifkan password &amp; kunci otomatis saat diam agar aman saat ditinggal.</li>
      <li><b>2. Profil Toko, Agen &amp; Tarif:</b> Isi Nama Toko, Nama Agen, No. Agen, Alamat, dan Tlp di panel profil, serta atur jumlah kotak kartu. Untuk tarif, pilih jenis transaksi, isi Komisi Agen &amp; Biaya Admin, lalu klik <b>Simpan tarif jenis transaksi ini</b> (berdiri sendiri tanpa wajib isi rekening tujuan dan berlaku untuk transaksi berikutnya).</li>
      <li><b>3. Input Nasabah, Transaksi &amp; Kirim WA:</b> Daftarkan/pilih nasabah (08...), pilih jenis transaksi &amp; tanggal, isi nominal, bank tujuan, dan <b>No. rekening tujuan</b> (wajib diisi). Setelah disimpan, progres kartu bertambah (misal 1/30) dan muncul pilihan <b>Kirim Bukti</b> (otomatis ke WA 628... dengan format BUKTI CATATAN TRANSAKSI, garis panjang, tanggal tunggal, dan Tlp di bawah Alamat) atau <b>Batal Kirim</b>.</li>
      <li><b>4. Tutup Buku &amp; Laporan ke Owner:</b> Buka tab <b>Laporan</b>, cek <b>Rekap Kas Laci</b>, lalu salin angka ke format <b>Laporan Harian / Mingguan / Bulanan / Tahunan</b> (Total Transaksi, Nominal, Biaya Admin, Komisi Agen, Kas/Operasional/Selisih Bersih, Progres Kartu, dan Catatan/Evaluasi) untuk dikirim ke WA owner.</li>
      <li><b>5. Backup &amp; Ekspor Rutin:</b> Gunakan <b>Backup JSON</b> secara berkala, <b>Ekspor Excel (.CSV)</b> untuk rekap lanjutan, dan <b>Restore JSON</b> bila memulihkan data.</li>
    `;
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(applyFullGuide, 200));
  } else {
    setTimeout(applyFullGuide, 200);
  }
})();

(() => {
  const OWNER_PLANS = {
    monthly: { label: 'Paket Bulanan', days: 30 },
    yearly: { label: 'Paket Tahunan', days: 365 },
    lifetime: { label: 'Paket Permanen', days: 0 }
  };

  let ownerSigningKey = null;

  function toBase64Url(bytes) {
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function fromBase64ToBytes(b64) {
    const clean = String(b64 || '').replace(/\s+/g, '');
    const bin = atob(clean);
    return Uint8Array.from(bin, ch => ch.charCodeAt(0));
  }

  function setOwnerGenStatus(msg) {
    const el = document.getElementById('ownerGenStatus');
    if (el) el.textContent = msg;
  }

  window.syncOwnerGeneratorVisibility = function syncOwnerGeneratorVisibility() {
    const box = document.getElementById('ownerGeneratorSection');
    const isOwner = typeof isOwnerDevice === 'function' && isOwnerDevice();
    if (!box) return;
    if (!isOwner) {
      box.classList.add('hidden');
      box.style.display = 'none';
      const privInput = document.getElementById('ownerPrivateKeyInput');
      if (privInput) privInput.value = '';
      ownerSigningKey = null;
      return;
    }
    box.classList.remove('hidden');
    box.style.display = '';
    const badge = document.getElementById('ownerActiveDeviceBadge');
    if (badge) badge.textContent = `OWNER AKTIF · ${getCurrentNormalizedDeviceId()}`;
  };

  async function handleOwnerUnlockKey() {
    const privInput = document.getElementById('ownerPrivateKeyInput');
    const genBtn = document.getElementById('ownerGenerateCodeBtn');
    try {
      if (!isOwnerDevice()) throw new Error('Perangkat ini bukan perangkat OWNER terdaftar.');
      const raw = (privInput?.value || '').trim();
      if (!raw) throw new Error('Tempel kunci privat penjual terlebih dahulu.');
      const keyBytes = fromBase64ToBytes(raw);
      ownerSigningKey = await crypto.subtle.importKey('pkcs8', keyBytes, { name: 'Ed25519' }, false, ['sign']);
      if (genBtn) genBtn.disabled = false;
      setOwnerGenStatus('Kunci privat valid dan siap menandatangani kode SBA1.');
      if (typeof showToast === 'function') showToast('Kunci privat OWNER siap digunakan.', 'success', 3000);
    } catch (err) {
      ownerSigningKey = null;
      if (genBtn) genBtn.disabled = true;
      setOwnerGenStatus('Kunci tidak valid: ' + (err?.message || err));
    }
  }

  function handleOwnerClearKey() {
    const privInput = document.getElementById('ownerPrivateKeyInput');
    const genBtn = document.getElementById('ownerGenerateCodeBtn');
    if (privInput) privInput.value = '';
    ownerSigningKey = null;
    if (genBtn) genBtn.disabled = true;
    setOwnerGenStatus('Kunci privat dibersihkan dari layar.');
  }

  async function handleOwnerGenerateCode() {
    const targetInput = document.getElementById('ownerTargetDeviceId');
    const planSelect = document.getElementById('ownerTargetPlan');
    const resBox = document.getElementById('ownerGeneratedResultBox');
    const codeOut = document.getElementById('ownerGeneratedCodeText');
    const metaOut = document.getElementById('ownerGeneratedMetaText');
    try {
      if (!isOwnerDevice()) throw new Error('Akses generator hanya untuk perangkat OWNER.');
      if (!ownerSigningKey) throw new Error('Periksa kunci privat penjual terlebih dahulu.');
      const targetDev = String(targetInput?.value || '').trim().toUpperCase();
      if (!/^BRK-[A-Z0-9]{8}$/.test(targetDev)) {
        throw new Error('ID Perangkat pelanggan harus berformat BRK-XXXXXXXX (8 karakter).');
      }
      const planKey = String(planSelect?.value || 'monthly');
      const plan = OWNER_PLANS[planKey] || OWNER_PLANS.monthly;
const shortPlanMap = { monthly: 'm', yearly: 'y', lifetime: 'l' };
const planCodeMap = { monthly: 0, yearly: 1, lifetime: 2 };
      const issuedAt = Date.now();
      const expiresAt = plan.days ? issuedAt + plan.days * 86400000 : 0;
      const issuedHour = Math.floor(issuedAt / 3600000);
      const dayCount = planKey === 'lifetime' ? 0 : (plan.days || 30);
      const suffix = targetDev.replace(/^BRK-/, '');
      const nonceBytes = window.crypto.getRandomValues(new Uint8Array(3));
      const ultraCompactPayload = [
        1,
        suffix,
        planCodeMap[planKey] ?? 0,
        issuedHour,
        dayCount,
        toBase64Url(nonceBytes)
      ];
      const payloadBytes = new TextEncoder().encode(JSON.stringify(ultraCompactPayload));
      const sigBuffer = await crypto.subtle.sign({ name: 'Ed25519' }, ownerSigningKey, payloadBytes);
      const code = `SBA1.${toBase64Url(payloadBytes)}.${toBase64Url(new Uint8Array(sigBuffer))}`;

      if (codeOut) codeOut.textContent = code;
      if (metaOut) {
        metaOut.textContent = `Perangkat: ${targetDev} | Paket: ${plan.label} | Berlaku sampai: ${plan.days ? new Date(expiresAt).toLocaleString('id-ID') : 'Permanen'}`;
      }
      if (resBox) resBox.classList.remove('hidden');
      setOwnerGenStatus(`Kode aktivasi berhasil dibuat untuk ${targetDev}.`);
    } catch (err) {
      setOwnerGenStatus('Gagal membuat kode: ' + (err?.message || err));
    }
  }

  function bindOwnerGeneratorEvents() {
    document.getElementById('ownerUnlockKeyBtn')?.addEventListener('click', handleOwnerUnlockKey);
    document.getElementById('ownerClearKeyBtn')?.addEventListener('click', handleOwnerClearKey);
    document.getElementById('ownerGenerateCodeBtn')?.addEventListener('click', handleOwnerGenerateCode);
    document.getElementById('ownerCopyCodeBtn')?.addEventListener('click', async () => {
      const code = document.getElementById('ownerGeneratedCodeText')?.textContent || '';
      if (!code) return;
      if (typeof copyTextWithToast === 'function') await copyTextWithToast(code, 'Kode Aktivasi SBA1');
    });
    document.getElementById('ownerCopyMsgBtn')?.addEventListener('click', async () => {
      const code = document.getElementById('ownerGeneratedCodeText')?.textContent || '';
      const meta = document.getElementById('ownerGeneratedMetaText')?.textContent || '';
      if (!code) return;
      const msg = `KODE AKTIVASI SMART BANK AGEN\n${meta}\nKode Aktivasi: ${code}\n\nTempel kode tersebut pada kolom aktivasi di aplikasi Smart Bank Agen.`;
      if (typeof copyTextWithToast === 'function') await copyTextWithToast(msg, 'Pesan Aktivasi');
    });
  }

  const initOwnerUi = () => {
    bindOwnerGeneratorEvents();
    window.syncOwnerGeneratorVisibility();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(initOwnerUi, 100));
  } else {
    setTimeout(initOwnerUi, 100);
  }
})();
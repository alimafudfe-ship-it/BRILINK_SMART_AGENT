const $ = id => document.getElementById(id);
const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
// Uji coba memberi 10 transaksi gratis per perangkat; setelah itu transaksi memerlukan lisensi aktif.
const ACTIVATION_WA = '085697834766';
const DB_NAME = 'brilink-smart-agent-v044';
const LOCK_STORAGE_KEY = 'brilink-v044-trial-lock';

let currentCardId = null;
let cardFormMode = 'new';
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

const fields = ['bankIdentity', 'bankOther', 'storeName', 'agent', 'agentNo', 'address', 'customer', 'phone', 'count', 'theme', 'reward', 'slogan'];
const STORE_PROFILE_STORAGE_KEY = 'brilink-store-profile-v087';
const STORE_PROFILE_FIELDS = ['bankIdentity', 'bankOther', 'storeName', 'agent', 'agentNo', 'address'];

function saveStoreProfile(source = null) {
  const profile = {};
  STORE_PROFILE_FIELDS.forEach(key => {
    const value = source && Object.prototype.hasOwnProperty.call(source, key)
      ? String(source[key] ?? '').trim()
      : String($(key)?.value ?? '').trim();
    profile[key] = value;
  });
  try { localStorage.setItem(STORE_PROFILE_STORAGE_KEY, JSON.stringify(profile)); } catch (e) {}
  return profile;
}

function loadStoreProfile(fallbackCards = []) {
  let profile = null;
  try {
    const raw = localStorage.getItem(STORE_PROFILE_STORAGE_KEY);
    if (raw) profile = JSON.parse(raw);
  } catch (e) {}
  if (!profile || !STORE_PROFILE_FIELDS.some(key => String(profile[key] || '').trim())) {
    const latest = Array.isArray(fallbackCards) ? fallbackCards.find(card => card && !card.isSample) : null;
    if (latest) profile = Object.fromEntries(STORE_PROFILE_FIELDS.map(key => [key, String(latest[key] || '')]));
  }
  if (!profile) return;
  STORE_PROFILE_FIELDS.forEach(key => {
    const el = $(key);
    if (el && !String(el.value || '').trim()) el.value = String(profile[key] || '');
  });
  saveStoreProfile(profile);
}
const TX_TYPES = ['Transfer', 'Tarik tunai', 'Setor tunai', 'Pembayaran tagihan', 'Pembelian pulsa / token', 'Top up e-wallet', 'Lainnya'];
const money = n => 'Rp' + (Number(n) || 0).toLocaleString('id-ID');

let db = null;
const memFallback = { cards: [], transactions: [], rates: [] };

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
      trialLimitLocked = false;
      trialLockReason = '';
      try { localStorage.removeItem(LOCK_STORAGE_KEY); } catch (e) {}
      return;
    }
    // Hapus kunci trial lama (termasuk batas 10 nasabah) agar tidak menghalangi akses data.
    localStorage.removeItem(LOCK_STORAGE_KEY);
    trialLimitLocked = false;
    trialLockReason = '';
  } catch (e) { trialLimitLocked = false; trialLockReason = ''; }
}

const ADMIN_MASTER_KEY = 'ADMIN-ALIMAFUD-2026';
const ADMIN_SESSION_STORAGE_KEY = 'brilink-admin-unlocked-v1';
const OWNER_DEVICE_STORAGE_KEY = 'brilink-owner-device-v1';
let ownerSecretTapCount = 0;
let ownerSecretTapTimer = null;

function promptHiddenOwnerAccess() {
  if (isAdminUnlockedSession()) {
    const confirmBuyer = window.prompt(
      `Perangkat ini terdaftar sebagai OWNER. Untuk mengubah HANYA perangkat/browser ini menjadi PEMBELI, ketik PEMBELI.\n\nData nasabah, transaksi, profil toko, ID perangkat, dan lisensi tidak dihapus. Status OWNER di PC/perangkat lain tidak berubah.`
    );
    if (String(confirmBuyer || '').trim().toUpperCase() === 'PEMBELI') {
      try {
        // Hapus hanya penanda OWNER lokal pada perangkat ini. Jangan sentuh data aplikasi lainnya.
        localStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
        localStorage.removeItem(OWNER_DEVICE_STORAGE_KEY);
      } catch (e) {
        showToast('Gagal mengubah status perangkat. Periksa izin penyimpanan browser.', 'error', 4500);
        return;
      }
      showToast('Perangkat ini sekarang menjadi PEMBELI. Data lama tetap tersimpan.', 'success', 3500);
      setTimeout(() => window.location.reload(), 900);
      return;
    }
    isAppUnlocked = true;
    updateLockUi();
    showToast('Status OWNER tetap aktif pada perangkat ini.', 'success', 3000);
    return;
  }
  const enteredKey = window.prompt('Akses khusus OWNER — masukkan kunci pemilik:');
  if (enteredKey === null) return;
  if (String(enteredKey).trim().toUpperCase() === ADMIN_MASTER_KEY) {
    activateAdminMode(`Perangkat ${getOrCreateDeviceId()} berhasil didaftarkan sebagai OWNER.`);
    updateLockUi();
  } else {
    showToast('Kunci OWNER tidak sesuai. Akses pemilik tidak dibuka.', 'error', 4200);
  }
}


function getRegisteredOwnerDevice() {
  try {
    const raw = localStorage.getItem(OWNER_DEVICE_STORAGE_KEY);
    if (!raw) return null;
    const ownerData = JSON.parse(raw);
    if (!ownerData || ownerData.enabled !== true || !/^BRK-[A-Z0-9]{8}$/.test(String(ownerData.deviceId || ''))) return null;
    return ownerData;
  } catch (e) {
    return null;
  }
}

function isAdminUnlockedSession() {
  try {
    const currentDeviceId = getOrCreateDeviceId();
    const ownerData = getRegisteredOwnerDevice();
    if (ownerData) return ownerData.deviceId === currentDeviceId;

    // Migrasi hanya untuk perangkat yang sebelumnya sudah membuka Mode Pemilik.
    if (localStorage.getItem(ADMIN_SESSION_STORAGE_KEY) === '1') {
      registerOwnerDevice('migration-v0.7.5');
      return true;
    }
    return false;
  } catch (e) {
    return false;
  }
}

function registerOwnerDevice(source = 'owner-key') {
  const deviceId = getOrCreateDeviceId();
  try {
    localStorage.setItem(OWNER_DEVICE_STORAGE_KEY, JSON.stringify({
      deviceId,
      enabled: true,
      enrolledAt: Date.now(),
      source,
      version: '0.8.0'
    }));
    localStorage.setItem(ADMIN_SESSION_STORAGE_KEY, '1');
  } catch (e) {
    showToast('Gagal menyimpan pendaftaran OWNER. Periksa izin penyimpanan browser.', 'error', 5000);
    return false;
  }
  return true;
}

function setAdminUnlockedSession(active = true) {
  if (active) {
    if (!registerOwnerDevice('owner-key')) return;
    isAppUnlocked = true;
    persistTrialLock(false, '');
    updateLockUi();
    resetIdleTimer();
  } else {
    try {
      localStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
      localStorage.removeItem(OWNER_DEVICE_STORAGE_KEY);
    } catch (e) {}
    updateLockUi();
  }
}

function isDesktopAdminDevice() {
  // Hak OWNER hanya berlaku pada perangkat yang didaftarkan dengan kunci OWNER.
  return isAdminUnlockedSession();
}

function activateAdminMode(labelMsg = 'Mode Admin aktif — akses penuh terbuka.') {
  setAdminUnlockedSession(true);
  showToast(labelMsg, 'success', 4200);
}

const LICENSE_PLANS = {
  monthly: { label: 'Paket Bulanan', priceText: 'Rp15.000', days: 30, prefix: 'BRK30' },
  yearly: { label: 'Paket Tahunan', priceText: 'Rp150.000', days: 365, prefix: 'BRK365' }
};
const DEVICE_ID_STORAGE_KEY = 'brilink-device-id-v1';
const LICENSE_STATE_STORAGE_KEY = 'brilink-license-binding-v1';
const SELLER_LICENSE_SALT = 'BRILINK-ALIMAFUD-2026-1HP1KODE';
const BUYER_FIRST_SETUP_KEY = 'brilink-buyer-first-password-setup-v079';
const APP_SESSION_STORAGE_KEY = 'brilink-app-session-v081';
const TRIAL_TX_STORAGE_KEY = 'brilink-trial-transactions-v085';
const TRIAL_TX_LIMIT = 10;
const TRIAL_CUSTOMER_STORAGE_KEY = 'brilink-trial-customers-v086';
const TRIAL_CUSTOMER_LIMIT = 10;

function getTrialCustomerCount(cards = []) {
  const actualCount = Array.isArray(cards) ? cards.filter(card => card && !card.isSample).length : 0;
  let savedCount = 0;
  try { savedCount = Math.max(0, Math.floor(Number(localStorage.getItem(TRIAL_CUSTOMER_STORAGE_KEY)) || 0)); } catch (e) {}
  return Math.max(actualCount, savedCount);
}

function setTrialCustomerCount(count) {
  const safeCount = Math.max(0, Math.floor(Number(count) || 0));
  try { localStorage.setItem(TRIAL_CUSTOMER_STORAGE_KEY, String(safeCount)); } catch (e) {}
  return safeCount;
}

function showTrialCustomerLimitNotice() {
  const overlay = $('lockOverlay');
  const banner = $('trialLimitBanner');
  const message = $('trialLimitMsg');
  if (overlay) overlay.classList.remove('hidden');
  if (banner) banner.classList.remove('hidden');
  if (message) message.textContent = `Masa uji coba gratis mencakup maksimal ${TRIAL_CUSTOMER_LIMIT} nasabah. Batas tersebut telah tercapai. Untuk mendaftarkan nasabah berikutnya, silakan aktifkan paket berlangganan SMART AGENT. Seluruh data nasabah dan riwayat transaksi yang telah tersimpan tetap aman.`;
  $('subscriptionBox')?.classList.remove('hidden');
  $('passUnlockFields')?.classList.remove('hidden');
  $('passUnlockActions')?.classList.remove('hidden');
  $('closeSubscriptionBtn')?.classList.remove('hidden');
  if ($('lockTitle')) $('lockTitle').textContent = 'Batas Uji Coba Gratis Tercapai';
  if ($('lockPassDesc')) $('lockPassDesc').textContent = 'Pilih paket berlangganan, lakukan pembayaran, lalu masukkan kode aktivasi yang diterbitkan OWNER untuk perangkat ini.';
  const label = document.querySelector('label[for="unlockPassInput"]');
  if (label) label.textContent = 'Kode Aktivasi (khusus perangkat ini)';
  if ($('unlockSubmitBtn')) $('unlockSubmitBtn').textContent = 'Aktivasi Langganan';
  if ($('unlockPassInput')) { $('unlockPassInput').value = ''; $('unlockPassInput').type = 'text'; $('unlockPassInput').placeholder = 'Masukkan kode aktivasi dari OWNER'; }
  $('toggleRecoveryBtn')?.classList.add('hidden');
  if ($('unlockErrorMsg')) $('unlockErrorMsg').textContent = '';
}

function getTrialTransactionCount() {
  try { return Math.max(0, Math.floor(Number(localStorage.getItem(TRIAL_TX_STORAGE_KEY)) || 0)); }
  catch (e) { return 0; }
}

function setTrialTransactionCount(count) {
  const safeCount = Math.max(0, Math.floor(Number(count) || 0));
  try { localStorage.setItem(TRIAL_TX_STORAGE_KEY, String(safeCount)); } catch (e) {}
  return safeCount;
}

function canUseTransactionFeature() {
  if (isAdminUnlockedSession() || isDesktopAdminDevice()) return true;
  const license = getValidBoundLicense();
  if (license && !license.expired) return true;
  // Langganan kedaluwarsa tetap mengizinkan transaksi dan akses data; hanya penambahan nasabah yang dikunci.
  if (license && license.expired) return true;
  return getTrialTransactionCount() < TRIAL_TX_LIMIT;
}

function getOrCreateDeviceId() {
  try {
    let devId = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (devId && /^BRK-[A-Z0-9]{8}$/.test(devId)) return devId;
    const rand = Array.from(window.crypto && window.crypto.getRandomValues ? window.crypto.getRandomValues(new Uint8Array(4)) : Array.from({ length: 4 }, () => Math.floor(Math.random() * 256)))
      .map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    devId = `BRK-${rand}`;
    localStorage.setItem(DEVICE_ID_STORAGE_KEY, devId);
    return devId;
  } catch (e) {
    return 'BRK-LOCAL001';
  }
}

async function computeDeviceActivationCode(deviceId, planKey = 'monthly') {
  const normDev = String(deviceId || '').trim().toUpperCase();
  const plan = planKey === 'yearly' ? LICENSE_PLANS.yearly : LICENSE_PLANS.monthly;
  const raw = `${SELLER_LICENSE_SALT}:${normDev}:${planKey === 'yearly' ? 'yearly' : 'monthly'}`;
  let hex = '';
  try {
    if (window.crypto && window.crypto.subtle) {
      const buf = new TextEncoder().encode(raw);
      const digest = await window.crypto.subtle.digest('SHA-256', buf);
      hex = Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    }
  } catch (e) {}
  if (!hex) {
    let h = 2166136261;
    for (let i = 0; i < raw.length; i++) { h ^= raw.charCodeAt(i); h = Math.imul(h, 16777619); }
    hex = ((h >>> 0).toString(16).padStart(8, '0') + ((h ^ 0x9e3779b9) >>> 0).toString(16).padStart(8, '0')).toUpperCase();
  }
  return `${plan.prefix}-${hex.slice(0, 4)}-${hex.slice(4, 8)}`;
}

function getSelectedLicensePlan() {
  const checked = document.querySelector('input[name="licensePlan"]:checked');
  const key = checked?.value === 'yearly' ? 'yearly' : 'monthly';
  return { key, ...LICENSE_PLANS[key] };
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
  const plan = planKey === 'yearly' ? LICENSE_PLANS.yearly : LICENSE_PLANS.monthly;
  const expiresAt = Date.now() + plan.days * 24 * 60 * 60 * 1000;
  try {
    localStorage.setItem(LICENSE_STATE_STORAGE_KEY, JSON.stringify({
      deviceId: String(deviceId || '').toUpperCase(),
      planKey: planKey === 'yearly' ? 'yearly' : 'monthly',
      code: String(code || '').toUpperCase(),
      activatedAt: Date.now(),
      expiresAt
    }));
  } catch (e) {}
}

function getValidBoundLicense() {
  try {
    const raw = localStorage.getItem(LICENSE_STATE_STORAGE_KEY);
    if (!raw) return null;
    const lic = JSON.parse(raw);
    const curDev = getOrCreateDeviceId();
    if (!lic || lic.deviceId !== curDev || !lic.code) return null;
    if (lic.expiresAt && Date.now() > Number(lic.expiresAt)) return { expired: true, ...lic };
    return lic;
  } catch (e) {
    return null;
  }
}

function hasUsableBuyerLicense() {
  const lic = getValidBoundLicense();
  return Boolean(lic && !lic.expired);
}

function needsBuyerFirstPasswordSetup() {
  return hasUsableBuyerLicense() && !appPassEnabled && !isAdminUnlockedSession();
}

function showBuyerFirstPasswordSetup() {
  $('buyerFirstSetupBox')?.classList.remove('hidden');
  $('passUnlockFields')?.classList.add('hidden');
  $('passUnlockActions')?.classList.add('hidden');
  $('subscriptionBox')?.classList.add('hidden');
  if ($('lockTitle')) $('lockTitle').textContent = 'Aktivasi Berhasil';
  if ($('lockPassDesc')) $('lockPassDesc').textContent = 'Buat password pribadi untuk mengamankan aplikasi ini.';
  if ($('buyerFirstPass')) $('buyerFirstPass').focus();
}

async function handleBuyerFirstPasswordSetup() {
  if (!hasUsableBuyerLicense() || isAdminUnlockedSession()) {
    showToast('Aktivasi perangkat belum valid. Masukkan kode aktivasi dari OWNER terlebih dahulu.', 'error', 4500);
    return;
  }
  const p1 = ($('buyerFirstPass')?.value || '').trim();
  const p2 = ($('buyerFirstPassConfirm')?.value || '').trim();
  const recovery = ($('buyerFirstRecovery')?.value || '').trim();
  if (p1.length < 6) { showToast('Password pribadi minimal 6 karakter.', 'error'); return; }
  if (p1 !== p2) { showToast('Konfirmasi password tidak sama.', 'error'); return; }
  if (recovery.length < 6) { showToast('Kode pemulihan minimal 6 karakter dan wajib diingat.', 'error'); return; }
  const hash = await hashSecret(p1, 'brilink-pass');
  const recoveryHash = await hashSecret(recovery.toLowerCase(), 'brilink-recovery');
  savePassConfig(true, hash, recoveryHash, 0);
  persistAppSession(true);
  try { localStorage.setItem(BUYER_FIRST_SETUP_KEY, 'complete'); } catch (e) {}
  ['buyerFirstPass','buyerFirstPassConfirm','buyerFirstRecovery'].forEach(id => { if ($(id)) $(id).value = ''; });
  updateLockUi();
  resetIdleTimer();
  showToast('Password pribadi tersimpan. Selamat menggunakan SMART AGENT.', 'success', 5000);
}

function getLicenseTimeState() {
  const lic = getValidBoundLicense();
  if (!lic) return { license: null, expired: false, remainingMs: null };
  const expiresAt = Number(lic.expiresAt) || 0;
  if (!expiresAt) return { license: lic, expired: false, remainingMs: null };
  const remainingMs = expiresAt - Date.now();
  return { license: lic, expired: remainingMs <= 0, remainingMs };
}

function getLicenseExpiryMessage() {
  const state = getLicenseTimeState();
  if (!state.license || !state.expired) return '';
  return 'Masa langganan SMART AGENT telah habis. Silakan perpanjang paket dan hubungi admin melalui WhatsApp 085697834766 untuk aktivasi kembali.';
}

function updateSubscriptionNotice() {
  const notice = $('subscriptionExpiryNotice');
  if (!notice) return;
  const state = getLicenseTimeState();
  const isAdmin = isAdminUnlockedSession() || isDesktopAdminDevice();
  if (isAdmin) {
    notice.classList.add('hidden');
    return;
  }
  if (!state.license) {
    notice.classList.add('hidden');
    return;
  }
  if (state.expired) {
    notice.textContent = 'Masa langganan telah berakhir. Pencatatan transaksi baru memerlukan perpanjangan paket. Data nasabah, riwayat transaksi, dan laporan Anda tetap tersimpan.';
    notice.classList.remove('hidden');
    return;
  }
  // Peringatan hanya muncul setelah lisensi benar-benar kedaluwarsa.
  notice.classList.add('hidden');
  return;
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
  const devId = getOrCreateDeviceId();
  const msg = [
    '*ID PERANGKAT PEMBELI — SMART AGENT*',
    '',
    `ID Perangkat: *${devId}*`,
    '',
    'Mohon buatkan kode aktivasi untuk ID perangkat tersebut. Paket bulanan/tahunan akan ditentukan oleh OWNER setelah konfirmasi pembayaran.'
  ].join('\n');
  const url = `https://wa.me/6285697834766?text=${encodeURIComponent(msg)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
  showToast(`Membuka WhatsApp 085697834766 untuk mengirim ID perangkat ${devId}.`, 'info', 5000);
}

function copyBuyerActivationReply() {
  if (!isAdminUnlockedSession()) {
    showToast('Hanya OWNER yang dapat menyalin pesan kode aktivasi.', 'error', 4000);
    return;
  }
  const el = $('generatedCodeText');
  const code = (el?.textContent || '').trim();
  if (!code || code === '—') {
    showToast('Buat kode aktivasi terlebih dahulu.', 'warn');
    return;
  }
  const devId = el?.dataset?.devId || '-';
  const planLbl = el?.dataset?.planLabel || 'Paket Aktif';
  const msg = [
    '*KODE AKTIVASI 1 HP — SMART AGENT*',
    `ID HP Pembeli: *${devId}*`,
    `Paket: *${planLbl}*`,
    `Kode Aktivasi: *${code}*`,
    '',
    'Masukkan kode di atas pada kolom Kode Aktivasi di HP tersebut (kode hanya berlaku untuk ID HP di atas).'
  ].join('\n');
  copyTextWithToast(msg, 'Pesan Kode Aktivasi Pembeli');
}

async function handleGenerateBuyerCode() {
  if (!isAdminUnlockedSession()) {
    showToast('Fitur generator hanya tersedia pada perangkat OWNER yang sudah didaftarkan.', 'error', 4500);
    return;
  }
  const pastedBuyerText = ($('sellerBuyerDeviceInput')?.value || '').trim().toUpperCase();
  // OWNER boleh menempel ID saja atau seluruh teks/pesan WhatsApp dari pembeli.
  const extractedId = pastedBuyerText.match(/BRK-[A-Z0-9]{8}/);
  const rawDev = extractedId ? extractedId[0] : pastedBuyerText;
  if (!/^BRK-[A-Z0-9]{8}$/.test(rawDev)) {
    showToast('Format ID perangkat pembeli tidak valid. Minta ID yang tampil pada aplikasi pembeli (contoh: BRK-A1B2C3D4).', 'warn', 4500);
    return;
  }
  const planKey = ($('sellerPlanSelect')?.value || 'monthly') === 'yearly' ? 'yearly' : 'monthly';
  if (!rawDev || rawDev.length < 4) {
    showToast('Masukkan ID HP pembeli terlebih dahulu (contoh: BRK-A1B2C3D4).', 'warn', 3800);
    return;
  }
  const code = await computeDeviceActivationCode(rawDev, planKey);
  if ($('generatedCodeText')) {
    $('generatedCodeText').textContent = code;
    $('generatedCodeText').dataset.devId = rawDev;
    $('generatedCodeText').dataset.planLabel = `${LICENSE_PLANS[planKey].label} (${LICENSE_PLANS[planKey].priceText})`;
  }
  if ($('generatedCodeBox')) $('generatedCodeBox').classList.remove('hidden');
  showToast(`Kode aktivasi 1 HP untuk ${rawDev} (${LICENSE_PLANS[planKey].label}): ${code}`, 'success', 5000);
}

function persistTrialLock(locked, reason = '') {
  trialLimitLocked = Boolean(locked);
  trialLockReason = String(reason || '');
  try { localStorage.setItem(LOCK_STORAGE_KEY, JSON.stringify({ locked: trialLimitLocked, reason: trialLockReason })); } catch (e) {}
  updateLockUi();
}

function persistAppSession(unlocked) {
  isAppUnlocked = Boolean(unlocked);
  try {
    if (isAppUnlocked) localStorage.setItem(APP_SESSION_STORAGE_KEY, '1');
    else localStorage.removeItem(APP_SESSION_STORAGE_KEY);
  } catch (e) {}
}

function loadPassConfig() {
  try {
    // Password aplikasi berdiri sendiri dan tidak boleh dinonaktifkan oleh status lisensi.
    const raw = localStorage.getItem('brilink-app-lock');
    if (!raw) { appPassHash = ''; appRecoveryHash = ''; autoLockMinutes = 0; appPassEnabled = false; isAppUnlocked = true; return; }
    const cfg = JSON.parse(raw);
    appPassHash = String(cfg.hash || '');
    appRecoveryHash = String(cfg.recoveryHash || '');
    autoLockMinutes = Math.max(0, Number(cfg.autoLockMinutes) || 0);
    appPassEnabled = Boolean(cfg.enabled && appPassHash);
    // Sesi pembeli dipertahankan setelah refresh/tutup-buka browser sampai Logout/Kunci manual.
    isAppUnlocked = !appPassEnabled || localStorage.getItem(APP_SESSION_STORAGE_KEY) === '1';
  } catch (e) { appPassHash = ''; appRecoveryHash = ''; autoLockMinutes = 0; appPassEnabled = false; isAppUnlocked = true; }
}

function savePassConfig(enabled, hash, recoveryHash, autoMins) {
  appPassEnabled = Boolean(enabled && hash);
  appPassHash = appPassEnabled ? String(hash) : '';
  appRecoveryHash = appPassEnabled ? String(recoveryHash || '') : '';
  autoLockMinutes = appPassEnabled ? Math.max(0, Number(autoMins) || 0) : 0;
  isAppUnlocked = !appPassEnabled;
  try {
    localStorage.setItem('brilink-app-lock', JSON.stringify({ enabled: appPassEnabled, hash: appPassHash, recoveryHash: appRecoveryHash, autoLockMinutes }));
    if (appPassEnabled) localStorage.setItem(APP_SESSION_STORAGE_KEY, '1');
    else localStorage.removeItem(APP_SESSION_STORAGE_KEY);
  } catch (e) {}
  updateLockUi();
  resetIdleTimer();
}

function resetIdleTimer() {
  if (idleTimerId) { clearTimeout(idleTimerId); idleTimerId = null; }
  if (!appPassEnabled || !isAppUnlocked || autoLockMinutes <= 0) return;
  idleTimerId = setTimeout(() => {
    if (appPassEnabled && isAppUnlocked) {
      persistAppSession(false);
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

  const boundLic = getValidBoundLicense();
  const licenseExpired = Boolean(boundLic && boundLic.expired);
  const adminAccess = isAdminUnlockedSession() || isDesktopAdminDevice();
  const keygen = document.querySelector('.seller-keygen-box');
  if (keygen) keygen.classList.toggle('hidden', !adminAccess);
  if (adminAccess) {
    trialLimitLocked = false;
    isAppUnlocked = true;
  }

  const buyerHasLicense = Boolean(boundLic && !licenseExpired);
  const trialCount = getTrialTransactionCount();
  const trialExhausted = !adminAccess && !buyerHasLicense && !licenseExpired && trialCount >= TRIAL_TX_LIMIT;
  // Langganan habis tidak mengunci seluruh aplikasi: data, transaksi, dan laporan tetap dapat diakses.
  // Pembatasan setelah kedaluwarsa diterapkan khusus saat menambah nasabah baru.
  const subscriptionRequired = !adminAccess && trialExhausted;
  const firstSetupNeeded = buyerHasLicense && !appPassEnabled && !adminAccess;
  const passwordLocked = appPassEnabled && !isAppUnlocked;
  const shouldLock = !adminAccess && (subscriptionRequired || firstSetupNeeded || passwordLocked);

  // Pembatasan pendaftaran nasabah divalidasi tepat saat penyimpanan di save().
  // Data lama tetap dapat dibuka; OWNER dan lisensi aktif tidak dibatasi.
  const saveAndTxBtn = $('saveAndTxBtn');
  if (saveAndTxBtn) {
    saveAndTxBtn.disabled = false;
    saveAndTxBtn.title = '';
  }

  const txSaveBtn = $('txSave');
  if (txSaveBtn) {
    txSaveBtn.title = canUseTransactionFeature()
      ? ''
      : 'Batas 10 transaksi gratis telah digunakan. Silakan berlangganan untuk melanjutkan.';
  }

  syncPlanCardHighlight();
  updateSubscriptionNotice();
  // Aktivasi/perpanjangan tidak ditampilkan terus-menerus di header.
  // Form kode hanya muncul di overlay ketika uji coba habis atau lisensi kedaluwarsa.
  const activateDeviceBtn = $('activateDeviceBtn');
  if (activateDeviceBtn) activateDeviceBtn.classList.add('hidden');
  const ov = $('lockOverlay');
  if (!ov) return;
  ov.classList.toggle('hidden', !shouldLock);

  const trialBanner = $('trialLimitBanner');
  const subBox = $('subscriptionBox');
  const passTitle = $('lockTitle');
  const passDesc = $('lockPassDesc');
  const unlockLabel = document.querySelector('label[for="unlockPassInput"]');

  if (shouldLock) {
    $('buyerFirstSetupBox')?.classList.add('hidden');
    $('recoveryResetBox')?.classList.add('hidden');
    if (subscriptionRequired) {
      if (trialBanner) {
        trialBanner.classList.remove('hidden');
        const msg = $('trialLimitMsg');
        if (msg) msg.textContent = licenseExpired
          ? 'Masa langganan SMART AGENT telah berakhir. Silakan lakukan perpanjangan untuk melanjutkan transaksi. Data nasabah dan riwayat transaksi tetap tersimpan.'
          : `Anda telah menggunakan ${TRIAL_TX_LIMIT} transaksi gratis. Untuk melanjutkan transaksi, silakan pilih paket berlangganan dan hubungi OWNER.`;
      }
      if (subBox) subBox.classList.remove('hidden');
      if ($('passUnlockFields')) $('passUnlockFields').classList.remove('hidden');
      if ($('passUnlockActions')) $('passUnlockActions').classList.remove('hidden');
      if ($('closeSubscriptionBtn')) $('closeSubscriptionBtn').classList.add('hidden');
      if (passTitle) passTitle.textContent = licenseExpired ? 'Masa Langganan Telah Berakhir' : 'Masa Uji Coba Gratis Telah Berakhir';
      if (passDesc) passDesc.textContent = licenseExpired
        ? 'Langganan perangkat ini sudah berakhir. Pilih paket perpanjangan, lakukan pembayaran, lalu masukkan Kode Perpanjangan dari OWNER.'
        : 'Masa uji coba telah habis. Untuk pertama kali berlangganan, pilih paket, lakukan pembayaran, lalu masukkan Kode Aktivasi dari OWNER.';
      if ($('unlockSubmitBtn')) $('unlockSubmitBtn').textContent = licenseExpired ? 'Verifikasi Kode Perpanjangan' : 'Verifikasi Kode Aktivasi';
      if (unlockLabel) unlockLabel.textContent = licenseExpired ? 'Kode Perpanjangan (khusus perangkat ini)' : 'Kode Aktivasi (khusus perangkat ini)';
      if ($('unlockPassInput')) {
        $('unlockPassInput').value = '';
        $('unlockPassInput').type = 'text';
        $('unlockPassInput').placeholder = licenseExpired ? 'Masukkan kode perpanjangan dari OWNER' : 'Masukkan kode aktivasi dari OWNER';
      }
      if ($('toggleRecoveryBtn')) $('toggleRecoveryBtn').classList.add('hidden');
    } else if (firstSetupNeeded) {
      if (trialBanner) trialBanner.classList.add('hidden');
      showBuyerFirstPasswordSetup();
    } else if (passwordLocked) {
      if (trialBanner) trialBanner.classList.add('hidden');
      if (subBox) subBox.classList.add('hidden');
      if ($('passUnlockFields')) $('passUnlockFields').classList.remove('hidden');
      if ($('passUnlockActions')) $('passUnlockActions').classList.remove('hidden');
      if ($('closeSubscriptionBtn')) $('closeSubscriptionBtn').classList.add('hidden');
      if (passTitle) passTitle.textContent = 'Aplikasi Terkunci';
      if (passDesc) passDesc.textContent = 'Masukkan password pribadi untuk melanjutkan penggunaan aplikasi.';
      if ($('unlockSubmitBtn')) $('unlockSubmitBtn').textContent = 'Buka Aplikasi';
      if (unlockLabel) unlockLabel.textContent = 'Password Pribadi';
      if ($('unlockPassInput')) {
        $('unlockPassInput').value = '';
        $('unlockPassInput').type = 'password';
        $('unlockPassInput').placeholder = 'Masukkan password pribadi';
      }
      if ($('toggleRecoveryBtn')) $('toggleRecoveryBtn').classList.toggle('hidden', !appRecoveryHash);
    }
    if ($('unlockErrorMsg')) $('unlockErrorMsg').textContent = '';
  } else {
    if (trialBanner) trialBanner.classList.add('hidden');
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
  persistAppSession(true);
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
  persistAppSession(false);
  updateLockUi();
}

async function handleUnlockSubmit(e) {
  if (e) e.preventDefault();
  const entered = ($('unlockPassInput')?.value || '').trim();
  if (!entered) {
    if ($('unlockErrorMsg')) $('unlockErrorMsg').textContent = `Masukkan password terlebih dahulu (hubungi ${ACTIVATION_WA} jika belum memiliki password).`;
    return;
  }
  const currentLicense = getValidBoundLicense();
  if (appPassEnabled && appPassHash) {
    const h = await hashSecret(entered, 'brilink-pass');
    if (h === appPassHash) {
      persistAppSession(true);
      persistTrialLock(false, '');
      updateLockUi();
      resetIdleTimer();
      showToast('Aplikasi berhasil dibuka.', 'success', 2600);
      return;
    }
  }
  const upperEntered = entered.toUpperCase();
  const curDev = getOrCreateDeviceId();
  if (upperEntered === ADMIN_MASTER_KEY) {
    activateAdminMode(`Perangkat ${curDev} berhasil didaftarkan sebagai OWNER. Generator kode aktivasi siap digunakan.`);
    return;
  }
  if (appPassEnabled && !trialLimitLocked && currentLicense && !currentLicense.expired) {
    if ($('unlockErrorMsg')) $('unlockErrorMsg').textContent = 'Password pribadi salah. Kode aktivasi tidak digunakan untuk login.';
    if ($('unlockPassInput')) $('unlockPassInput').select();
    return;
  }
  if (/^BRK-[A-Z0-9]{6,10}$/.test(upperEntered)) {
    if ($('unlockErrorMsg')) $('unlockErrorMsg').textContent = `"${upperEntered}" adalah ID Perangkat, bukan Kode Aktivasi. Kirim ID Perangkat ke WA ${ACTIVATION_WA}, lalu masukkan Kode Aktivasi (format BRK30-XXXX-XXXX atau BRK365-XXXX-XXXX) yang diberikan admin.`;
    if ($('unlockPassInput')) $('unlockPassInput').select();
    return;
  }
  if (/^BRK(30|365)-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(upperEntered)) {
    const planKey = upperEntered.startsWith('BRK365-') ? 'yearly' : 'monthly';
    const expectedCode = await computeDeviceActivationCode(curDev, planKey);
    if (upperEntered === expectedCode) {
      saveBoundLicense(curDev, planKey, upperEntered);
      // Saat pembelian/aktivasi pertama, password lama yang bersifat opsional
      // tidak boleh menggantikan proses pembuatan password pribadi pembeli.
      if (!currentLicense && appPassEnabled) savePassConfig(false, '', '', 0);
      isAppUnlocked = false;
      persistTrialLock(false, '');
      updateLockUi();
      if (!appPassEnabled) showBuyerFirstPasswordSetup();
      else if ($('unlockErrorMsg')) $('unlockErrorMsg').textContent = 'Lisensi aktif. Masukkan password pribadi Anda.';
      showToast(`Kode aktivasi valid (${LICENSE_PLANS[planKey].label}). Sekarang buat/masukkan password pribadi.`, 'success', 5000);
      return;
    } else {
      const otherKey = planKey === 'yearly' ? 'monthly' : 'yearly';
      const otherCode = await computeDeviceActivationCode(curDev, otherKey);
      if (upperEntered === otherCode) {
        saveBoundLicense(curDev, otherKey, upperEntered);
        if (!currentLicense && appPassEnabled) savePassConfig(false, '', '', 0);
        isAppUnlocked = false;
        persistTrialLock(false, '');
        updateLockUi();
        if (!appPassEnabled) showBuyerFirstPasswordSetup();
        else if ($('unlockErrorMsg')) $('unlockErrorMsg').textContent = 'Lisensi aktif. Masukkan password pribadi Anda.';
        showToast(`Kode aktivasi valid (${LICENSE_PLANS[otherKey].label}). Sekarang buat/masukkan password pribadi.`, 'success', 5000);
        return;
      }
      if ($('unlockErrorMsg')) $('unlockErrorMsg').textContent = `Kode aktivasi tidak sesuai untuk ID HP ini (${curDev}). Pastikan kode dibuat khusus untuk ID HP ini.`;
      if ($('unlockPassInput')) $('unlockPassInput').select();
      return;
    }
  }
  if ($('unlockErrorMsg')) $('unlockErrorMsg').textContent = `Password pribadi salah atau belum sesuai. Gunakan kode pemulihan atau hubungi ${ACTIVATION_WA}.`;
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
    : `<input id="txDetail1" type="text" placeholder="${esc(cfg.placeholder1 || '')}">`;
  // Field nomor rekening, kartu, ID pelanggan, nomor HP, dan meter:
  // inputmode hanya memunculkan keypad angka; value tetap string agar nol di depan tidak hilang.
  const detail2InputMode = type === 'Lainnya' ? '' : ' inputmode="numeric"';
  box.innerHTML = `<div class="field"><label for="txDetail1">${esc(cfg.label1)}</label>${f1}</div><div class="field"><label for="txDetail2">${esc(cfg.label2)}</label><input id="txDetail2" type="text"${detail2InputMode} autocomplete="off" placeholder="${esc(cfg.placeholder2 || '')}"></div>`;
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
      const r = indexedDB.open(DB_NAME, 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('cards')) d.createObjectStore('cards', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('transactions')) d.createObjectStore('transactions', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('rates')) d.createObjectStore('rates', { keyPath: 'type' });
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

async function all(name) {
  if (!db) return memFallback[name].slice();
  try { return await req(store(name).getAll()); } catch (e) { db = null; return memFallback[name].slice(); }
}

async function getOne(name, key) {
  if (!db) {
    const pk = name === 'rates' ? 'type' : 'id';
    return memFallback[name].find(x => x[pk] === key) || null;
  }
  try { return await req(store(name).get(key)); } catch (e) {
    db = null;
    const pk = name === 'rates' ? 'type' : 'id';
    return memFallback[name].find(x => x[pk] === key) || null;
  }
}

async function put(name, v) {
  const pk = name === 'rates' ? 'type' : 'id';
  const idx = memFallback[name].findIndex(x => x[pk] === v[pk]);
  if (idx >= 0) memFallback[name][idx] = v; else memFallback[name].push(v);
  if (!db) return v[pk];
  try { return await req(store(name, 'readwrite').put(v)); } catch (e) { db = null; return v[pk]; }
}

async function del(name, id) {
  const pk = name === 'rates' ? 'type' : 'id';
  memFallback[name] = memFallback[name].filter(x => x[pk] !== id);
  if (!db) return;
  try { await req(store(name, 'readwrite').delete(id)); } catch (e) { db = null; }
}

async function clearStore(name) {
  memFallback[name] = [];
  if (!db) return;
  try { await req(store(name, 'readwrite').clear()); } catch (e) { db = null; }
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
  const allowed = ['all', 'cards', 'rates', 'transactions', 'report'];
  activeRightTab = allowed.includes(tab) ? tab : 'all';
  document.querySelectorAll('[data-right-tab]').forEach(btn => {
    const isActive = btn.dataset.rightTab === activeRightTab;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', String(isActive));
  });
  const panels = {
    cards: $('savedCardsPanel'),
    rates: $('commissionPanel'),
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
  const saveAndTxBtn = $('saveAndTxBtn');
  const cancelBtn = $('cancelEditBtn');
  const isEdit = (cardFormMode === 'edit' && Boolean(currentCardId));
  if (badge) {
    badge.textContent = isEdit ? 'Mode: Edit Data Nasabah' : 'Mode: Tambah Nasabah Baru';
    badge.classList.toggle('edit-mode', isEdit);
  }
  if (saveAndTxBtn) {
    saveAndTxBtn.textContent = isEdit ? 'Simpan Perubahan & Kembali ke Transaksi' : 'Simpan & Lanjut Transaksi';
  }
  if (cancelBtn) {
    cancelBtn.classList.toggle('hidden', !isEdit);
  }
  updateLockUi();
}

function resetFormForNextNewCustomer(keepStoreIdentity = true) {
  const cur = values();
  currentCardId = null;
  cardFormMode = 'new';
  checkedMarks = [];
  const nextVals = {
    bankIdentity: keepStoreIdentity ? cur.bankIdentity : '',
    bankOther: keepStoreIdentity ? cur.bankOther : '',
    storeName: keepStoreIdentity ? cur.storeName : '',
    agent: keepStoreIdentity ? cur.agent : '',
    agentNo: keepStoreIdentity ? cur.agentNo : '',
    address: keepStoreIdentity ? cur.address : '',
    customer: '',
    phone: '',
    count: keepStoreIdentity ? (cur.count || '30') : '30',
    theme: keepStoreIdentity ? (cur.theme || 'classic') : 'classic',
    reward: keepStoreIdentity ? (cur.reward || 'Kumpulkan tanda sesuai ketentuan agen') : 'Kumpulkan tanda sesuai ketentuan agen',
    slogan: keepStoreIdentity ? (cur.slogan || 'Terima kasih telah menjadi nasabah kami') : 'Terima kasih telah menjadi nasabah kami'
  };
  fields.forEach(k => { const el = $(k); if (el) el.value = nextVals[k] ?? ''; });
  updateBankOtherVisibility();
  updateCardFormModeUi();
  render();
  updateChecklistStatus();
  updateActiveCustomerBadge();
  renderCustomerHistory();
}

function fill(v, mode) {
  currentCardId = v.id || null;
  if (mode === 'edit' || mode === 'new') {
    cardFormMode = mode;
  } else {
    cardFormMode = currentCardId ? 'edit' : 'new';
  }
  const maxCount = Number(v.count || 30);
  checkedMarks = Array.isArray(v.checkedMarks)
    ? [...new Set(v.checkedMarks.map(Number).filter(n => n >= 1 && n <= maxCount))].sort((a, b) => a - b)
    : [];
  fields.forEach(k => {
    const el = $(k);
    if (el) el.value = v[k] ?? (k === 'count' ? '30' : k === 'theme' ? 'classic' : k === 'reward' ? 'Kumpulkan tanda sesuai ketentuan agen' : k === 'slogan' ? 'Terima kasih telah menjadi nasabah kami' : '');
  });
  updateBankOtherVisibility();
  updateCardFormModeUi();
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
  if ($('vBank')) $('vBank').textContent = (v.bankIdentity === 'Bank lainnya' ? v.bankOther : v.bankIdentity) || 'Identitas bank belum dipilih';
  if ($('vAgent')) $('vAgent').textContent = 'Agen: ' + (v.agent || '—');
  if ($('vAddress')) $('vAddress').textContent = v.address || 'Alamat agen';
  if ($('vCustomer')) $('vCustomer').textContent = v.customer || 'Nama Nasabah';
  if ($('vAgentNo')) $('vAgentNo').textContent = v.agentNo || '—';
  if ($('vPhone')) $('vPhone').textContent = v.phone || '—';
  if ($('vCycleTarget')) $('vCycleTarget').textContent = `${checkedMarks.length} / ${max} Transaksi`;
  if ($('vReward')) $('vReward').textContent = v.reward;
  if ($('vSlogan')) $('vSlogan').textContent = v.slogan;
  if ($('card')) $('card').className = 'card ' + (v.theme === 'classic' ? '' : v.theme);
  if ($('rewardClaimBanner')) {
    $('rewardClaimBanner').classList.toggle('hidden', !(currentCardId && isFull));
    if ($('rewardClaimText')) {
      $('rewardClaimText').textContent = `🎁 Target tercapai (${max}/${max} transaksi)! Reward "${v.reward || 'sesuai ketentuan agen'}" siap diserahkan ke ${v.customer || 'nasabah'}.`;
    }
  }
  if ($('marks')) {
    $('marks').innerHTML = Array.from({ length: max }, (_, i) => {
      const n = i + 1;
      const checked = checkedMarks.includes(n);
      return `<button type="button" class="mark ${checked ? 'checked locked' : 'auto-locked'}" data-mark="${n}" aria-pressed="${checked}" title="${checked ? 'Sudah terisi otomatis dari transaksi' : 'Terkunci — otomatis terisi 1 kotak setiap kali simpan transaksi'}">${checked ? '✓' : n}</button>`;
    }).join('');
  }
  if ($('checkedCount')) $('checkedCount').textContent = `${checkedMarks.length} dari ${max} tanda`;
  if ($('resetChecklistBtn')) { $('resetChecklistBtn').classList.toggle('hidden', !(currentCardId && isFull)); }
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

async function selectActiveCustomerById(id, switchToTx = false, mode = 'edit') {
  if (!id) return;
  const c = await getOne('cards', id);
  if (!c) return;
  if (switchToTx) {
    // Pilih nasabah untuk transaksi tanpa mengisi ulang form identitas.
    // Form tetap terbuka; setelah pendaftaran, kolom nama/HP tetap kosong untuk nasabah berikutnya.
    currentCardId = c.id;
    cardFormMode = 'new';
    const maxCount = Number(c.count || 30);
    checkedMarks = Array.isArray(c.checkedMarks)
      ? [...new Set(c.checkedMarks.map(Number).filter(n => n >= 1 && n <= maxCount))].sort((a, b) => a - b)
      : [];
    setCardFormExpanded(true);
    updateCardFormModeUi();
    render();
    updateChecklistStatus();
    updateActiveCustomerBadge();
    await renderCustomerHistory();
    setRightTab('transactions');
    if ($('txCustomer')) $('txCustomer').value = id;
    await updateSuggestedRates();
    $('txType')?.focus();
  } else {
    fill(c, mode);
    if (mode === 'edit') setCardFormExpanded(true);
  }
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
  // Kapasitas kartu unlimited. Status langganan hanya memengaruhi tombol tambah nasabah.
  updateLockUi();
}

async function save(options = {}) {
  try {
    const v = values();
    saveStoreProfile(v);
    if (!v.storeName || !v.agent || !v.customer) {
      const missing = [];
      if (!v.storeName) missing.push('Nama toko');
      if (!v.agent) missing.push('Nama agen');
      if (!v.customer) missing.push('Nama nasabah');
      setCardFormExpanded(true);
      showToast('Mohon isi: ' + missing.join(', ') + '.', 'error');
      return;
    }
    const allCards = await all('cards');
    const isEditing = (cardFormMode === 'edit' && Boolean(currentCardId) && allCards.some(c => c.id === currentCardId));
    const adminAccess = isAdminUnlockedSession() || isDesktopAdminDevice();
    const hasLicense = hasUsableBuyerLicense();
    const boundLicense = getValidBoundLicense();
    if (!isEditing && !adminAccess && boundLicense?.expired) {
      showToast('Masa langganan telah habis. Data dan laporan tetap dapat dibuka, tetapi penambahan nasabah memerlukan perpanjangan.', 'warn', 6500);
      updateSubscriptionNotice();
      return;
    }
    if (!isEditing && !adminAccess && !hasLicense) {
      const registeredCount = getTrialCustomerCount(allCards);
      if (registeredCount >= TRIAL_CUSTOMER_LIMIT) {
        showTrialCustomerLimitNotice();
        showToast(`Batas ${TRIAL_CUSTOMER_LIMIT} nasabah gratis telah tercapai. Silakan berlangganan untuk menambahkan nasabah baru.`, 'warn', 6000);
        return;
      }
    }
    const id = isEditing ? currentCardId : genId('card');
    const old = isEditing ? (await getOne('cards', id)) : null;
    const maxCount = Number(v.count || 30);
    const oldMarks = Array.isArray(old?.checkedMarks) ? old.checkedMarks.map(Number) : [];
    const mergedMarks = isEditing ? [...new Set([...oldMarks, ...checkedMarks])].filter(n => n >= 1 && n <= maxCount).sort((a, b) => a - b) : [];
    const item = { ...v, id, checkedMarks: mergedMarks, completedCycles: Number(old?.completedCycles) || 0, isSample: false, updatedAt: Date.now() };
    await put('cards', item);
    let reachedCustomerLimit = false;
    if (!isEditing && !adminAccess && !hasLicense) {
      const newCount = getTrialCustomerCount(allCards) + 1;
      setTrialCustomerCount(newCount);
      reachedCustomerLimit = newCount >= TRIAL_CUSTOMER_LIMIT;
    }
    const savedName = v.customer;
    // Simpan profil toko secara terpisah agar tetap terisi setelah refresh dan setelah form nasabah dikosongkan.
    saveStoreProfile(v);
    resetFormForNextNewCustomer(true);
    await refresh();
    await fillCustomerOptions(id);
    if (options.goToTx) {
      await selectActiveCustomerById(id, true, 'view');
      showToast(`Data "${savedName}" tersimpan. Silakan lanjut catat transaksinya.`, 'success', 4200);
    } else {
      $('customer')?.focus();
      showToast(isEditing ? `Perubahan data "${savedName}" disimpan. Form siap input nasabah baru.` : `Data "${savedName}" tersimpan! Form otomatis siap untuk input nasabah baru.`, 'success', 3800);
    }
    // Beri tahu tepat setelah nasabah ke-10 berhasil disimpan. Dialog dapat ditutup;
    // pendaftaran nasabah ke-11 tetap diblokir sampai lisensi diaktifkan.
    if (reachedCustomerLimit) {
      showTrialCustomerLimitNotice();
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

async function initFinance() {
  const rates = await all('rates');
  const defaults = TX_TYPES.map(type => ({ type, commission: 0, adminFee: 0 }));
  for (const r of defaults) if (!rates.some(x => x.type === r.type)) await put('rates', r);
  if ($('txType')) $('txType').innerHTML = TX_TYPES.map(t => `<option>${esc(t)}</option>`).join('');
  if ($('txFilterType')) {
    $('txFilterType').innerHTML = '<option value="ALL">Semua jenis transaksi</option>' + TX_TYPES.map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join('');
  }
  if ($('rateRows')) {
    $('rateRows').innerHTML = (await all('rates')).sort((a, b) => TX_TYPES.indexOf(a.type) - TX_TYPES.indexOf(b.type)).map(r => `<div class="rate-row"><strong class="rate-title">${esc(r.type)}</strong><div class="rate-inputs"><label class="rate-sub"><span>Komisi agen (Rp)</span><input type="number" min="0" step="100" data-rate-com="${esc(r.type)}" value="${Number(r.commission) || 0}" aria-label="Komisi agen ${esc(r.type)}"></label><label class="rate-sub"><span>Biaya admin nasabah (Rp)</span><input type="number" min="0" step="100" data-rate-adm="${esc(r.type)}" value="${Number(r.adminFee) || 0}" aria-label="Biaya admin nasabah ${esc(r.type)}"></label></div></div>`).join('');
  }
  if ($('txDate')) $('txDate').value = localToday();
  if ($('reportDate')) $('reportDate').value = localToday();
  if ($('reportStartDate')) $('reportStartDate').value = localToday();
  if ($('reportEndDate')) $('reportEndDate').value = localToday();
  renderTxDynamicFields();
  await fillCustomerOptions(currentCardId || '');
  await updateSuggestedRates();
  await renderTransactions();
  await renderCustomerHistory();
  await renderReport();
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
  updateLockUi();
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
}

async function saveRates() {
  const comMap = {};
  const admMap = {};
  for (const el of document.querySelectorAll('[data-rate-com]')) comMap[el.dataset.rateCom] = Math.max(0, Number(el.value) || 0);
  for (const el of document.querySelectorAll('[data-rate-adm]')) admMap[el.dataset.rateAdm] = Math.max(0, Number(el.value) || 0);
  for (const type of TX_TYPES) {
    await put('rates', { type, commission: comMap[type] || 0, adminFee: admMap[type] || 0 });
  }
  await updateSuggestedRates();
  showToast('Tarif komisi & biaya admin tersimpan.', 'success');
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

function buildReceiptWaText(ctx) {
  const { item, storeName, agentName, agentNo, address, markResult } = ctx;
  const det = formatTxDetail(item);
  const amt = Number(item.amount) || 0;
  const adm = Number(item.adminFee) || 0;
  const com = Number(item.commission) || 0;
  const totalBiaya = amt + adm + com;
  const lines = [
    `*BUKTI CATATAN TRANSAKSI*`,
    `*${storeName}*`,
    `Agen: ${agentName}${agentNo ? ` (${agentNo})` : ''}`,
    ...(address ? [address] : []),
    `Tanggal: ${item.date}`,
    `--------------------------------`,
    `Nasabah: *${item.customerName || '—'}*`,
    `Jenis: ${item.type}`,
    ...(det ? [`Tujuan / Ket.: ${det}`] : []),
    `Nominal: ${money(amt)}`,
    `Biaya Admin: ${money(adm)}`,
    `Komisi Agen: ${money(com)}`,
    `*Total Biaya: ${money(totalBiaya)}*`,
    ...(markResult ? [`Progres Kartu: ${markResult.total}/${markResult.max}`] : []),
    `--------------------------------`,
    `_Catatan transaksi agen (bukan struk resmi bank)._`
  ];
  return lines.join('\n');
}

function buildReceiptHtml(item, card, markResult) {
  const storeName = ($('storeName')?.value || '').trim() || card.storeName || 'NAMA TOKO';
  const agentName = ($('agent')?.value || '').trim() || card.agent || '—';
  const agentNo = ($('agentNo')?.value || '').trim() || card.agentNo || '';
  const address = ($('address')?.value || '').trim() || card.address || '';
  const phone = card.phone || ($('phone')?.value || '').trim() || '';
  const trxCode = item.trxCode || `TRX-${String(item.date || localToday()).replace(/-/g, '')}-${String(item.id || '').slice(-4).toUpperCase()}`;
  const issuedAt = new Date(item.createdAt || Date.now()).toLocaleString('id-ID');
  lastReceiptContext = { item, card, markResult, storeName, agentName, agentNo, address, phone, trxCode, issuedAt };
  const det = formatTxDetail(item);
  const amt = Number(item.amount) || 0;
  const adm = Number(item.adminFee) || 0;
  const com = Number(item.commission) || 0;
  const totalBiaya = amt + adm + com;
  return `<div class="receipt-box"><div class="receipt-head"><strong>${esc(storeName)}</strong><small>Agen: ${esc(agentName)}${agentNo ? ` (${esc(agentNo)})` : ''}</small>${address ? `<small>${esc(address)}</small>` : ''}<small>Bukti Catatan Transaksi · ${esc(item.date)}</small><small>Kode: <b>${esc(trxCode)}</b> · ${esc(issuedAt)}</small></div><div class="receipt-rows"><div><span>Nasabah</span><b>${esc(item.customerName || '—')}</b></div><div><span>Jenis</span><b>${esc(item.type)}</b></div>${det ? `<div><span>Tujuan / Ket.</span><b>${esc(det)}</b></div>` : ''}<div><span>Nominal</span><b>${money(amt)}</b></div><div><span>Biaya Admin</span><b>${money(adm)}</b></div><div><span>Komisi Agen</span><b>${money(com)}</b></div><div class="receipt-total"><span>Total Biaya</span><b>${money(totalBiaya)}</b></div><div><span>Progres Kartu</span><b>${markResult ? `${markResult.total}/${markResult.max}` : '—'}</b></div></div><p class="receipt-foot">Dokumen catatan transaksi agen (bukan struk resmi bank).</p></div>`;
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
      const { item, storeName, agentName, agentNo, address, markResult, trxCode, issuedAt } = ctx;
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

      const headerH = 158 + addrLines.length * 25;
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
      c.fillText(`${storeName || 'SMART AGENT'} · ${codeStr}`, 0, 0);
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
  const fmt = ($('receiptFormatSelect')?.value || 'jpeg').toLowerCase();
  if (fmt === 'pdf') {
    return {
      blob: buildReceiptPdfBlob(ctx),
      fileName: getReceiptFileName(ctx, 'pdf'),
      mime: 'application/pdf',
      label: 'PDF'
    };
  }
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
  const phoneWa = normalizeWaPhone(ctx.phone);

  // Bagikan file struk saja: tanpa caption/pesan teks tambahan.
  try {
    if (typeof File !== 'undefined' && navigator.share) {
      const fileObj = new File([asset.blob], asset.fileName, { type: asset.mime });
      if (!navigator.canShare || navigator.canShare({ files: [fileObj] })) {
        await navigator.share({ files: [fileObj] });
        showToast(`Struk ${asset.label} berhasil dibagikan tanpa pesan tambahan.`, 'success', 4500);
        return;
      }
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return;
  }

  // Fallback: simpan gambar lalu buka WhatsApp kosong agar pengguna melampirkan gambar.
  triggerBlobDownload(asset.blob, asset.fileName);
  const waUrl = phoneWa
    ? `https://wa.me/${phoneWa}`
    : 'https://api.whatsapp.com/send';
  window.open(waUrl, '_blank', 'noopener,noreferrer');
  if (!phoneWa) {
    showToast(`Struk ${asset.label} diunduh. Pilih kontak di WhatsApp lalu lampirkan gambar tersebut; tidak ada teks tambahan.`, 'info', 6000);
  } else {
    showToast(`Struk ${asset.label} diunduh. WhatsApp nasabah dibuka; lampirkan gambar tersebut. Tidak ada teks tambahan.`, 'success', 6000);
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
  if (!canUseTransactionFeature()) {
    updateLockUi();
    showToast('Batas 10 transaksi gratis telah digunakan. Silakan berlangganan untuk melanjutkan transaksi.', 'warn', 6000);
    return;
  }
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
    if (currentCardId !== customerId) { fill(card, 'view'); setCardFormExpanded(false); }
    const detailText = [detailPrimary, detailSecondary].filter(Boolean).join(' · ');
    const trxCode = `TRX-${date.replace(/-/g, '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const item = { id: genId('tx'), trxCode, customerId, customerName: card.customer || '', type, detailPrimary, detailSecondary, detailText, date, amount, adminFee, commission, createdAt: Date.now() };
    await put('transactions', item);
    if (!isAdminUnlockedSession() && !isDesktopAdminDevice() && !hasUsableBuyerLicense()) {
      setTrialTransactionCount(getTrialTransactionCount() + 1);
    }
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
    updateLockUi();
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
          return `<tr><td>${esc(t.date)}</td><td>${esc(t.customerName)}</td><td><strong>${esc(t.type)}</strong>${det ? `<small class="tx-sub">${esc(det)}</small>` : ''}</td><td class="num">${money(t.amount)}</td><td class="num">${money(adm)}</td><td class="num">${money(com)}</td><td class="num"><b>${money(tot)}</b></td><td><button type="button" class="mini-danger" data-txdel="${t.id}">Hapus</button></td></tr>`;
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
  const storeEl = $('storeName'), agentEl = $('agent'), agentNoEl = $('agentNo'), addrEl = $('address'), periodEl = $('reportPeriod'), rangeEl = $('reportRange');
  if (!$('reportPrintTitle')) return;
  const storeName = (storeEl?.value || '').trim() || 'NAMA TOKO';
  const agentName = (agentEl?.value || '').trim() || '—';
  const agentNo = (agentNoEl?.value || '').trim();
  const address = (addrEl?.value || '').trim();
  const periodMap = { daily: 'Harian', weekly: 'Mingguan', monthly: 'Bulanan', yearly: 'Tahunan', custom: 'Rentang Tanggal' };
  const periodLabel = periodMap[periodEl?.value || 'daily'] || 'Harian';
  const rangeText = (rangeEl?.textContent || '').trim() || localToday();
  $('reportPrintTitle').textContent = 'Laporan Transaksi & Komisi — SMART AGENT';
  if ($('reportPrintStore')) {
    $('reportPrintStore').textContent = `${storeName} · Agen: ${agentName}${agentNo ? ` (${agentNo})` : ''}`;
  }
  $('reportPrintMeta').textContent = `${address ? `Alamat: ${address} · ` : ''}Periode ${periodLabel}: ${rangeText} · Dicetak: ${new Date().toLocaleString('id-ID')}`;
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
  const storeName = ($('storeName')?.value || '').trim() || 'SMART AGENT';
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
  lines.push(`_Ringkasan laporan dari SMART AGENT._`);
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

async function sendReportViaWa() {
  const target = getSelectedReportTarget();
  if (target.mode === 'both') {
    await sendReportToBothWa();
    return;
  }
  if (!lastReportData) {
    await renderReport();
  }
  if (!lastReportData) {
    showToast('Belum ada data laporan untuk dikirim.', 'warn');
    return;
  }
  const blob = buildReportPdfBlob(lastReportData);
  const fileName = getReportFileName();
  triggerBlobDownload(blob, fileName);
  const caption = buildPdfWaCaption(fileName, target.roleLabel);
  const status = await shareOrOpenPdfOnWa(target.waPhone, fileName, blob, caption);
  if (status === 'aborted') return;
  if (status === 'shared_file') {
    showToast(`File PDF "${fileName}" diunduh dan dibagikan ke WhatsApp.`, 'success', 4500);
    return;
  }
  if (!target.waPhone) {
    showToast(`File PDF "${fileName}" terunduh — pilih kontak tujuan di WhatsApp lalu lampirkan file PDF tersebut.`, 'info', 5500);
  } else {
    showToast(`File PDF "${fileName}" terunduh & WhatsApp ${target.roleLabel} (${target.rawPhone}) dibuka — lampirkan file PDF tersebut.`, 'success', 5500);
  }
}

async function sendReportToBothWa() {
  const ownerNorm = normalizeWaPhone(ownerWaPhone);
  const staffNorm = normalizeWaPhone(staffWaPhone);
  if (!ownerNorm && !staffNorm) {
    showToast('Isi nomor HP Pemilik dan/atau HP Karyawan/Yang Kerja terlebih dahulu.', 'warn', 4500);
    return;
  }
  if (!lastReportData) {
    await renderReport();
  }
  if (!lastReportData) {
    showToast('Belum ada data laporan untuk dikirim.', 'warn');
    return;
  }
  const blob = buildReportPdfBlob(lastReportData);
  const fileName = getReportFileName();
  triggerBlobDownload(blob, fileName);

  if (ownerNorm && staffNorm) {
    const capOwner = buildPdfWaCaption(fileName, `Pemilik (${ownerWaPhone})`);
    const capStaff = buildPdfWaCaption(fileName, `Karyawan / Yang Kerja (${staffWaPhone})`);
    window.open(openWaForText(ownerNorm, capOwner), '_blank', 'noopener,noreferrer');
    setTimeout(() => {
      window.open(openWaForText(staffNorm, capStaff), '_blank', 'noopener,noreferrer');
    }, 500);
    showToast(`File PDF "${fileName}" terunduh! WhatsApp Pemilik & Karyawan dibuka — lampirkan file PDF di masing-masing chat.`, 'success', 6000);
  } else if (ownerNorm) {
    const capOwner = buildPdfWaCaption(fileName, `Pemilik (${ownerWaPhone})`);
    await shareOrOpenPdfOnWa(ownerNorm, fileName, blob, capOwner);
    showToast(`File PDF "${fileName}" terunduh & WhatsApp Pemilik (${ownerWaPhone}) dibuka — lampirkan file PDF.`, 'info', 5000);
  } else {
    const capStaff = buildPdfWaCaption(fileName, `Karyawan / Yang Kerja (${staffWaPhone})`);
    await shareOrOpenPdfOnWa(staffNorm, fileName, blob, capStaff);
    showToast(`File PDF "${fileName}" terunduh & WhatsApp Karyawan/Yang Kerja (${staffWaPhone}) dibuka — lampirkan file PDF.`, 'info', 5000);
  }
}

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
  drawText('Laporan Transaksi & Komisi — SMART AGENT', marginL, y, { size: 12.5, bold: true, color: [0.04, 0.36, 0.66] });
  y -= 15;
  drawText(`${storeName}  |  Agen: ${agentName} (${agentNo})`, marginL, y, { size: 10.5, bold: true, color: [0.07, 0.1, 0.16] });
  y -= 13;
  const addrLines = wrapPdfByWidth(`Alamat: ${address}   |   Periode ${periodLabel}: ${rangeLabel}`, contentW, 8.8, false);
  for (const al of addrLines) {
    drawText(al, marginL, y, { size: 8.8, bold: false, color: [0.24, 0.3, 0.38] });
    y -= 11.5;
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
    drawText(`Dicetak melalui SMART AGENT · ${new Date().toLocaleString('id-ID')}`, marginL, y, { size: 7.5, bold: false, color: [0.42, 0.48, 0.56] });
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
  return `laporan-smart-agent-${period}-${suffix}.pdf`;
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
  const storeName = ($('storeName')?.value || '').trim() || 'SMART AGENT';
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
}

async function exportData() {
  const payload = {
    app: 'SMART AGENT',
    version: '0.7.0',
    exportedAt: new Date().toISOString(),
    teamContacts: { ownerWa: ownerWaPhone, staffWa: staffWaPhone, defaultMode: reportRecipientMode },
    cards: await all('cards'),
    transactions: await all('transactions'),
    rates: await all('rates')
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerBlobDownload(blob, `smart-agent-backup-${localToday()}.json`);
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
    const currentCards = await all('cards');
    const currentIds = new Set(currentCards.map(card => card.id));
    const addsNewCustomers = incomingCards.some(card => card && card.id && !currentIds.has(card.id));
    const importLicense = getLicenseTimeState();
    const importAdmin = isAdminUnlockedSession() || isDesktopAdminDevice();
    if (addsNewCustomers && !importAdmin && (!importLicense.license || importLicense.expired)) {
      showToast('Restore ini berisi nasabah baru. Aktifkan/perpanjang langganan terlebih dahulu, atau masuk sebagai OWNER untuk pemulihan data.', 'warn', 6500);
      return;
    }
    if (!confirm(`Pulihkan ${incomingCards.length} kartu, ${incomingTxs.length} transaksi, dan ${incomingRates.length} tarif dari file backup? Data lama akan diganti.`)) return;
    await clearStore('cards');
    await clearStore('transactions');
    await clearStore('rates');
    for (const c of incomingCards) if (c && c.id) await put('cards', c);
    for (const t of incomingTxs) if (t && t.id) await put('transactions', t);
    for (const r of incomingRates) if (r && r.type) await put('rates', r);
    if (parsed.teamContacts) {
      ownerWaPhone = String(parsed.teamContacts.ownerWa || '').trim();
      staffWaPhone = String(parsed.teamContacts.staffWa || '').trim();
      if (['owner', 'staff', 'both'].includes(parsed.teamContacts.defaultMode)) reportRecipientMode = parsed.teamContacts.defaultMode;
      try { localStorage.setItem('brilink-team-wa-v055', JSON.stringify({ ownerWa: ownerWaPhone, staffWa: staffWaPhone, defaultMode: reportRecipientMode })); } catch (err2) {}
      loadTeamContacts();
    }
    currentCardId = incomingCards[0]?.id || null;
    await initFinance();
    await refresh();
    if (currentCardId) { const first = await getOne('cards', currentCardId); if (first) fill(first, 'edit'); }
    showToast('Data berhasil dipulihkan dari backup JSON.', 'success', 4000);
  } catch (err) {
    showToast('Gagal membaca file backup: ' + err.message, 'error', 4500);
  }
}

function handleDelegatedClick(e) {
  const rawTarget = e.target;
  const target = (rawTarget && rawTarget.nodeType === 1) ? rawTarget : rawTarget?.parentElement;
  if (!target || typeof target.closest !== 'function') return;

  if (target.closest('#appBrandTitle')) {
    ownerSecretTapCount += 1;
    if (ownerSecretTapTimer) clearTimeout(ownerSecretTapTimer);
    ownerSecretTapTimer = setTimeout(() => { ownerSecretTapCount = 0; ownerSecretTapTimer = null; }, 2200);
    if (ownerSecretTapCount >= 5) {
      ownerSecretTapCount = 0;
      if (ownerSecretTapTimer) clearTimeout(ownerSecretTapTimer);
      ownerSecretTapTimer = null;
      promptHiddenOwnerAccess();
    }
    return;
  }

  if (target.closest('#ownerModeBtn')) { promptHiddenOwnerAccess(); return; }

  const wsBtn = target.closest('[data-ws-theme]');
  if (wsBtn) { applyWorkspaceTheme(wsBtn.dataset.wsTheme); return; }

  const tabBtn = target.closest('[data-right-tab]');
  if (tabBtn) { setRightTab(tabBtn.dataset.rightTab); return; }

  if (target.closest('#toggleCardFormBtn')) { setCardFormExpanded(!cardFormExpanded); return; }
  if (target.closest('#toggleChecklistBtn')) { setChecklistExpanded(!checklistExpanded); return; }
  if (target.closest('#clearCardSearch')) { cardSearchQuery = ''; if ($('cardSearch')) $('cardSearch').value = ''; refresh(); return; }
  if (target.closest('#txFilterReset')) {
    txSearchQuery = ''; txTypeFilter = 'ALL'; txDateFilter = '';
    if ($('txSearch')) $('txSearch').value = '';
    if ($('txFilterType')) $('txFilterType').value = 'ALL';
    if ($('txFilterDate')) $('txFilterDate').value = '';
    renderTransactions();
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
  if (target.closest('#saveBuyerFirstPasswordBtn')) { handleBuyerFirstPasswordSetup(); return; }
  if (target.closest('#removePassBtn')) { handleRemovePass(); return; }
  if (target.closest('#lockAppNowBtn')) { handleLockAppNow(); return; }
  if (target.closest('#unlockSubmitBtn')) { handleUnlockSubmit(e); return; }
  if (target.closest('#activateDeviceBtn')) {
    if (isAdminUnlockedSession()) return;
    const ov = $('lockOverlay');
    if (ov) ov.classList.remove('hidden');
    $('trialLimitBanner')?.classList.add('hidden');
    $('subscriptionBox')?.classList.remove('hidden');
    $('passUnlockFields')?.classList.remove('hidden');
    $('passUnlockActions')?.classList.remove('hidden');
    $('buyerFirstSetupBox')?.classList.add('hidden');
    $('recoveryResetBox')?.classList.add('hidden');
    $('closeSubscriptionBtn')?.classList.remove('hidden');
    if ($('lockTitle')) $('lockTitle').textContent = 'Aktivasi Perangkat Pembeli';
    if ($('lockPassDesc')) $('lockPassDesc').textContent = 'Kirim ID perangkat kepada OWNER. Setelah menerima kode, masukkan kode aktivasi di bawah untuk memverifikasi perangkat ini.';
    const label = document.querySelector('label[for="unlockPassInput"]');
    if (label) label.textContent = 'Kode Aktivasi dari OWNER';
    if ($('unlockSubmitBtn')) $('unlockSubmitBtn').textContent = 'Verifikasi & Aktivasi';
    if ($('unlockPassInput')) {
      $('unlockPassInput').value = '';
      $('unlockPassInput').type = 'text';
      $('unlockPassInput').placeholder = 'Masukkan kode aktivasi dari OWNER';
      $('unlockPassInput').focus();
    }
    if ($('buyerDeviceIdDisplay')) $('buyerDeviceIdDisplay').textContent = getOrCreateDeviceId();
    if ($('unlockErrorMsg')) $('unlockErrorMsg').textContent = '';
    syncPlanCardHighlight();
    return;
  }
  if (target.closest('#openSubscriptionBtn')) {
    const ov = $('lockOverlay');
    if (ov) ov.classList.remove('hidden');
    $('subscriptionBox')?.classList.remove('hidden');
    $('trialLimitBanner')?.classList.add('hidden');
    $('passUnlockFields')?.classList.remove('hidden');
    $('passUnlockActions')?.classList.remove('hidden');
    if ($('lockTitle')) $('lockTitle').textContent = 'Aktivasi / Perpanjangan Langganan';
    if ($('lockPassDesc')) $('lockPassDesc').textContent = 'Pilih paket, lakukan pembayaran, lalu masukkan kode aktivasi yang diberikan admin.';
    if ($('unlockErrorMsg')) $('unlockErrorMsg').textContent = '';
    if ($('buyerDeviceIdDisplay')) $('buyerDeviceIdDisplay').textContent = getOrCreateDeviceId();
    syncPlanCardHighlight();
    return;
  }
  if (target.closest('#closeSubscriptionBtn')) {
    const ov = $('lockOverlay');
    if (ov && !(appPassEnabled && !isAppUnlocked)) ov.classList.add('hidden');
    else if (ov) { $('subscriptionBox')?.classList.add('hidden'); }
    return;
  }
  if (target.closest('#copyRekBtn')) { copyTargetAccountNumber(); return; }
  if (target.closest('#copyDeviceIdBtn')) { copyBuyerDeviceId(); return; }
  if (target.closest('#generateBuyerCodeBtn')) { handleGenerateBuyerCode(); return; }
  if (target.closest('#copyGeneratedCodeBtn')) { if (!isAdminUnlockedSession()) { showToast('Hanya OWNER yang dapat menyalin kode aktivasi.', 'error'); return; } copyTextWithToast($('generatedCodeText')?.textContent || '', 'Kode Aktivasi 1 HP'); return; }
  if (target.closest('#copyBuyerMsgBtn')) { copyBuyerActivationReply(); return; }
  if (target.closest('#sendPaymentProofWaBtn')) { sendPaymentProofToAdminWa(); return; }
  if (target.closest('#toggleRecoveryBtn')) { $('recoveryResetBox')?.classList.toggle('hidden'); return; }
  if (target.closest('#recoveryResetBtn')) { handleRecoveryResetPass(); return; }
  if (target.closest('#resetChecklistBtn')) { resetCompletedCycle(); return; }
  if (target.closest('#saveAndTxBtn')) { save({ goToTx: true }); return; }
  if (target.closest('#printBtn')) { triggerPrint('card'); return; }
  if (target.closest('#reportPrintBtn')) { triggerPrint('report'); return; }
  if (target.closest('#reportPdfDownloadBtn')) { downloadReportPdfOnly(); return; }
  if (target.closest('#reportWaBtn')) { sendReportViaWa(); return; }
  if (target.closest('#cancelEditBtn')) {
    resetFormForNextNewCustomer(true);
    $('customer')?.focus();
    showToast('Edit dibatalkan. Form kembali ke mode input nasabah baru.', 'info');
    return;
  }
  if (target.closest('#rateSave')) { saveRates(); return; }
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
  if (loadBtn) { selectActiveCustomerById(loadBtn.dataset.load, true, 'view'); return; }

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

function updateAgentNoPlaceholder() {
  const bank = $('bankIdentity')?.value || '';
  const prefixes = {
    'BRI / BRILink': 'BRI',
    'BNI / Agen46': 'BNI',
    'Mandiri Agen': 'MANDIRI',
    'BSI Agen': 'BSI',
    'BCA / Agen': 'BCA'
  };
  // Bank lain atau pilihan yang belum ditentukan memakai format netral.
  const prefix = prefixes[bank] || (bank === 'Bank lainnya' ? 'AGEN' : 'NO-AGEN');
  const input = $('agentNo');
  if (input) {
    input.placeholder = `${prefix}-001`;
    input.title = `Contoh nomor agen untuk ${bank || 'bank yang dipilih'}: ${prefix}-001`;
    input.setAttribute('aria-label', `Nomor agen, contoh ${prefix}-001`);
  }
}

function updateBankOtherVisibility() {
  const isOther = $('bankIdentity')?.value === 'Bank lainnya';
  $('bankOtherField')?.classList.toggle('hidden', !isOther);
  if (!isOther && $('bankOther')) $('bankOther').value = '';
  updateAgentNoPlaceholder();
}

function bindEvents() {
  if (window.__brilinkEventsBound) return;
  window.__brilinkEventsBound = true;
  document.addEventListener('click', handleDelegatedClick, true);
  fields.forEach(k => {
    const el = document.getElementById(k);
    if (!el) return;
    const update = () => {
      if (STORE_PROFILE_FIELDS.includes(k)) saveStoreProfile();
      if (k === 'bankIdentity') { updateBankOtherVisibility(); saveStoreProfile(); }
      if (k === 'count') checkedMarks = checkedMarks.filter(n => n <= Number(el.value || 30));
      render();
    };
    el.addEventListener('input', update);
    el.addEventListener('change', update);
  });
  updateBankOtherVisibility();
  if ($('cardSearch')) { $('cardSearch').addEventListener('input', async e => { cardSearchQuery = e.target.value || ''; await refresh(); }); }
  if ($('txSearch')) { $('txSearch').addEventListener('input', async e => { txSearchQuery = e.target.value || ''; await renderTransactions(); }); }
  if ($('txFilterType')) { $('txFilterType').addEventListener('change', async e => { txTypeFilter = e.target.value || 'ALL'; await renderTransactions(); }); }
  if ($('txFilterDate')) { $('txFilterDate').addEventListener('change', async e => { txDateFilter = e.target.value || ''; await renderTransactions(); }); }
  if ($('compactPrintToggle')) { $('compactPrintToggle').addEventListener('change', applyCompactPrintClass); }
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
      if (id) { await selectActiveCustomerById(id, true, 'view'); }
      else { resetFormForNextNewCustomer(true); }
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
  updateSubscriptionNotice();
  updateLockUi();
}, 60 * 1000);
['pointerdown', 'keydown', 'touchstart'].forEach(evt => window.addEventListener(evt, resetIdleTimer, { passive: true }));

let appBooted = false;
async function bootApp() {
  if (appBooted) return;
  appBooted = true;
  bindEvents();
  loadTeamContacts();
  loadTrialLockState();
  loadPassConfig();
  updateLockUi();
  resetIdleTimer();
  let savedWs = 'sky';
  try { savedWs = localStorage.getItem('brilink-ws-theme') || 'sky'; } catch (e) {}
  applyWorkspaceTheme(savedWs);
  setCardFormExpanded(true);
  setChecklistExpanded(false);
  if ($('txDate') && !$('txDate').value) $('txDate').value = localToday();
  checkRealConnection();
  try {
    await openDB();
    await purgeAllDemoData();
    setRightTab('all');
    await initFinance();
    const remainingCards = (await all('cards')).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    loadStoreProfile(remainingCards);
    resetFormForNextNewCustomer(true);
    if (remainingCards.length > 0) {
      await fillCustomerOptions(remainingCards[0].id);
    }
    await refresh();
    updateLockUi();
    // Tampilkan pengingat juga untuk perangkat yang sudah mencapai kuota sebelum versi ini dipasang.
    const buyerAtCustomerLimit = !isAdminUnlockedSession() && !hasUsableBuyerLicense()
      && getTrialCustomerCount(remainingCards) >= TRIAL_CUSTOMER_LIMIT;
    if (buyerAtCustomerLimit) showTrialCustomerLimitNotice();
  } catch (err) {
    console.error('Boot error:', err);
    showToast('Terjadi kendala saat memuat data: ' + (err?.message || err), 'error', 5000);
  }
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./service-worker.js').then(reg => reg.update().catch(() => {})).catch(() => {});
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootApp, { once: true });
} else {
  bootApp();
}

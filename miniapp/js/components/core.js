// Umumiy yordamchilar: xavfsiz HTML, API (qayta urinish bilan), Telegram, toast, modal, matematika renderi.
export const tg = window.Telegram?.WebApp || null;

// ---------------------------------------------------------------- xavfsiz HTML
// html`` — barcha qiymatlar avtomatik ekranlanadi (XSS). Ishonchli HTML faqat raw() orqali.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RAW = Symbol('raw');
export const raw = (s) => ({ [RAW]: String(s ?? '') });
const part = (v) => (v == null || v === false ? '' : Array.isArray(v) ? v.map(part).join('') : v[RAW] !== undefined ? v[RAW] : esc(v));
export function html(strings, ...vals) {
  let out = strings[0];
  vals.forEach((v, i) => { out += part(v) + strings[i + 1]; });
  return raw(out);
}
export const toStr = (h) => (h && h[RAW] !== undefined ? h[RAW] : esc(h));
export function mount(el, h) { el.innerHTML = toStr(h); renderMath(el); return el; }

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// ---------------------------------------------------------------- shriftlar va matematika (KaTeX)
// Tashqi fayllar sahifa ochilishini to'smaydi: avval tizim shrifti bilan chiziladi, keyin almashadi.
(function loadFonts() {
  const fam = document.body?.classList.contains('admin') ? 'family=Nunito:wght@600;700;800;900' : 'family=Fredoka:wght@500;600;700&family=Nunito:wght@600;700;800;900';
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = `https://fonts.googleapis.com/css2?${fam}&display=swap`;
  document.head.append(l);
}());

// Telefonda yuz bergan JavaScript xatolari server logiga yuboriladi (bir sahifadan ko'pi bilan 5 ta)
let reported = 0;
export function reportError(message, where = '') {
  if (reported++ >= 5) return;
  try {
    fetch('/api/client-error', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ page: location.pathname + location.hash, message: String(message ?? '').slice(0, 300), where: String(where ?? '').slice(0, 200),
        tg: window.Telegram?.WebApp?.version || "yo'q" }) }).catch(() => {});
  } catch { /* xabar yuborilmasa ham ilova ishlashda davom etadi */ }
}
window.addEventListener('error', (e) => reportError(e.message, `${e.filename || ''}:${e.lineno || ''}:${e.colno || ''}`));
window.addEventListener('unhandledrejection', (e) => reportError(e.reason?.message || e.reason, String(e.reason?.stack || '').split('\n')[1]));

// KaTeX faqat matnda formula ($...$ yoki \(...\)) uchraganda yuklanadi
const KATEX = 'https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/';
let katexLoading = null;
function loadKatex() {
  if (katexLoading) return katexLoading;
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = KATEX + 'katex.min.css';
  document.head.append(css);
  const js = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  katexLoading = js(KATEX + 'katex.min.js').then(() => js(KATEX + 'contrib/auto-render.min.js')).catch(() => { /* formulalar matn holida qoladi */ });
  return katexLoading;
}

export function renderMath(el) {
  if (!el) return;
  if (!window.renderMathInElement) {
    if (/\$|\\\(/.test(el.textContent)) loadKatex().then(() => { if (window.renderMathInElement && el.isConnected) renderMath(el); });
    return;
  }
  try {
    window.renderMathInElement(el, {
      delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }, { left: '\\(', right: '\\)', display: false }],
      throwOnError: false, strict: 'ignore', trust: false,
    });
  } catch { /* KaTeX yuklanmagan bo'lsa matn o'zicha qoladi */ }
}

// ---------------------------------------------------------------- toast va tarmoq holati
export function toast(msg, kind = '', ms = 2800) {
  const box = document.getElementById('toasts');
  if (!box) return;
  const t = document.createElement('div');
  t.className = `toast ${kind}`;
  t.textContent = msg;
  box.appendChild(t);
  setTimeout(() => t.remove(), ms);
}
let netTimer = null;
function netBanner(show) {
  let b = document.getElementById('net-banner');
  if (!b) { b = document.createElement('div'); b.id = 'net-banner'; b.textContent = 'Aloqa tiklanmoqda...'; document.body.appendChild(b); }
  clearTimeout(netTimer);
  if (show) b.classList.add('show'); else netTimer = setTimeout(() => b.classList.remove('show'), 400);
}

// ---------------------------------------------------------------- sessiya va API
let TOKEN = null;
try { TOKEN = sessionStorage.getItem('psm_tok'); } catch { /* ruxsat yo'q */ }
export function setToken(t) { TOKEN = t; try { t ? sessionStorage.setItem('psm_tok', t) : sessionStorage.removeItem('psm_tok'); } catch { /* ruxsat yo'q */ } }
export const hasToken = () => !!TOKEN;

const RETRY_MS = [800, 1500, 3000, 5000, 8000, 10000];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let relogin = null; // 401 bo'lsa initData bilan qayta kirish (bir vaqtda bitta)

export class ApiError extends Error { constructor(msg, status, reason, data) { super(msg); this.status = status; this.reason = reason; this.data = data; } }

export async function api(path, { method, body, retry = true } = {}) {
  const m = method || (body !== undefined ? 'POST' : 'GET');
  for (let attempt = 0; ; attempt++) {
    let r;
    try {
      const headers = {};
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      if (TOKEN) headers.Authorization = 'Bearer ' + TOKEN;
      r = await fetch(path, { method: m, headers, body: body !== undefined ? JSON.stringify(body) : undefined, cache: 'no-store' });
    } catch {
      r = null; // tarmoq xatosi
    }
    const ours = r && (r.headers.get('content-type') || '').includes('application/json');
    // Server qayta ishga tushmoqda (502/503/504 proksi sahifasi) yoki internet yo'q — qayta urinamiz
    if (retry && (!r || (!ours && [502, 503, 504].includes(r.status))) && attempt < RETRY_MS.length) {
      if (attempt >= 1) netBanner(true);
      await sleep(RETRY_MS[attempt]);
      continue;
    }
    netBanner(false);
    if (!r) throw new ApiError("Internet aloqasi yo'q. Tarmoqni tekshirib, qayta urinib ko'ring.", 0);
    let data = null;
    try { data = await r.json(); } catch { /* bo'sh */ }
    if (r.status === 401 && data?.reason === 'auth' && path !== '/api/tg-login' && attempt === 0 && tg?.initData) {
      relogin = relogin || loginWithTelegram().finally(() => { relogin = null; });
      try { await relogin; continue; } catch { /* pastda xato */ }
    }
    if (!r.ok) throw new ApiError(data?.error || `Xatolik (${r.status})`, r.status, data?.reason, data?.data);
    return data;
  }
}

export async function loginWithTelegram() {
  const d = await api('/api/tg-login', { body: { initData: tg.initData } });
  setToken(d.token);
  return d;
}

// Kirish: Telegram ichida initData; lokal sinovda (DEV_MODE) — ID kiritish formasi
export async function ensureLogin(devPrompt) {
  if (TOKEN) {
    try { return await api('/api/me'); } catch (e) { if (e.status !== 401) throw e; setToken(null); }
  }
  if (tg?.initData) { await loginWithTelegram(); return api('/api/me'); }
  const cfg = await api('/api/config');
  if (cfg.dev_login && devPrompt) {
    const who = await devPrompt();
    const d = await api('/api/dev-login', { body: who });
    setToken(d.token);
    return api('/api/me');
  }
  throw new ApiError('telegram_only', 0, 'telegram_only');
}

export async function logout() {
  try { await api('/api/logout', { body: {} }); } catch { /* baribir chiqamiz */ }
  setToken(null);
}

// ---------------------------------------------------------------- Telegram yordamchilari
export function haptic(kind = 'light') {
  try {
    if (['success', 'error', 'warning'].includes(kind)) tg?.HapticFeedback?.notificationOccurred(kind);
    else tg?.HapticFeedback?.impactOccurred(kind);
  } catch { /* eski versiya */ }
}

export function initTelegram(headerColor = '#2f5bea', bg = '#eef4ff') {
  if (!tg) return;
  try {
    tg.ready(); tg.expand();
    tg.setHeaderColor?.(headerColor);
    tg.setBackgroundColor?.(bg);
    tg.disableVerticalSwipes?.();
  } catch { /* eski versiya */ }
}

// Fayl yuklab olish: Telegram ichida downloadFile (Bot API 8.0+), aks holda oddiy havola
export function downloadUrl(url, filename) {
  const abs = new URL(url, location.href).href;
  if (tg?.downloadFile && tg.isVersionAtLeast?.('8.0')) {
    try { tg.downloadFile({ url: abs, file_name: filename }); return; } catch { /* pastdagi usul */ }
  }
  const a = document.createElement('a');
  a.href = abs; a.download = filename; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast('Nusxalandi ✓', 'ok'); return true; } catch {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy'); ta.remove();
    toast(ok ? 'Nusxalandi ✓' : "Nusxalab bo'lmadi", ok ? 'ok' : 'err');
    return ok;
  }
}

// ---------------------------------------------------------------- modal (pastdan chiquvchi oyna)
export function sheet(content, { onClose, cls = '' } = {}) {
  const ov = document.createElement('div');
  ov.className = 'overlay';
  ov.innerHTML = `<div class="sheet ${esc(cls)}" role="dialog" aria-modal="true"><div class="grip"></div><div class="sheet-body"></div></div>`;
  const body = ov.querySelector('.sheet-body');
  mount(body, content);
  const close = () => { ov.remove(); document.removeEventListener('keydown', onKey); onClose?.(); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  ov.addEventListener('click', (e) => { if (e.target === ov || e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', onKey);
  document.body.appendChild(ov);
  return { el: body, close };
}

export function confirmBox({ title, text = '', ok = 'Ha', cancel = 'Bekor qilish', danger = false, emoji = '🤔' }) {
  return new Promise((resolve) => {
    let done = false;
    const s = sheet(html`<div class="center stack">
      <div style="font-size:48px">${emoji}</div><h2>${title}</h2>${text ? html`<p class="muted">${text}</p>` : ''}
      <div class="row" style="margin-top:18px"><button class="btn ghost grow" data-act="no">${cancel}</button>
      <button class="btn ${danger ? 'danger' : ''} grow" data-act="yes">${ok}</button></div></div>`, { onClose: () => { if (!done) resolve(false); } });
    s.el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      done = true; s.close(); resolve(b.dataset.act === 'yes');
    });
  });
}

// ---------------------------------------------------------------- formatlash
export const fmtTime = (sec) => { sec = Math.max(0, Math.round(sec)); const m = Math.floor(sec / 60), s = sec % 60; return `${m}:${String(s).padStart(2, '0')}`; };
export const fmtDur = (sec) => { sec = Math.round(sec || 0); const m = Math.floor(sec / 60), s = sec % 60; return m ? `${m} daq ${s} s` : `${s} s`; };
export const fmtDate = (ms, withTime = true) => (ms ? new Date(ms).toLocaleString('uz-UZ', { timeZone: 'Asia/Tashkent', day: '2-digit', month: '2-digit', year: withTime ? undefined : 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}) }) : '—');
export const num = (n) => Number(n || 0).toLocaleString('ru-RU').replace(/ /g, ' ');

const AV_COLORS = ['#2f5bea', '#7b5cf0', '#f59e0b', '#22c55e', '#ec4899', '#06b6d4', '#ef4444'];
export function avatar(name, photo, cls = '') {
  const initials = String(name || '?').trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const c = AV_COLORS[[...String(name || '')].reduce((a, ch) => a + ch.charCodeAt(0), 0) % AV_COLORS.length];
  return html`<span class="avatar ${cls}" style="background:${c}">${initials}${photo ? html`<img src="${photo}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}</span>`;
}
// Avatar rasmi yuklanmasa — bosh harflar ko'rinib qoladi (CSP inline onerror ga ruxsat bermaydi)
document.addEventListener('error', (e) => { if (e.target?.tagName === 'IMG' && e.target.closest('.avatar')) e.target.remove(); }, true);

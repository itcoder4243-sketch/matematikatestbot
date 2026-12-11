// Admin panel — kirish nuqtasi: Telegram orqali kirish, rolni tekshirish, menyu va bo'limlar.
import { tg, html, mount, ensureLogin, initTelegram, sheet, $, $$, toast, api, logout, avatar, reportError } from '../components/core.js';
import { A, isSuper } from '../admin/common.js';
import { renderOverview } from '../admin/dashboard.js';
import { renderStudents } from '../admin/students.js';
import { renderTests } from '../admin/tests.js';
import { renderTopics } from '../admin/topics.js';
import { renderQuestions } from '../admin/questions.js';
import { renderAttempts, renderBoard } from '../admin/results.js';
import { renderReports } from '../admin/reports.js';
import { renderDaily } from '../admin/daily.js';
import { renderQuiz } from '../admin/quiz.js';
import { renderSettings } from '../admin/settings.js';
import { renderAdmins } from '../admin/admins.js';
import { renderBackups } from '../admin/backup.js';

const NAV = [
  { id: 'overview', e: '📊', t: 'Dashboard', fn: renderOverview },
  { id: 'students', e: '👨‍🎓', t: "O'quvchilar", fn: renderStudents },
  { id: 'tests', e: '📝', t: 'Testlar', fn: renderTests },
  { id: 'topics', e: '📚', t: 'Mavzular', fn: renderTopics },
  { id: 'questions', e: '❓', t: 'Savollar bazasi', fn: renderQuestions },
  { id: 'attempts', e: '✅', t: 'Natijalar', fn: renderAttempts },
  { id: 'board', e: '🏆', t: 'Reyting', fn: renderBoard },
  { id: 'reports', e: '📈', t: 'Hisobotlar', fn: renderReports },
  { id: 'daily', e: '🎯', t: "Kun savoli va e'lonlar", fn: renderDaily },
  { id: 'quiz', e: '📣', t: 'Guruhda quiz', fn: renderQuiz },
  { id: 'settings', e: '⚙️', t: 'Sozlamalar', fn: renderSettings },
  { id: 'admins', e: '🛡', t: 'Adminlar va audit', fn: renderAdmins },
  { id: 'backups', e: '💾', t: 'Zaxira nusxa', fn: renderBackups, super: true },
];

let shell = null;
function renderShell() {
  const root = document.getElementById('app');
  const me = A.me;
  mount(root, html`<div class="a-shell">
    <aside class="a-side">
      <div class="a-brand"><img src="/assets/logo.svg" alt=""><div><b>President School<br>Mathematics</b><small>ADMIN PANEL</small></div></div>
      <nav class="a-nav">${NAV.map((n) => html`<button data-nav="${n.id}"><span class="e">${n.e}</span>${n.t}${n.super && !isSuper() ? html`<span class="lock">🔒</span>` : ''}</button>`)}</nav>
      <div style="margin-top:18px;border-top:1px solid rgba(255,255,255,.08);padding-top:12px">
        <div class="row" style="padding:0 8px">${avatar(me.name, me.photo_url)}<div class="grow"><b style="color:#fff;font-size:14px" class="ellipsis">${me.name}</b><br>
          <span class="a-role ${me.role === 'super' ? '' : 'admin'}">${me.role === 'super' ? 'SUPERADMIN' : 'ADMIN'}</span></div></div>
        <div class="a-nav" style="margin-top:10px"><button data-go-app><span class="e">🧮</span>O'quvchi ilovasi</button><button data-logout><span class="e">🚪</span>Chiqish</button></div>
      </div>
    </aside>
    <div class="a-main">
      <div class="a-mobile-nav">${NAV.map((n) => html`<button data-nav="${n.id}">${n.e} ${n.t}</button>`)}<button data-logout>🚪 Chiqish</button></div>
      <header class="a-top"><h1 id="a-title" class="grow">Dashboard</h1><span class="a-role ${me.role === 'super' ? '' : 'admin'}">${me.role === 'super' ? 'SUPERADMIN' : 'ADMIN'}</span></header>
      <main class="a-content" id="a-content"></main>
    </div></div>`);
  shell = root;
  A.content = $('#a-content', root);
  root.addEventListener('click', async (e) => {
    const n = e.target.closest('[data-nav]');
    if (n) { location.hash = '#/' + n.dataset.nav; return; }
    if (e.target.closest('[data-logout]')) { await logout(); tg?.close?.(); location.replace('/'); return; }
    if (e.target.closest('[data-go-app]')) location.href = '/';
  });
}

async function router() {
  const id = location.hash.replace(/^#\/?/, '').split('/')[0] || 'overview';
  const item = NAV.find((n) => n.id === id) || NAV[0];
  $$('[data-nav]', shell).forEach((b) => b.classList.toggle('on', b.dataset.nav === item.id));
  $('.a-mobile-nav [data-nav].on', shell)?.scrollIntoView({ inline: 'center', block: 'nearest' });
  $('#a-title', shell).textContent = item.t;
  window.scrollTo(0, 0);
  const content = A.content;
  content.onclick = null; content.onchange = null; content.oninput = null;
  if (item.super && !isSuper()) {
    mount(content, html`<div class="panel locked-note">🔒 Bu bo'lim faqat SUPERADMIN uchun.</div>`);
    return;
  }
  mount(content, html`<div class="spinner"></div>`);
  try { await item.fn(content); } catch (e) { showError(e); }
}

function showError(e) {
  if (e?.status === 401) { boot(); return; }
  reportError(`admin sahifa: ${e?.status || ''} ${e?.message || e}`);
  mount(A.content, html`<div class="panel locked-note"><div style="font-size:40px">⚠️</div><p>${e?.message || 'Xatolik yuz berdi'}</p>
    <button class="a-btn" id="a-retry" style="margin-top:12px">Qayta urinish</button></div>`);
  $('#a-retry', A.content).onclick = router;
}

function devPrompt() {
  return new Promise((resolve) => {
    const s = sheet(html`<div class="stack"><h2>🧪 Sinov rejimi (admin)</h2><p class="muted small">Telegram'dan tashqarida ochildi. Faqat lokal sinov uchun (DEV_MODE).</p>
      <label class="field"><span>Telegram ID</span><input class="input" id="dv-id" inputmode="numeric" value="111"></label>
      <button class="btn block" id="dv-go">Kirish</button></div>`);
    $('#dv-go', s.el).onclick = () => { const v = { tg_id: Number($('#dv-id', s.el).value), first_name: 'Admin' }; s.close(); resolve(v); };
  });
}

function fatal(title, text) {
  mount(document.getElementById('app'), html`<div class="splash"><div><div style="font-size:56px">🔐</div><h2 style="margin-top:10px">${title}</h2>
    <p class="muted" style="max-width:420px;margin:8px auto 0">${text}</p></div></div>`);
}

async function boot() {
  mount(document.getElementById('app'), html`<div class="splash"><div><img src="/assets/logo.svg" width="72" alt=""><h2 style="margin-top:10px">Admin panel</h2><div class="spinner" style="margin:18px auto"></div></div></div>`);
  try {
    await ensureLogin(devPrompt);
    A.me = await api('/api/admin/me');
  } catch (e) {
    reportError(`admin kirish: ${e.status || ''} ${e.reason || ''} ${e.message || e}`);
    if (e.reason === 'telegram_only') return fatal('Telegram orqali oching', "Admin panel faqat Telegram bot ichida ochiladi: botga /start yozing va «⚙️ ADMIN PANEL» tugmasini bosing.");
    if (e.status === 401 || e.status === 403) return fatal("Ruxsat yo'q", `Siz admin emassiz. Admin huquqini faqat SUPERADMIN beradi.${tg?.initDataUnsafe?.user?.id ? ` Sizning Telegram ID: ${tg.initDataUnsafe.user.id}` : ''}`);
    return fatal("Kirib bo'lmadi", e.message);
  }
  renderShell();
  router();
}

initTelegram('#0f1a33', '#f3f5fa');
tg?.BackButton?.hide();
window.addEventListener('hashchange', () => shell && router());
window.addEventListener('unhandledrejection', (e) => {
  if (e.reason?.status === 401 && e.reason?.reason === 'not_admin') return fatal("Ruxsat yo'q", 'Admin huquqingiz bekor qilingan.');
  if (e.reason?.message) toast(e.reason.message, 'err');
});
boot();

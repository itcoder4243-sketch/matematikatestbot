// O'quvchi Mini App — kirish nuqtasi: Telegram orqali kirish, sinf tanlash, sahifalar marshrutizatori.
import { tg, html, mount, ensureLogin, initTelegram, sheet, $, toast, reportError } from '../components/core.js';
import { mascot } from '../components/art.js';
import { ctx, go, syncBackButton } from '../student/ctx.js';
import { renderDashboard } from '../student/dashboard.js';
import { renderGradePicker } from '../student/grade.js';
import { renderTests, renderTopics } from '../student/catalog.js';
import { renderDaily } from '../student/daily.js';
import { renderResults, renderAchievements, renderProfile } from '../student/profile.js';
import { renderLeaderboard } from '../leaderboard/leaderboard.js';
import { subscribeScreen } from '../student/subscribe.js';
import { renderRunner } from '../tests/runner.js';
import { renderResult, renderReview } from '../tests/result.js';

const ROUTES = [
  [/^\/$/, renderDashboard],
  [/^\/tests$/, renderTests],
  [/^\/topics$/, renderTopics],
  [/^\/daily$/, renderDaily],
  [/^\/leaderboard$/, renderLeaderboard],
  [/^\/results$/, renderResults],
  [/^\/achievements$/, renderAchievements],
  [/^\/profile$/, renderProfile],
  [/^\/run\/(\d+)$/, renderRunner],
  [/^\/result\/(\d+)$/, renderResult],
  [/^\/review\/(\d+)$/, renderReview],
];

let cleanup = null;
async function router() {
  const path = location.hash.replace(/^#/, '') || '/';
  if (cleanup) { try { cleanup(); } catch { /* sahifa yopildi */ } cleanup = null; }
  if (ctx.root) ctx.root.onclick = null;
  if (!ctx.me?.grade) { renderGradePicker(); syncBackButton(true); return; }
  const r = ROUTES.find(([re]) => re.test(path));
  if (!r) return go('/', true);
  syncBackButton(path === '/');
  window.scrollTo(0, 0);
  try {
    const out = await r[1](...path.match(r[0]).slice(1));
    if (typeof out === 'function') cleanup = out;
  } catch (e) {
    showError(e);
  }
}

function showError(e) {
  if (e?.reason === 'auth' || e?.status === 401) return boot();
  reportError(`sahifa: ${e?.status || ''} ${e?.message || e}`);
  mount(ctx.root, html`<div class="splash"><div>${mascot(110, 'sad')}<h2 style="margin-top:12px">Xatolik yuz berdi</h2>
    <p class="muted">${e?.message || 'Nimadir noto\'g\'ri ketdi'}</p><button class="btn" id="retry">Qayta urinish</button></div></div>`);
  $('#retry', ctx.root).onclick = () => router();
}

// Lokal sinov (DEV_MODE): Telegram'siz kirish uchun ID so'rash
function devPrompt() {
  return new Promise((resolve) => {
    const s = sheet(html`<div class="stack"><h2>🧪 Sinov rejimi</h2><p class="muted small">Telegram'dan tashqarida ochildi. Faqat lokal sinov uchun.</p>
      <label class="field"><span>Telegram ID</span><input class="input" id="dv-id" inputmode="numeric" value="1001"></label>
      <label class="field"><span>Ism</span><input class="input" id="dv-name" value="Sinov o'quvchi"></label>
      <button class="btn block" id="dv-go">Kirish</button></div>`);
    $('#dv-go', s.el).onclick = () => { const v = { tg_id: Number($('#dv-id', s.el).value), first_name: $('#dv-name', s.el).value }; s.close(); resolve(v); };
  });
}

let subTries = 0;
async function boot() {
  ctx.root = document.getElementById('app');
  mount(ctx.root, html`<div class="splash"><div>${mascot(130)}<div class="brand" style="margin-top:14px">President School</div>
    <div class="brand-big">MATHEMATICS</div><div class="spinner" style="margin:18px auto"></div></div></div>`);
  try {
    ctx.me = await ensureLogin(devPrompt);
  } catch (e) {
    if (e.reason === 'not_subscribed') return subscribeScreen(e, boot, { again: subTries++ > 0 });
    const telegramOnly = e.reason === 'telegram_only';
    reportError(`kirish: ${e.status || ''} ${e.reason || ''} ${e.message || e}`);
    mount(ctx.root, html`<div class="splash"><div>${mascot(120, telegramOnly ? 'think' : 'sad')}
      <h2 style="margin-top:12px">${telegramOnly ? 'Telegram orqali oching' : 'Kirib bo\'lmadi'}</h2>
      <p class="muted">${telegramOnly ? "Bu ilova faqat Telegram bot ichida ishlaydi. Botga /start yozing va «🚀 MATEMATIKANI BOSHLASH» tugmasini bosing." : e.message}</p>
      ${telegramOnly ? '' : html`<button class="btn" id="retry">Qayta urinish</button>`}</div></div>`);
    const b = $('#retry', ctx.root);
    if (b) b.onclick = boot;
    return;
  }
  router();
}

initTelegram('#2f5bea', '#eef4ff');
tg?.BackButton?.onClick(() => (location.hash && location.hash !== '#/' ? history.back() : null));
window.addEventListener('hashchange', router);
window.addEventListener('unhandledrejection', (e) => { if (e.reason?.message) toast(e.reason.message, 'err'); });
export const rerender = router;
boot();

// Mening natijalarim, Yutuqlarim, Profil
import { html, mount, api, avatar, num, fmtDur, fmtDate, confirmBox, logout, tg } from '../components/core.js';
import { mascot, icon } from '../components/art.js';
import { ctx, topbar } from './ctx.js';
import { openNotifications } from './dashboard.js';

const MODE = { test: '📝', topic: '📚', quick: '⚡', mistakes: '🔁' };

export async function renderResults() {
  const s = await api('/api/stats/me');
  const last = s.history.slice(0, 10).reverse();
  mount(ctx.root, html`${topbar('📊 Mening natijalarim')}<div class="page">
    <div class="res-grid" style="margin-top:0">
      <div class="res-cell"><b>${s.totals.tests}</b><span>Testlar</span></div>
      <div class="res-cell g"><b>${s.totals.correct}</b><span>To'g'ri javob</span></div>
      <div class="res-cell"><b>${s.totals.avg ?? '—'}${s.totals.avg != null ? '%' : ''}</b><span>O'rtacha</span></div>
      <div class="res-cell"><b>${s.totals.best != null ? Math.round(s.totals.best) + '%' : '—'}</b><span>Eng yaxshi</span></div>
      <div class="res-cell"><b>${s.daily.c}/${s.daily.n}</b><span>Kun savoli</span></div>
      <div class="res-cell"><b>${fmtDur(s.totals.secs).replace(/ \d+ s$/, '')}</b><span>Mashq vaqti</span></div>
    </div>
    ${last.length ? html`<div class="section-title">So'nggi testlar</div><div class="card"><div class="chart">${last.map((h, i) => html`<div class="cb">
      <span>${Math.round(h.percent)}%</span><i class="${h.percent >= 80 ? 'hi' : h.percent < 50 ? 'lo' : ''}" style="height:${Math.max(4, h.percent)}%"></i><span>${i + 1}</span></div>`)}</div></div>` : ''}
    <div class="section-title">Mavzularni o'zlashtirish</div>
    <div class="card">${s.topics.map((t) => html`<div style="margin-bottom:12px"><div class="row between small" style="font-weight:800"><span>${t.icon || '📘'} ${t.title}</span>
      <span>${t.answered ? t.mastery + '%' : '—'}</span></div><div class="bar ${t.mastery >= 70 ? 'green' : 'blue'}" style="margin-top:6px"><i style="width:${t.mastery}%"></i></div></div>`)}</div>
    <div class="section-title">Tarix</div>
    ${s.history.length ? s.history.map((h) => html`<button class="item" data-go="/result/${h.id}"><span class="ic">${MODE[h.mode]}</span>
      <span class="grow"><h3 class="ellipsis">${h.title}</h3><span class="meta"><span class="chip ${h.percent >= 70 ? 'green' : h.percent >= 50 ? 'yellow' : 'red'}">${h.percent}%</span>
      <span class="chip gray">${h.correct}/${h.total}</span><span class="muted small">${fmtDate(h.finished_at)}</span></span></span>›</button>`)
    : html`<div class="empty">${mascot(100, 'think')}<p>Hali test ishlamadingiz. Boshlaymizmi? 🚀</p><button class="btn" data-go="/tests">Test ishlash</button></div>`}
  </div>`);
}

export async function renderAchievements() {
  const d = await api('/api/achievements');
  const earned = d.achievements.filter((a) => a.earned_at).length;
  mount(ctx.root, html`${topbar('🎖 Yutuqlarim')}<div class="page">
    <div class="card center" style="background:var(--grad-hero);color:#fff">
      <div style="font-size:44px">${d.level.icon}</div><h2 style="color:#fff">${d.level.title}</h2>
      <p style="margin:4px 0 10px;font-weight:700;opacity:.9">${num(d.xp)} XP${d.level.next ? ` · keyingi daraja: ${d.level.next.title}` : ''}</p>
      <div class="bar" style="background:rgba(255,255,255,.25)"><i style="width:${d.level.progress}%"></i></div></div>
    <div class="section-title">Nishonlar <span class="chip yellow">${earned} / ${d.achievements.length}</span></div>
    <div class="badges">${d.achievements.map((a) => html`<div class="bdg ${a.earned_at ? 'on' : ''}">${a.earned_at ? '' : html`<span class="lockico">${icon.lock(14)}</span>`}
      <span class="be">${a.icon}</span><b>${a.title}</b><small>${a.description}</small></div>`)}</div>
    <div class="section-title">Darajalar yo'li</div>
    <div class="levels">${d.levels.map((l, i) => html`<div class="lv ${i + 1 < d.level.index ? 'done' : i + 1 === d.level.index ? 'cur' : ''}">
      <span class="le">${l.icon}</span><span class="grow"><b>${l.title}</b><div class="muted small">${num(l.min)} XP dan</div></span>
      ${i + 1 < d.level.index ? '✅' : i + 1 === d.level.index ? html`<span class="chip">Siz shu yerdasiz</span>` : html`${icon.lock(16)}`}</div>`)}</div>
  </div>`);
}

export async function renderProfile() {
  const m = await api('/api/me');
  ctx.me = m;
  mount(ctx.root, html`${topbar('👤 Profil')}<div class="page">
    <div class="card center">${avatar(m.name, m.photo_url, 'lg')}<h2 style="margin-top:10px">${m.name}</h2>
      ${m.username ? html`<div class="muted small">@${m.username}</div>` : ''}
      <div class="row" style="justify-content:center;margin-top:10px;flex-wrap:wrap"><span class="chip">${m.class?.name}</span><span class="chip purple">${m.level.icon} ${m.level.title}</span></div>
      <p class="muted small" style="margin:12px 0 0">🔒 Sinfni o'zgartirish uchun ustozingizga murojaat qiling</p></div>
    <div class="res-grid">
      <div class="res-cell"><b>${num(m.xp)}</b><span>XP</span></div><div class="res-cell"><b>${m.stars}</b><span>Yulduz</span></div>
      <div class="res-cell"><b>${m.best_streak}</b><span>Eng uzun streak</span></div></div>
    <div class="stack" style="margin-top:16px">
      <button class="item" id="notif"><span class="ic">🔔</span><span class="grow"><h3>Bildirishnomalar</h3><span class="muted small">${m.unread ? `${m.unread} ta yangi` : 'Yangi xabar yo\'q'}</span></span>›</button>
      ${m.role ? html`<a class="item" href="/admin" style="text-decoration:none;color:inherit"><span class="ic">⚙️</span><span class="grow"><h3>Admin panel</h3><span class="muted small">${m.role === 'super' ? 'Superadmin' : 'Admin'}</span></span>›</a>` : ''}
      <div class="card flat small muted">🛡 Biz faqat Telegram ismingiz va rasmingizni saqlaymiz. Telefon raqami so'ralmaydi. Boshqa o'quvchilar sizning test tarixingizni ko'ra olmaydi.</div>
      <p class="muted small center">Qo'shilgan sana: ${fmtDate(m.joined_at, false)}</p>
      <button class="btn ghost block" id="logout">${icon.logout(18)} Chiqish</button>
    </div></div>`);
  document.getElementById('notif').onclick = openNotifications;
  document.getElementById('logout').onclick = async () => {
    if (!(await confirmBox({ emoji: '👋', title: 'Chiqasizmi?', text: 'Keyingi safar bot orqali qayta kirasiz.', ok: 'Chiqish' }))) return;
    await logout();
    if (tg) tg.close(); else location.reload();
  };
}

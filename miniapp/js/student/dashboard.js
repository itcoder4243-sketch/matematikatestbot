// Bosh sahifa (Dashboard): profil, daraja, statistika, kun savoli, asosiy menyu
import { html, mount, api, avatar, num, sheet, $ } from '../components/core.js';
import { icon, floatingSymbols } from '../components/art.js';
import { ctx, refreshMe } from './ctx.js';

const MENU = [
  { go: '/tests', t: 'Testlar', s: 'Ustoz tayyorlagan jumboqlar', ic: 'test', c: '#5b7cfa' },
  { go: '/topics', t: 'Mavzular', s: "O'rganamiz va mashq qilamiz", ic: 'book', c: '#8b6cf6' },
  { go: '/daily', t: 'Kun savoli', s: 'Har kuni bitta sir', ic: 'target', c: '#f59e0b' },
  { go: '/leaderboard', t: 'Reyting', s: 'Kim oldinda?', ic: 'trophy', c: '#ef8a1f' },
  { go: '/results', t: 'Natijalarim', s: "Qanchalik o'sdim?", ic: 'chart', c: '#22c55e' },
  { go: '/achievements', t: 'Yutuqlarim', s: "To'plagan nishonlarim", ic: 'medal', c: '#ec4899' },
];

// Har kirganda boshqacha, iliq salomlashish
const HELLO = ["Bugun yangi jumboqlarni yechamizmi? 🧩", "Miyangizni charxlashga tayyormisiz? 🧠", 'Bugun ham kashfiyotlar kuni! 🔭',
  "Har bir masala — kichik sarguzasht! 🚀", "Siz bugun ham zo'r natija ko'rsatasiz! 🌟"];
const hello = () => HELLO[Math.floor(Math.random() * HELLO.length)];

export async function renderDashboard() {
  const d = await api('/api/dashboard');
  ctx.me = d.me;
  const m = d.me, lv = m.level;
  mount(ctx.root, html`
    <div class="hero">${floatingSymbols()}
      <div class="hero-top">${avatar(m.name, m.photo_url, 'lg')}
        <div class="grow"><div class="hero-name ellipsis">${m.name}</div>
          <div class="hero-sub">${m.class?.name || ''} · ${lv.icon} ${lv.title}</div></div>
        <button class="icon-btn" id="bell" aria-label="Bildirishnomalar">${icon.bell(22)}${m.unread ? html`<span class="badge-dot">${m.unread > 9 ? '9+' : m.unread}</span>` : ''}</button>
      </div>
      <div class="lvl"><div class="lvl-row"><span>${lv.index}-daraja · ${num(m.xp)} XP</span>
        <span>${lv.next ? html`${lv.next.title} — ${num(lv.next.min - m.xp)} XP qoldi` : '🎓 Eng yuqori daraja!'}</span></div>
        <div class="bar"><i style="width:${lv.progress}%"></i></div></div>
      <div class="stats4">
        <div class="st"><span class="em">⚡</span><b>${num(m.xp)}</b><span>XP</span></div>
        <div class="st"><span class="em">⭐</span><b>${num(m.stars)}</b><span>Yulduzlar</span></div>
        <div class="st"><span class="em">🏆</span><b>${m.rank ? '#' + m.rank : '—'}</b><span>O'rnim</span></div>
        <div class="st"><span class="em">🔥</span><b>${m.streak}</b><span>Ketma-ket</span></div>
      </div>
      <div class="hero-hello"><span class="wave">👋</span><span>Salom, ${m.first_name || m.name}! ${hello()}</span></div>
    </div>
    ${d.note ? html`<div class="note">📢 ${d.note}</div>` : ''}
    ${d.daily.available ? html`<button class="daily-card ${d.daily.answered ? 'done' : ''}" data-go="/daily" style="width:calc(100% - 32px)">
      <span class="big">${d.daily.answered ? (d.daily.is_correct ? '✅' : '📖') : '🎯'}</span>
      <span class="grow" style="text-align:left"><h3>Kun savoli</h3><span class="small" style="font-weight:800">${d.daily.answered
        ? (d.daily.is_correct ? "Barakalla! Ertaga yangi savol bo'ladi" : "Yechimni ko'rib chiqing — ertaga yana urinib ko'ring")
        : "Bugungi sirli savolni yeching va XP yuting! ✨"}</span></span>
      <span style="font-size:22px">›</span></button>` : ''}
    <div class="section-title" style="padding:0 16px">Bugun nima qilamiz? ✨ <span class="chip purple">Hafta: +${num(d.week_xp)} XP</span></div>
    <div class="menu">
      ${MENU.map((x) => html`<button class="tile" data-go="${x.go}" style="--tc:${x.c}">
        <span class="ti">${icon[x.ic](26)}</span><b>${x.t}</b><small>${x.s}</small>
        ${x.go === '/tests' && d.tests.length ? html`<span class="tag chip">${d.tests.length}${d.tests.length >= 3 ? '+' : ''}</span>` : ''}</button>`)}
      <button class="tile wide" data-go="/profile" style="--tc:#14213d"><span class="ti">${icon.user(26)}</span>
        <span class="grow"><b>Profil</b><br><small>Mening sahifam</small></span><span style="font-size:22px;color:var(--muted)">›</span></button>
    </div>
    ${d.recent.length ? html`<div class="section-title" style="padding:0 16px">So'nggi natijalar</div>
      <div style="padding:0 16px">${d.recent.map((r) => html`<button class="item" data-go="/result/${r.id}">
        <span class="ring" style="--p:${r.percent};--rc:${r.percent >= 70 ? 'var(--green)' : r.percent >= 50 ? 'var(--yellow)' : 'var(--red)'}">${Math.round(r.percent)}%</span>
        <span class="grow"><h3 class="ellipsis">${r.title}</h3><span class="meta"><span class="chip green">✓ ${r.correct}/${r.total}</span>
        <span class="stars">${[0, 1, 2].map((i) => (i < r.stars ? html`<i>★</i>` : '★'))}</span></span></span></button>`)}</div>` : ''}
  `);
  $('#bell', ctx.root).onclick = openNotifications;
}

export async function openNotifications() {
  const list = await api('/api/notifications');
  sheet(html`<h2 style="margin-bottom:12px">🔔 Bildirishnomalar</h2>
    ${list.length ? list.map((n) => html`<div class="notif ${n.unread ? 'unread' : ''}"><b>${n.title}</b>${n.body ? html`<p>${n.body}</p>` : ''}
      <span class="muted small">${new Date(n.created_at).toLocaleString('uz-UZ', { timeZone: 'Asia/Tashkent', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span></div>`)
    : html`<div class="empty">Hozircha bildirishnoma yo'q</div>`}
    <button class="btn ghost block" data-close style="margin-top:10px">Yopish</button>`, { onClose: async () => { await api('/api/notifications/read', { body: {} }).catch(() => {}); refreshMe().catch(() => {}); const b = document.querySelector('#bell .badge-dot'); if (b) b.remove(); } });
}

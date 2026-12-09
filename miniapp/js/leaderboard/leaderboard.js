// Reyting: umumiy, sinf bo'yicha, haftalik. Faqat ism, avatar, sinf, XP va ball ko'rinadi.
import { html, mount, api, avatar, num } from '../components/core.js';
import { mascot } from '../components/art.js';
import { ctx, topbar } from '../student/ctx.js';

const TABS = [['grade', 'Sinfim'], ['week', 'Haftalik'], ['all', 'Umumiy']];
let current = 'grade';

export async function renderLeaderboard() {
  const draw = async () => {
    const d = await api(`/api/leaderboard?type=${current}`);
    const top3 = d.top.slice(0, 3), rest = d.top.slice(3);
    const pod = (r, place) => (r ? html`<div class="pod p${place}"><span class="medal">${['🥇', '🥈', '🥉'][place - 1]}</span>${avatar(r.name, r.photo_url)}
      <div class="nm">${r.name}${r.me ? ' (siz)' : ''}</div><div class="xp">⚡ ${num(r.xp)} XP</div><div class="base">${place}</div></div>` : html`<div class="pod p${place}"></div>`);
    const row = (r) => html`<div class="lb-row ${r.me ? 'me' : ''}"><span class="rk">${r.rank}</span>${avatar(r.name, r.photo_url, 'sm')}
      <span class="grow"><b class="ellipsis" style="display:block">${r.name}${r.me ? ' (siz)' : ''}</b><span class="muted small">${r.grade}-sinf · ${r.level}</span></span>
      <span style="text-align:right"><b>⚡ ${num(r.xp)}</b><br><span class="muted small">${num(r.score)} ball</span></span></div>`;
    mount(ctx.root, html`${topbar('🏆 Reyting')}<div class="page">
      <div class="seg">${TABS.map(([k, t]) => html`<button data-t="${k}" class="${current === k ? 'on' : ''}">${t}</button>`)}</div>
      <p class="muted small center" style="margin:10px 0 0">${current === 'week' ? 'Shu haftada (dushanbadan) yig\'ilgan XP bo\'yicha' : current === 'grade' ? `${ctx.me.grade}-sinf o'quvchilari orasida` : 'Barcha sinflar bo\'yicha'}</p>
      ${d.top.length ? html`<div class="podium">${pod(top3[1], 2)}${pod(top3[0], 1)}${pod(top3[2], 3)}</div>${rest.map(row)}
        ${d.me && d.me.rank > 50 ? html`<div class="lb-me-sticky">${row(d.me)}</div>` : ''}
        ${!d.me ? html`<div class="card center" style="margin-top:12px"><b>Siz hali reytingda yo'qsiz</b><p class="muted small" style="margin:4px 0 0">Bitta test ishlang — reytingga kirasiz! 🚀</p></div>` : ''}`
    : html`<div class="empty">${mascot(100, 'wow')}<p>Hali hech kim yo'q. Birinchi bo'ling! 🚀</p></div>`}
      <p class="muted small center" style="margin-top:14px">🤝 Reyting — o'zingizni rag'batlantirish uchun. Eng muhimi — har kuni o'z natijangizni yaxshilash!</p></div>`);
    ctx.root.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { current = b.dataset.t; draw(); }; });
  };
  await draw();
}

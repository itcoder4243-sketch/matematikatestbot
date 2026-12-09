// Testlar ro'yxati va mavzular (mavzu bo'yicha mashq)
import { html, mount, api, confirmBox, toast, haptic } from '../components/core.js';
import { mascot, icon } from '../components/art.js';
import { ctx, go, topbar } from './ctx.js';

const stars = (n) => html`<span class="stars">${[0, 1, 2].map((i) => (i < (n || 0) ? html`<i>★</i>` : '★'))}</span>`;
const DIFF = { 1: ['Oson', 'green'], 2: ["O'rta", 'yellow'], 3: ['Qiyin', 'red'] };

async function start(url, label) {
  try {
    haptic('medium');
    const r = await api(url, { body: {} });
    go(`/run/${r.attempt_id}`);
  } catch (e) { toast(e.message, 'err', 4000); }
}

export async function renderTests() {
  const [tests, dash] = await Promise.all([api('/api/tests'), api('/api/dashboard')]);
  mount(ctx.root, html`${topbar('🧮 Test ishlash')}<div class="page">
    <div class="menu" style="padding:0;margin-bottom:6px">
      <button class="tile" id="quick" style="--tc:#f59e0b"><span class="ti">${icon.bolt2(26)}</span><b>Tezkor mashq</b><small>Aralash savollar</small></button>
      <button class="tile" id="mist" style="--tc:#ef4444"><span class="ti">${icon.repeat(26)}</span><b>Xatolar ustida</b>
        <small>${dash.mistakes ? `${dash.mistakes} ta savol` : "Xatolar yo'q 🎉"}</small></button>
    </div>
    <div class="section-title">Ustoz tayyorlagan testlar 🧩</div>
    ${tests.length ? tests.map((t) => html`<div class="item">
      <span class="ic">📝</span>
      <span class="grow"><h3>${t.title}</h3>
        ${t.topic_title ? html`<div class="muted small">📚 ${t.topic_title}</div>` : ''}
        ${ctx.me?.grade && t.grade !== ctx.me.grade ? html`<div style="margin-top:4px"><span class="chip iq">🧠 ${t.grade}-sinf jumboqlari — kuchingizni sinang!</span></div>` : ''}
        <span class="meta"><span class="chip">❓ ${t.n} savol</span><span class="chip purple">⏱ ${Math.round(t.time_limit_sec / 60)} daq</span>
        ${t.difficulty ? html`<span class="chip ${DIFF[t.difficulty][1]}">${DIFF[t.difficulty][0]}</span>` : ''}
        ${t.attempts ? html`<span class="chip green">Eng yaxshi: ${Math.round(t.best)}%</span>${stars(t.best_stars)}` : ''}</span>
        ${t.description ? html`<p class="muted small" style="margin:6px 0 0">${t.description}</p>` : ''}
        <div style="margin-top:10px"><button class="btn sm ${t.open_id ? 'yellow' : t.attempts ? 'ghost' : ''}" data-test="${t.id}" data-open="${t.open_id || ''}">
          ${t.open_id ? '▶ Davom ettirish' : t.attempts ? '🔁 Qayta ishlash' : '🚀 Boshlash'}</button></div></span></div>`)
    : html`<div class="empty">${mascot(100, 'think')}<p>Hozircha yangi test yo'q.<br>Ustozingiz tez orada qiziqarli jumboqlar qo'shadi! 🧩</p></div>`}
  </div>`);
  ctx.root.querySelector('#quick').onclick = () => start('/api/practice/quick');
  ctx.root.querySelector('#mist').onclick = () => (dash.mistakes ? start('/api/practice/mistakes') : toast("Sizda o'rganilmagan xatolar yo'q. Barakalla! 🎉", 'ok'));
  ctx.root.querySelectorAll('[data-test]').forEach((b) => {
    b.onclick = async () => {
      if (b.dataset.open) return go(`/run/${b.dataset.open}`);
      const t = tests.find((x) => String(x.id) === b.dataset.test);
      const ok = await confirmBox({ emoji: '🚀', title: t.title, text: `${t.n} ta savol · ${Math.round(t.time_limit_sec / 60)} daqiqa. Vaqt boshlash tugmasini bosgandan so'ng hisoblanadi. Tayyormisiz?`, ok: 'Boshlash' });
      if (ok) start(`/api/tests/${t.id}/start`);
    };
  });
}

export async function renderTopics() {
  const topics = await api('/api/topics');
  mount(ctx.root, html`${topbar('📚 Mavzular')}<div class="page">
    <p class="muted" style="margin-top:0;font-weight:700">Mavzuni tanlang va mashq qiling. Doira — mavzuni qanchalik o'zlashtirganingiz.</p>
    ${topics.length ? topics.map((t) => html`<button class="item" data-topic="${t.id}" ${t.n ? '' : 'disabled'} style="${t.n ? '' : 'opacity:.55'}">
      <span class="ic" style="background:var(--purple-50)">${t.icon || '📘'}</span>
      <span class="grow"><h3>${t.title}</h3><span class="meta">
        ${t.n ? html`<span class="chip purple">${t.n} savol</span>` : html`<span class="chip gray">Tez orada</span>`}
        ${t.answered ? html`<span class="chip">${t.answered} ta javob</span>` : ''}${t.best_stars ? stars(t.best_stars) : ''}</span></span>
      <span class="ring" style="--p:${t.mastery};--rc:${t.mastery >= 70 ? 'var(--green)' : t.mastery >= 40 ? 'var(--yellow)' : 'var(--purple)'}">${t.mastery}%</span></button>`)
    : html`<div class="empty">${mascot(100, 'think')}<p>Mavzular hali qo'shilmagan</p></div>`}
  </div>`);
  ctx.root.querySelectorAll('[data-topic]').forEach((b) => {
    b.onclick = async () => {
      const t = topics.find((x) => String(x.id) === b.dataset.topic);
      if (!t.n) return;
      const ok = await confirmBox({ emoji: t.icon || '📘', title: t.title, text: "Shu mavzudan mashq savollari beriladi. Boshlaymizmi?", ok: 'Boshlash' });
      if (ok) start(`/api/topics/${t.id}/start`);
    };
  });
}

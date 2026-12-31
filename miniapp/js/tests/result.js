// Natija sahifasi (animatsiya, yulduzlar, XP, yutuqlar) va "📖 Xatolarimni o'rganish"
import { html, mount, api, fmtDur, toast } from '../components/core.js';
import { mascot } from '../components/art.js';
import { reviewCard } from '../components/question.js';
import { ctx, go, topbar } from '../student/ctx.js';
import { startAttempt } from '../student/subscribe.js';

const MARK_TXT = { 5: "A'lo", 4: 'Yaxshi', 3: 'Qoniqarli', 2: 'Harakat qiling' };

export async function renderResult(id) {
  const r = await api(`/api/attempts/${id}/result`);
  let extra = { achievements: [], levelUp: null };
  try { extra = JSON.parse(sessionStorage.getItem(`psm_fin_${id}`) || 'null') || extra; sessionStorage.removeItem(`psm_fin_${id}`); } catch { /* yo'q */ }
  const fresh = extra.achievements.length || extra.levelUp || Date.now() - r.finished_at < 60e3;
  const C = 2 * Math.PI * 70;
  const color = r.percent >= 70 ? '#22c55e' : r.percent >= 50 ? '#ffc93c' : '#ef4444';
  const wrongN = r.wrong + r.skipped;
  mount(ctx.root, html`${topbar('Natija', { backTo: '/' })}
  <div class="page" style="padding-top:0">
    <div class="result-hero card">
      <div class="motiv"><div style="font-size:44px">${r.motivation.emoji}</div><h2>${r.motivation.title}</h2></div>
      <div class="result-ring"><svg width="170" height="170"><circle cx="85" cy="85" r="70" stroke="#e8edf8" stroke-width="16" fill="none"/>
        <circle id="arc" cx="85" cy="85" r="70" stroke="${color}" stroke-width="16" fill="none" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}" style="transition:stroke-dashoffset 1.2s cubic-bezier(.2,.8,.2,1)"/></svg>
        <div class="val"><b id="pct">0%</b><span>${r.correct} / ${r.total} to'g'ri</span></div></div>
      <div class="big-stars">${[0, 1, 2].map((i) => html`<span class="${i < r.stars ? 'on' : ''}">★</span>`)}</div>
      <p class="muted" style="font-weight:700;margin:4px 0 10px">${r.motivation.text}</p>
      <div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap">
        ${r.xp ? html`<span class="xp-pill">⚡ +${r.xp} XP</span>` : html`<span class="chip gray">Javob berilmadi — XP yo'q</span>`}
        ${r.notes?.ball ? html`<span class="chip ${r.notes.ball.startsWith('🏆') ? 'green' : 'purple'}">${r.notes.ball}</span>` : ''}</div>
      ${r.notes?.xp ? html`<p class="muted small" style="margin:8px 0 0">${r.notes.xp}</p>` : ''}
    </div>
    ${extra.levelUp ? html`<div class="ach-pop" style="background:linear-gradient(135deg,#e0e7ff,#c7d2fe)"><span class="ai">${extra.levelUp.icon}</span>
      <div><b>Yangi daraja!</b><div>${extra.levelUp.title}</div></div></div>` : ''}
    ${extra.achievements.map((a) => html`<div class="ach-pop"><span class="ai">${a.icon}</span><div><b>Yangi yutuq: ${a.title}</b>
      <div class="small">${a.description} · +${a.xp} XP</div></div></div>`)}
    <div class="res-grid">
      <div class="res-cell g"><b>${r.correct}</b><span>To'g'ri</span></div>
      <div class="res-cell r"><b>${wrongN}</b><span>O'rganamiz${r.skipped ? ` (${r.skipped} javobsiz)` : ''}</span></div>
      <div class="res-cell"><b>${r.percent}%</b><span>Foiz</span></div>
      <div class="res-cell"><b>${fmtDur(r.duration_sec)}</b><span>Sarflangan vaqt</span></div>
      <div class="res-cell"><b>${r.score}<small style="font-size:13px;color:var(--muted)">/${r.max_score}</small></b><span>Ball</span></div>
      <div class="res-cell"><b>${r.mark}</b><span>Baho · ${MARK_TXT[r.mark]}</span></div>
    </div>
    <div class="stack" style="margin-top:18px">
      ${wrongN ? html`<button class="btn yellow block" data-go="/review/${r.id}">📖 Xatolarimni o'rganish (${wrongN})</button>`
    : html`<button class="btn ghost block" data-go="/review/${r.id}">📖 Barcha savollarni ko'rish</button>`}
      ${r.test_id || r.mode === 'topic' ? html`<button class="btn ghost block" id="again">🔁 Qayta ishlash</button>` : ''}
      <button class="btn block" data-go="/">🏠 Bosh sahifa</button>
    </div>
  </div>`);
  requestAnimationFrame(() => setTimeout(() => {
    const arc = document.getElementById('arc');
    if (arc) arc.style.strokeDashoffset = String(C * (1 - r.percent / 100));
    countUp(document.getElementById('pct'), r.percent);
  }, 120));
  const again = document.getElementById('again');
  if (again) {
    again.onclick = () => startAttempt(r.test_id ? `/api/tests/${r.test_id}/start` : `/api/topics/${r.topic_id}/start`);
  }
  if (fresh && r.percent >= 70) confetti(r.percent >= 90 ? 160 : 90);
}

function countUp(el, to) {
  if (!el) return;
  const t0 = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - t0) / 1100);
    el.textContent = `${Math.round(to * (1 - Math.pow(1 - k, 3)))}%`;
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function confetti(n) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas');
  c.id = 'confetti';
  document.body.appendChild(c);
  const dpr = devicePixelRatio || 1;
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  const colors = ['#2f5bea', '#7b5cf0', '#ffc93c', '#22c55e', '#ec4899', '#06b6d4'];
  const ps = Array.from({ length: n }, () => ({ x: innerWidth / 2 + (Math.random() - .5) * 80, y: innerHeight * .35, vx: (Math.random() - .5) * 12, vy: -Math.random() * 13 - 4,
    s: 5 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: colors[(Math.random() * colors.length) | 0] }));
  const t0 = performance.now();
  (function frame(t) {
    g.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of ps) {
      p.vy += .32; p.x += p.vx; p.y += p.vy; p.vx *= .99; p.r += p.vr;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 3, p.s, p.s / 1.6); g.restore();
    }
    if (t - t0 < 3200) requestAnimationFrame(frame); else c.remove();
  })(t0);
}

export async function renderReview(id) {
  const r = await api(`/api/attempts/${id}/result`);
  const wrong = r.review.filter((q) => !q.correct);
  let filter = wrong.length ? 'wrong' : 'all';
  const draw = () => {
    const list = filter === 'wrong' ? wrong : r.review;
    mount(ctx.root, html`${topbar("📖 Xatolarimni o'rganish")}<div class="page">
      <div class="seg" style="margin-bottom:14px"><button data-f="wrong" class="${filter === 'wrong' ? 'on' : ''}">Xatolar (${wrong.length})</button>
        <button data-f="all" class="${filter === 'all' ? 'on' : ''}">Hammasi (${r.review.length})</button></div>
      ${list.length ? list.map((q) => reviewCard(q, q.pos)) : html`<div class="empty">${mascot(100)}<p>Bu testda xato yo'q. Siz zo'rsiz! 🎉</p></div>`}
      ${wrong.length ? html`<p class="muted small center">💡 Yechimni diqqat bilan o'qing, so'ng «Xatolar ustida ishlash» orqali qayta mashq qiling.</p>` : ''}
      <button class="btn block" data-go="/result/${r.id}" style="margin-top:8px">Natijaga qaytish</button></div>`);
    ctx.root.querySelectorAll('[data-f]').forEach((b) => { b.onclick = () => { filter = b.dataset.f; draw(); }; });
  };
  draw();
}

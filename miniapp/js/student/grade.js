// Birinchi kirish: sinfni tanlash (keyin uni faqat admin o'zgartiradi)
import { html, mount, api, confirmBox, haptic, toast } from '../components/core.js';
import { mascot } from '../components/art.js';
import { ctx } from './ctx.js';

export async function renderGradePicker() {
  const classes = await api('/api/classes');
  const name = ctx.me?.first_name || 'do\'stim';
  mount(ctx.root, html`<div class="page center">
    <div style="margin-top:10px">${mascot(110, 'wow')}</div>
    <h1 style="font-size:26px;margin-top:10px">Salom, ${name}! 👋</h1>
    <p class="muted" style="font-weight:700">Matematika olamiga xush kelibsiz!<br>Nechanchi sinfda o'qiysiz?</p>
    <div class="grades">${classes.map((c) => html`<button class="grade-card" data-g="${c.id}" style="--gc:${c.color}">
      <div class="gn">${c.id}</div><div class="gl">${c.name}</div><div class="gt">${c.title}</div></button>`)}</div>
    <p class="muted small" style="margin-top:18px">🔒 Sinfni keyinchalik faqat ustozingiz o'zgartira oladi</p></div>`);
  ctx.root.onclick = async (e) => {
    const b = e.target.closest('[data-g]');
    if (!b) return;
    haptic('medium');
    const g = Number(b.dataset.g);
    const ok = await confirmBox({ emoji: '🎒', title: `${g}-sinfmisiz?`, text: "Sinfni keyin o'zgartirish uchun ustozingizga murojaat qilish kerak bo'ladi.", ok: 'Ha, to\'g\'ri', cancel: 'Yo\'q' });
    if (!ok) return;
    try {
      ctx.me = await api('/api/me/grade', { body: { grade: g } });
      ctx.root.onclick = null;
      haptic('success');
      location.hash = '/';
      window.dispatchEvent(new Event('hashchange'));
    } catch (err) { toast(err.message, 'err'); }
  };
}

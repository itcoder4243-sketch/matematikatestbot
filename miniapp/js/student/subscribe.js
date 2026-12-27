// Majburiy obuna oynasi: kanal/guruhlar ro'yxati, har biriga «Obuna bo'lish» tugmasi va «✅ Tekshirish».
// Kirishda ham, test/mashq boshlanayotganda ham chiqadi. retry — «Tekshirish» bosilganda qayta urinadigan amal:
// obuna hali to'liq bo'lmasa u yana shu oynani (yangilangan ro'yxat bilan) chaqiradi.
import { tg, html, mount, $, toast, api, haptic } from '../components/core.js';
import { mascot } from '../components/art.js';
import { ctx, go } from './ctx.js';

const open = (url) => (/^https:\/\/t\.me\//.test(url) && tg?.openTelegramLink ? tg.openTelegramLink(url) : tg?.openLink ? tg.openLink(url) : window.open(url, '_blank'));
const icon = (t) => (t === 'channel' ? '📢' : '👥');

export function subscribeScreen(e, retry, { back = null, again = false } = {}) {
  const d = e.data || { chats: [] };
  if (again) toast("Hali hammasiga obuna bo'lmadingiz. Qolganlariga ham qo'shiling 👇", 'err', 4000);
  mount(ctx.root, html`<div class="splash"><div style="max-width:420px;width:100%">${mascot(110, 'think')}
    <h2 style="margin-top:10px">Bir qadam qoldi! 🚀</h2>
    <p class="muted" style="margin:6px 0 14px">Testlarni ishlash uchun quyidagi ${d.chats.length > 1 ? 'kanal va guruhlarga' : 'kanalga'} obuna bo'ling, so'ng «✅ Tekshirish» tugmasini bosing.</p>
    <div class="stack" style="gap:10px">
      ${d.chats.map((c) => html`<button class="btn block ghost" data-url="${c.url}" style="justify-content:space-between;text-align:left;gap:10px"><span>${icon(c.type)} ${c.title}</span><span style="white-space:nowrap;font-size:13px">➕ Obuna</span></button>`)}
      ${d.instagram ? html`<button class="btn block ghost" data-url="${d.instagram}" style="justify-content:space-between;text-align:left;gap:10px"><span>📸 ${d.instagram_label || 'Instagram sahifamiz'}</span><span style="white-space:nowrap;font-size:13px">➕ Kuzatish</span></button>` : ''}
      <button class="btn block" id="sub-check" style="margin-top:6px">✅ Tekshirish</button>
      ${back ? html`<button class="btn block ghost" id="sub-back">⬅ Orqaga</button>` : ''}
    </div></div></div>`);
  ctx.root.querySelectorAll('[data-url]').forEach((b) => { b.onclick = () => open(b.dataset.url); });
  $('#sub-check', ctx.root).onclick = async (ev) => {
    ev.target.disabled = true;
    ev.target.textContent = 'Tekshirilmoqda…';
    await retry();
  };
  const b = $('#sub-back', ctx.root);
  if (b) b.onclick = back;
}

// Test/mashqni boshlash (url — /api/.../start). Obuna yetishmasa — obuna oynasi; «Tekshirish» shu testni qayta boshlaydi.
export async function startAttempt(url, again = false) {
  try {
    haptic('medium');
    const r = await api(url, { body: {} });
    go(`/run/${r.attempt_id}`);
  } catch (e) {
    if (e.reason !== 'not_subscribed') return toast(e.message, 'err', 4000);
    subscribeScreen(e, () => startAttempt(url, true), { again, back: () => window.dispatchEvent(new HashChangeEvent('hashchange')) });
  }
}

// O'quvchi ilovasining umumiy holati va navigatsiyasi (hash router).
import { tg, html, mount, api } from '../components/core.js';
import { icon } from '../components/art.js';

export const ctx = { me: null, root: null };
export const go = (path, replace = false) => { if (replace) location.replace('#' + path); else location.hash = path; };
export const back = () => (history.length > 1 ? history.back() : go('/', true));

export async function refreshMe() { ctx.me = await api('/api/me'); return ctx.me; }

export function topbar(title, { backTo = null } = {}) {
  return html`<div class="topbar"><button class="back" data-back="${backTo || ''}" aria-label="Orqaga">${icon.back(22)}</button><h1>${title}</h1></div>`;
}

// Telegram'ning o'z "Orqaga" tugmasi: bosh sahifadan boshqa hamma joyda ko'rinadi
export function syncBackButton(isHome) {
  if (!tg?.BackButton) return;
  if (isHome) tg.BackButton.hide(); else tg.BackButton.show();
}

export function page(content) { return mount(ctx.root, html`<div class="page-wrap">${content}</div>`); }

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-back]');
  if (b) { e.preventDefault(); if (b.dataset.back) go(b.dataset.back); else back(); }
  const l = e.target.closest('[data-go]');
  if (l) { e.preventDefault(); go(l.dataset.go); }
});

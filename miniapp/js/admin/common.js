// Admin panel uchun umumiy holat va yordamchilar
import { html, api, toast, downloadUrl } from '../components/core.js';

// A.me — joriy admin (rol, sinflar, savol turlari); A.content — sahifa konteyneri
export const A = { me: null, content: null, topics: null };
export const isSuper = () => A.me?.role === 'super';

// data-act="..." tugmalari uchun bitta delegatsiya
export function actions(el, map) {
  el.onclick = async (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || !el.contains(b) || !map[b.dataset.act]) return;
    if (b !== e.target && e.target.closest('input, select, textarea, label')) return; // qator ichidagi belgilash katakchasi
    e.preventDefault();
    try { await map[b.dataset.act](b, e); } catch (err) { toast(err.message || 'Xatolik', 'err'); }
  };
}

export const gradeName = (g) => A.me?.classes.find((c) => c.id === Number(g))?.name || (g ? `${g}-sinf` : '—');
export const gradeOptions = (sel, { all = 'Barcha sinflar' } = {}) => html`${all ? html`<option value="">${all}</option>` : ''}
  ${A.me.classes.map((c) => html`<option value="${c.id}" ${Number(sel) === c.id ? 'selected' : ''}>${c.name}</option>`)}`;
export const kindName = (k) => A.me?.kinds?.[k] || k;
export const DIFF = { 1: 'Oson', 2: "O'rta", 3: 'Qiyin' };
export const pct = (v) => (v == null ? '—' : `${Math.round(v * 10) / 10}%`);

export async function topicsFor(grade, force = false) {
  if (!A.topics || force) A.topics = await api('/api/admin/topics');
  return grade ? A.topics.filter((t) => t.grade === Number(grade)) : A.topics;
}

export function pager(d, act = 'page') {
  const pages = Math.max(1, Math.ceil(d.total / d.size));
  return html`<div class="pager"><span>Jami: ${d.total}</span>
    <button class="a-btn ghost sm" data-act="${act}" data-p="${d.page - 1}" ${d.page <= 1 ? 'disabled' : ''}>‹</button>
    <span>${d.page} / ${pages}</span>
    <button class="a-btn ghost sm" data-act="${act}" data-p="${d.page + 1}" ${d.page >= pages ? 'disabled' : ''}>›</button></div>`;
}

export const qs = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== '' && v != null)).toString();

export function formData(root) {
  const o = {};
  root.querySelectorAll('[name]').forEach((el) => {
    if (el.type === 'checkbox') o[el.name] = el.checked;
    else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; }
    else o[el.name] = el.value;
  });
  return o;
}

export const readFile = (file) => new Promise((ok, fail) => {
  const r = new FileReader();
  r.onload = () => ok(r.result); r.onerror = () => fail(new Error("Faylni o'qib bo'lmadi"));
  r.readAsDataURL(file);
});

export function pickFile(accept) {
  return new Promise((ok) => {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = accept;
    i.onchange = () => ok(i.files[0] || null);
    i.click();
  });
}

// Rasmni brauzerda kichraytirish (eng uzun tomoni 1200px, JPEG/PNG) — baza yengil bo'lsin
export async function shrinkImage(file) {
  if (file.type === 'image/svg+xml') { if (file.size > 1.5e6) throw new Error('SVG juda katta'); return readFile(file); }
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw new Error('Faqat rasm fayli (PNG, JPG, WebP, GIF, SVG)');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => fail(new Error("Rasmni o'qib bo'lmadi")); i.src = url; });
    const k = Math.min(1, 1200 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    const png = c.toDataURL('image/png');
    const jpg = c.toDataURL('image/jpeg', 0.85);
    const out = png.length < jpg.length * 1.3 ? png : jpg; // chizma/sxemalar PNG da tiniqroq
    if (out.length > 2.8e6) throw new Error('Rasm juda katta');
    return out;
  } finally { URL.revokeObjectURL(url); }
}

// Server qaytargan vaqtinchalik havola orqali faylni yuklab olish
export async function downloadVia(path, body, fallbackName) {
  const { url } = await api(path, { body });
  downloadUrl(url, decodeURIComponent(url.split('/').pop() || fallbackName));
  toast('Yuklab olinmoqda…', 'ok');
}

export const loading = () => html`<div class="spinner"></div>`;
export const emptyRow = (cols, text = "Ma'lumot yo'q") => html`<tr><td colspan="${cols}" class="locked-note">${text}</td></tr>`;

// Mavzular: har bir sinf uchun alohida ro'yxat — qo'shish, tahrirlash, faolsizlantirish, o'chirish
import { html, mount, api, sheet, toast, confirmBox, $ } from '../components/core.js';
import { actions, gradeOptions, gradeName, topicsFor, formData, emptyRow } from './common.js';

const f = { grade: '' };
const CATS = { numbers: 'Sonlar', arithmetic: 'Arifmetika', logic: 'Mantiq', geometry: 'Geometriya', text: 'Matnli masalalar', pattern: 'Qonuniyatlar',
  fraction: 'Kasrlar', equation: 'Tenglamalar', measure: "O'lchovlar", olympiad: 'Olimpiada' };

export async function renderTopics(el) {
  mount(el, html`<div class="toolbar"><select class="input" id="tp-grade">${gradeOptions(f.grade)}</select><span class="grow"></span>
    <button class="a-btn" data-act="new">＋ Yangi mavzu</button></div><div id="tp-list"></div>`);
  el.onchange = (e) => { if (e.target.id === 'tp-grade') { f.grade = e.target.value; load(el); } };
  actions(el, {
    new: () => topicForm(null, () => load(el, true)),
    edit: async (b) => topicForm((await topicsFor()).find((t) => t.id === Number(b.dataset.id)), () => load(el, true)),
    del: async (b) => {
      if (!await confirmBox({ title: "Mavzu o'chirilsinmi?", danger: true, ok: "O'chirish", emoji: '🗑' })) return;
      await api('/api/admin/topics/' + b.dataset.id, { method: 'DELETE' }); toast("O'chirildi", 'ok'); load(el, true);
    },
    questions: (b) => { location.hash = '#/questions'; sessionStorage.setItem('psm_qtopic', b.dataset.id); },
  });
  await load(el, true);
}

async function load(el, force) {
  const rows = await topicsFor(f.grade, force);
  mount($('#tp-list', el), html`<div class="tbl-wrap"><table class="tbl">
    <thead><tr><th></th><th>Mavzu</th><th>Sinf</th><th>Bo'lim</th><th>Savollar</th><th>Holat</th><th></th></tr></thead>
    <tbody>${rows.length ? rows.map((t) => html`<tr><td style="font-size:20px">${t.icon}</td>
      <td><b>${t.title}</b>${t.description ? html`<br><span class="hint">${t.description}</span>` : ''}</td><td>${gradeName(t.grade)}</td>
      <td><span class="hint">${CATS[t.category] || t.category}</span></td>
      <td><a href="#" data-act="questions" data-id="${t.id}">${t.active_questions} / ${t.questions}</a></td>
      <td>${t.active ? html`<span class="pill on">faol</span>` : html`<span class="pill">yashirin</span>`}</td>
      <td style="white-space:nowrap"><button class="a-btn sm ghost" data-act="edit" data-id="${t.id}">✏️</button>
        <button class="a-btn sm ghost" data-act="del" data-id="${t.id}" ${t.questions ? 'disabled title="Mavzuda savollar bor"' : ''}>🗑</button></td></tr>`)
    : emptyRow(7, "Mavzu yo'q")}</tbody></table></div>
    <p class="hint" style="margin-top:8px">Savollar ustunida: tasdiqlangan / jami. Savoli bor mavzuni o'chirib bo'lmaydi — uni yashirish mumkin.</p>`);
}

function topicForm(t, onSaved) {
  const s = sheet(html`<h2 style="margin-bottom:14px">${t ? 'Mavzuni tahrirlash' : 'Yangi mavzu'}</h2><div class="form" id="tpf">
    <div class="two"><label class="field"><span>Sinf *</span><select class="input" name="grade">${gradeOptions(t?.grade || f.grade || 1, { all: '' })}</select></label>
      <label class="field"><span>Bo'lim</span><select class="input" name="category">${Object.entries(CATS).map(([k, v]) => html`<option value="${k}" ${t?.category === k ? 'selected' : ''}>${v}</option>`)}</select></label></div>
    <div class="two"><label class="field"><span>Mavzu nomi *</span><input class="input" name="title" maxlength="120" value="${t?.title || ''}"></label>
      <div class="two"><label class="field"><span>Belgi</span><input class="input" name="icon" maxlength="8" value="${t?.icon || '📘'}"></label>
      <label class="field"><span>Tartib</span><input class="input" name="sort" type="number" min="0" max="999" value="${t?.sort ?? 0}"></label></div></div>
    <label class="field"><span>Tavsif</span><textarea class="input" name="description" maxlength="500">${t?.description || ''}</textarea></label>
    <label class="check"><input type="checkbox" name="active" ${!t || t.active ? 'checked' : ''}> O'quvchilarga ko'rsatish</label>
    <div class="row"><button class="a-btn ghost grow" data-close style="justify-content:center">Bekor qilish</button><button class="a-btn grow" data-act="save" style="justify-content:center">💾 Saqlash</button></div></div>`);
  actions(s.el, {
    save: async () => {
      const v = formData($('#tpf', s.el));
      const body = { ...v, grade: Number(v.grade), sort: Number(v.sort || 0) };
      if (t) await api('/api/admin/topics/' + t.id, { method: 'PATCH', body }); else await api('/api/admin/topics', { body });
      toast('Saqlandi', 'ok'); s.close(); onSaved();
    },
  });
}

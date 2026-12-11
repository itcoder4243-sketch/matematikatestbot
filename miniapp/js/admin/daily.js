// Kun savoli rejasi (7 kun × 4 sinf) va Mini App ichidagi e'lonlar (bot o'zicha xabar yubormaydi)
import { html, mount, api, sheet, toast, confirmBox, fmtDate, $ } from '../components/core.js';
import { actions, gradeName, gradeOptions, qs, emptyRow, kindName, formData } from './common.js';

export async function renderDaily(el) {
  const [plan, bc] = await Promise.all([api('/api/admin/daily'), api('/api/admin/broadcasts')]);
  const days = [...new Set(plan.map((p) => p.day))];
  mount(el, html`
    <div class="panel" style="margin-top:0"><h3>🎯 Kun savoli — 7 kunlik reja</h3>
      <p class="hint" style="margin-bottom:10px">Siz belgilagan savol chiqadi. Belgilanmagan kunga tizim o'zi <b>tasdiqlangan</b> savollardan birini oladi (oxirgi 30 kunda ishlatilmagan): avval shu sinfnikidan, bo'lmasa shu sinfga ochiq testlardan.</p>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Kun</th>${[1, 2, 3, 4].map((g) => html`<th>${gradeName(g)}</th>`)}</tr></thead>
      <tbody>${days.map((day) => html`<tr><td><b>${day.slice(5)}</b></td>${[1, 2, 3, 4].map((g) => {
        const c = plan.find((p) => p.day === day && p.grade === g).challenge;
        return html`<td>${c ? html`<div class="qtext" style="max-width:200px">${c.text || kindName(c.kind)}</div><span class="hint">${c.answered} javob · ${c.correct} to'g'ri</span>` : html`<span class="hint">avtomatik</span>`}
          <br><button class="a-btn sm ghost" data-act="pick" data-day="${day}" data-g="${g}" style="margin-top:4px">${c ? 'Almashtirish' : 'Tanlash'}</button></td>`;
      })}</tr>`)}</tbody></table></div></div>
    <div class="panel"><h3>📢 E'lonlar <span class="hint">o'quvchilar Mini App ichidagi 🔔 bildirishnomalarda ko'radi</span></h3>
      <div class="form" id="bc-form"><div class="two"><label class="field"><span>Sarlavha *</span><input class="input" name="title" maxlength="120"></label>
        <label class="field"><span>Kimga</span><select class="input" name="grade">${gradeOptions('', { all: 'Barcha sinflar' })}</select></label></div>
        <label class="field"><span>Matn</span><textarea class="input" name="body" maxlength="1000" style="min-height:60px"></textarea></label>
        <div><button class="a-btn" data-act="send">📢 E'lon qilish</button></div></div>
      <div class="tbl-wrap" style="margin-top:14px"><table class="tbl"><tbody>${bc.length ? bc.map((n) => html`<tr><td><b>${n.title}</b>${n.body ? html`<br><span class="hint">${n.body}</span>` : ''}</td>
        <td>${n.grade ? gradeName(n.grade) : 'Hammaga'}</td><td>${fmtDate(n.created_at)}</td><td><button class="a-btn sm ghost" data-act="delbc" data-id="${n.id}">🗑</button></td></tr>`)
        : emptyRow(4, "E'lonlar yo'q")}</tbody></table></div></div>`);
  actions(el, {
    pick: (b) => pickDaily(b.dataset.day, Number(b.dataset.g), () => renderDaily(el)),
    send: async () => {
      const v = formData($('#bc-form', el));
      await api('/api/admin/broadcasts', { body: { title: v.title, body: v.body, grade: v.grade ? Number(v.grade) : null } });
      toast("E'lon qilindi", 'ok'); renderDaily(el);
    },
    delbc: async (b) => {
      if (!await confirmBox({ title: "E'lon o'chirilsinmi?", danger: true, ok: "O'chirish", emoji: '🗑' })) return;
      await api('/api/admin/broadcasts/' + b.dataset.id, { method: 'DELETE' }); renderDaily(el);
    },
  });
}

// Istalgan tasdiqlangan savol tanlanadi (boshqa sinfniki ham — masalan 3-sinf testi barcha sinflarga ochiq bo'lsa)
const DAILY_KINDS = ['mcq', 'number', 'expression', 'compare', 'sequence'];
async function pickDaily(day, grade, onDone) {
  const s = sheet(html`<h2 style="margin-bottom:10px">${day} · ${gradeName(grade)} — kun savoli</h2>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:10px">
      <input class="input grow" id="dp-q" placeholder="🔎 Savol matnidan qidirish" style="min-width:180px">
      <select class="input" id="dp-g" style="width:auto">${gradeOptions('', { all: 'Barcha sinflar savollari' })}</select></div>
    <label class="row" style="gap:8px;margin-bottom:10px"><input type="checkbox" id="dp-all"> <span>Shu kuni <b>barcha sinflarga</b> shu savol chiqsin</span></label>
    <div class="tbl-wrap" style="max-height:55vh" id="dp-list"><div class="spinner"></div></div>`, { cls: 'wide' });
  const load = async () => {
    const d = await api('/api/admin/questions?' + qs({ grade: $('#dp-g', s.el).value || null, q: $('#dp-q', s.el).value.trim() || null, status: 'active', size: 100 }));
    const rows = d.rows.filter((q) => DAILY_KINDS.includes(q.kind));
    mount($('#dp-list', s.el), html`<table class="tbl"><tbody>${rows.length ? rows.map((q) => html`<tr class="click" data-act="set" data-id="${q.id}">
      <td><code class="k">${q.id}</code></td><td class="qtext">${q.text || kindName(q.kind)}</td><td><span class="hint">${gradeName(q.grade)} · ${q.tests || q.topic_title || ''}</span></td></tr>`)
    : emptyRow(3, "Tasdiqlangan savol topilmadi")}</tbody></table>`);
  };
  let t;
  $('#dp-q', s.el).oninput = () => { clearTimeout(t); t = setTimeout(load, 300); };
  $('#dp-g', s.el).onchange = load;
  load();
  actions(s.el, {
    set: async (b) => {
      const all = $('#dp-all', s.el).checked;
      const r = await api('/api/admin/daily', { method: 'PUT', body: { day, grade: all ? 'all' : grade, question_id: Number(b.dataset.id) } });
      toast(r.skipped?.length ? `Belgilandi. ${r.skipped.map(gradeName).join(', ')}: javob berilgani uchun o'zgarmadi` : 'Kun savoli belgilandi', 'ok', 4000);
      s.close(); onDone();
    },
  });
}

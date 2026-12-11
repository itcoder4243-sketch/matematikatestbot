// Testlar: yaratish, tahrirlash, holat (qoralama / faol / yopiq), savollarni biriktirish va tartiblash
import { html, mount, api, sheet, toast, confirmBox, fmtTime, $ } from '../components/core.js';
import { actions, gradeOptions, gradeName, topicsFor, formData, pct, emptyRow, kindName, DIFF, qs, pickFile, readFile, downloadVia } from './common.js';
import { openEditor } from './questions.js';

const f = { grade: '' };
const STATUS = { draft: ['Qoralama', 'off'], active: ['Faol', 'on'], closed: ['Yopiq', ''] };
const statusPill = (s) => html`<span class="pill ${STATUS[s][1]}">${STATUS[s][0]}</span>`;
const GRADES = [1, 2, 3, 4];
// «3-sinf» yoki boshqa sinflarga ham ochiq bo'lsa «3-sinf · ochiq: 1, 2, 3, 4-sinf»
const gradesLabel = (t) => (t.grades?.length > 1 ? html`${gradeName(t.grade)}<br><span class="hint">ochiq: ${t.grades.join(', ')}-sinf</span>` : gradeName(t.grade));
const gradeChecks = (t, home) => html`<div class="row" style="flex-wrap:wrap;gap:8px">${GRADES.map((g) => html`<label class="check" style="margin:0">
  <input type="checkbox" class="og" value="${g}" ${g === home || t?.grades?.includes(g) ? 'checked' : ''} ${g === home ? 'disabled' : ''}> ${g}-sinf</label>`)}</div>`;
const pickedGrades = (root) => [...root.querySelectorAll('.og:checked')].map((x) => Number(x.value));

// «Faollashtirish» va «Sinflar» tugmasi: test qaysi sinf o'quvchilariga ochilishini tanlash
async function openFor(t, onDone) {
  const s = sheet(html`<h2 style="margin-bottom:6px">${t.status === 'active' ? '👥 Qaysi sinflarga ochiq' : '▶ Testni ochish'}</h2>
    <p class="hint" style="margin-bottom:12px">«${t.title}» — savollari ${gradeName(t.grade)} uchun. Belgilangan sinflarning barcha o'quvchilari testni ko'radi va ishlay oladi.</p>
    <div id="og-box">${gradeChecks(t, t.grade)}</div>
    <div class="row" style="margin-top:10px"><button class="a-btn sm ghost" data-act="all">✅ Barcha sinflar</button><button class="a-btn sm ghost" data-act="own">Faqat ${gradeName(t.grade)}</button></div>
    <div class="row" style="margin-top:14px"><button class="a-btn ghost grow" data-close style="justify-content:center">Bekor qilish</button>
      <button class="a-btn green grow" data-act="go" style="justify-content:center">${t.status === 'active' ? '💾 Saqlash' : '▶ Ochish'}</button></div>`);
  const set = (fn) => s.el.querySelectorAll('.og:not(:disabled)').forEach((x) => { x.checked = fn(Number(x.value)); });
  actions(s.el, {
    all: () => set(() => true),
    own: () => set(() => false),
    go: async () => {
      const open_grades = pickedGrades(s.el);
      await api('/api/admin/tests/' + t.id, { method: 'PATCH', body: { status: 'active', open_grades } });
      toast(`Test ochildi: ${open_grades.sort().join(', ')}-sinf`, 'ok'); s.close(); onDone();
    },
  });
}

export async function renderTests(el) {
  const id = Number(location.hash.split('/')[2]);
  if (id) return renderTest(el, id);
  mount(el, html`<div class="toolbar"><select class="input" id="t-grade">${gradeOptions(f.grade)}</select>
    <span class="grow"></span><button class="a-btn ghost" data-act="tpl">📄 Shablon</button><button class="a-btn ghost" data-act="file">📥 Fayldan test yuklash</button>
    <button class="a-btn" data-act="new">＋ Yangi test</button></div><div id="t-list"></div>
    <p class="hint" style="margin-top:10px">Test o'quvchilarga faqat «Faol» holatda va unga kamida bitta tasdiqlangan savol biriktirilganda ko'rinadi.</p>`);
  el.onchange = (e) => { if (e.target.id === 't-grade') { f.grade = e.target.value; load(el); } };
  actions(el, {
    new: () => testForm(null, () => load(el)),
    file: () => importTestFile(() => load(el)),
    tpl: () => testTemplate(),
    open: (b) => { location.hash = '#/tests/' + b.dataset.id; },
  });
  await load(el);
}

async function load(el) {
  const rows = await api('/api/admin/tests?' + qs(f));
  mount($('#t-list', el), html`<div class="tbl-wrap"><table class="tbl">
    <thead><tr><th>Test</th><th>Sinf</th><th>Savollar</th><th>Vaqt</th><th>Holat</th><th>Ishlangan</th><th>O'rtacha</th></tr></thead>
    <tbody>${rows.length ? rows.map((t) => html`<tr class="click" data-act="open" data-id="${t.id}">
      <td><b>${t.title}</b>${t.topic_title ? html`<br><span class="hint">${t.topic_title}</span>` : ''}</td><td>${gradesLabel(t)}</td>
      <td>${t.attached_active}<span class="hint"> / ${t.attached} biriktirilgan · testda ${t.question_count}</span></td>
      <td>${fmtTime(t.time_limit_sec)}</td><td>${statusPill(t.status)}</td><td>${t.attempts}</td><td>${pct(t.avg)}</td></tr>`)
    : emptyRow(7, "Hali test yo'q. «Yangi test» tugmasini bosing.")}</tbody></table></div>`);
}

async function testForm(t, onSaved) {
  const grade = t?.grade || Number(f.grade) || 1;
  const s = sheet(html`<h2 style="margin-bottom:14px">${t ? 'Testni tahrirlash' : 'Yangi test'}</h2>
    <div class="form" id="tf">
      <label class="field"><span>Test nomi *</span><input class="input" name="title" maxlength="150" value="${t?.title || ''}" placeholder="Masalan: 3-sinf. Haftalik nazorat №1"></label>
      <label class="field"><span>Tavsif</span><textarea class="input" name="description" maxlength="1000">${t?.description || ''}</textarea></label>
      <div class="two"><label class="field"><span>Sinf *</span><select class="input" name="grade" ${t?.attached ? 'disabled' : ''}>${gradeOptions(grade, { all: '' })}</select></label>
        <label class="field"><span>Mavzu (ixtiyoriy)</span><select class="input" name="topic_id" id="tf-topic"></select></label></div>
      <div class="three"><label class="field"><span>Savollar soni *</span><input class="input" name="question_count" type="number" min="1" max="100" value="${t?.question_count || 10}"></label>
        <label class="field"><span>Vaqt (daqiqa) *</span><input class="input" name="minutes" type="number" min="1" max="240" step="0.5" value="${t ? t.time_limit_sec / 60 : 20}"></label>
        <label class="field"><span>Murakkablik</span><select class="input" name="difficulty"><option value="">Aralash</option>
          ${[1, 2, 3].map((d) => html`<option value="${d}" ${t?.difficulty === d ? 'selected' : ''}>${DIFF[d]}</option>`)}</select></label></div>
      <div class="field"><span>Qaysi sinflarga ochiq</span><div id="tf-og">${gradeChecks(t, grade)}</div>
        <span class="hint">Savollar tanlangan sinf uchun; boshqa sinflarni belgilasangiz, ular ham bu testni ishlay oladi.</span></div>
      <label class="check"><input type="checkbox" name="shuffle" ${!t || t.shuffle ? 'checked' : ''}> Savollar va variantlar tartibini aralashtirish</label>
      <p class="hint">Agar testga «savollar soni»dan ko'proq savol biriktirilsa, har bir o'quvchiga ulardan tasodifiy tanlanadi.</p>
      <div class="row"><button class="a-btn ghost grow" data-close style="justify-content:center">Bekor qilish</button><button class="a-btn grow" data-act="save" style="justify-content:center">💾 Saqlash</button></div>
    </div>`);
  const fillTopics = async (g) => {
    const list = await topicsFor(g);
    mount($('#tf-topic', s.el), html`<option value="">— umumiy —</option>${list.map((x) => html`<option value="${x.id}" ${t?.topic_id === x.id ? 'selected' : ''}>${x.icon} ${x.title}</option>`)}`);
  };
  await fillTopics(grade);
  s.el.onchange = (e) => {
    if (e.target.name !== 'grade') return;
    fillTopics(e.target.value);
    mount($('#tf-og', s.el), gradeChecks({ grades: pickedGrades(s.el) }, Number(e.target.value)));
  };
  actions(s.el, {
    save: async () => {
      const v = formData($('#tf', s.el));
      const body = { title: v.title, description: v.description, grade: Number(v.grade || grade), topic_id: v.topic_id ? Number(v.topic_id) : null,
        question_count: Number(v.question_count), time_limit_sec: Math.round(Number(v.minutes) * 60), difficulty: v.difficulty ? Number(v.difficulty) : null, shuffle: v.shuffle,
        open_grades: pickedGrades(s.el) };
      const r = t ? await api('/api/admin/tests/' + t.id, { method: 'PATCH', body }) : await api('/api/admin/tests', { body });
      toast(t ? 'Saqlandi' : 'Test yaratildi. Endi unga savollar qo\'shing.', 'ok');
      s.close(); onSaved?.(r);
    },
  });
}

async function renderTest(el, id) {
  const t = await api('/api/admin/tests/' + id);
  const reload = () => renderTest(el, id);
  mount(el, html`<div class="toolbar"><button class="a-btn ghost" data-act="back">‹ Testlar</button><span class="grow"></span>
      <button class="a-btn ghost" data-act="xlsx">⬇ Excel</button><button class="a-btn ghost" data-act="edit">✏️ Tahrirlash</button><button class="a-btn red" data-act="del">🗑 O'chirish</button></div>
    <div class="panel" style="margin-top:0"><h3><span>${t.title} ${statusPill(t.status)}</span>
      <span class="row">${t.status === 'active' ? html`<button class="a-btn sm ghost" data-act="grades">👥 Sinflar</button>` : ''}${['draft', 'active', 'closed'].filter((x) => x !== t.status).map((x) => html`<button class="a-btn sm ${x === 'active' ? 'green' : 'ghost'}" data-act="status" data-s="${x}">${x === 'active' ? '▶ Faollashtirish' : x === 'closed' ? '⏹ Yopish' : '↩ Qoralamaga'}</button>`)}</span></h3>
      <div class="hint">${gradeName(t.grade)}${t.grades.length > 1 ? ` (ochiq: ${t.grades.join(', ')}-sinf)` : ''} · ${t.topic_title || 'umumiy'} · ${t.question_count} ta savol · ${fmtTime(t.time_limit_sec)} · ${t.attempts} marta ishlangan · o'rtacha ${pct(t.avg)}</div>
      ${t.description ? html`<p style="margin-top:8px">${t.description}</p>` : ''}</div>
    <div class="panel"><h3><span>Biriktirilgan savollar: ${t.attached_active} tasdiqlangan / ${t.attached} jami</span>
      <span class="row"><button class="a-btn sm ghost" data-act="attach">🔗 Bazadan biriktirish</button><button class="a-btn sm" data-act="newq">＋ Yangi savol</button></span></h3>
      ${t.attached_active < t.question_count ? html`<p class="hint" style="margin-bottom:10px">⚠️ Tasdiqlangan savollar soni (${t.attached_active}) testdagi savollar sonidan (${t.question_count}) kam — o'quvchiga ${t.attached_active} ta savol beriladi.</p>` : ''}
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>Savol</th><th>Tur</th><th>Mavzu</th><th>Holat</th><th></th></tr></thead>
      <tbody>${t.questions.length ? t.questions.map((q, i) => html`<tr>
        <td>${i + 1}</td><td class="qtext"><a href="#" data-act="editq" data-id="${q.id}">${q.text || `#${q.id}`}</a></td><td><span class="hint">${kindName(q.kind)}</span></td>
        <td><span class="hint">${q.topic_title || ''}</span></td><td>${q.active ? html`<span class="pill on">tasdiqlangan</span>` : html`<span class="pill off">qoralama</span>`}</td>
        <td style="white-space:nowrap"><button class="a-btn sm ghost" data-act="up" data-i="${i}" ${i === 0 ? 'disabled' : ''}>↑</button>
          <button class="a-btn sm ghost" data-act="down" data-i="${i}" ${i === t.questions.length - 1 ? 'disabled' : ''}>↓</button>
          <button class="a-btn sm ghost" data-act="detach" data-id="${q.id}" title="Testdan ajratish">✕</button></td></tr>`)
      : emptyRow(6, "Savollar biriktirilmagan. «Yangi savol» orqali qo'lda kiriting yoki bazadan biriktiring.")}</tbody></table></div></div>`);
  const order = t.questions.map((q) => q.id);
  const move = async (i, d) => { [order[i], order[i + d]] = [order[i + d], order[i]]; await api(`/api/admin/tests/${id}/reorder`, { body: { order } }); reload(); };
  actions(el, {
    back: () => { location.hash = '#/tests'; },
    edit: () => testForm(t, reload),
    xlsx: () => downloadVia(`/api/admin/tests/${t.id}/export`, { format: 'xlsx' }, 'test'),
    del: async () => {
      if (!await confirmBox({ title: "Test o'chirilsinmi?", text: "Natijalar tarixi saqlanadi. Faqat shu testga biriktirilgan savollar qoralamaga o'tadi.", danger: true, ok: "O'chirish", emoji: '🗑' })) return;
      await api('/api/admin/tests/' + id, { method: 'DELETE' }); toast("O'chirildi", 'ok'); location.hash = '#/tests';
    },
    grades: () => openFor(t, reload),
    status: async (b) => {
      if (b.dataset.s === 'active') return openFor(t, reload);
      await api('/api/admin/tests/' + id, { method: 'PATCH', body: { status: b.dataset.s } }); toast('Holat yangilandi', 'ok'); reload();
    },
    up: (b) => move(Number(b.dataset.i), -1),
    down: (b) => move(Number(b.dataset.i), 1),
    detach: async (b) => { await api(`/api/admin/tests/${id}/questions/${b.dataset.id}`, { method: 'DELETE' }); toast('Ajratildi', 'ok'); reload(); },
    newq: () => openEditor(null, { preset: { grade: t.grade, topic_id: t.topic_id, test_ids: [t.id] }, onSaved: reload }),
    editq: (b) => openEditor(Number(b.dataset.id), { onSaved: reload }),
    attach: () => attachPicker(t, reload),
  });
}

async function attachPicker(t, onDone) {
  const d = await api('/api/admin/questions?' + qs({ grade: t.grade, size: 100 }));
  const have = new Set(t.questions.map((q) => q.id));
  const rows = d.rows.filter((q) => !have.has(q.id));
  const s = sheet(html`<h2 style="margin-bottom:10px">Bazadan biriktirish — ${gradeName(t.grade)}</h2>
    <p class="hint" style="margin-bottom:10px">Bir savol bir nechta testda bo'lishi mumkin. Faqat shu sinf savollari ko'rsatiladi (oxirgi 100 ta).</p>
    <div class="tbl-wrap" style="max-height:55vh"><table class="tbl"><tbody>${rows.length ? rows.map((q) => html`<tr>
      <td><input type="checkbox" class="pick" value="${q.id}" style="width:18px;height:18px"></td><td class="qtext">${q.text || `#${q.id}`}</td>
      <td><span class="hint">${q.topic_title || ''}</span></td><td>${q.active ? html`<span class="pill on">✓</span>` : html`<span class="pill off">qoralama</span>`}</td></tr>`)
    : emptyRow(4, "Biriktirish uchun boshqa savol yo'q")}</tbody></table></div>
    <div class="row" style="margin-top:12px"><button class="a-btn ghost grow" data-close style="justify-content:center">Bekor qilish</button><button class="a-btn grow" data-act="go" style="justify-content:center">🔗 Biriktirish</button></div>`, { cls: 'wide' });
  actions(s.el, {
    go: async () => {
      const ids = [...s.el.querySelectorAll('.pick:checked')].map((x) => Number(x.value));
      if (!ids.length) return toast('Savol tanlang', 'err');
      const r = await api(`/api/admin/tests/${t.id}/questions`, { body: { question_ids: ids } });
      toast(`${r.added} ta savol biriktirildi`, 'ok'); s.close(); onDone();
    },
  });
}

// ---------------------------------------------------------------- bitta fayl = bitta test
// Fayl tekshiriladi (qaysi qatorda nima xato), keyin bir bosishda test va savollar platformaga chiqadi.
function importTestFile(onDone) {
  let file = null;
  const s = sheet(html`<h2 style="margin-bottom:8px">📥 Fayldan test yuklash</h2>
    <p class="hint" style="margin-bottom:12px">Excel (.xlsx) yoki CSV: tepada test sozlamalari, pastda savollar jadvali. Qanday yozilishini <b>«📄 Shablon»</b>dan yuklab oling.
      Yuklashdan oldin har bir qator tekshiriladi.</p>
    <div class="drop" data-act="pick">📂 Test faylini tanlang (.xlsx, .csv)</div><div id="tf-res" style="margin-top:12px"></div>`, { cls: 'wide' });
  const res = $('#tf-res', s.el);
  const result = (p) => {
    const st = p.settings;
    const row = (r) => html`<tr class="${r.ok ? '' : 'err-row'}"><td>${r.line}</td><td class="qtext">${r.text || '—'}</td>
      <td>${r.ok ? html`<span class="pill on">✓ ${kindName(r.kind)}</span>` : html`<span style="color:#b91c1c;font-weight:700">${r.error}</span>`}</td></tr>`;
    const commitBox = html`<div class="stack" style="margin-top:12px;gap:6px">
      ${p.existing ? html`<label class="check"><input type="checkbox" id="tf-replace"> Mavjud testni shu fayl bilan almashtirish (eski savollari testdan ajratiladi)</label>` : ''}
      <label class="check"><input type="checkbox" id="tf-approve" checked> Savollarni darhol tasdiqlash (o'quvchilarga ko'rinadi)</label>
      <div class="row"><span class="grow"></span><button class="a-btn green" data-act="commit">✓ Testni yuklash (${p.valid} savol)</button></div></div>`;
    return html`<div class="panel" style="margin:0 0 10px"><b>${st.title}</b>
        <div class="hint">${gradeName(st.grade)}${st.open_grades ? ` · ochiq: ${st.open_grades}-sinf` : ''} · ${st.minutes} daqiqa · ${st.status === 'active' ? "faol (o'quvchilar ko'radi)" : 'qoralama'}</div>
        ${p.existing ? html`<p class="pill red" style="margin-top:8px">Bunday nomli test bor (#${p.existing.id}).</p>` : ''}
        ${p.new_topics.length ? html`<p class="hint" style="margin-top:6px">Yangi mavzu yaratiladi: ${p.new_topics.join(', ')}</p>` : ''}</div>
      <div class="row" style="margin-bottom:10px;flex-wrap:wrap"><span class="pill blue">Savollar: ${p.total}</span><span class="pill on">To'g'ri: ${p.valid}</span>
        ${p.invalid ? html`<span class="pill red">Xato: ${p.invalid}</span>` : ''}</div>
      <div class="tbl-wrap" style="max-height:40vh"><table class="tbl"><thead><tr><th>Qator</th><th>Savol</th><th>Natija</th></tr></thead>
        <tbody>${p.rows.map(row)}</tbody></table></div>
      ${p.invalid ? html`<p class="hint" style="margin-top:10px">Qizil qatorlarni faylda tuzatib, qayta tanlang.</p>` : commitBox}`;
  };
  actions(s.el, {
    pick: async () => {
      const fl = await pickFile('.xlsx,.csv,text/csv');
      if (!fl) return;
      if (fl.size > 8e6) return toast('Fayl juda katta (8 MB gacha)', 'err');
      file = { name: fl.name, file: await readFile(fl) };
      $('.drop', s.el).textContent = '📄 ' + fl.name;
      mount(res, html`<div class="spinner"></div>`);
      const p = await api('/api/admin/tests/import/preview', { body: file }).catch((e) => { mount(res, html`<p class="pill red">${e.message}</p>`); throw e; });
      mount(res, result(p));
    },
    commit: async () => {
      const r = await api('/api/admin/tests/import/commit', { body: { ...file, replace: !!$('#tf-replace', s.el)?.checked, approve: $('#tf-approve', s.el).checked } });
      toast(`«${r.title}»: ${r.imported} ta savol yuklandi${r.status === 'active' ? " — o'quvchilarga ochiq" : ' (qoralama)'}`, 'ok', 5000);
      s.close(); onDone();
    },
  });
}

function testTemplate() {
  const s = sheet(html`<h2 style="margin-bottom:8px">📄 Test fayli shabloni</h2>
    <p class="hint" style="margin-bottom:10px">Bitta fayl — bitta test. Shablonda namuna savollar bor: ularni o'chirib, o'z savollaringizni yozing. Excel faylidagi «Qo'llanma» varag'ida har bir ustun tushuntirilgan.</p>
    <div class="tbl-wrap"><table class="tbl"><tbody>
      <tr><td><b>1. Sozlamalar</b><br><span class="hint">har qatorda: kalit | qiymat</span></td><td><code class="k">test_nomi</code> <code class="k">sinf</code> <code class="k">vaqt_daqiqa</code> <code class="k">ochiq_sinflar</code> <code class="k">holat</code> <code class="k">aralashtirish</code> <code class="k">mavzu</code> <code class="k">tavsif</code></td></tr>
      <tr><td><b>2. Savollar jadvali</b><br><span class="hint">sarlavha + har qatorda bitta savol</span></td><td><code class="k">mavzu</code> <code class="k">tur</code> <code class="k">savol</code> <code class="k">A–F</code> <code class="k">javob</code> <code class="k">qoshimcha</code> <code class="k">murakkablik</code> <code class="k">izoh</code> <code class="k">yechim</code> <code class="k">rasm</code></td></tr>
      <tr><td><b>Turlar</b></td><td>mcq — variantli (quiz uchun qulay) · number — sonli javob · expression — ifoda · sequence — kataklar · compare — taqqoslash · match — moslashtirish</td></tr>
      <tr><td><b>holat</b></td><td>faol — o'quvchilar platformada ko'radi · qoralama — yashirin (masalan, faqat Telegram guruh quizi uchun)</td></tr>
    </tbody></table></div>
    <p class="hint" style="margin-top:10px">Mavjud testni ham shu ko'rinishda yuklab olish mumkin (test ichida «⬇ Excel») — tahrirlab qayta yuklasangiz, test yangilanadi.</p>
    <div class="row" style="margin-top:12px"><button class="a-btn grow" data-act="dl" data-fmt="xlsx" style="justify-content:center">⬇ Excel shablon</button>
      <button class="a-btn ghost grow" data-act="dl" data-fmt="csv" style="justify-content:center">⬇ CSV shablon</button></div>`, { cls: 'wide' });
  actions(s.el, { dl: (b) => downloadVia('/api/admin/tests/template', { format: b.dataset.fmt }, 'test-shablon') });
}

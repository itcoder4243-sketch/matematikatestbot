// Savollar bazasi. Barcha savol va javoblarni FAQAT admin qo'lda kiritadi; savol o'quvchiga faqat
// admin «Tasdiqlash» belgisini qo'yib saqlagandan keyin ko'rinadi. Har bir savol sinf + mavzu + testga biriktiriladi.
import { html, mount, api, sheet, toast, confirmBox, fmtDate, $, $$ } from '../components/core.js';
import { renderQuestion, LETTERS } from '../components/question.js';
import { A, actions, gradeOptions, gradeName, topicsFor, pager, qs, kindName, DIFF, emptyRow, pickFile, readFile, shrinkImage, downloadVia } from './common.js';

const f = { grade: '', topic_id: '', test_id: '', kind: '', status: '', q: '', page: 1 };
const selected = new Set();

export async function renderQuestions(el) {
  const fromTopic = sessionStorage.getItem('psm_qtopic');
  if (fromTopic) {
    sessionStorage.removeItem('psm_qtopic');
    const t = (await topicsFor()).find((x) => x.id === Number(fromTopic));
    if (t) Object.assign(f, { grade: String(t.grade), topic_id: String(t.id), test_id: '', page: 1 });
  }
  selected.clear();
  mount(el, html`
    <div class="panel" style="margin-top:0;padding:12px 16px;background:#fffbeb;border-color:#fde68a"><b>✍️ Savollarni faqat admin kiritadi.</b>
      <span class="hint">Platforma savol yaratmaydi va internetdan olmaydi. Yangi va import qilingan savollar <b>qoralama</b> holatida saqlanadi — o'quvchilar ularni faqat siz tasdiqlaganingizdan keyin ko'radi.</span></div>
    <div class="toolbar" style="margin-top:14px">
      <button class="a-btn" data-act="new">＋ Yangi savol</button>
      <button class="a-btn ghost" data-act="import">📥 Excel/CSV import</button>
      <button class="a-btn ghost" data-act="export" data-fmt="xlsx">📤 Excel</button>
      <button class="a-btn ghost" data-act="export" data-fmt="csv">📤 CSV</button>
      <button class="a-btn ghost" data-act="template">📄 Shablon</button></div>
    <div class="toolbar" id="q-filters">
      <input class="input" id="q-q" placeholder="🔎 Savol matni yoki ID" value="${f.q}">
      <select class="input" data-f="grade">${gradeOptions(f.grade)}</select>
      <select class="input" data-f="topic_id" id="q-topic"></select>
      <select class="input" data-f="test_id" id="q-test"></select>
      <select class="input" data-f="kind"><option value="">Barcha turlar</option>${Object.entries(A.me.kinds).map(([k, v]) => html`<option value="${k}" ${f.kind === k ? 'selected' : ''}>${v}</option>`)}</select>
      <select class="input" data-f="status"><option value="">Holat: barchasi</option><option value="active" ${f.status === 'active' ? 'selected' : ''}>Tasdiqlangan</option><option value="draft" ${f.status === 'draft' ? 'selected' : ''}>Qoralama</option></select>
    </div>
    <div class="toolbar" id="q-bulk" style="display:none"><b id="q-sel"></b>
      <button class="a-btn green sm" data-act="bulk" data-on="1">✓ Tasdiqlash (o'quvchilarga ko'rsatish)</button>
      <button class="a-btn ghost sm" data-act="bulk" data-on="0">⏸ Faolsizlantirish</button>
      <button class="a-btn ghost sm" data-act="clearsel">Bekor qilish</button></div>
    <div id="q-list"></div>`);
  await fillFilterLists(el);
  let timer;
  $('#q-q', el).oninput = (e) => { clearTimeout(timer); timer = setTimeout(() => { f.q = e.target.value.trim(); f.page = 1; load(el); }, 300); };
  el.onchange = async (e) => {
    const key = e.target.dataset.f;
    if (key) {
      f[key] = e.target.value; f.page = 1;
      if (key === 'grade') { f.topic_id = ''; f.test_id = ''; await fillFilterLists(el); }
      return load(el);
    }
    if (e.target.classList.contains('q-pick')) {
      e.target.checked ? selected.add(Number(e.target.value)) : selected.delete(Number(e.target.value));
      syncBulk(el);
    }
    if (e.target.id === 'q-all') {
      $$('.q-pick', el).forEach((c) => { c.checked = e.target.checked; e.target.checked ? selected.add(Number(c.value)) : selected.delete(Number(c.value)); });
      syncBulk(el);
    }
  };
  actions(el, {
    new: () => openEditor(null, { preset: { grade: f.grade, topic_id: f.topic_id, test_ids: f.test_id ? [Number(f.test_id)] : [] }, onSaved: () => load(el) }),
    open: (b, e) => { if (!e.target.closest('input')) openEditor(Number(b.dataset.id), { onSaved: () => load(el) }); },
    page: (b) => { f.page = Number(b.dataset.p); load(el); },
    bulk: async (b) => {
      const on = b.dataset.on === '1';
      const r = await api('/api/admin/questions/status', { body: { ids: [...selected], active: on } });
      toast(on ? `${r.changed} ta savol tasdiqlandi` : `${r.changed} ta savol faolsizlantirildi`, 'ok');
      selected.clear(); load(el);
    },
    clearsel: () => { selected.clear(); load(el); },
    import: () => openImport(() => load(el)),
    export: (b) => downloadVia('/api/admin/questions/export', { format: b.dataset.fmt, grade: f.grade || null, topic_id: f.topic_id || null }, 'savollar'),
    template: () => templateInfo(),
  });
  await load(el);
}

async function fillFilterLists(el) {
  const topics = await topicsFor(f.grade);
  mount($('#q-topic', el), html`<option value="">Barcha mavzular</option>${topics.map((t) => html`<option value="${t.id}" ${String(t.id) === f.topic_id ? 'selected' : ''}>${f.grade ? '' : `${t.grade}-s · `}${t.title}</option>`)}`);
  const tests = await api('/api/admin/tests?' + qs({ grade: f.grade }));
  mount($('#q-test', el), html`<option value="">Barcha testlar</option>${tests.map((t) => html`<option value="${t.id}" ${String(t.id) === f.test_id ? 'selected' : ''}>${f.grade ? '' : `${t.grade}-s · `}${t.title}</option>`)}`);
}

function syncBulk(el) {
  $('#q-bulk', el).style.display = selected.size ? 'flex' : 'none';
  $('#q-sel', el).textContent = `${selected.size} ta tanlandi:`;
}

async function load(el) {
  const d = await api('/api/admin/questions?' + qs(f));
  mount($('#q-list', el), html`<div class="tbl-wrap"><table class="tbl">
    <thead><tr><th><input type="checkbox" id="q-all" style="width:18px;height:18px"></th><th>ID</th><th>Savol</th><th>Sinf</th><th>Mavzu / test</th><th>Tur</th><th>Holat</th></tr></thead>
    <tbody>${d.rows.length ? d.rows.map((q) => html`<tr class="click" data-act="open" data-id="${q.id}">
      <td><input type="checkbox" class="q-pick" value="${q.id}" ${selected.has(q.id) ? 'checked' : ''} style="width:18px;height:18px"></td>
      <td><code class="k">${q.id}</code></td><td class="qtext">${q.has_image ? '🖼 ' : ''}${q.text || '—'}</td><td>${q.grade}</td>
      <td><span class="hint">${q.topic_title || '—'}<br>${q.tests || html`<span style="color:#b91c1c">testga biriktirilmagan</span>`}</span></td>
      <td><span class="hint">${kindName(q.kind)} · ${DIFF[q.difficulty]}</span></td>
      <td>${q.active ? html`<span class="pill on">tasdiqlangan</span>` : html`<span class="pill off">qoralama</span>`}</td></tr>`)
    : emptyRow(7, "Savol topilmadi. «Yangi savol» tugmasi orqali qo'lda kiriting.")}</tbody></table></div>${pager(d)}`);
  syncBulk(el);
}

// ---------------------------------------------------------------- savol muharriri
const blank = () => ({ grade: '', topic_id: '', test_ids: [], kind: 'mcq', text: '', image: null, difficulty: 1, explanation: '', steps: [], active: false,
  options: ['', '', '', ''], correct: null, answers: [''], expr: '', unit: '', items: ['', '', '?'], pairs: [{ left: '', right: '' }, { left: '', right: '' }], left: '', right: '', sign: '' });

export async function openEditor(id, { preset = {}, onSaved } = {}) {
  const q = id ? { ...blank(), ...(await api('/api/admin/questions/' + id)) } : { ...blank(), ...Object.fromEntries(Object.entries(preset).filter(([, v]) => v !== '' && v != null)) };
  if (!q.grade) q.grade = 1;
  q.grade = Number(q.grade);
  if (q.items) q.items = q.items.map((x) => (x === null ? '?' : x));
  if (!q.answers?.length) q.answers = [''];
  const s = sheet(html`<div id="qe"></div>`, { cls: 'wide' });
  const root = $('#qe', s.el);

  const draw = async () => {
    const topics = await topicsFor(q.grade);
    const tests = await api('/api/admin/tests?grade=' + q.grade);
    mount(root, html`<h2 style="margin-bottom:4px">${id ? `Savol #${id}` : 'Yangi savol'}</h2>
      ${id ? html`<p class="hint" style="margin-bottom:12px">${q.approved_at ? `Tasdiqlangan: ${fmtDate(q.approved_at)}` : 'Hali tasdiqlanmagan'} · ${q.stats.answered} marta javob berilgan, ${q.stats.correct} to'g'ri</p>` : html`<p class="hint" style="margin-bottom:12px">Barcha maydonlarni qo'lda to'ldiring. * — majburiy.</p>`}
      <div class="grid2" style="align-items:start"><div class="form">
        <div class="three">
          <label class="field"><span>Sinf *</span><select class="input" data-k="grade">${gradeOptions(q.grade, { all: '' })}</select></label>
          <label class="field"><span>Savol turi *</span><select class="input" data-k="kind">${Object.entries(A.me.kinds).map(([k, v]) => html`<option value="${k}" ${q.kind === k ? 'selected' : ''}>${v}</option>`)}</select></label>
          <label class="field"><span>Murakkablik</span><select class="input" data-k="difficulty">${[1, 2, 3].map((d) => html`<option value="${d}" ${Number(q.difficulty) === d ? 'selected' : ''}>${DIFF[d]} (${d * 10} ball)</option>`)}</select></label></div>
        <label class="field"><span>Mavzu *</span><select class="input" data-k="topic_id"><option value="">— mavzuni tanlang —</option>
          ${topics.map((t) => html`<option value="${t.id}" ${Number(q.topic_id) === t.id ? 'selected' : ''}>${t.icon} ${t.title}</option>`)}</select></label>
        <div class="field"><span>Testlar * <span class="hint">(kamida bittasi)</span></span>
          <div class="preview-box" style="background:#f8f9fc;max-height:150px;overflow:auto">${tests.length ? tests.map((t) => html`<label class="check" style="font-weight:600;padding:3px 0">
            <input type="checkbox" class="qe-test" value="${t.id}" ${q.test_ids.includes(t.id) ? 'checked' : ''}> ${t.title} <span class="hint">(${t.status === 'active' ? 'faol' : t.status === 'draft' ? 'qoralama' : 'yopiq'})</span></label>`)
          : html`<span class="hint">Bu sinfda test yo'q — avval «Testlar» bo'limida test yarating.</span>`}</div></div>
        <label class="field"><span>Savol matni ${q.kind === 'expression' || q.kind === 'compare' ? '' : '*'} <span class="hint">formula: <code class="k">$\\frac{1}{2}$</code></span></span>
          <textarea class="input" data-k="text" maxlength="2000" placeholder="${q.kind === 'expression' ? 'Hisoblang:' : q.kind === 'compare' ? 'Taqqoslang:' : 'Savol matnini yozing…'}">${q.text || ''}</textarea></label>
        <div class="field"><span>Rasm (ixtiyoriy)</span><div class="row">
          ${q.image ? html`<img src="${q.image}" alt="" style="max-height:70px;max-width:140px;border-radius:8px;border:1px solid var(--a-line)"><button class="a-btn sm ghost" data-act="noimg">✕ Olib tashlash</button>`
          : html`<button class="a-btn sm ghost" data-act="img">🖼 Rasm yuklash</button><span class="hint">PNG/JPG/SVG — avtomatik kichraytiriladi</span>`}</div></div>
        <div id="qe-kind"></div>
        <label class="field"><span>Qisqa izoh (xato qilganda ko'rsatiladi)</span><textarea class="input" data-k="explanation" maxlength="3000" style="min-height:60px">${q.explanation || ''}</textarea></label>
        <label class="field"><span>Bosqichma-bosqich yechim <span class="hint">(har bir qadam yangi qatorda)</span></span>
          <textarea class="input" data-k="steps" style="min-height:80px">${(q.steps || []).join('\n')}</textarea></label>
        <label class="check" style="background:#ecfdf5;border:1px solid #a7f3d0;padding:10px 12px;border-radius:10px"><input type="checkbox" data-k="active" ${q.active ? 'checked' : ''}>
          <span>Tasdiqlash — o'quvchilarga ko'rsatish<br><span class="hint">Belgilanmasa savol qoralama bo'lib qoladi</span></span></label>
        <div class="row" style="flex-wrap:wrap">
          ${id ? html`<button class="a-btn red" data-act="del">🗑 O'chirish</button>` : ''}<span class="grow"></span>
          <button class="a-btn ghost" data-close>Bekor qilish</button><button class="a-btn" data-act="save">💾 Saqlash</button></div>
      </div>
      <div><div class="hint" style="margin-bottom:6px;font-weight:800">👁 O'quvchi shunday ko'radi:</div><div class="preview-box" id="qe-prev"></div>
        <p class="hint" style="margin-top:8px">To'g'ri javob o'quvchiga test davomida yuborilmaydi — tekshirish faqat serverda.</p></div></div>`);
    drawKind();
    preview();
  };

  const drawKind = () => {
    const box = $('#qe-kind', root);
    const k = q.kind;
    if (k === 'mcq') {
      mount(box, html`<div class="field"><span>Variantlar * <span class="hint">to'g'risini ● bilan belgilang</span></span><div class="form" style="gap:8px">
        ${q.options.map((o, i) => html`<div class="opt-row"><input type="radio" name="qe-correct" value="${i}" ${q.correct === i ? 'checked' : ''}><span class="lt">${LETTERS[i]}</span>
          <input class="input grow" data-opt="${i}" value="${o}" maxlength="300">${q.options.length > 2 ? html`<button class="a-btn sm ghost" data-act="optdel" data-i="${i}">✕</button>` : ''}</div>`)}
        ${q.options.length < 6 ? html`<button class="a-btn sm ghost" data-act="optadd" style="justify-self:start">＋ Variant</button>` : ''}</div></div>`);
    } else if (k === 'number' || k === 'expression') {
      mount(box, html`${k === 'expression' ? html`<label class="field"><span>Ifoda * <span class="hint">masalan: 36 : 4 + 5 × 3</span></span><input class="input" data-k="expr" maxlength="200" value="${q.expr || ''}"></label>` : ''}
        <div class="two"><label class="field"><span>To'g'ri javob(lar) * <span class="hint">bir nechtasi — «;» bilan</span></span><input class="input" data-k="answers" value="${q.answers.join('; ')}" placeholder="24"></label>
        <label class="field"><span>O'lchov birligi</span><input class="input" data-k="unit" maxlength="20" value="${q.unit || ''}" placeholder="sm, kg, so'm…"></label></div>
        <p class="hint">Javob qo'lda kiritiladi. 1/2, 0,5 va 0.5 bir xil qabul qilinadi.</p>`);
    } else if (k === 'sequence') {
      mount(box, html`<label class="field"><span>Ketma-ketlik * <span class="hint">«;» bilan, bo'sh joy — ?</span></span><input class="input" data-k="items" value="${q.items.join('; ')}" placeholder="2; 4; 6; ?; 10"></label>
        <label class="field"><span>Bo'sh joylar javoblari * <span class="hint">tartib bilan, «;» bilan</span></span><input class="input" data-k="answers" value="${q.answers.join('; ')}" placeholder="8"></label>`);
    } else if (k === 'match') {
      mount(box, html`<div class="field"><span>Juftliklar * <span class="hint">o'quvchiga o'ng ustun aralashtirib beriladi</span></span><div class="form" style="gap:8px">
        ${q.pairs.map((p, i) => html`<div class="opt-row"><input class="input grow" data-pl="${i}" value="${p.left}" placeholder="7 × 8"><b>=</b>
          <input class="input grow" data-pr="${i}" value="${p.right}" placeholder="56">${q.pairs.length > 2 ? html`<button class="a-btn sm ghost" data-act="pairdel" data-i="${i}">✕</button>` : ''}</div>`)}
        ${q.pairs.length < 6 ? html`<button class="a-btn sm ghost" data-act="pairadd" style="justify-self:start">＋ Juftlik</button>` : ''}</div></div>`);
    } else if (k === 'compare') {
      mount(box, html`<div class="three"><label class="field"><span>Chap tomon *</span><input class="input" data-k="left" value="${q.left || ''}" placeholder="3 × 7"></label>
        <label class="field"><span>To'g'ri belgi *</span><select class="input" data-k="sign"><option value="">—</option>${['<', '=', '>'].map((x) => html`<option ${q.sign === x ? 'selected' : ''}>${x}</option>`)}</select></label>
        <label class="field"><span>O'ng tomon *</span><input class="input" data-k="right" value="${q.right || ''}" placeholder="20"></label></div>`);
    }
  };

  const splitList = (v) => String(v || '').split(';').map((x) => x.trim()).filter(Boolean);
  const view = () => {
    const c = { kind: q.kind, text: q.text, image: q.image };
    if (q.kind === 'mcq') c.options = q.options.map((o, i) => o || `(${LETTERS[i]} variant)`);
    if (q.kind === 'expression') c.expr = q.expr;
    if ((q.kind === 'number' || q.kind === 'expression') && q.unit) c.unit = q.unit;
    if (q.kind === 'sequence') c.items = q.items.map((x) => (x === '?' || x === '' ? null : x));
    if (q.kind === 'match') { c.left = q.pairs.map((p) => p.left || '…'); c.right = q.pairs.map((p) => p.right || '…'); }
    if (q.kind === 'compare') { c.left = q.left || '…'; c.right = q.right || '…'; }
    return c;
  };
  let pt;
  const preview = () => { clearTimeout(pt); pt = setTimeout(() => { try { renderQuestion($('#qe-prev', root), view(), {}); } catch { /* chala to'ldirilgan */ } }, 150); };

  root.oninput = (e) => {
    const t = e.target, k = t.dataset.k;
    if (k === 'answers') q.answers = splitList(t.value);
    else if (k === 'items') q.items = String(t.value).split(';').map((x) => x.trim()).filter((x, i, a) => x !== '' || i < a.length - 1);
    else if (k && k !== 'active' && k !== 'grade' && k !== 'kind' && k !== 'topic_id') q[k] = k === 'steps' ? t.value.split('\n') : t.value;
    if (t.dataset.opt) q.options[Number(t.dataset.opt)] = t.value;
    if (t.dataset.pl) q.pairs[Number(t.dataset.pl)].left = t.value;
    if (t.dataset.pr) q.pairs[Number(t.dataset.pr)].right = t.value;
    preview();
  };
  root.onchange = async (e) => {
    const t = e.target, k = t.dataset.k;
    if (k === 'grade') { q.grade = Number(t.value); q.topic_id = ''; q.test_ids = []; await draw(); return; }
    if (k === 'kind') { q.kind = t.value; drawKind(); preview(); return; }
    if (k === 'topic_id') q.topic_id = t.value;
    if (k === 'difficulty' || k === 'sign') q[k] = t.value;
    if (k === 'active') q.active = t.checked;
    if (t.name === 'qe-correct') q.correct = Number(t.value);
    if (t.classList.contains('qe-test')) q.test_ids = $$('.qe-test:checked', root).map((x) => Number(x.value));
    preview();
  };
  actions(root, {
    optadd: () => { q.options.push(''); drawKind(); preview(); },
    optdel: (b) => { const i = Number(b.dataset.i); q.options.splice(i, 1); if (q.correct === i) q.correct = null; else if (q.correct > i) q.correct--; drawKind(); preview(); },
    pairadd: () => { q.pairs.push({ left: '', right: '' }); drawKind(); preview(); },
    pairdel: (b) => { q.pairs.splice(Number(b.dataset.i), 1); drawKind(); preview(); },
    img: async () => { const file = await pickFile('image/*'); if (!file) return; q.image = await shrinkImage(file); await draw(); },
    noimg: async () => { q.image = null; await draw(); },
    del: async () => {
      if (!await confirmBox({ title: "Savol o'chirilsinmi?", text: "O'quvchilarning eski natijalari tahlili saqlanib qoladi.", danger: true, ok: "O'chirish", emoji: '🗑' })) return;
      await api('/api/admin/questions/' + id, { method: 'DELETE' }); toast("O'chirildi", 'ok'); s.close(); onSaved?.();
    },
    save: async () => {
      if (!q.test_ids.length) return toast('Kamida bitta testni belgilang', 'err');
      const body = { grade: q.grade, topic_id: Number(q.topic_id) || null, test_ids: q.test_ids, kind: q.kind, text: q.text, image: q.image, difficulty: Number(q.difficulty),
        explanation: q.explanation, steps: (q.steps || []).filter((x) => x.trim()), active: q.active, unit: q.unit };
      if (q.kind === 'mcq') Object.assign(body, { options: q.options, correct: q.correct });
      if (q.kind === 'number' || q.kind === 'expression') Object.assign(body, { answers: q.answers, expr: q.expr });
      if (q.kind === 'sequence') Object.assign(body, { items: q.items, answers: q.answers });
      if (q.kind === 'match') body.pairs = q.pairs;
      if (q.kind === 'compare') Object.assign(body, { left: q.left, right: q.right, sign: q.sign });
      const r = id ? await api('/api/admin/questions/' + id, { method: 'PUT', body }) : await api('/api/admin/questions', { body });
      toast(r.active ? "Saqlandi va o'quvchilarga ko'rsatildi ✓" : 'Qoralama sifatida saqlandi', 'ok');
      s.close(); onSaved?.(r);
    },
  });
  await draw();
}

// ---------------------------------------------------------------- import
function openImport(onDone) {
  let file = null;
  const s = sheet(html`<h2 style="margin-bottom:8px">📥 Savollarni import qilish</h2>
    <p class="hint" style="margin-bottom:12px">Excel (.xlsx) yoki CSV. Avval tekshiruv natijasi ko'rsatiladi. Import qilingan savollar <b>qoralama</b> bo'lib saqlanadi — keyin ularni ko'rib chiqib tasdiqlaysiz.
      Mavzu va test oldindan yaratilgan bo'lishi kerak.</p>
    <div class="drop" data-act="pick">📂 Faylni tanlang (.xlsx, .csv)</div><div id="im-res" style="margin-top:12px"></div>`, { cls: 'wide' });
  const res = $('#im-res', s.el);
  actions(s.el, {
    pick: async () => {
      const fl = await pickFile('.xlsx,.csv,text/csv');
      if (!fl) return;
      if (fl.size > 8e6) return toast('Fayl juda katta (8 MB gacha)', 'err');
      file = { name: fl.name, file: await readFile(fl) };
      $('.drop', s.el).textContent = '📄 ' + fl.name;
      mount(res, html`<div class="spinner"></div>`);
      const p = await api('/api/admin/questions/import/preview', { body: file }).catch((e) => { mount(res, html`<p class="pill red">${e.message}</p>`); throw e; });
      mount(res, html`<div class="row" style="margin-bottom:10px;flex-wrap:wrap"><span class="pill blue">Jami: ${p.total}</span><span class="pill on">To'g'ri: ${p.valid}</span>
        ${p.invalid ? html`<span class="pill red">Xato: ${p.invalid}</span>` : ''}</div>
        <div class="tbl-wrap" style="max-height:45vh"><table class="tbl"><thead><tr><th>Qator</th><th>Savol</th><th>Natija</th></tr></thead>
        <tbody>${p.rows.map((r) => html`<tr class="${r.ok ? '' : 'err-row'}"><td>${r.line}</td><td class="qtext">${r.text || '—'}</td>
          <td>${r.ok ? html`<span class="pill on">✓ ${gradeName(r.grade)} · ${kindName(r.kind)}</span>` : html`<span style="color:#b91c1c;font-weight:700">${r.error}</span>`}</td></tr>`)}</tbody></table></div>
        ${p.valid ? html`<div class="row" style="margin-top:12px;flex-wrap:wrap">${p.invalid ? html`<label class="check"><input type="checkbox" id="im-skip"> Xato qatorlarni o'tkazib yuborish</label>` : ''}
          <span class="grow"></span><button class="a-btn" data-act="commit">✓ ${p.valid} ta savolni qoralama sifatida saqlash</button></div>` : ''}`);
    },
    commit: async () => {
      const r = await api('/api/admin/questions/import/commit', { body: { ...file, skip_invalid: !!$('#im-skip', s.el)?.checked } });
      toast(`${r.imported} ta savol qoralama sifatida saqlandi${r.skipped ? `, ${r.skipped} ta o'tkazildi` : ''}`, 'ok', 4000);
      s.close(); onDone();
    },
  });
}

function templateInfo() {
  const cols = [
    ['sinf', '1, 2, 3 yoki 4'], ['mavzu', 'Mavzu nomi (aynan tizimdagidek) yoki ID'], ['test', 'Test nomi yoki ID; bir nechtasi «;» bilan'],
    ['tur', 'mcq, number, expression, sequence, match, compare'], ['savol', 'Savol matni (formula: $...$)'],
    ['A … F', "mcq: variantlar · match: «chap=o'ng» juftliklar"], ['javob', "mcq: A–F harfi · number/expression/sequence: javob(lar) «;» bilan · compare: <, > yoki ="],
    ['qoshimcha', "number: o'lchov birligi · expression: ifoda · sequence: «2; 4; ?; 8» · compare: «chap|o'ng»"],
    ['murakkablik', '1, 2 yoki 3'], ['izoh', 'Qisqa izoh'], ['yechim', 'Yechim qadamlari «|» bilan'], ['rasm', 'https:// havola (ixtiyoriy)'],
  ];
  const s = sheet(html`<h2 style="margin-bottom:8px">📄 Import shabloni</h2><p class="hint" style="margin-bottom:10px">Shablonda faqat ustunlar sarlavhasi bor — savollarni o'zingiz yozasiz.</p>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Ustun</th><th>Nima yoziladi</th></tr></thead><tbody>${cols.map(([c, d]) => html`<tr><td><code class="k">${c}</code></td><td>${d}</td></tr>`)}</tbody></table></div>
    <div class="row" style="margin-top:12px"><button class="a-btn grow" data-act="dl" data-fmt="xlsx" style="justify-content:center">⬇ Excel shablon</button>
      <button class="a-btn ghost grow" data-act="dl" data-fmt="csv" style="justify-content:center">⬇ CSV shablon</button></div>`, { cls: 'wide' });
  actions(s.el, { dl: (b) => downloadVia('/api/admin/questions/template', { format: b.dataset.fmt }, 'shablon') });
}

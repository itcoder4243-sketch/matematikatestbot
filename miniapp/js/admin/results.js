// Natijalar (barcha urinishlar va ularning tahlili) va reyting (umumiy / sinf / haftalik)
import { html, mount, api, sheet, avatar, fmtDate, fmtDur, num, $ } from '../components/core.js';
import { reviewCard } from '../components/question.js';
import { actions, gradeOptions, gradeName, pager, qs, pct, emptyRow } from './common.js';
import { openStudent } from './students.js';

const f = { grade: '', test_id: '', page: 1 };
const MODE = { test: 'Test', topic: 'Mavzu', quick: 'Tezkor', mistakes: 'Xatolar ustida' };

export async function renderAttempts(el) {
  mount(el, html`<div class="toolbar"><select class="input" id="r-grade">${gradeOptions(f.grade)}</select>
    <select class="input" id="r-test"></select></div><div id="r-list"></div>`);
  const fillTests = async () => {
    const tests = await api('/api/admin/tests?' + qs({ grade: f.grade }));
    mount($('#r-test', el), html`<option value="">Barcha testlar va mashqlar</option>${tests.map((t) => html`<option value="${t.id}" ${String(t.id) === f.test_id ? 'selected' : ''}>${t.title}</option>`)}`);
  };
  await fillTests();
  el.onchange = async (e) => {
    if (e.target.id === 'r-grade') { f.grade = e.target.value; f.test_id = ''; await fillTests(); }
    else if (e.target.id === 'r-test') f.test_id = e.target.value;
    else return;
    f.page = 1; load(el);
  };
  actions(el, {
    page: (b) => { f.page = Number(b.dataset.p); load(el); },
    open: (b) => openAttempt(Number(b.dataset.id)),
    student: (b) => openStudent(Number(b.dataset.id)),
  });
  await load(el);
}

async function load(el) {
  const d = await api('/api/admin/attempts?' + qs(f));
  mount($('#r-list', el), html`<div class="tbl-wrap"><table class="tbl">
    <thead><tr><th>O'quvchi</th><th>Test</th><th>Natija</th><th>Baho</th><th>Ball</th><th>Vaqt</th><th>Sana</th></tr></thead>
    <tbody>${d.rows.length ? d.rows.map((r) => html`<tr class="click" data-act="open" data-id="${r.id}">
      <td><a href="#" data-act="student" data-id="${r.user_id}" class="row" style="gap:8px">${avatar(r.name, r.photo_url, 'sm')}${r.name}</a></td>
      <td>${r.title}<br><span class="hint">${MODE[r.mode] || r.mode} · ${gradeName(r.grade)}</span></td>
      <td><span class="pill ${r.percent >= 70 ? 'on' : r.percent >= 50 ? 'off' : 'red'}">${pct(r.percent)}</span> <span class="hint">${r.correct}/${r.total}</span></td>
      <td><b>${r.mark}</b></td><td>${r.score}</td><td>${fmtDur(r.duration_sec)}</td><td>${fmtDate(r.finished_at)}</td></tr>`)
    : emptyRow(7, "Hali natija yo'q")}</tbody></table></div>${pager(d)}`);
}

async function openAttempt(id) {
  const r = await api('/api/admin/attempts/' + id);
  const a = r.attempt || r;
  const items = r.review || r.items || [];
  sheet(html`<h2>${a.title}</h2><p class="hint" style="margin:4px 0 12px">${a.correct}/${a.total} to'g'ri · ${pct(a.percent)} · baho ${a.mark} · ${fmtDur(a.duration_sec)} · ${fmtDate(a.finished_at)}</p>
    <div class="stack">${items.map((it, i) => reviewCard(it, i))}</div>
    <button class="a-btn ghost" data-close style="margin-top:14px;width:100%;justify-content:center">Yopish</button>`, { cls: 'wide' });
}

// ---------------------------------------------------------------- reyting
const b = { type: 'all', grade: '' };
export async function renderBoard(el) {
  mount(el, html`<div class="toolbar">
    <select class="input" id="b-type"><option value="all">Umumiy reyting</option><option value="week" ${b.type === 'week' ? 'selected' : ''}>Haftalik reyting</option></select>
    <select class="input" id="b-grade">${gradeOptions(b.grade)}</select></div><div id="b-list"></div>`);
  el.onchange = (e) => {
    if (e.target.id === 'b-type') b.type = e.target.value;
    else if (e.target.id === 'b-grade') b.grade = e.target.value;
    else return;
    load2(el);
  };
  actions(el, { student: (x) => openStudent(Number(x.dataset.id)) });
  await load2(el);
}

async function load2(el) {
  const d = await api('/api/admin/leaderboard?' + qs({ type: b.type, grade: b.grade }));
  const medal = ['🥇', '🥈', '🥉'];
  mount($('#b-list', el), html`<div class="tbl-wrap"><table class="tbl">
    <thead><tr><th>#</th><th>O'quvchi</th><th>Sinf</th><th>${b.type === 'week' ? 'Haftalik XP' : 'XP'}</th><th>Daraja</th><th>Ball</th></tr></thead>
    <tbody>${d.rows.length ? d.rows.map((r, i) => html`<tr class="click" data-act="student" data-id="${r.id}">
      <td style="font-size:18px">${medal[i] || i + 1}</td><td><div class="row">${avatar(r.name, r.photo_url, 'sm')}<b>${r.name}</b></div></td>
      <td>${gradeName(r.grade)}</td><td><b>${num(r.xp)}</b></td><td><span class="hint">${r.level}</span></td><td>${num(r.score)}</td></tr>`)
    : emptyRow(6, "Reyting hali bo'sh")}</tbody></table></div>`);
}

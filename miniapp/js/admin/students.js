// O'quvchilar: qidirish (ism / Telegram ID), sinf o'zgartirish, bloklash, XP tuzatish, natijalar tarixi
import { html, mount, api, sheet, toast, confirmBox, avatar, fmtDate, num, $ } from '../components/core.js';
import { actions, gradeOptions, gradeName, pager, qs, pct, emptyRow, formData } from './common.js';

const f = { q: '', grade: '', status: '', page: 1 };

export async function renderStudents(el) {
  mount(el, html`<div class="toolbar">
      <input class="input" id="s-q" placeholder="🔎 Ism, @username yoki Telegram ID" value="${f.q}">
      <select class="input" id="s-grade">${gradeOptions(f.grade)}</select>
      <select class="input" id="s-status">
        <option value="">Barchasi</option><option value="active7" ${f.status === 'active7' ? 'selected' : ''}>7 kunda faol</option>
        <option value="nograde" ${f.status === 'nograde' ? 'selected' : ''}>Sinf tanlamagan</option>
        <option value="blocked" ${f.status === 'blocked' ? 'selected' : ''}>Bloklangan</option></select>
    </div><div id="s-list"></div>`);
  let t;
  $('#s-q', el).oninput = (e) => { clearTimeout(t); t = setTimeout(() => { f.q = e.target.value.trim(); f.page = 1; load(el); }, 300); };
  el.onchange = (e) => {
    if (e.target.id === 's-grade') f.grade = e.target.value;
    else if (e.target.id === 's-status') f.status = e.target.value;
    else return;
    f.page = 1; load(el);
  };
  actions(el, {
    page: (b) => { f.page = Number(b.dataset.p); load(el); },
    open: (b) => openStudent(Number(b.dataset.id), () => load(el)),
  });
  await load(el);
}

async function load(el) {
  const d = await api('/api/admin/students?' + qs(f));
  mount($('#s-list', el), html`<div class="tbl-wrap"><table class="tbl">
    <thead><tr><th>O'quvchi</th><th>Telegram ID</th><th>Sinf</th><th>XP</th><th>Testlar</th><th>O'rtacha</th><th>Oxirgi faollik</th><th></th></tr></thead>
    <tbody>${d.rows.length ? d.rows.map((u) => html`<tr class="click" data-act="open" data-id="${u.id}">
      <td><div class="row">${avatar(u.display_name || u.first_name, u.photo_url, 'sm')}<div><b>${u.display_name || [u.first_name, u.last_name].filter(Boolean).join(' ')}</b>
        ${u.username ? html`<br><span class="hint">@${u.username}</span>` : ''}</div></div></td>
      <td><code class="k">${u.tg_id}</code></td><td>${u.grade ? gradeName(u.grade) : html`<span class="pill off">tanlanmagan</span>`}</td>
      <td>${num(u.xp)}</td><td>${u.tests}</td><td>${pct(u.avg)}</td><td>${fmtDate(u.last_seen_at)}</td>
      <td>${u.blocked ? html`<span class="pill red">bloklangan</span>` : ''}${u.role ? html`<span class="pill blue">${u.role === 'super' ? 'superadmin' : 'admin'}</span>` : ''}</td></tr>`)
    : emptyRow(8, "O'quvchi topilmadi")}</tbody></table></div>${pager(d)}`);
}

export async function openStudent(id, onChange) {
  const d = await api('/api/admin/students/' + id);
  const u = d.user;
  const s = sheet(html`<div class="row" style="margin-bottom:14px">${avatar(u.display_name || u.first_name, u.photo_url, 'lg')}
      <div class="grow"><h2>${u.display_name || [u.first_name, u.last_name].filter(Boolean).join(' ')}</h2>
      <span class="hint">Telegram ID: <code class="k">${u.tg_id}</code> ${u.username ? `· @${u.username}` : ''} · ${u.level.icon} ${u.level.title}</span></div></div>
    <div class="kpis" style="grid-template-columns:repeat(auto-fill,minmax(120px,1fr))">
      <div class="kpi"><span>XP</span><b>${num(u.xp)}</b></div><div class="kpi"><span>Yulduz</span><b>${num(u.stars)}</b></div>
      <div class="kpi"><span>O'rin</span><b>${u.rank ? '#' + u.rank : '—'}</b></div><div class="kpi"><span>Faol kun</span><b>${u.streak}</b></div>
      <div class="kpi"><span>Kun savoli</span><b>${d.daily.c}/${d.daily.n}</b></div></div>
    <div class="panel"><h3>Ma'lumotlar</h3><div class="form" id="st-form">
      <div class="two"><label class="field"><span>Ko'rinadigan ism</span><input class="input" name="display_name" maxlength="80" value="${u.display_name || ''}" placeholder="${u.first_name || ''}"></label>
      <label class="field"><span>Sinf</span><select class="input" name="grade">${gradeOptions(u.grade, { all: u.grade ? '' : '— tanlanmagan —' })}</select></label></div>
      <div class="row"><button class="a-btn" data-act="save">💾 Saqlash</button>
        ${u.role ? html`<span class="hint">Admin bloklanmaydi</span>` : html`<button class="a-btn ${u.blocked ? 'green' : 'red'}" data-act="block">${u.blocked ? '🔓 Blokdan chiqarish' : '⛔ Bloklash'}</button>`}</div></div></div>
    <div class="panel"><h3>XP tuzatish <span class="hint">sababi bilan, audit jurnaliga yoziladi</span></h3>
      <div class="toolbar" id="xp-form"><input class="input" name="amount" type="number" placeholder="+50 yoki -20" style="max-width:150px">
      <input class="input" name="reason" placeholder="Sabab (masalan: olimpiadadagi ishtirok)"><button class="a-btn gold" data-act="xp">Qo'llash</button></div></div>
    <div class="panel"><h3>Natijalar tarixi <span class="hint">${d.history.length} ta</span></h3><div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>Test</th><th>Natija</th><th>Baho</th><th>XP</th><th>Sana</th></tr></thead>
      <tbody>${d.history.length ? d.history.map((h) => html`<tr><td>${h.title}</td><td>${h.correct}/${h.total} · ${pct(h.percent)}</td><td>${h.mark}</td><td>+${h.xp}</td><td>${fmtDate(h.finished_at)}</td></tr>`)
        : emptyRow(5, 'Hali test ishlamagan')}</tbody></table></div></div>
    ${d.topics.length ? html`<div class="panel"><h3>Mavzular bo'yicha o'zlashtirish</h3><div class="tbl-wrap"><table class="tbl"><tbody>
      ${d.topics.filter((t) => t.answered).map((t) => html`<tr><td>${t.icon} ${t.title}</td><td>${t.right_n}/${t.answered}</td><td><span class="pill ${t.mastery >= 70 ? 'on' : t.mastery >= 50 ? 'off' : 'red'}">${t.mastery}%</span></td></tr>`)}
      </tbody></table></div></div>` : ''}
    ${d.achievements.length ? html`<div class="panel"><h3>Yutuqlar</h3>${d.achievements.map((a) => html`<span class="pill blue" style="margin:0 6px 6px 0">${a.icon} ${a.title}</span>`)}</div>` : ''}
    <button class="a-btn ghost" data-close style="margin-top:14px;width:100%;justify-content:center">Yopish</button>`, { cls: 'wide' });
  const done = (msg) => { toast(msg, 'ok'); s.close(); onChange?.(); };
  actions(s.el, {
    save: async () => {
      const v = formData($('#st-form', s.el));
      const body = { display_name: v.display_name };
      if (v.grade) body.grade = Number(v.grade);
      await api('/api/admin/students/' + id, { method: 'PATCH', body });
      done('Saqlandi');
    },
    block: async () => {
      const yes = await confirmBox({ title: u.blocked ? 'Blokdan chiqarilsinmi?' : "O'quvchi bloklansinmi?", text: u.blocked ? '' : 'U ilovaga kira olmaydi, joriy sessiyasi yopiladi.', danger: !u.blocked, emoji: u.blocked ? '🔓' : '⛔' });
      if (!yes) return;
      await api('/api/admin/students/' + id, { method: 'PATCH', body: { blocked: !u.blocked } });
      done(u.blocked ? 'Blokdan chiqarildi' : 'Bloklandi');
    },
    xp: async () => {
      const v = formData($('#xp-form', s.el));
      const r = await api(`/api/admin/students/${id}/xp`, { body: { amount: Number(v.amount), reason: v.reason } });
      done(`XP yangilandi: ${num(r.xp)}`);
    },
  });
  return s;
}

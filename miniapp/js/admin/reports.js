// Hisobotlar: sinf / mavzu / o'quvchi kesimida, kun / hafta / oy / tanlangan davr.
// Natija jadval + rasmiy PNG rasm: matnni nusxalash, rasmni nusxalash, PNG yuklab olish.
import { html, mount, api, toast, copyText, downloadUrl, $ } from '../components/core.js';
import { reportCanvas, canvasBlob } from '../components/report-png.js';
import { actions, gradeOptions, qs, emptyRow } from './common.js';

const f = { by: 'grade', period: 'week', grade: '', from: '', to: '' };
let last = null;

export async function renderReports(el) {
  mount(el, html`<div class="toolbar">
      <select class="input" id="rp-by"><option value="grade">Sinflar kesimida</option><option value="topic" ${f.by === 'topic' ? 'selected' : ''}>Mavzular kesimida</option>
        <option value="student" ${f.by === 'student' ? 'selected' : ''}>O'quvchilar kesimida</option></select>
      <select class="input" id="rp-period">${[['day', 'Bugun'], ['week', 'Shu hafta'], ['month', 'Shu oy'], ['all', 'Barcha vaqt'], ['custom', 'Tanlangan davr']]
        .map(([k, v]) => html`<option value="${k}" ${f.period === k ? 'selected' : ''}>${v}</option>`)}</select>
      <select class="input" id="rp-grade">${gradeOptions(f.grade)}</select>
      <span id="rp-dates" class="row" style="display:${f.period === 'custom' ? 'flex' : 'none'}">
        <input class="input" type="date" id="rp-from" value="${f.from}"><input class="input" type="date" id="rp-to" value="${f.to}"></span>
      <button class="a-btn" data-act="run">Ko'rsatish</button></div>
    <div id="rp-out"></div>`);
  el.onchange = (e) => {
    const map = { 'rp-by': 'by', 'rp-period': 'period', 'rp-grade': 'grade', 'rp-from': 'from', 'rp-to': 'to' };
    if (!map[e.target.id]) return;
    f[map[e.target.id]] = e.target.value;
    $('#rp-dates', el).style.display = f.period === 'custom' ? 'flex' : 'none';
    if (f.period !== 'custom' || (f.from && f.to)) run(el);
  };
  const png = () => reportCanvas(last);
  actions(el, {
    run: () => run(el),
    text: () => copyText(last.text),
    copyimg: async () => {
      try {
        const blob = await canvasBlob(png());
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        toast('Rasm nusxalandi ✓', 'ok');
      } catch { toast("Bu qurilmada rasmni nusxalab bo'lmaydi — PNG yuklab oling", 'err', 4000); }
    },
    png: async () => {
      const name = `hisobot-${f.by}-${f.period}`;
      const { url } = await api('/api/admin/files/png', { body: { data: png().toDataURL('image/png'), name } });
      downloadUrl(url, decodeURIComponent(url.split('/').pop()));
      toast('Yuklab olinmoqda…', 'ok');
    },
  });
  await run(el);
}

async function run(el) {
  const out = $('#rp-out', el);
  mount(out, html`<div class="spinner"></div>`);
  last = await api('/api/admin/reports?' + qs(f));
  const prev = reportCanvas(last);
  mount(out, html`<div class="panel" style="margin-top:0"><h3><span>${last.title}<br><span class="hint">${last.period}</span></span>
      <span class="row" style="flex-wrap:wrap"><button class="a-btn sm ghost" data-act="text">📋 Matnni nusxalash</button>
      <button class="a-btn sm ghost" data-act="copyimg">🖼 Rasmni nusxalash</button><button class="a-btn sm" data-act="png">⬇ PNG yuklab olish</button></span></h3>
    <div class="tbl-wrap"><table class="tbl"><thead><tr>${last.columns.map((c) => html`<th>${c}</th>`)}</tr></thead>
      <tbody>${last.rows.length ? last.rows.map((r) => html`<tr>${r.map((v, i) => html`<td>${i === 1 ? html`<b>${v}</b>` : v}</td>`)}</tr>`) : emptyRow(last.columns.length, "Bu davrda ma'lumot yo'q")}</tbody></table></div></div>
    <div class="panel"><h3>PNG ko'rinishi</h3><div id="rp-img" style="overflow:auto"></div></div>`);
  prev.style.maxWidth = '100%'; prev.style.height = 'auto'; prev.style.borderRadius = '10px'; prev.style.border = '1px solid var(--a-line)';
  $('#rp-img', out).appendChild(prev);
}

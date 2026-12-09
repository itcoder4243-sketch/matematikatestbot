// Admin dashboard: asosiy ko'rsatkichlar, sinflar kesimi, qiyin mavzular, 14 kunlik faollik
import { html, mount, api, num } from '../components/core.js';
import { pct } from './common.js';

export async function renderOverview(el) {
  const d = await api('/api/admin/overview');
  const maxA = Math.max(1, ...d.activity.map((x) => x.attempts));
  mount(el, html`
    <div class="kpis">
      <div class="kpi" data-e="👨‍🎓"><span>O'quvchilar</span><b>${num(d.students)}</b><small>${d.blocked ? `${d.blocked} ta bloklangan` : 'jami'}</small></div>
      <div class="kpi" data-e="🔥"><span>Bugun faol</span><b>${num(d.active_today)}</b><small>o'quvchi</small></div>
      <div class="kpi" data-e="📝"><span>Testlar</span><b>${num(d.tests_active)}</b><small>faol / ${num(d.tests_total)} jami</small></div>
      <div class="kpi" data-e="❓"><span>Tasdiqlangan savollar</span><b>${num(d.questions)}</b><small>o'quvchilarga ko'rinadi</small></div>
      <div class="kpi" data-e="✅"><span>Bugun ishlangan</span><b>${num(d.attempts_today)}</b><small>jami ${num(d.attempts_total)}</small></div>
      <div class="kpi" data-e="🎯"><span>O'rtacha natija</span><b>${pct(d.avg_percent)}</b><small>bugun: ${pct(d.avg_today)}</small></div>
      <div class="kpi" data-e="🏅"><span>Eng faol sinf</span><b>${d.most_active_grade ? d.most_active_grade.name : '—'}</b><small>${d.most_active_grade ? `${d.most_active_grade.attempts_7d} test / 7 kun` : "hali ma'lumot yo'q"}</small></div>
    </div>
    <div class="panel"><h3>So'nggi 14 kun — ishlangan testlar</h3>
      <div class="mini-chart">${d.activity.map((x) => html`<div title="${x.day}: ${x.attempts} test, ${x.users} faol o'quvchi">
        <span>${x.attempts || ''}</span><i style="height:${(x.attempts / maxA) * 100}%"></i><span>${x.day.slice(8)}</span></div>`)}</div></div>
    <div class="grid2">
      <div class="panel"><h3>Sinflar kesimida</h3><div class="tbl-wrap"><table class="tbl">
        <thead><tr><th>Sinf</th><th>O'quvchi</th><th>Test (7 kun)</th><th>O'rtacha</th></tr></thead>
        <tbody>${d.by_grade.map((g) => html`<tr><td><b>${g.name}</b></td><td>${g.students}</td><td>${g.attempts_7d}</td><td>${pct(g.avg_percent)}</td></tr>`)}</tbody></table></div></div>
      <div class="panel"><h3>Eng ko'p xato qilinadigan mavzular</h3><div class="tbl-wrap"><table class="tbl">
        <thead><tr><th>Mavzu</th><th>Sinf</th><th>Xato</th></tr></thead>
        <tbody>${d.hard_topics.length ? d.hard_topics.map((t) => html`<tr><td>${t.title}</td><td>${t.grade}</td><td><span class="pill red">${t.wrong_pct}%</span> <span class="hint">${t.answered} javob</span></td></tr>`)
          : html`<tr><td colspan="3" class="locked-note">Kamida 5 ta javob yig'ilgach ko'rinadi</td></tr>`}</tbody></table></div></div>
    </div>`);
}

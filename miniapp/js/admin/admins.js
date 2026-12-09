// Adminlar (qo'shish / rol / o'chirish — faqat SUPERADMIN) va audit jurnali (faqat SUPERADMIN)
import { html, mount, api, toast, confirmBox, fmtDate, avatar, $ } from '../components/core.js';
import { A, actions, isSuper, formData, emptyRow } from './common.js';

const ACTIONS = {
  'question.create': "Savol qo'shdi", 'question.update': 'Savolni tahrirladi', 'question.delete': "Savolni o'chirdi", 'question.approve': 'Savollarni tasdiqladi',
  'question.deactivate': 'Savollarni faolsizlantirdi', 'question.import': 'Savollarni import qildi', 'question.export': 'Savollarni eksport qildi',
  'test.create': 'Test yaratdi', 'test.update': "Testni o'zgartirdi", 'test.delete': "Testni o'chirdi", 'test.attach': 'Savol biriktirdi', 'test.detach': 'Savolni ajratdi',
  'topic.create': "Mavzu qo'shdi", 'topic.update': "Mavzuni o'zgartirdi", 'topic.delete': "Mavzuni o'chirdi",
  'student.update': "O'quvchini o'zgartirdi", 'student.xp': "XP o'zgartirdi", 'settings.update': "Sozlamalarni o'zgartirdi",
  'admin.add': "Admin qo'shdi", 'admin.role': "Rolni o'zgartirdi", 'admin.remove': "Adminni o'chirdi", 'daily.set': 'Kun savolini belgiladi',
  'broadcast.create': "E'lon qildi", 'broadcast.delete': "E'lonni o'chirdi", 'backup.create': 'Zaxira yaratdi', 'backup.download': 'Zaxirani yuklab oldi',
  'backup.restore': 'Bazani tikladi', 'backup.delete': "Zaxirani o'chirdi", login: 'Kirdi',
};

export async function renderAdmins(el) {
  const list = await api('/api/admin/admins');
  const audit = isSuper() ? await api('/api/admin/audit') : null;
  mount(el, html`
    <div class="panel" style="margin-top:0"><h3>🛡 Adminlar</h3>
      ${isSuper() ? html`<div class="toolbar" id="ad-form"><input class="input" name="tg_id" inputmode="numeric" placeholder="Telegram ID (raqam)" style="max-width:200px">
        <input class="input" name="name" placeholder="Ism (ixtiyoriy)"><select class="input" name="role"><option value="admin">Admin</option><option value="super">Superadmin</option></select>
        <button class="a-btn" data-act="add">＋ Qo'shish</button></div>
        <p class="hint" style="margin-bottom:10px">Telegram ID ni @userinfobot orqali bilish mumkin. Admin botga /start yozganda «⚙️ ADMIN PANEL» tugmasini ko'radi.</p>` : ''}
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Admin</th><th>Telegram ID</th><th>Rol</th><th>Oxirgi faollik</th><th></th></tr></thead>
      <tbody>${list.map((a) => {
        const self = a.tg_id === A.me.tg_id;
        return html`<tr><td><div class="row">${avatar(a.name || String(a.tg_id), a.photo_url, 'sm')}<div><b>${a.name || '—'}</b>${self ? html` <span class="pill blue">siz</span>` : ''}
          ${a.username ? html`<br><span class="hint">@${a.username}</span>` : ''}</div></div></td><td><code class="k">${a.tg_id}</code></td>
        <td>${a.role === 'super' ? html`<span class="a-role">SUPERADMIN</span>` : html`<span class="a-role admin">ADMIN</span>`}${a.from_env ? html` <span class="hint">(.env)</span>` : ''}</td>
        <td>${fmtDate(a.last_active)}</td>
        <td style="white-space:nowrap">${isSuper() && !self && !a.from_env ? html`
          <button class="a-btn sm ghost" data-act="role" data-tg="${a.tg_id}" data-role="${a.role === 'super' ? 'admin' : 'super'}">${a.role === 'super' ? '↓ Admin qilish' : '↑ Superadmin'}</button>
          <button class="a-btn sm ghost" data-act="remove" data-tg="${a.tg_id}">🗑</button>` : ''}</td></tr>`;
      })}</tbody></table></div></div>
    ${audit ? html`<div class="panel"><h3>📜 Audit jurnali <span class="hint">oxirgi 200 ta amal</span></h3><div class="tbl-wrap" style="max-height:60vh"><table class="tbl">
      <thead><tr><th>Vaqt</th><th>Kim</th><th>Amal</th><th>Obyekt</th><th>IP</th></tr></thead>
      <tbody>${audit.length ? audit.map((r) => html`<tr><td style="white-space:nowrap">${fmtDate(r.created_at)}</td><td>${r.actor_name || r.actor_tg_id || 'tizim'}</td>
        <td>${ACTIONS[r.action] || r.action}</td><td><span class="hint">${r.target || ''}</span></td><td><span class="hint">${r.ip || ''}</span></td></tr>`) : emptyRow(5, "Jurnal bo'sh")}</tbody></table></div></div>` : ''}`);
  actions(el, {
    add: async () => {
      const v = formData($('#ad-form', el));
      await api('/api/admin/admins', { body: { tg_id: Number(v.tg_id), name: v.name, role: v.role } });
      toast("Admin qo'shildi", 'ok'); renderAdmins(el);
    },
    role: async (b) => {
      await api('/api/admin/admins/' + b.dataset.tg, { method: 'PATCH', body: { role: b.dataset.role } });
      toast("Rol o'zgartirildi", 'ok'); renderAdmins(el);
    },
    remove: async (b) => {
      if (!await confirmBox({ title: 'Admin huquqi olib tashlansinmi?', text: 'Uning admin sessiyasi darhol bekor qilinadi.', danger: true, ok: 'Olib tashlash', emoji: '🛡' })) return;
      await api('/api/admin/admins/' + b.dataset.tg, { method: 'DELETE' }); toast('Olib tashlandi', 'ok'); renderAdmins(el);
    },
  });
}

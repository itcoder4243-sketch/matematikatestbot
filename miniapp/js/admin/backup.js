// Zaxira nusxa (faqat SUPERADMIN): yaratish, yuklab olish, tiklash (saqlangan yoki yuklangan fayldan), o'chirish
import { html, mount, api, toast, confirmBox, fmtDate } from '../components/core.js';
import { actions, emptyRow, pickFile, readFile, downloadVia } from './common.js';

const size = (b) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.ceil(b / 1e3)} KB`);

export async function renderBackups(el) {
  const list = await api('/api/admin/backups');
  mount(el, html`<div class="panel" style="margin-top:0"><h3>💾 Zaxira nusxalar
      <span class="row" style="flex-wrap:wrap"><button class="a-btn sm" data-act="create">＋ Hozir yaratish</button>
      <button class="a-btn sm ghost" data-act="current">⬇ Joriy bazani yuklab olish</button><button class="a-btn sm gold" data-act="upload">⬆ Fayldan tiklash</button></span></h3>
    <p class="hint" style="margin-bottom:10px">Tizim har kuni avtomatik zaxira oladi (auto-…). Tiklashdan oldin joriy baza alohida «pre-restore» nusxa sifatida saqlanadi.</p>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Fayl</th><th>Hajmi</th><th>Sana</th><th></th></tr></thead>
    <tbody>${list.length ? list.map((b) => html`<tr><td><code class="k">${b.name}</code></td><td>${size(b.size)}</td><td>${fmtDate(b.created_at)}</td>
      <td style="white-space:nowrap"><button class="a-btn sm ghost" data-act="dl" data-name="${b.name}">⬇</button>
        <button class="a-btn sm ghost" data-act="restore" data-name="${b.name}">↺ Tiklash</button>
        <button class="a-btn sm ghost" data-act="del" data-name="${b.name}">🗑</button></td></tr>`) : emptyRow(4, "Zaxira nusxa yo'q")}</tbody></table></div></div>`);
  const restored = () => { toast('Baza tiklandi. Sahifa yangilanadi…', 'ok', 4000); setTimeout(() => location.reload(), 1500); };
  actions(el, {
    create: async () => { const r = await api('/api/admin/backups', { body: {} }); toast(`Yaratildi: ${r.name}`, 'ok'); renderBackups(el); },
    current: () => downloadVia('/api/admin/backups/download', {}, 'math.db'),
    dl: (b) => downloadVia('/api/admin/backups/download', { name: b.dataset.name }, b.dataset.name),
    restore: async (b) => {
      if (!await confirmBox({ title: 'Bazani tiklash?', text: `Joriy ma'lumotlar «${b.dataset.name}» holatiga qaytariladi. Joriy baza avval alohida saqlanadi.`, danger: true, ok: 'Tiklash', emoji: '↺' })) return;
      await api('/api/admin/backups/restore', { body: { name: b.dataset.name } }); restored();
    },
    upload: async () => {
      const f = await pickFile('.db,.sqlite,application/octet-stream');
      if (!f) return;
      if (f.size > 40e6) return toast('Fayl juda katta (40 MB gacha)', 'err');
      if (!await confirmBox({ title: 'Fayldan tiklash?', text: `«${f.name}» tekshiriladi va joriy baza uning bilan almashtiriladi.`, danger: true, ok: 'Tiklash', emoji: '⬆' })) return;
      await api('/api/admin/backups/restore', { body: { file: await readFile(f) } }); restored();
    },
    del: async (b) => {
      if (!await confirmBox({ title: "Zaxira o'chirilsinmi?", text: b.dataset.name, danger: true, ok: "O'chirish", emoji: '🗑' })) return;
      await api('/api/admin/backups/' + encodeURIComponent(b.dataset.name), { method: 'DELETE' }); renderBackups(el);
    },
  });
}

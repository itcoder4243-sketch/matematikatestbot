// Sozlamalar: kirish rejimi (hamma uchun / yopiq guruh), ruxsat ro'yxati, texnik ishlar, mashq sozlamalari, bot holati.
// O'zgartirish — faqat SUPERADMIN; oddiy admin faqat ko'radi.
import { html, mount, api, toast, fmtDate, $ } from '../components/core.js';
import { actions, isSuper, formData } from './common.js';

export async function renderSettings(el) {
  const d = await api('/api/admin/settings');
  const s = d.settings, bot = d.bot, ro = isSuper() ? '' : 'disabled';
  const groups = d.groups.filter((g) => g.type !== 'private');
  mount(el, html`
    ${isSuper() ? '' : html`<div class="panel" style="margin-top:0;background:#fffbeb;border-color:#fde68a">🔒 Sozlamalarni faqat SUPERADMIN o'zgartira oladi.</div>`}
    <div class="grid2" style="align-items:start">
    <div class="panel" style="margin-top:0"><h3>🔐 Kirish rejimi</h3><div class="form" id="set-access">
      <label class="check"><input type="radio" name="mode" value="open" ${s.open_access ? 'checked' : ''} ${ro}> <span><b>Hamma uchun ochiq</b><br><span class="hint">Botni ochgan har kim foydalana oladi</span></span></label>
      <label class="check"><input type="radio" name="mode" value="group" ${s.open_access ? '' : 'checked'} ${ro}> <span><b>Faqat yopiq guruh a'zolari</b><br><span class="hint">A'zolik Telegram orqali tekshiriladi (bot guruhda admin bo'lishi kerak)</span></span></label>
      <label class="field"><span>Guruh</span><select class="input" name="group_id" ${ro}><option value="">— tanlanmagan —</option>
        ${groups.map((g) => html`<option value="${g.chat_id}" ${s.group_id === g.chat_id ? 'selected' : ''}>${g.title || g.chat_id} (${g.bot_status || '?'})</option>`)}
        ${s.group_id && !groups.some((g) => g.chat_id === s.group_id) ? html`<option value="${s.group_id}" selected>${s.group_id}</option>` : ''}</select>
        <span class="hint">Ro'yxatda bo'lmasa: botni guruhga qo'shing va admin qiling — guruh shu yerda paydo bo'ladi.</span></label>
      <label class="field"><span>Ruxsat ro'yxati (ustozlar) — Telegram ID lar</span><textarea class="input" name="allow_tg_ids" ${ro} placeholder="123456789, 987654321" style="min-height:60px">${s.allow_tg_ids.join(', ')}</textarea>
        <span class="hint">Bu ID lar guruh a'zoligisiz ham kira oladi. Adminlar har doim kira oladi.</span></label>
      <label class="check" style="background:#fef2f2;padding:10px;border-radius:10px"><input type="checkbox" name="maintenance" ${s.maintenance ? 'checked' : ''} ${ro}> <span><b>Texnik ishlar rejimi</b><br><span class="hint">O'quvchilar vaqtincha kira olmaydi, adminlar kira oladi</span></span></label>
    </div></div>
    <div><div class="panel" style="margin-top:0"><h3>🧮 O'quv sozlamalari</h3><div class="form" id="set-study">
      <div class="three"><label class="field"><span>Mashqdagi savollar</span><input class="input" type="number" name="practice_count" min="3" max="50" value="${s.practice_count}" ${ro}></label>
        <label class="field"><span>Savolga soniya</span><input class="input" type="number" name="practice_sec_per_q" min="15" max="600" value="${s.practice_sec_per_q}" ${ro}></label>
        <label class="field"><span>Kun savoli XP</span><input class="input" type="number" name="daily_xp" min="1" max="200" value="${s.daily_xp}" ${ro}></label></div>
      <label class="field"><span>Bosh sahifadagi e'lon</span><input class="input" name="welcome_note" maxlength="300" value="${s.welcome_note}" ${ro} placeholder="Masalan: Juma kuni nazorat testi bo'ladi!"></label>
    </div></div>
    <div class="panel"><h3>🤖 Bot holati</h3>
      <div class="tbl-wrap"><table class="tbl"><tbody>
        <tr><td>Bot</td><td>${bot.username ? html`<b>@${bot.username}</b>` : html`<span class="pill red">ulanmagan</span>`}</td></tr>
        <tr><td>BOT_TOKEN</td><td>${bot.configured ? html`<span class="pill on">sozlangan (.env)</span>` : html`<span class="pill red">yo'q</span>`}</td></tr>
        <tr><td>Polling</td><td>${bot.polling ? html`<span class="pill on">ishlayapti</span>` : html`<span class="pill off">to'xtagan</span>`} <span class="hint">${bot.last_ok ? 'oxirgi: ' + fmtDate(bot.last_ok) : ''}</span></td></tr>
        <tr><td>Mini App URL</td><td><code class="k">${bot.app_url || '—'}</code></td></tr>
        ${bot.last_error ? html`<tr><td>Oxirgi xato</td><td><span class="hint" style="color:#b91c1c">${bot.last_error.message} · ${fmtDate(bot.last_error.at)}</span></td></tr>` : ''}
      </tbody></table></div></div></div></div>
    ${isSuper() ? html`<div class="toolbar" style="margin-top:16px"><button class="a-btn" data-act="save">💾 Sozlamalarni saqlash</button></div>` : ''}`);
  actions(el, {
    save: async () => {
      const a = formData($('#set-access', el)), st = formData($('#set-study', el));
      if (a.mode === 'group' && !a.group_id) return toast('Yopiq rejim uchun guruhni tanlang', 'err');
      await api('/api/admin/settings', { method: 'PUT', body: {
        open_access: a.mode === 'open', group_id: a.group_id ? Number(a.group_id) : null, allow_tg_ids: a.allow_tg_ids, maintenance: a.maintenance,
        practice_count: Number(st.practice_count), practice_sec_per_q: Number(st.practice_sec_per_q), daily_xp: Number(st.daily_xp), welcome_note: st.welcome_note,
      } });
      toast('Saqlandi', 'ok'); renderSettings(el);
    },
  });
}

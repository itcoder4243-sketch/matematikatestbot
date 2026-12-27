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
  subscriptionPanel(el, d);
}

// ---------------------------------------------------------------- majburiy obuna
// Kino botlardagi kabi: o'quvchi ro'yxatdagi hamma kanal va guruhlarga obuna bo'lmaguncha testlarni ishlay olmaydi.
const SUB_ICON = (t) => (t === 'channel' ? '📢' : '👥');
const IG_DEFAULT = 'Instagram sahifamiz';

function subscriptionPanel(el, d) {
  const s = d.settings, ro = isSuper() ? '' : 'disabled';
  const botName = d.bot.username ? '@' + d.bot.username : 'Bot';
  const box = document.createElement('div');
  el.prepend(box);
  const fromSaved = (chats) => chats.map((c) => ({ key: String(c.chat_id), title: c.title, type: c.type, label: c.label || '' }));
  let list = fromSaved(s.required_chats);
  let ig = s.instagram_url || '', igLabel = s.instagram_label || '';
  const known = d.groups.filter((g) => g.type !== 'private' && g.bot_status === 'administrator');
  const step = (n, title, body) => html`<div style="display:flex;gap:10px;margin-top:14px"><span class="pill on" style="height:24px;min-width:24px;justify-content:center">${n}</span>
    <div class="grow"><b>${title}</b>${body}</div></div>`;

  // O'ng tomon: o'quvchi botda ko'radigan xabar (Telegram uslubida) — har bir o'zgarishda darhol yangilanadi
  const preview = () => {
    const p = $('#sub-prev', box);
    if (!p) return;
    const btn = (t) => html`<div style="background:rgba(255,255,255,.92);border-radius:8px;padding:9px 10px;margin-top:4px;text-align:center;font-weight:600;color:#2a7ab0;font-size:14px">${t}</div>`;
    mount(p, list.length || ig ? html`<div style="background:#ffffff;border-radius:14px 14px 14px 4px;padding:10px 12px;box-shadow:0 1px 2px rgba(0,0,0,.12);font-size:14px;color:#111">
        <div style="color:#2a7ab0;font-weight:700;margin-bottom:4px">${botName}</div><div style="white-space:pre-wrap">${d.sub_text}</div></div>
      ${list.map((c) => btn(`${SUB_ICON(c.type)} ${c.label || c.title || c.key}`))}
      ${ig ? btn(`📸 ${igLabel || IG_DEFAULT}`) : ''}
      ${btn('✅ Tekshirish')}`
      : html`<p class="hint" style="text-align:center;padding:30px 10px">Ro'yxat bo'sh — o'quvchi to'g'ridan-to'g'ri «🚀 MATEMATIKANI BOSHLASH» tugmasini ko'radi.</p>`);
  };

  const draw = () => mount(box, html`<div class="panel" style="margin-top:0"><h3>📢 Majburiy obuna <span class="hint">${list.length ? `${list.length} ta kanal/guruh — yoqilgan` : "o'chiq"}</span></h3>
    <p class="hint">O'quvchi botda /start bosganda, Mini App'ni ochganda va har bir testni boshlaganda tekshiriladi: ro'yxatdagi hammasiga obuna bo'lmaguncha test ishlay olmaydi.
      Saqlaganingizdan so'ng hozir kirib turganlar ham darhol tekshiriladi. Adminlar va ruxsat ro'yxatidagi ustozlar tekshirilmaydi.</p>
    <div class="grid2" style="align-items:start;gap:18px">
    <div>
      ${step(1, 'Botni kanal yoki guruhga admin qiling', html`<p class="hint" style="margin:4px 0 0">Kanal → ✏️ Tahrirlash → Administratorlar → Admin qo'shish → <code class="k">${botName}</code> ni toping.
        <b>«Foydalanuvchilarni taklif qilish»</b> huquqini yoqib qo'ying — bot shu orqali obuna havolasini oladi. Bot admin bo'lmasa, a'zolikni tekshira olmaydi va saqlashda xato chiqadi.</p>`)}
      ${step(2, 'Kanal yoki guruhni qo\'shing', html`<p class="hint" style="margin:4px 0 8px">Eng osoni — ro'yxatdan tanlang (bot admin bo'lgan chatlar shu yerda chiqadi).
        Yoki yozing: ochiq kanal uchun <code class="k">@kanal_nomi</code> yoki <code class="k">https://t.me/kanal_nomi</code>, yopiq kanal uchun ID <code class="k">-1001234567890</code>.
        Yopiq kanalning <code class="k">t.me/+…</code> taklif havolasi ishlamaydi — uni ro'yxatdan tanlang.</p>
        ${ro ? '' : html`<div class="row" style="gap:8px;flex-wrap:wrap">
          <select class="input" id="sub-known" style="width:auto;min-width:200px"><option value="">— bot admin bo'lgan chatlar —</option>
            ${known.filter((g) => !list.some((c) => c.key === String(g.chat_id))).map((g) => html`<option value="${g.chat_id}">${SUB_ICON(g.type)} ${g.title || g.chat_id}</option>`)}</select>
          <input class="input grow" id="sub-key" placeholder="@kanal_nomi yoki https://t.me/kanal_nomi" style="min-width:180px">
          <button class="a-btn ghost" data-act="sub-add">＋ Qo'shish</button></div>`}`)}
      ${step(3, 'Tugmada nima deb chiqsin? (ixtiyoriy)', html`<p class="hint" style="margin:4px 0 8px">Bo'sh qoldirsangiz, kanalning Telegram'dagi nomi chiqadi. Masalan: «Matematika kanalimiz», «3-sinf guruhi».
        Oldidagi belgi avtomatik: 📢 — kanal, 👥 — guruh.</p>
        <div class="tbl-wrap"><table class="tbl"><tbody>${list.length ? list.map((c, i) => html`<tr>
          <td style="width:42%">${SUB_ICON(c.type)} <b>${c.title || c.key}</b><br><span class="hint">${c.key}</span></td>
          <td><input class="input" data-label="${i}" maxlength="40" value="${c.label}" placeholder="${c.title || 'Kanal nomi'}" ${ro}></td>
          <td style="text-align:right;width:44px">${ro ? '' : html`<button class="a-btn sm ghost" data-act="sub-del" data-i="${i}" title="Olib tashlash">🗑</button>`}</td></tr>`)
          : html`<tr><td class="hint">Hali kanal qo'shilmagan — majburiy obuna o'chiq.</td></tr>`}</tbody></table></div>`)}
      ${step(4, 'Instagram (ixtiyoriy)', html`<p class="hint" style="margin:4px 0 8px">Instagram'da profilingizni oching → <b>«Profilni ulashish»</b> → <b>«Havolani nusxalash»</b> → shu yerga qo'ying.
        Yoki faqat akkaunt nomini yozing: <code class="k">@akkaunt</code>. Post yoki reels havolasi emas, profil havolasi bo'lsin.
        Instagram obunasini hech qaysi bot tekshira olmaydi (Instagram bunga imkon bermaydi) — tugma ko'rinadi, lekin tekshirilmaydi.</p>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <input class="input grow" id="sub-ig" value="${ig}" placeholder="https://instagram.com/akkaunt yoki @akkaunt" style="min-width:200px" ${ro}>
          <input class="input" id="sub-iglabel" value="${igLabel}" maxlength="40" placeholder="Tugma: ${IG_DEFAULT}" style="width:auto;min-width:170px" ${ro}></div>`)}
      ${ro ? '' : html`<div class="row" style="margin-top:16px"><span class="grow"></span><button class="a-btn" data-act="sub-save">💾 ${list.length || ig ? 'Majburiy obunani saqlash' : "Saqlash (obuna o'chiq)"}</button></div>`}
    </div>
    <div style="position:sticky;top:10px">
      <div class="hint" style="margin-bottom:6px;font-weight:700">📱 Botda shunday ko'rinadi</div>
      <div id="sub-prev" style="background:linear-gradient(160deg,#cfe3c3,#a9cf9c);border-radius:16px;padding:14px;min-height:160px"></div>
      <p class="hint" style="margin-top:8px">Faqat o'quvchi hali obuna bo'lmagan kanallar ko'rsatiladi. Mini App'da ham xuddi shu ro'yxat «Bir qadam qoldi! 🚀» oynasida chiqadi.
        «✅ Tekshirish» bosilganda hammasiga obuna bo'lgan bo'lsa — «🚀 MATEMATIKANI BOSHLASH» tugmasi ochiladi.</p>
    </div></div></div>`);
  const redraw = () => { draw(); preview(); };
  redraw();
  box.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.label !== undefined) list[Number(t.dataset.label)].label = t.value;
    else if (t.id === 'sub-ig') ig = t.value.trim();
    else if (t.id === 'sub-iglabel') igLabel = t.value;
    else return;
    preview();
  });
  actions(box, {
    'sub-add': () => {
      const key = $('#sub-known', box).value || $('#sub-key', box).value.trim();
      if (!key) return toast('Kanalni ro\'yxatdan tanlang yoki @kanal_nomi / t.me havolasini yozing', 'err');
      const g = known.find((x) => String(x.chat_id) === key);
      if (!list.some((c) => c.key === key)) list.push({ key, title: g?.title || '', type: g?.type || 'channel', label: '' });
      redraw();
    },
    'sub-del': (b) => { list.splice(Number(b.dataset.i), 1); redraw(); },
    'sub-save': async () => {
      const r = await api('/api/admin/subscription', { method: 'PUT', body: { chats: list.map((c) => ({ key: c.key, label: c.label })), instagram_url: ig, instagram_label: igLabel } });
      list = fromSaved(r.required_chats);
      ig = r.instagram_url; igLabel = r.instagram_label;
      s.required_chats = r.required_chats; s.instagram_url = ig; s.instagram_label = igLabel;
      toast(r.required_chats.length ? `Saqlandi: ${r.required_chats.length} ta kanal/guruh majburiy. Botda o'ngdagidek chiqadi.` : "Majburiy obuna o'chirildi", 'ok', 5000);
      redraw();
    },
  });
}

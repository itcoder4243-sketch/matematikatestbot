// Telegram guruh va kanallarda quiz: chatlar ro'yxati, quizni boshlash/to'xtatish, natijalar tarixi va Excel
import { html, mount, api, sheet, toast, confirmBox, fmtDate, $ } from '../components/core.js';
import { actions, gradeName, emptyRow, downloadVia } from './common.js';

const TYPE = { channel: '📢 Kanal', supergroup: '👥 Guruh', group: '👥 Guruh' };
const STATUS = { done: ['Yakunlandi', 'on'], stopped: ["To'xtatildi", ''], failed: ['Xato', 'red'], running: ['Ketyapti', 'blue'] };
let timer = null;

export async function renderQuiz(el) {
  clearInterval(timer);
  const d = await api('/api/admin/quiz');
  const bot = d.bot ? '@' + d.bot : 'bot';
  mount(el, html`
    <div class="panel" style="margin-top:0"><h3>🎯 Guruh va kanallarda matematik quiz</h3>
      <p class="hint">Bot savollarni Telegram «quiz» so'rovnomasi qilib birma-bir tashlaydi, oxirida g'oliblarni (🥇🥈🥉) shu chatning o'ziga e'lon qiladi.
        Variantli savollar o'z variantlari bilan, ochiq javobli savollar esa siz kiritgan to'g'ri javob va unga yaqin variantlar bilan chiqadi.</p>
      <ol class="hint" style="margin:10px 0 0 18px;line-height:1.7">
        <li>${bot} ni guruh yoki kanalingizga <b>admin</b> qiling (xabar yuborish huquqi bilan).</li>
        <li>O'sha chatda <code class="k">/quiz</code> yozing — menyudan test, savollar soni va vaqtni tanlaysiz. Chat bu ro'yxatga o'zi tushadi.</li>
        <li>Yoki shu yerdan boshlang: chat ro'yxatda bo'lmasa, @username yoki ID orqali qo'shing.</li></ol>
      <div class="row" style="margin-top:12px;gap:8px;flex-wrap:wrap"><input class="input grow" id="qz-chat" placeholder="@kanal_nomi yoki -1001234567890" style="min-width:200px">
        <button class="a-btn" data-act="add">＋ Chatni qo'shish</button></div></div>

    ${d.running.length ? html`<div class="panel"><h3>▶️ Hozir ketyapti</h3><div class="tbl-wrap"><table class="tbl"><tbody>${d.running.map((r) => html`<tr>
      <td><b>${r.title}</b><br><span class="hint">${r.chat_title || r.chat_id}</span></td>
      <td><div class="bar" style="width:140px"><i style="width:${Math.round((100 * r.idx) / r.total)}%"></i></div><span class="hint">${r.idx}/${r.total} savol · ${r.sec} s</span></td>
      <td>${r.channel ? html`<span class="hint">kanal (anonim)</span>` : html`👥 ${r.participants}`}</td>
      <td><button class="a-btn sm red" data-act="stop" data-chat="${r.chat_id}">⏹ To'xtatish</button></td></tr>`)}</tbody></table></div></div>` : ''}

    <div class="panel"><h3>💬 Chatlar <span class="hint">bot admin bo'lgan guruh va kanallar</span></h3>
      <div class="tbl-wrap"><table class="tbl"><tbody>${d.chats.length ? d.chats.map((c) => html`<tr>
        <td><b>${c.title || c.chat_id}</b><br><span class="hint">${TYPE[c.type] || c.type} · <code>${c.chat_id}</code></span></td>
        <td>${c.bot_status === 'administrator' ? html`<span class="pill on">admin</span>` : html`<span class="pill">${c.bot_status || "noma'lum"}</span>`}</td>
        <td class="row" style="gap:6px;justify-content:flex-end"><button class="a-btn sm green" data-act="go" data-chat="${c.chat_id}" ${d.running.some((r) => r.chat_id === c.chat_id) ? 'disabled' : ''}>▶ Quiz boshlash</button>
          <button class="a-btn sm ghost" data-act="del" data-chat="${c.chat_id}">🗑</button></td></tr>`)
      : emptyRow(3, `Hali chat yo'q. ${bot} ni guruhga admin qilib, u yerda /quiz yozing.`)}</tbody></table></div></div>

    <div class="panel"><h3>🏆 Natijalar tarixi</h3><div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>Quiz</th><th>Chat</th><th>Sana</th><th>Qatnashdi</th><th>Holat</th><th></th></tr></thead>
      <tbody>${d.history.length ? d.history.map((h) => html`<tr>
        <td><b>${h.title}</b><br><span class="hint">${h.idx}/${h.total} savol · ${h.sec} s</span></td><td>${h.chat_title || h.chat_id}</td>
        <td>${fmtDate(h.started_at)}</td><td>${h.channel ? html`<span class="hint">anonim</span>` : h.participants}</td>
        <td><span class="pill ${STATUS[h.status][1]}">${STATUS[h.status][0]}</span></td>
        <td class="row" style="gap:6px;justify-content:flex-end">${h.result_text ? html`<button class="a-btn sm ghost" data-act="res" data-id="${h.id}">📄 Natija</button>` : ''}
          ${!h.channel && h.participants ? html`<button class="a-btn sm ghost" data-act="xlsx" data-id="${h.id}">⬇ Excel</button>` : ''}</td></tr>`)
      : emptyRow(6, "Hali quiz o'tkazilmagan")}</tbody></table></div></div>`);

  actions(el, {
    add: async () => {
      const chat = $('#qz-chat', el).value.trim();
      if (!chat) return toast('@username yoki ID kiriting', 'err');
      const c = await api('/api/admin/quiz/chats', { body: { chat } });
      toast(`Qo'shildi: ${c.title}`, 'ok'); renderQuiz(el);
    },
    del: async (b) => {
      if (!await confirmBox({ title: "Chat ro'yxatdan olib tashlansinmi?", text: "Bot chatdan chiqmaydi — faqat bu ro'yxatdan o'chadi. Keyin /quiz yozilsa, yana qo'shiladi.", danger: true, ok: "Olib tashlash", emoji: '🗑' })) return;
      await api('/api/admin/quiz/chats/' + b.dataset.chat, { method: 'DELETE' }); renderQuiz(el);
    },
    go: (b) => startSheet(d, d.chats.find((c) => String(c.chat_id) === b.dataset.chat), () => renderQuiz(el)),
    stop: async (b) => {
      if (!await confirmBox({ title: "Quiz to'xtatilsinmi?", text: "Shu paytgacha bo'lgan natija chatga e'lon qilinadi.", ok: "To'xtatish", emoji: '⏹' })) return;
      await api(`/api/admin/quiz/${b.dataset.chat}/stop`, { body: {} }); toast("To'xtatildi, natija chatga yuborildi", 'ok'); renderQuiz(el);
    },
    res: (b) => {
      const h = d.history.find((x) => String(x.id) === b.dataset.id);
      const text = h.result_text.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
      sheet(html`<h2 style="margin-bottom:10px">📄 ${h.title}</h2><pre style="white-space:pre-wrap;font:inherit;line-height:1.6">${text}</pre>`, { cls: 'wide' });
    },
    xlsx: (b) => downloadVia(`/api/admin/quiz/runs/${b.dataset.id}/export`, {}, 'quiz-natija'),
  });
  // Quiz ketayotganda ro'yxat o'zi yangilanib turadi
  if (d.running.length) timer = setInterval(() => { if (!document.body.contains(el) || location.hash.indexOf('#/quiz') !== 0) return clearInterval(timer); renderQuiz(el).catch(() => clearInterval(timer)); }, 8000);
}

function startSheet(d, chat, onDone) {
  if (!d.tests.length) return toast("Quizga yaraydigan test yo'q. Testga tasdiqlangan savollar qo'shing.", 'err', 4000);
  const s = sheet(html`<h2 style="margin-bottom:6px">▶ Quiz boshlash</h2><p class="hint" style="margin-bottom:12px">${TYPE[chat.type] || ''} «${chat.title}»</p>
    <div class="form">
      <label class="field"><span>Test</span><select class="input" id="qs-test">${d.tests.map((t) => html`<option value="${t.id}">${t.title} — ${gradeName(t.grade)} · ${t.playable} savol${t.playable < t.total ? ` (${t.total - t.playable} tasi quizga mos emas)` : ''}</option>`)}</select></label>
      <div class="two"><label class="field"><span>Savollar soni</span><select class="input" id="qs-count"></select></label>
        <label class="field"><span>Har bir savolga</span><select class="input" id="qs-sec">${[15, 30, 45, 60, 90, 120].map((x) => html`<option value="${x}" ${x === 30 ? 'selected' : ''}>${x} soniya</option>`)}</select></label></div>
      <p class="hint">Bot avval e'lon yozadi, 10 soniyadan keyin birinchi savol chiqadi. Oxirida natija shu chatga e'lon qilinadi.</p>
      <div class="row"><button class="a-btn ghost grow" data-close style="justify-content:center">Bekor qilish</button>
        <button class="a-btn green grow" data-act="start" style="justify-content:center">🚀 Boshlash</button></div></div>`);
  const fillCount = () => {
    const t = d.tests.find((x) => String(x.id) === $('#qs-test', s.el).value);
    const counts = [...new Set([5, 10, 15, 20].filter((n) => n < t.playable).concat(t.playable))];
    mount($('#qs-count', s.el), html`${counts.map((n) => html`<option value="${n}" ${n === t.playable ? 'selected' : ''}>${n === t.playable ? `Hammasi (${n})` : `${n} ta (tasodifiy)`}</option>`)}`);
  };
  $('#qs-test', s.el).onchange = fillCount;
  fillCount();
  actions(s.el, {
    start: async () => {
      const r = await api('/api/admin/quiz/start', { body: { chat_id: chat.chat_id, test_id: Number($('#qs-test', s.el).value), count: Number($('#qs-count', s.el).value), sec: Number($('#qs-sec', s.el).value) } });
      toast(`Quiz boshlandi: ${r.total} ta savol 🚀`, 'ok', 4000); s.close(); onDone();
    },
  });
}

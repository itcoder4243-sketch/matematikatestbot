// Telegram guruh va kanallarda matematik quiz (QuizBot uslubida).
// Platforma admini botni guruh/kanalga admin qilib qo'shadi va u yerda /quiz yozadi (yoki admin paneldan boshlaydi).
// Bot tanlangan testning savollarini vaqt bo'yicha birma-bir «quiz» so'rovnoma qilib tashlaydi va oxirida
// g'oliblarni shu chatga e'lon qiladi. Bot o'zicha hech qachon boshlamaydi — faqat admin buyrug'i bilan.
//
// Variantli (mcq) savollar o'z variantlari bilan chiqadi. Ochiq javobli savollarda admin kiritgan to'g'ri javob
// yoniga unga yaqin, lekin noto'g'ri variantlar qo'shiladi (to'g'ri javobni tizim hisoblamaydi — faqat admin javobi).
// Moslashtirish va SVG rasmli savollar Telegramda ko'rsatib bo'lmagani uchun o'tkazib yuboriladi.
'use strict';
const config = require('../config');
const { tg } = require('./telegram-api');
const { get, all, run } = require('../database/db');
const { now } = require('../utils/time');
const { bad } = require('../utils/http');
const Q = require('../services/questions');
const { valueOf } = require('../utils/mathcheck');

const COUNTDOWN = 10, GAP = 4;           // boshlanishdan oldin va savollar orasidagi tanaffus (soniya)
const SCALE = Number(process.env.QUIZ_TIME_SCALE) || 1; // faqat avtomatik testlarda vaqtni tezlashtirish uchun
const TIMES = [15, 30, 45, 60, 90];
const MEDALS = ['🥇', '🥈', '🥉'];
const RUNS = new Map();                   // chat_id → quiz holati (har o'zgarishda bazaga yoziladi)
const TIMERS = new Map();
const ctl = { botName: () => null };

const clip = (s, n) => (s && s.length > n ? s.slice(0, n - 1) + '…' : s || '');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const fmtNum = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const secs = (ms) => (ms / 1000).toFixed(1).replace('.', ',');
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = (a) => [...new Set(a)];

// ---------------------------------------------------------------- savol → Telegram quiz
// Formulalar oddiy matnga: $\frac{1}{4}$ → 1/4, \cdot → ·
const plain = (s) => String(s || '').replace(/\$([^$]*)\$/g, '$1').replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1/$2')
  .replace(/\\cdot/g, '·').replace(/\\times/g, '×').replace(/\\div/g, ':').replace(/\\[a-zA-Z]+/g, '').replace(/[{}]/g, '').replace(/[ \t]+/g, ' ').trim();

// To'g'ri javobga yaqin noto'g'ri variantlar (sonli javob uchun)
function numberWrong(ans) {
  const s = String(ans).trim();
  const fr = /^(\d+)\s*\/\s*(\d+)$/.exec(s);
  if (fr) {
    const a = Number(fr[1]), b = Number(fr[2]);
    return uniq([`${a + 1}/${b}`, a > 1 ? `${a - 1}/${b}` : `${a}/${b + 1}`, `${b}/${a}`, `${a}/${b + 2}`]).filter((x) => x !== s);
  }
  const v = valueOf(s);
  if (v === null || !Number.isInteger(v) || v < 0) return null;
  const near = [v + 10, v - 10, v + 1, v - 1, v + 2, v - 2];
  if (v > 9) near.push(Number(String(v).split('').reverse().join('')));
  if (v >= 100) near.push(v + 100, v - 100);
  if (v > 0 && v <= 50) near.push(v * 2);
  return uniq(near.filter((x) => Number.isInteger(x) && x >= 0 && x !== v)).map(fmtNum);
}

// Kataklar: bitta bo'sh joy — son; bir nechta va so'zli kataklar (soat : daqiqa) — to'liq yozuv
function sequenceChoice(items, values) {
  const words = items.some((x) => x !== null && !/^[\d\s.,/-]+$/.test(x));
  const render = (vals) => {
    if (!words) return vals.join(', ');
    let k = 0;
    return items.map((x) => (x === null ? vals[k++] : x)).join(' ').replace(/\s*:\s*/g, ':');
  };
  const blanks = items.map((x, i) => (x === null ? i : -1)).filter((i) => i >= 0);
  const wrong = [];
  blanks.forEach((pos, bi) => {
    const v = valueOf(values[bi]);
    if (v === null || !Number.isInteger(v)) return;
    // Soat: ±1–2; daqiqa: ±5–15 (0–59, ikki xonali); boshqa sonlar: yaqin qiymatlar
    const minute = items[pos - 1] === ':', hour = items[pos + 1] === ':';
    const deltas = minute ? [5, -5, 10, -10, 15, -15] : hour ? [1, -1, 2, -2] : [1, -1, 5, -5, 10, -10, 2];
    for (const d of deltas) {
      const nv = v + d;
      if (nv < 0 || (minute && nv > 59) || (hour && nv > 23)) continue;
      const arr = [...values];
      arr[bi] = minute ? String(nv).padStart(2, '0') : String(nv);
      wrong.push(render(arr));
    }
  });
  return { correct: render(values), wrong: uniq(wrong).filter((x) => x !== render(values)) };
}

function imageOf(src) {
  if (!src) return { ok: true, url: null };
  if (/\.svg$/i.test(src) || /^data:image\/svg/.test(src)) return { ok: false };
  if (/^https:\/\//.test(src)) return { ok: true, url: src };
  if (/^\/media\//.test(src) && /^https:\/\//.test(config.appUrl)) return { ok: true, url: config.appUrl + src };
  return { ok: false };
}

// null — bu savolni Telegram quizida ko'rsatib bo'lmaydi
function toPoll(row) {
  const q = Q.parse(row);
  const img = imageOf(q.image);
  if (!img.ok) return null;
  let text = plain(q.text), correct, wrong;
  if (q.kind === 'mcq') {
    const opts = q.data.options.map((o) => plain(o));
    return finish({ text, options: opts, correct: q.answer.index });
  }
  if (q.kind === 'compare') {
    text = `${text || 'Taqqoslang'}\n${plain(q.data.left)}  ⬜  ${plain(q.data.right)}`;
    return finish({ text, options: ['<', '>', '='], correct: ['<', '>', '='].indexOf(q.answer.sign) });
  }
  if (q.kind === 'number' || q.kind === 'expression') {
    if (q.kind === 'expression') text = `${text || 'Hisoblang'}\n${plain(q.data.expr)} = ?`;
    const unit = q.data.unit ? ' ' + q.data.unit : '';
    const v = valueOf(q.answer.values[0]);
    correct = (v !== null && Number.isInteger(v) ? fmtNum(v) : String(q.answer.values[0])) + unit;
    wrong = numberWrong(q.answer.values[0])?.map((x) => x + unit);
  } else if (q.kind === 'sequence') {
    text = `${text}\n${q.data.items.map((x) => (x === null ? '❓' : x)).join(' ').replace(/\s*:\s*/g, ':')}`;
    ({ correct, wrong } = sequenceChoice(q.data.items, q.answer.values));
  } else return null; // moslashtirish
  if (!wrong || wrong.length < 3) return null;
  const opts = [correct, ...shuffle(wrong.slice(0, 6)).slice(0, 3)];
  const order = shuffle([0, 1, 2, 3]);
  return finish({ text, options: order.map((i) => opts[i]), correct: order.indexOf(0) });

  function finish(p) {
    if (!p.text || p.correct < 0 || p.options.length < 2) return null;
    const steps = (q.steps || []).filter(Boolean).join(' → ');
    return { ...p, image: img.url, explanation: clip(plain(steps || q.explanation || '').replace(/\n+/g, ' '), 190) };
  }
}

// Testning quizga yaraydigan savollari (tasdiqlangan, tartib bo'yicha)
function playable(testId) {
  return all(`SELECT q.* FROM test_questions tq JOIN questions q ON q.id=tq.question_id WHERE tq.test_id=? AND q.active=1 ORDER BY tq.pos, q.id`, testId)
    .filter((r) => toPoll(r)).map((r) => r.id);
}
function quizTests() {
  return all(`SELECT t.id, t.title, t.grade, t.status, (SELECT COUNT(*) FROM test_questions tq JOIN questions q ON q.id=tq.question_id
      WHERE tq.test_id=t.id AND q.active=1) total FROM tests t WHERE t.status<>'closed' ORDER BY t.created_at DESC, t.id DESC`)
    .filter((t) => t.total > 0).map((t) => ({ ...t, playable: playable(t.id).length })).filter((t) => t.playable > 0);
}

// ---------------------------------------------------------------- holat
const stateOf = (r) => JSON.stringify({ qids: r.qids, polls: r.polls, scores: r.scores, stats: r.stats, next: r.next, msg: r.msg, errors: r.errors || 0, cheered: !!r.cheered });
const save = (r) => run('UPDATE quiz_runs SET idx=?, state=?, participants=? WHERE id=?', r.idx, stateOf(r), Object.keys(r.scores).length, r.id);

function start({ chat, testId, sec, count, by, msg }) {
  if (RUNS.has(chat.id)) bad("Bu chatda quiz allaqachon ketyapti. Avval uni to'xtating.");
  const t = get('SELECT id, title FROM tests WHERE id=?', testId);
  if (!t) bad('Test topilmadi');
  let qids = playable(t.id);
  if (!qids.length) bad("Bu testda quizga yaraydigan savol yo'q");
  if (count && count < qids.length) { const keep = new Set(shuffle([...qids]).slice(0, count)); qids = qids.filter((id) => keep.has(id)); }
  sec = Math.min(600, Math.max(10, Number(sec) || 30));
  const r = { chat: chat.id, chatTitle: chat.title || '', channel: chat.type === 'channel', testId: t.id, title: t.title, sec, qids,
    total: qids.length, idx: 0, polls: {}, scores: {}, stats: {}, msg: msg || null, errors: 0 };
  r.id = Number(run(`INSERT INTO quiz_runs(chat_id, chat_title, channel, test_id, title, sec, total, idx, state, started_by, started_at)
    VALUES(?,?,?,?,?,?,?,0,?,?,?)`, r.chat, r.chatTitle, r.channel ? 1 : 0, r.testId, r.title, sec, r.total, stateOf(r), by || null, now()).lastInsertRowid);
  RUNS.set(r.chat, r);
  schedule(r, COUNTDOWN * 1000);
  return r;
}

function schedule(r, ms) {
  clearTimeout(TIMERS.get(r.chat));
  r.next = now() + ms;
  save(r);
  TIMERS.set(r.chat, setTimeout(() => step(r.chat), ms * SCALE));
}

const FATAL = /chat not found|kicked|not enough rights|have no rights|not a member|CHAT_WRITE_FORBIDDEN|need administrator rights/i;

async function step(chatId) {
  const r = RUNS.get(chatId);
  if (!r) return;
  try {
    if (r.idx >= r.total) return await finishRun(r);
    if (!r.channel && !r.cheered && r.total >= 8 && r.idx === Math.floor(r.total / 2)) await cheer(r);
    await sendQuestion(r);
    r.idx++;
    r.errors = 0;
    schedule(r, (r.sec + GAP) * 1000);
  } catch (e) {
    console.error('[quiz]', chatId, e.message);
    r.errors = (r.errors || 0) + 1;
    if (FATAL.test(e.message)) {
      clearTimeout(TIMERS.get(chatId)); RUNS.delete(chatId);
      run("UPDATE quiz_runs SET status='failed', finished_at=?, result_text=? WHERE id=?", now(), `Bot chatga yoza olmadi: ${e.message}`, r.id);
    } else if (r.errors >= 3) finishRun(r, true).catch((e2) => console.error('[quiz]', e2.message)); // savol 3 marta ketmadi — natija chiqadi
    else schedule(r, 5000);
  }
}

const leader = (r) => Object.values(r.scores).sort((a, b) => b.ok - a.ok || a.ms - b.ms)[0];
async function cheer(r) {
  r.cheered = true;
  const l = leader(r);
  await tg('sendMessage', { chat_id: r.chat, parse_mode: 'HTML',
    text: `🔥 Yarim yo'lni bosib o'tdik! Yana ${r.total - r.idx} ta savol qoldi.${l && l.ok ? `\n👑 Hozircha peshqadam: ${who(l)} — ${l.ok} ta to'g'ri` : ''}\nDiqqat bilan o'qing, shoshilmang! 💪` });
}

async function sendQuestion(r) {
  const row = get('SELECT * FROM questions WHERE id=?', r.qids[r.idx]);
  const p = row && toPoll(row);
  if (!p) return; // savol o'chirilgan yoki o'zgargan
  const n = r.idx + 1, head = `${n}/${r.total}. `;
  const long = (head + p.text).length > 300 || p.options.some((o) => o.length > 100);
  const full = `🧮 ${head}${p.text}` + (long ? '\n\n' + p.options.map((o, i) => `${'ABCD'[i]}) ${o}`).join('\n') : '');
  let textSent = !long;
  if (p.image) {
    const cap = long && full.length <= 1024 ? full : undefined;
    await tg('sendPhoto', { chat_id: r.chat, photo: p.image, caption: cap }, 30000);
    if (cap) textSent = true;
  }
  if (!textSent) await tg('sendMessage', { chat_id: r.chat, text: clip(full, 4096) });
  const m = await tg('sendPoll', {
    chat_id: r.chat, type: 'quiz', is_anonymous: r.channel, open_period: r.sec, correct_option_id: p.correct,
    question: long ? `${n}-savol: to'g'ri javobni tanlang 👆` : head + p.text,
    options: (long ? p.options.map((_, i) => 'ABCD'[i]) : p.options).map((text) => ({ text })),
    explanation: p.explanation || undefined,
  });
  r.polls[m.poll.id] = { i: r.idx, ans: p.correct, at: now() };
}

function onPollAnswer(a) {
  for (const r of RUNS.values()) {
    const p = r.polls[a.poll_id];
    if (!p || !a.user || !a.option_ids?.length) continue;
    const s = r.scores[a.user.id] ||= { id: a.user.id, ok: 0, n: 0, ms: 0 };
    s.name = [a.user.first_name, a.user.last_name].filter(Boolean).join(' ') || a.user.username || 'Ishtirokchi';
    s.username = a.user.username || null;
    s.n++; s.ms += now() - p.at;
    if (a.option_ids[0] === p.ans) s.ok++;
    save(r);
    return;
  }
}
function onPoll(poll) {
  for (const r of RUNS.values()) {
    const p = r.polls[poll.id];
    if (!p) continue;
    r.stats[p.i] = { voters: poll.total_voter_count, right: poll.options[p.ans]?.voter_count || 0 };
    save(r);
    return;
  }
}

// ---------------------------------------------------------------- natija
// Ism yonida @username; username bo'lmasa ism bosiladigan havola
const who = (s) => (s.username ? `${esc(s.name)} (@${s.username})` : `<a href="tg://user?id=${s.id}">${esc(s.name)}</a>`);
function praise(pct) {
  if (pct >= 80) return '🌟 Ajoyib natija! Sizlar haqiqiy matematiklarsiz!';
  if (pct >= 50) return "👏 Yaxshi natija! Yana ozgina mashq — va cho'qqi sizniki!";
  return "💪 Qiyin bo'ldi, lekin har bir urinish — yangi bilim. Keyingi safar albatta zo'r bo'ladi!";
}

function results(r, stopped) {
  const asked = r.idx;
  const lines = [`${stopped ? '⏹' : '🏁'} «${esc(r.title)}» ${stopped ? "to'xtatildi" : 'yakunlandi'}!`, ''];
  const st = Object.entries(r.stats).filter(([, s]) => s.voters > 0);
  const votes = st.reduce((z, [, s]) => z + s.voters, 0), right = st.reduce((z, [, s]) => z + s.right, 0);
  let pct = votes ? Math.round((100 * right) / votes) : 0;
  if (!r.channel) {
    const rows = Object.values(r.scores).sort((a, b) => b.ok - a.ok || a.ms - b.ms);
    if (rows.length) pct = Math.round((100 * rows.reduce((z, s) => z + s.ok, 0)) / (rows.length * Math.max(1, asked)));
    lines.push(`❓ Savollar: ${asked} · 👥 Qatnashdi: ${rows.length} kishi`, '');
    if (!rows.length) lines.push("Bu safar hech kim javob bermadi. Keyingi quizda kutamiz! 🙂");
    else {
      lines.push('🏆 <b>G\'oliblar</b>');
      rows.slice(0, 25).forEach((s, k) => lines.push(`${MEDALS[k] || `${k + 1}.`} ${who(s)} — ${s.ok}/${asked}${s.ok === asked && asked ? ' 💯' : ''} · ${secs(s.ms)} s`));
      if (rows.length > 25) lines.push(`… va yana ${rows.length - 25} kishi`);
    }
  } else {
    lines.push(`❓ Savollar: ${asked} · 👥 Eng ko'p qatnashgan: ${Math.max(0, ...st.map(([, s]) => s.voters))} kishi`);
    lines.push(votes ? `✅ O'rtacha to'g'ri javob: ${pct}%` : 'Bu safar hech kim javob bermadi.');
  }
  const hard = st.map(([i, s]) => ({ i: Number(i), p: s.right / s.voters })).filter((h) => h.p < 1).sort((a, b) => a.p - b.p).slice(0, 2);
  if (hard.length) lines.push('', `🧩 Eng qiyin: ${hard.map((h) => `${h.i + 1}-savol (${Math.round(h.p * 100)}% topdi)`).join(', ')}`);
  if (votes || Object.keys(r.scores).length) lines.push('', praise(pct));
  return clip(lines.join('\n'), 4096);
}

// Natija albatta chiqishi kerak: tarmoq uzilsa bir necha marta qayta urinadi
async function finishRun(r, stopped = false) {
  if (r.finishing) return;
  r.finishing = true;
  clearTimeout(TIMERS.get(r.chat));
  const text = results(r, stopped);
  const name = ctl.botName();
  const kb = name ? { inline_keyboard: [[{ text: '🚀 Platformada mashq qilish', url: `https://t.me/${name}?start=quiz` }]] } : undefined;
  for (let i = 0; i < 5 && r.idx > 0; i++) {
    try { await tg('sendMessage', { chat_id: r.chat, text, parse_mode: 'HTML', reply_markup: kb, link_preview_options: { is_disabled: true } }); break; } catch (e) {
      console.error('[quiz] natija yuborilmadi', r.chat, e.message);
      if (FATAL.test(e.message)) break;
      await new Promise((z) => setTimeout(z, 3000 * (i + 1)));
    }
  }
  RUNS.delete(r.chat);
  run('UPDATE quiz_runs SET status=?, idx=?, state=?, participants=?, finished_at=?, result_text=? WHERE id=?',
    stopped ? 'stopped' : 'done', r.idx, stateOf(r), Object.keys(r.scores).length, now(), text, r.id);
}
const stop = (chatId) => { const r = RUNS.get(Number(chatId)); return r ? finishRun(r, true) : null; };

// Server qayta ishga tushgan bo'lsa — to'xtab qolgan quizlar davom etadi
function resume() {
  for (const row of all("SELECT * FROM quiz_runs WHERE status='running'")) {
    const s = JSON.parse(row.state);
    const r = { id: row.id, chat: row.chat_id, chatTitle: row.chat_title, channel: !!row.channel, testId: row.test_id, title: row.title, sec: row.sec,
      total: row.total, idx: row.idx, ...s };
    RUNS.set(r.chat, r);
    schedule(r, Math.max(3000, (s.next || 0) - now()));
  }
}

// ---------------------------------------------------------------- chatdagi menyu (/quiz)
const isAdmin = (id) => !!get('SELECT 1 FROM admins WHERE tg_id=?', id);
const adminCache = new Map();
// Kanalda (va guruhda anonim admin yozsa) yuboruvchi ko'rinmaydi — chat adminlari orasida platforma admini bormi, tekshiriladi
async function hasPlatformAdmin(chatId) {
  const c = adminCache.get(chatId);
  if (c && now() - c.t < 10 * 60e3) return c.ok;
  let ok = false;
  try { ok = (await tg('getChatAdministrators', { chat_id: chatId })).some((a) => isAdmin(a.user.id)); } catch { /* huquq yo'q */ }
  adminCache.set(chatId, { ok, t: now() });
  return ok;
}
const canControl = (m) => (m.from && !m.sender_chat ? isAdmin(m.from.id) : hasPlatformAdmin(m.chat.id));

const kb = (rows) => ({ inline_keyboard: rows });
function menu(chatId) {
  const r = RUNS.get(chatId);
  if (r) return { text: `▶️ Hozir quiz ketyapti: «${r.title}» (${r.idx}/${r.total}).`, reply_markup: kb([[{ text: "⏹ To'xtatish va natijani chiqarish", callback_data: 'z:s' }]]) };
  const list = quizTests().slice(0, 20);
  return {
    text: list.length ? "🧮 Matematik quiz!\n\nQaysi testni o'ynaymiz? Bot savollarni birma-bir tashlaydi, oxirida g'oliblarni e'lon qiladi 🏆"
      : "🧮 Matematik quiz\n\nHozircha quizga yaraydigan test yo'q. Admin panelda testga tasdiqlangan savollar qo'shing.",
    reply_markup: kb([...list.map((t) => [{ text: clip(`📝 ${t.title} · ${t.playable} savol`, 60), callback_data: `z:t:${t.id}` }]), [{ text: '✕ Yopish', callback_data: 'z:x' }]]),
  };
}

async function onCommand(m) {
  const cmd = (m.text || '').match(/^\/(quiz|stop|start)(?:@(\w+))?(?:\s|$)/);
  if (!cmd || m.chat.type === 'private') return false;
  const name = ctl.botName();
  if (cmd[2] && name && cmd[2].toLowerCase() !== name.toLowerCase()) return true;
  if (cmd[1] === 'start' && !cmd[2]) return true; // guruhdagi oddiy /start boshqa botlarniki bo'lishi mumkin
  if (!(await canControl(m))) return true;
  tg('deleteMessage', { chat_id: m.chat.id, message_id: m.message_id }).catch(() => {}); // buyruq chatda qolmasin
  if (cmd[1] === 'stop') { await stop(m.chat.id); return true; }
  await tg('sendMessage', { chat_id: m.chat.id, ...menu(m.chat.id) });
  return true;
}

async function onCallback(c) {
  const answer = (text, alert) => tg('answerCallbackQuery', { callback_query_id: c.id, text, show_alert: !!alert }).catch(() => {});
  if (!c.message || !/^z:/.test(c.data || '')) return answer();
  if (!isAdmin(c.from.id)) return answer('Quizni faqat ustoz (admin) boshqaradi 🙂', true);
  const chat = c.message.chat, mid = c.message.message_id;
  const edit = (p) => tg('editMessageText', { chat_id: chat.id, message_id: mid, ...p }).catch((e) => { if (!/not modified/.test(e.message)) throw e; });
  const [, a, x, y, z] = c.data.split(':');
  if (a === 'x') { await tg('deleteMessage', { chat_id: chat.id, message_id: mid }).catch(() => edit({ text: 'Yopildi.' })); return answer(); }
  if (a === 's') { await stop(chat.id); await edit({ text: "⏹ Quiz to'xtatildi — natija pastda 👇" }); return answer("To'xtatildi"); }
  if (a === 'm') { await edit(menu(chat.id)); return answer(); }
  if (RUNS.has(chat.id)) { await edit(menu(chat.id)); return answer('Avval hozirgi quizni tugating', true); }
  if (a === 't') {
    const t = quizTests().find((q) => q.id === Number(x));
    if (!t) return answer('Test topilmadi', true);
    const counts = uniq([5, 10, 15, 20].filter((n) => n < t.playable).concat(t.playable));
    await edit({ text: `📝 «${t.title}» — ${t.playable} ta savol.\n\nNechta savol beramiz?`,
      reply_markup: kb([counts.map((n) => ({ text: n === t.playable ? `Hammasi (${n})` : `${n} ta`, callback_data: `z:c:${t.id}:${n}` })), [{ text: '‹ Orqaga', callback_data: 'z:m' }]]) });
  } else if (a === 'c') {
    await edit({ text: '⏱ Har bir savolga qancha vaqt beramiz?',
      reply_markup: kb([TIMES.map((s) => ({ text: `${s} s`, callback_data: `z:g:${x}:${y}:${s}` })), [{ text: '‹ Orqaga', callback_data: `z:t:${x}` }]]) });
  } else if (a === 'g') {
    const r = start({ chat, testId: Number(x), count: Number(y), sec: Number(z), by: c.from.id, msg: mid });
    await edit(intro(r));
  }
  return answer();
}

const intro = (r) => ({
  text: `🎉 Matematik quiz boshlanadi!\n\n📝 «${r.title}»\n❓ ${r.total} ta savol · ⏱ har biriga ${r.sec} soniya\n\nTayyormisizlar? ${COUNTDOWN} soniyadan keyin birinchi savol! 🚀\nTo'g'ri va tez javob berganlar g'olib bo'ladi 🏆`,
  reply_markup: kb([[{ text: "⏹ To'xtatish", callback_data: 'z:s' }]]),
});

// Admin paneldan boshlash: chat oldindan ro'yxatda bo'lishi kerak
async function startFromAdmin({ chatId, testId, sec, count, by }) {
  const g = get('SELECT * FROM telegram_groups WHERE chat_id=?', chatId);
  if (!g) bad("Chat topilmadi. Avval uni ro'yxatga qo'shing.");
  const r = start({ chat: { id: g.chat_id, title: g.title, type: g.type }, testId, sec, count, by });
  try {
    const m = await tg('sendMessage', { chat_id: g.chat_id, ...intro(r) });
    r.msg = m.message_id; save(r);
  } catch (e) {
    clearTimeout(TIMERS.get(r.chat)); RUNS.delete(r.chat);
    run("UPDATE quiz_runs SET status='failed', finished_at=?, result_text=? WHERE id=?", now(), e.message, r.id);
    bad(`Bot chatga yoza olmadi: ${e.description || e.message}. Bot shu guruh/kanalda admin ekanini tekshiring.`);
  }
  return r;
}

const running = () => [...RUNS.values()].map((r) => ({ id: r.id, chat_id: r.chat, chat_title: r.chatTitle, channel: r.channel, title: r.title,
  idx: r.idx, total: r.total, sec: r.sec, participants: Object.keys(r.scores).length }));

module.exports = { ctl, toPoll, playable, quizTests, start, startFromAdmin, stop, resume, running, onCommand, onCallback, onPollAnswer, onPoll, results };

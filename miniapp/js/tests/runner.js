// Test oynasi: savollar orasida yurish, javoblarni avtomatik saqlash, server vaqti bo'yicha taymer, yakunlash.
import { html, mount, api, confirmBox, toast, haptic, fmtTime, $ } from '../components/core.js';
import { icon } from '../components/art.js';
import { renderQuestion } from '../components/question.js';
import { ctx, go } from '../student/ctx.js';

export async function renderRunner(id) {
  const st = await api(`/api/attempts/${id}`);
  if (st.finished) { go(`/result/${id}`, true); return; }
  const offset = st.server_now - Date.now();
  const total = st.questions.length;
  const answers = { ...st.answers };
  const timers = {};
  const pending = new Set();
  let cur = Math.max(0, st.questions.findIndex((q) => answers[q.pos] === undefined));
  if (cur >= total) cur = 0;
  let finishing = false;

  const answeredCount = () => st.questions.filter((q) => isAnswered(answers[q.pos])).length;

  mount(ctx.root, html`<div class="runner">
    <div class="run-top">
      <div class="row"><button class="back icon-btn light" id="quit" aria-label="Chiqish">${icon.close(20)}</button>
        <div class="grow"><div class="ellipsis" style="font-weight:900;color:var(--navy)">${st.title}</div><div class="muted small" id="counter"></div></div>
        <span class="timer" id="timer">${icon.clock(18)} <span>--:--</span></span></div>
      <div class="run-progress"><div class="bar blue"><i id="pbar" style="width:0%"></i></div></div>
      <div class="qdots" id="dots"></div>
    </div>
    <div class="run-body"><div id="qbox"></div><div class="saved-ind" id="saved"></div></div>
    <div class="run-foot"><button class="btn ghost" id="prev">◀ Oldingi</button><button class="btn" id="next">Keyingi ▶</button></div>
  </div>`);

  const qbox = $('#qbox'), dots = $('#dots');

  function drawChrome() {
    $('#counter').textContent = `Savol ${cur + 1} / ${total} · Javob berildi: ${answeredCount()}`;
    $('#pbar').style.width = `${(answeredCount() / total) * 100}%`;
    mount(dots, html`${st.questions.map((q, i) => html`<button class="qdot ${i === cur ? 'cur' : ''} ${isAnswered(answers[q.pos]) ? 'done' : ''}" data-i="${i}">${i + 1}</button>`)}`);
    dots.querySelector('.cur')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    $('#prev').disabled = cur === 0;
    const last = cur === total - 1;
    const next = $('#next');
    next.className = `btn ${last ? 'green' : ''}`;
    next.innerHTML = last ? '✓ Yakunlash' : 'Keyingi ▶';
  }

  function drawQuestion() {
    const q = st.questions[cur];
    renderQuestion(qbox, q, {
      answer: answers[q.pos] ?? null, index: cur, total,
      onChange: (v) => { answers[q.pos] = v; schedule(q, v); drawChromeLight(); },
    });
    drawChrome();
  }
  // Har bosishda butun nuqtalar qatorini qayta chizmaslik uchun — faqat hisoblagich va joriy nuqta
  function drawChromeLight() {
    $('#counter').textContent = `Savol ${cur + 1} / ${total} · Javob berildi: ${answeredCount()}`;
    $('#pbar').style.width = `${(answeredCount() / total) * 100}%`;
    dots.querySelector('.cur')?.classList.toggle('done', isAnswered(answers[st.questions[cur].pos]));
  }

  function schedule(q, v) {
    clearTimeout(timers[q.pos]);
    const delay = ['mcq', 'compare', 'match'].includes(q.kind) ? 0 : 600;
    pending.add(q.pos);
    timers[q.pos] = setTimeout(() => save(q.pos, v), delay);
  }

  async function save(pos, v) {
    try {
      await api(`/api/attempts/${id}/answers/${pos}`, { method: 'PUT', body: { answer: v } });
      pending.delete(pos);
      const s = $('#saved');
      if (s) { s.textContent = '✓ Saqlandi'; clearTimeout(s._t); s._t = setTimeout(() => { s.textContent = ''; }, 1200); }
      if (isAnswered(v)) cheer(answeredCount() === total ? 'Hammasiga javob berdingiz! 🎉' : null);
    } catch (e) {
      if (e.status === 409) { stop(); toast(e.message, 'err', 4000); go(`/result/${id}`, true); return; }
      toast(e.message, 'err');
    }
  }

  async function flush() {
    for (const pos of [...pending]) {
      clearTimeout(timers[pos]);
      await save(pos, answers[pos] ?? null);
    }
  }

  async function finish(auto = false) {
    if (finishing) return;
    if (!auto) {
      const left = total - answeredCount();
      const ok = await confirmBox({ emoji: left ? '🤔' : '🏁', title: 'Testni yakunlaysizmi?',
        text: left ? `Yana ${left} ta savolga javob bermadingiz. Javob yozilmagan savollarga ball berilmaydi.` : "Barcha savollarga javob berdingiz. Natijani ko'ramizmi?",
        ok: 'Ha, yakunlash', cancel: 'Davom etish' });
      if (!ok) return;
    }
    finishing = true;
    stop();
    try {
      await flush();
      const r = await api(`/api/attempts/${id}/finish`, { body: {} });
      try { sessionStorage.setItem(`psm_fin_${id}`, JSON.stringify({ achievements: r.achievements || [], levelUp: r.levelUp || null })); } catch { /* yo'q */ }
      haptic('success');
      go(`/result/${id}`, true);
    } catch (e) {
      finishing = false;
      toast(e.message, 'err', 4000);
      if (e.status === 409 || e.status === 404) go(`/result/${id}`, true);
    }
  }

  // Taymer — server vaqti bo'yicha
  const tEl = $('#timer');
  let warned = false;
  const tick = () => {
    const left = Math.round((st.deadline_at - (Date.now() + offset)) / 1000);
    tEl.querySelector('span').textContent = fmtTime(left);
    if (left <= 60 && !warned) { warned = true; tEl.classList.add('warn'); haptic('warning'); toast('⏰ 1 daqiqa qoldi!', '', 2500); }
    if (left <= 0) { toast('⏰ Vaqt tugadi! Barcha javoblaringiz saqlandi 👍', '', 3500); finish(true); }
  };
  const iv = setInterval(tick, 500);
  tick();
  const stop = () => clearInterval(iv);

  ctx.root.querySelector('.run-foot').onclick = (e) => {
    if (e.target.closest('#prev') && cur > 0) { cur--; haptic('light'); drawQuestion(); window.scrollTo(0, 0); }
    if (e.target.closest('#next')) {
      if (cur === total - 1) finish();
      else { cur++; haptic('light'); drawQuestion(); window.scrollTo(0, 0); }
    }
  };
  dots.onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) { cur = Number(b.dataset.i); drawQuestion(); } };
  $('#quit').onclick = async () => {
    const ok = await confirmBox({ emoji: '⏸', title: 'Testdan chiqasizmi?', text: 'Javoblaringiz saqlanadi, lekin vaqt davom etadi. Keyin «Davom ettirish» orqali qaytishingiz mumkin.', ok: 'Chiqish', cancel: 'Qolish' });
    if (ok) { await flush(); go('/tests'); }
  };

  drawQuestion();
  return () => { stop(); flush(); };
}

// Javob yozilganda quvnoq pufakcha: faqat rag'bat, to'g'ri-noto'g'riligini aytmaydi
const CHEERS = ["Zo'r! 👍", 'Davom eting! 🚀', 'Ajoyib! ✨', 'Barakalla! 🌟', 'Super! 💪', "Olg'a! 🏃", 'Kallangiz ishlayapti! 🧠'];
let lastCheer = 0;
function cheer(text = null) {
  if (!text && Date.now() - lastCheer < 2500) return;
  lastCheer = Date.now();
  document.querySelector('.cheer')?.remove();
  const el = document.createElement('div');
  el.className = 'cheer';
  el.textContent = text || CHEERS[Math.floor(Math.random() * CHEERS.length)];
  document.body.append(el);
  setTimeout(() => el.remove(), 1600);
}

function isAnswered(v) {
  if (v === null || v === undefined || v === '') return false;
  if (Array.isArray(v)) return v.some((x) => x !== null && x !== '');
  return true;
}

// Kun savoli: bitta savol, bitta urinish, darhol yechim bilan
import { html, mount, api, toast, haptic, $ } from '../components/core.js';
import { mascot } from '../components/art.js';
import { renderQuestion, reviewBody, explanationBlock } from '../components/question.js';
import { ctx, go, topbar } from './ctx.js';
import { subscribeScreen } from './subscribe.js';

export async function renderDaily() {
  const d = await api('/api/daily');
  if (!d.available) {
    mount(ctx.root, html`${topbar('🎯 Kun savoli')}<div class="page"><div class="empty">${mascot(110, 'think')}<p>Bugungi savol hali tayyor emas.<br>Ustozingiz tez orada qo'shadi!</p></div></div>`);
    return;
  }
  const head = html`<div class="card center" style="background:linear-gradient(135deg,#fff3c4,#ffe08a);margin-bottom:14px">
    <div style="font-size:40px">🎯</div><h2>Bugungi savol</h2>
    <p class="small" style="font-weight:800;margin:4px 0 0">To'g'ri javob uchun <b>+${d.xp} XP</b> · Faqat bitta urinish!</p>
    <p class="muted small" style="margin:6px 0 0">Bugun ${d.stats.answered} kishi javob berdi, ${d.stats.correct} tasi to'g'ri</p></div>`;

  if (d.answered) {
    const r = { ...d.question, answer: d.answer, correct: d.is_correct, ...d };
    mount(ctx.root, html`${topbar('🎯 Kun savoli')}<div class="page">${head}
      <div class="card"><div class="center" style="font-size:42px">${d.is_correct ? '🎉' : '📖'}</div>
        <h2 class="center">${d.is_correct ? "Barakalla! To'g'ri javob!" : "Hechqisi yo'q! Yechimni birga ko'ramiz 🤗"}</h2>
        ${d.question.text ? html`<div class="q-text">${d.question.text}</div>` : ''}
        ${d.question.image ? html`<div class="q-img"><img src="${d.question.image}" alt=""></div>` : ''}
        ${d.question.kind === 'sequence' ? html`<div class="ans-compare"><div class="ac ${d.is_correct ? 'good' : 'bad'}"><span>Sizning javobingiz</span><b>${d.user_text}</b></div>
          ${d.is_correct ? '' : html`<div class="ac good"><span>To'g'ri javob</span><b>${d.correct_text}</b></div>`}</div>` : reviewBody(r)}
        ${explanationBlock(d)}</div>
      <p class="center muted" style="font-weight:800;margin-top:16px">⏰ Ertaga yangi savol kutmoqda!</p></div>`);
    return;
  }

  let answer = null;
  mount(ctx.root, html`${topbar('🎯 Kun savoli')}<div class="page">${head}<div id="dq"></div>
    <button class="btn green block" id="send" style="margin-top:16px" disabled>✓ Javobni yuborish</button></div>`);
  renderQuestion($('#dq'), d.question, { onChange: (v) => { answer = v; $('#send').disabled = v === null; } });
  $('#send').onclick = async () => {
    $('#send').disabled = true;
    try {
      const r = await api('/api/daily/answer', { body: { answer } });
      haptic(r.is_correct ? 'success' : 'error');
      toast(r.is_correct ? `🎉 To'g'ri! +${r.xp} XP` : `Bu safar chiqmadi, lekin urinish uchun +${r.xp} XP 💪`, r.is_correct ? 'ok' : '');
      renderDaily();
    } catch (e) {
      if (e.reason === 'not_subscribed') return subscribeScreen(e, renderDaily, { back: () => go('/') });
      toast(e.message, 'err'); $('#send').disabled = false;
    }
  };
}

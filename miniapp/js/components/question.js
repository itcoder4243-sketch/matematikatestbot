// Savolni chizish va javob berish (barcha turlar) + tahlil rejimi.
// Javob formati serverdagi bilan bir xil: mcq — ko'rsatilgan variant indeksi; number/expression — matn;
// sequence — bo'sh joylar massivi; match — har bir chap element uchun o'ng ustun indeksi; compare — '<' '=' '>'.
import { html, raw, mount, $, $$, haptic } from './core.js';

export const LETTERS = 'ABCDEF';
const PAIR_COLORS = ['#2f5bea', '#f59e0b', '#22c55e', '#ec4899', '#8b5cf6', '#06b6d4'];
const KIND_LABEL = { mcq: 'Variantni tanlang', number: 'Javobni kiriting', expression: 'Ifodani hisoblang', sequence: 'Ketma-ketlikni davom ettiring', match: 'Mos juftliklarni toping', compare: 'Belgini qo\'ying' };
// Ketma-ketlik turida sonlardan boshqa narsa bo'lsa (masalan «? : ?» vaqt yoki «? soat ? daqiqa») — bu kataklarni to'ldirish
export const kindLabel = (k, q) => (k === 'sequence' && q?.items?.some((x) => x !== null && !/^[-+]?\d+([.,/]\d+)?$/.test(String(x).trim()))
  ? "Kataklarni to'ldiring" : KIND_LABEL[k] || '');

function keypad(withMinus = false) {
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫'];
  return html`<div class="keypad">${keys.map((k) => html`<button type="button" class="key ${k === '⌫' ? 'del' : ''}" data-key="${k}">${k}</button>`)}
    <button type="button" class="key alt" data-key="/">/</button>${withMinus ? html`<button type="button" class="key alt" data-key="-">−</button>` : ''}<button type="button" class="key alt" data-key="clear">Tozalash</button></div>`;
}

function applyKey(value, key) {
  if (key === '⌫') return value.slice(0, -1);
  if (key === 'clear') return '';
  if (value.length >= 12) return value;
  return value + key;
}

function questionHead(q, index, total) {
  return html`<div class="q-head">
    ${index != null ? html`<span class="q-num">${index + 1}${total ? html`<small>/${total}</small>` : ''}</span>` : ''}
    <span class="chip ${q.difficulty === 3 ? 'red' : q.difficulty === 2 ? 'yellow' : 'green'}">${'★'.repeat(q.difficulty || 1)}</span>
    <span class="muted small">${kindLabel(q.kind, q)}</span></div>
    ${q.text ? html`<div class="q-text">${q.text}</div>` : ''}
    ${q.image ? html`<div class="q-img"><img src="${q.image}" alt="Savol rasmi" loading="lazy"></div>` : ''}`;
}

// Javob berish rejimi. onChange(answer) — har o'zgarishda chaqiriladi.
export function renderQuestion(root, q, { answer = null, onChange = () => {}, index = null, total = null } = {}) {
  let ans = answer;
  let active = 0; // sequence: faol bo'sh joy; match: tanlangan chap element
  const set = (v) => { ans = v; onChange(v); };

  function body() {
    if (q.kind === 'mcq') {
      return html`<div class="opts">${q.options.map((o, i) => html`<button type="button" class="opt ${ans === i ? 'sel' : ''}" data-i="${i}">
        <span class="opt-l">${LETTERS[i]}</span><span class="opt-t">${o}</span></button>`)}</div>`;
    }
    if (q.kind === 'number' || q.kind === 'expression') {
      return html`${q.expr ? html`<div class="math-big">${q.expr} = ?</div>` : ''}
        <div class="ans-box"><input class="ans-input" inputmode="none" autocomplete="off" maxlength="12" value="${ans || ''}" placeholder="?" aria-label="Javob">
        ${q.unit ? html`<span class="unit">${q.unit}</span>` : ''}</div>${keypad(false)}`;
    }
    if (q.kind === 'sequence') {
      let k = 0;
      const vals = Array.isArray(ans) ? ans : [];
      return html`<div class="seq">${q.items.map((it) => {
        if (it !== null) return html`<span class="seq-i">${it}</span>`;
        const j = k++;
        return html`<input class="seq-i blank ${j === active ? 'act' : ''}" data-b="${j}" inputmode="none" autocomplete="off" maxlength="8" value="${vals[j] || ''}" placeholder="?">`;
      })}</div>${keypad(false)}`;
    }
    if (q.kind === 'match') {
      const a = Array.isArray(ans) ? ans : q.left.map(() => null);
      return html`<p class="muted small center">Chapdan birini, keyin o'ngdan unga mosini bosing</p><div class="match">
        <div class="mcol">${q.left.map((l, i) => html`<button type="button" class="mi left ${active === i ? 'act' : ''} ${a[i] !== null ? 'paired' : ''}" data-l="${i}"
          style="${a[i] !== null ? `--pc:${PAIR_COLORS[i % 6]}` : ''}">${l}</button>`)}</div>
        <div class="mcol">${q.right.map((r, j) => { const li = a.indexOf(j); return html`<button type="button" class="mi right ${li >= 0 ? 'paired' : ''}" data-r="${j}"
          style="${li >= 0 ? `--pc:${PAIR_COLORS[li % 6]}` : ''}">${r}</button>`; })}</div></div>`;
    }
    if (q.kind === 'compare') {
      return html`<div class="cmp"><span class="cmp-side">${q.left}</span><span class="cmp-box ${ans ? 'filled' : ''}">${ans || '?'}</span><span class="cmp-side">${q.right}</span></div>
        <div class="cmp-btns">${['<', '=', '>'].map((s) => html`<button type="button" class="cmp-btn ${ans === s ? 'sel' : ''}" data-s="${s}">${s}</button>`)}</div>`;
    }
    return '';
  }

  function draw() {
    mount(root, html`<div class="question">${questionHead(q, index, total)}<div class="q-body">${body()}</div></div>`);
    const inp = $('.ans-input', root);
    if (inp) inp.addEventListener('input', () => set(inp.value.trim() || null));
    $$('.seq-i.blank', root).forEach((el) => {
      el.addEventListener('focus', () => { active = Number(el.dataset.b); $$('.seq-i.blank', root).forEach((x) => x.classList.toggle('act', x === el)); });
      el.addEventListener('input', () => setSeq(Number(el.dataset.b), el.value.trim()));
    });
  }

  function setSeq(j, v) {
    const blanks = q.items.filter((x) => x === null).length;
    const arr = Array.isArray(ans) ? [...ans] : Array(blanks).fill('');
    arr[j] = v;
    set(arr.some(Boolean) ? arr : null);
  }

  root.onclick = (e) => {
    const t = e.target.closest('button');
    if (!t || !root.contains(t)) return;
    if (t.dataset.i !== undefined) { haptic('light'); set(Number(t.dataset.i)); draw(); return; }
    if (t.dataset.s) { haptic('light'); set(t.dataset.s); draw(); return; }
    if (t.dataset.key) {
      haptic('light');
      if (q.kind === 'sequence') {
        const el = $(`.seq-i.blank[data-b="${active}"]`, root);
        const v = applyKey(el.value, t.dataset.key);
        el.value = v; setSeq(active, v);
      } else {
        const el = $('.ans-input', root);
        el.value = applyKey(el.value, t.dataset.key);
        set(el.value.trim() || null);
      }
      return;
    }
    if (q.kind === 'match') {
      const a = Array.isArray(ans) ? [...ans] : q.left.map(() => null);
      if (t.dataset.l !== undefined) {
        const i = Number(t.dataset.l);
        if (a[i] !== null && active === i) { a[i] = null; set(a.some((x) => x !== null) ? a : null); } // qayta bosish — juftlikni bekor qilish
        active = i; haptic('light'); draw(); return;
      }
      if (t.dataset.r !== undefined) {
        const j = Number(t.dataset.r);
        if (active == null || active < 0) return;
        for (let k = 0; k < a.length; k++) if (a[k] === j) a[k] = null;
        a[active] = j;
        const next = a.findIndex((x) => x === null);
        active = next >= 0 ? next : -1;
        haptic('medium'); set(a); draw();
      }
    }
  };
  if (q.kind === 'match') active = 0;
  draw();
}

// ---------------------------------------------------------------- tahlil rejimi (natijadan keyin)
export function reviewBody(r) {
  const s = r.solution || {};
  if (r.kind === 'mcq') {
    return html`<div class="opts review">${r.options.map((o, i) => {
      const cls = i === s.index ? 'good' : i === r.answer ? 'bad' : '';
      return html`<div class="opt ${cls}"><span class="opt-l">${LETTERS[i]}</span><span class="opt-t">${o}</span>
        ${i === s.index ? html`<span class="mark">✓</span>` : i === r.answer ? html`<span class="mark">✗</span>` : ''}</div>`;
    })}</div>`;
  }
  if (r.kind === 'match') {
    return html`<div class="pairs-review">${r.left.map((l, i) => {
      const ok = r.answer && r.answer[i] === s.right[i];
      const mine = r.answer && r.answer[i] != null ? r.right[r.answer[i]] : '—';
      return html`<div class="pr ${ok ? 'good' : 'bad'}"><b>${l}</b> → ${r.right[s.right[i]]}${ok ? '' : html` <span class="muted small">(siz: ${mine})</span>`}</div>`;
    })}</div>`;
  }
  return html`${r.kind === 'expression' && r.expr ? html`<div class="math-big">${r.expr}</div>` : ''}
    ${r.kind === 'compare' ? html`<div class="cmp"><span class="cmp-side">${r.left}</span><span class="cmp-box filled good">${s.sign}</span><span class="cmp-side">${r.right}</span></div>` : ''}
    <div class="ans-compare">
      <div class="ac ${r.correct ? 'good' : 'bad'}"><span>Sizning javobingiz</span><b>${r.user_text || 'Javob berilmagan'}</b></div>
      ${r.correct ? '' : html`<div class="ac good"><span>To'g'ri javob</span><b>${r.correct_text}</b></div>`}
    </div>`;
}

export function explanationBlock(r) {
  if (!r.explanation && !(r.steps && r.steps.length)) return '';
  return html`<div class="explain"><div class="explain-h">💡 Yechim</div>
    ${r.explanation ? html`<p>${r.explanation}</p>` : ''}
    ${r.steps && r.steps.length ? html`<ol class="steps">${r.steps.map((st) => html`<li>${st}</li>`)}</ol>` : ''}</div>`;
}

export function reviewCard(r, idx) {
  return html`<div class="card review-card ${r.correct ? 'ok' : r.skipped ? 'skip' : 'no'}">
    <div class="row between"><span class="q-num">${idx + 1}</span>
      <span class="chip ${r.correct ? 'green' : r.skipped ? 'gray' : 'red'}">${r.correct ? "✓ To'g'ri" : r.skipped ? '— Javobsiz' : "✗ Noto'g'ri"}</span></div>
    ${r.topic ? html`<div class="muted small" style="margin-top:6px">📚 ${r.topic}</div>` : ''}
    ${r.text ? html`<div class="q-text">${r.text}</div>` : ''}
    ${r.image ? html`<div class="q-img"><img src="${r.image}" alt="" loading="lazy"></div>` : ''}
    ${r.kind === 'sequence' ? html`<div class="ans-compare"><div class="ac ${r.correct ? 'good' : 'bad'}"><span>Sizning javobingiz</span><b>${r.user_text || 'Javob berilmagan'}</b></div>
      ${r.correct ? '' : html`<div class="ac good"><span>To'g'ri javob</span><b>${r.correct_text}</b></div>`}</div>` : reviewBody(r)}
    ${explanationBlock(r)}</div>`;
}

export { raw };

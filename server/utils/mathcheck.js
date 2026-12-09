// Sonli javoblarni solishtirish va matematik ifodani xavfsiz hisoblash (eval ishlatilmaydi).
// Bolalar turlicha yozadi: "36", " 36 ", "3,5", "3.5", "3/4", "1 1/2", "36 sm" — barchasi to'g'ri tushuniladi.
'use strict';

function normText(s) {
  return String(s ?? '').trim().toLowerCase()
    .replace(/[‘’ʻʼ`´]/g, "'")
    .replace(/[×·⋅]/g, '*')
    .replace(/(\d)\s*x\s*(?=\d)/g, '$1*') // 3x4 → 3*4 (lekin "x = 36" dagi x tegilmaydi)
    .replace(/÷|:/g, '/')
    .replace(/[−–—]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/^[a-z]\s*=\s*/, ''); // "x = 36" → "36"
}

// Javobdan o'lchov birligini olib tashlaymiz: "36 sm" → "36"
const UNIT_RE = /\s*(sm|mm|dm|km|m|kg|g|t|l|ml|soat|daqiqa|minut|sekund|soniya|so'm|ta|kun|yosh|°|sm2|m2|sm²|m²|km\/soat|m\/s)\.?$/;

// Sonni o'qish: butun, o'nli (vergul ham), kasr a/b, aralash son "1 1/2"
function parseNumber(input) {
  let s = normText(input).replace(UNIT_RE, '').trim();
  if (!s) return null;
  s = s.replace(/(\d)\s+(?=\d{3}\b)/g, '$1'); // "1 000" → "1000"
  let m = s.match(/^([-+]?\d+)\s+(\d+)\s*\/\s*(\d+)$/); // aralash son
  if (m) { const w = Number(m[1]), n = Number(m[2]), d = Number(m[3]); return d ? (w < 0 ? -1 : 1) * (Math.abs(w) + n / d) : null; }
  m = s.match(/^([-+]?\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)$/);
  if (m) { const d = Number(m[2].replace(',', '.')); return d ? Number(m[1].replace(',', '.')) / d : null; }
  if (/^[-+]?(\d+([.,]\d*)?|[.,]\d+)$/.test(s)) return Number(s.replace(',', '.'));
  return null;
}

// Xavfsiz arifmetik ifoda: + - * / ^ ( ), o'nli sonlar. Uzunlik va chuqurlik cheklangan.
function evalExpr(input) {
  const s = normText(input).replace(/,/g, '.');
  if (s.length > 160 || !/^[0-9.+\-*/^() ]+$/.test(s)) return null;
  const toks = s.replace(/\s+/g, '').match(/\d*\.?\d+|[+\-*/^()]/g) || [];
  let i = 0, depth = 0;
  const peek = () => toks[i];
  function expr() {
    let v = term();
    while (peek() === '+' || peek() === '-') v = toks[i++] === '+' ? v + term() : v - term();
    return v;
  }
  function term() {
    let v = unary();
    while (peek() === '*' || peek() === '/') v = toks[i++] === '*' ? v * unary() : v / unary();
    return v;
  }
  function unary() {
    if (peek() === '-') { i++; return -unary(); }
    if (peek() === '+') { i++; return unary(); }
    return power();
  }
  function power() {
    const b = primary();
    if (peek() === '^') { i++; return b ** unary(); }
    return b;
  }
  function primary() {
    const t = toks[i++];
    if (t === undefined) throw new Error('end');
    if (t === '(') {
      if (++depth > 20) throw new Error('deep');
      const v = expr();
      if (toks[i++] !== ')') throw new Error('paren');
      depth--;
      return v;
    }
    if (/^[\d.]/.test(t)) return Number(t);
    throw new Error('tok');
  }
  try {
    const v = expr();
    return i === toks.length && Number.isFinite(v) ? v : null;
  } catch { return null; }
}

// Javobni son sifatida: avval oddiy son/kasr, bo'lmasa ifoda
function valueOf(input) {
  const n = parseNumber(input);
  return n !== null ? n : evalExpr(String(input ?? '').replace(UNIT_RE, ''));
}

const close = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

// Berilgan javob qabul qilinadigan javoblardan biriga tengmi
function numericMatch(given, accepted) {
  const g = valueOf(given);
  const gt = normText(given).replace(UNIT_RE, '').replace(/\s/g, '');
  if (!gt) return false;
  for (const a of accepted) {
    const av = valueOf(a);
    if (g !== null && av !== null) { if (close(g, av)) return true; continue; }
    if (normText(a).replace(UNIT_RE, '').replace(/\s/g, '') === gt) return true; // son bo'lmagan javob (masalan "juma")
  }
  return false;
}

// Taqqoslash: chap va o'ng tomonni hisoblab, belgini aniqlash (admin javobni bo'sh qoldirsa)
function compareSign(left, right) {
  const a = valueOf(left), b = valueOf(right);
  if (a === null || b === null) return null;
  return close(a, b) ? '=' : a < b ? '<' : '>';
}

// Ifodani chiroyli ko'rinishda chiqarish uchun (natija butun bo'lsa butun)
function formatNumber(n) {
  if (!Number.isFinite(n)) return '';
  const r = Math.round(n * 1e6) / 1e6;
  return String(r).replace('.', ',');
}

module.exports = { normText, parseNumber, evalExpr, valueOf, numericMatch, compareSign, formatNumber };

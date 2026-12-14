// 3-sinf, 8-test (Darslik I qism, 15-dars) — takrorlash testi.
// «Ustoz Shogird maktabi» 8-test kitobchasidagi savol turlari asosida tuzilgan: savollar aynan o'sha emas,
// mavzusi va turi bir xil, taxminan 15% qiyinroq (amallar tartibi, perimetr, vaqt, kasr, yosh, navbat, hafta kunlari,
// xona qo'shiluvchilari, tenglama, qonuniyat, to'rtburchaklar, ko'zgudagi soat, Venn diagrammasi).
// Hammasi ochiq javobli. Javoblar va yechimlar qo'lda tekshirilgan; yuklagich (yukla-3-sinf.js) admin nomidan tasdiqlaydi.
// So'zli javoblar (hafta kuni) raqam bilan so'raladi — o'quvchi raqamli klaviatura bilan yozadi.
'use strict';
const { SHEET_HEADER } = require('../../server/services/questions');
const { svg, pic } = require('./pic');

const TESTS = { 8: '8-test: 15-dars takrorlash' };
const T = {
  sonlar: "Ko'p xonali sonlar", amal: "Ko'paytirish va bo'lish", kasr: 'Kasr tushunchasi', tenglama: 'Tenglamalar',
  olchov: "O'lchov birliklari", masala: 'Murakkab matnli masalalar', mantiq: 'Mantiqiy fikrlash',
};

// ---------------------------------------------------------------- chizmalar
const INK = '#1f3a5f';
const label = (x, y, t, size = 16) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="bold" fill="${INK}">${t}</text>`;
// Uchburchak: asosi 14 sm, qolgan ikki tomoni noma'lum
const TRI8 = svg(380, 210, `<polygon points="40,170 340,170 150,30" fill="#e0f2fe" stroke="${INK}" stroke-width="3"/>`
  + label(190, 198, '14 sm') + label(72, 95, '?') + label(268, 95, '?'));
// Navbat: 9 kishi, o'rtadagisi — Malika
const QUEUE8 = svg(460, 120, Array.from({ length: 9 }, (_, i) => {
  const x = 30 + i * 50, c = i === 4 ? '#e5484d' : '#a3b1bf';
  return `<circle cx="${x}" cy="28" r="14" fill="${c}"/><rect x="${x - 15}" y="45" width="30" height="42" rx="10" fill="${c}"/>`;
}).join('') + label(230, 112, '… Malika …'));
// Hafta kunlari, shanba belgilangan
const DAYS8 = svg(480, 70, ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'].map((d, i) => {
  const x = 10 + i * 66, c = d === 'Sh' ? '#3b82f6' : '#a3b1bf';
  return `<rect x="${x}" y="10" width="58" height="46" rx="8" fill="${c}"/><text x="${x + 29}" y="40" text-anchor="middle" font-size="18" font-weight="bold" fill="#fff">${d}</text>`;
}).join(''));
// O'ylangan son zanjiri: ? → ×6 → −14 → :4 → 52
const CHAIN8 = svg(560, 90, [['?', '#e5484d'], ['', '#a3b1bf'], ['', '#a3b1bf'], ['52', '#43a047']].map(([v, c], i) => {
  const x = 10 + i * 145;
  return `<rect x="${x}" y="20" width="80" height="50" rx="8" fill="${c}"/>` + `<text x="${x + 40}" y="54" text-anchor="middle" font-size="24" font-weight="bold" fill="#fff">${v}</text>`;
}).join('') + ['× 6', '− 14', ': 4'].map((op, i) => {
  const x = 95 + i * 145;
  return label(x + 30, 38, op, 15) + `<line x1="${x}" y1="47" x2="${x + 55}" y2="47" stroke="${INK}" stroke-width="3"/><polygon points="${x + 55},41 ${x + 63},47 ${x + 55},53" fill="${INK}"/>`;
}).join(''));
// Xonalar jadvali: 74 285
const TABLE8 = svg(540, 100, ["O'n minglar", 'Minglar', 'Yuzlar', "O'nlar", 'Birlar'].map((h, i) => {
  const x = 10 + i * 104;
  return `<rect x="${x}" y="10" width="104" height="40" fill="#43a047" stroke="#fff" stroke-width="2"/>`
    + `<text x="${x + 52}" y="36" text-anchor="middle" font-size="14" font-weight="bold" fill="#fff">${h}</text>`
    + `<rect x="${x}" y="50" width="104" height="40" fill="#fff" stroke="#a3b1bf" stroke-width="2"/>` + label(x + 52, 77, '74285'[i], 18);
}).join(''));
// Ellipslar: har qatorda o'rtadagi son = chetdagilar ko'paytmasi : 4
const OVALS8 = svg(420, 260, [['8', '6', '3', '#fde2e4', '#e5484d'], ['12', '9', '3', '#d7f0d2', '#43a047'], ['10', '?', '6', '#e4dbf5', '#8b5cf6']]
  .map(([a, m, b, f, s], r) => {
    const y = 45 + r * 85;
    return `<ellipse cx="70" cy="${y}" rx="55" ry="30" fill="${f}" stroke="${s}" stroke-width="3"/>` + label(70, y + 6, a, 18)
      + `<ellipse cx="210" cy="${y}" rx="70" ry="38" fill="#fdecc8" stroke="#f59e0b" stroke-width="3"/>` + label(210, y + 8, m, 24)
      + `<ellipse cx="350" cy="${y}" rx="55" ry="30" fill="${f}" stroke="${s}" stroke-width="3"/>` + label(350, y + 6, b, 18);
  }).join(''));
// 2 × 4 katakli to'g'ri to'rtburchak — 3 · 10 = 30 ta to'rtburchak
const GRID8 = svg(420, 200, ['#cfe2f7', '#d7f0d2', '#fbe8b0', '#f8d3d0', '#e4dbf5', '#cdeff0', '#fde2c4', '#e0f2fe']
  .map((c, i) => `<rect x="${20 + (i % 4) * 95}" y="${20 + Math.floor(i / 4) * 80}" width="95" height="80" fill="${c}" stroke="${INK}" stroke-width="3"/>`).join(''));
// Ko'zgudagi soat: minut mili 20 ga (120°), soat mili 130° da — ko'zguda 4:20, haqiqatda 7:40
const CLOCK8 = (() => {
  const cx = 150, cy = 150, R = 125;
  const at = (deg, r) => [cx + r * Math.sin((deg * Math.PI) / 180), cy - r * Math.cos((deg * Math.PI) / 180)].map((v) => v.toFixed(1));
  let b = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#fff" stroke="${INK}" stroke-width="5"/>`;
  for (let i = 0; i < 60; i++) {
    const [x1, y1] = at(i * 6, R - (i % 5 ? 8 : 18)), [x2, y2] = at(i * 6, R - 2);
    b += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="${i % 5 ? 2 : 4}"/>`;
  }
  const [hx, hy] = at(130, 65), [mx, my] = at(120, 100);
  b += `<line x1="${cx}" y1="${cy}" x2="${hx}" y2="${hy}" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>`
    + `<line x1="${cx}" y1="${cy}" x2="${mx}" y2="${my}" stroke="#e5484d" stroke-width="4" stroke-linecap="round"/>`
    + `<circle cx="${cx}" cy="${cy}" r="8" fill="${INK}"/>`;
  return svg(300, 300, b);
})();
// Venn diagrammasi: shaxmat va shashka
const VENN8 = svg(400, 200, `<circle cx="150" cy="100" r="85" fill="#cfe2f7" fill-opacity="0.8" stroke="${INK}" stroke-width="3"/>`
  + `<circle cx="250" cy="100" r="85" fill="#d7f0d2" fill-opacity="0.7" stroke="${INK}" stroke-width="3"/>`
  + label(110, 106, 'Shaxmat') + label(200, 110, '?', 26) + label(290, 106, 'Shashka'));

// n — sonli javob, e — ifoda, s — kataklar
const n = (topic, d, text, ans, unit, steps, extra = {}) => ({ tur: 'number', mavzu: topic, murakkablik: d, savol: text, javob: ans, qoshimcha: unit || '', yechim: steps, ...extra });
const e = (topic, d, text, expr, ans, steps, extra = {}) => ({ tur: 'expression', mavzu: topic, murakkablik: d, savol: text, qoshimcha: expr, javob: ans, yechim: steps, ...extra });
const s = (topic, d, text, items, ans, steps, extra = {}) => ({ tur: 'sequence', mavzu: topic, murakkablik: d, savol: text, qoshimcha: items, javob: ans, yechim: steps, ...extra });

const BRACKETS = { izoh: 'Avval qavs ichidagi amalni bajar!' };
const ORDER = { izoh: 'Avval qavs, keyin × va :, oxirida + va −.' };
const TIME = { izoh: '1 soat = 60 daqiqa. Soatlarni alohida, daqiqalarni alohida hisobla!' };
const PLACES = { izoh: "Sonni xonalar jadvaliga yozib ko'r — nol turgan xonani unutma!" };
const INV = { izoh: 'Noma\'lumni topish uchun teskari amalni bajar!' };

const Q = {
  8: [
    e(T.amal, 2, '🧮 Ifodaning qiymatini toping', '(68 + 47) × 8 − 96 : 4', '896', ['Qavs: 68 + 47 = 115', '115 × 8 = 920, 96 : 4 = 24', '920 − 24 = 896'], ORDER),
    n(T.olchov, 2, "📐 Uchburchakning bir tomoni 14 sm, ikkinchi tomoni undan 5 sm qisqa, uchinchi tomoni esa ikkinchisidan 3 sm uzun. Uchburchakning perimetrini toping.", '35', 'sm',
      ['Ikkinchi tomon: 14 − 5 = 9 sm', 'Uchinchi tomon: 9 + 3 = 12 sm', 'P = 14 + 9 + 12 = 35 sm'], { rasm: pic('t8-q2', TRI8), izoh: 'Perimetr — barcha tomonlar yig\'indisi!' }),
    n(T.olchov, 2, '⏱ 3 soat 40 daqiqa + 95 daqiqa = ? daqiqa', '315', 'daqiqa', ['3 soat = 180 daqiqa, 180 + 40 = 220 daqiqa', '220 + 95 = 315 daqiqa'], TIME),
    n(T.kasr, 2, '🍕 Butunning $\\frac{3}{5}$ qismi 36 ga teng. Butunni toping.', '60', '',
      ['1 qismi: 36 : 3 = 12', 'Butun — 5 qism: 12 · 5 = 60'], { izoh: 'Avval bitta qismni top, keyin butunni!' }),
    s(T.olchov, 2, '⏳ 275 daqiqa necha soat necha daqiqa bo\'ladi? Kataklarni to\'ldiring.', '?; soat; ?; daqiqa', '4; 35',
      ['4 soat = 240 daqiqa', '275 − 240 = 35 daqiqa', 'Javob: 4 soat 35 daqiqa'], TIME),
    n(T.masala, 2, "💰 Azizda 350 so'm bor. Boburda Azizdagidan 250 so'm ko'p, Sardorda esa Boburdagidan 2 marta ko'p pul bor. Uchalasida jami necha so'm bor?", '2150', "so'm",
      ["Bobur: 350 + 250 = 600 so'm", "Sardor: 600 · 2 = 1 200 so'm", "Jami: 350 + 600 + 1 200 = 2 150 so'm"]),
    n(T.masala, 3, "🎂 O'g'il 11 yoshda, ota undan 25 yosh katta. 7 yildan keyin ota va o'g'il yoshlarining yig'indisi necha bo'ladi?", '61', 'yosh',
      ['Ota hozir: 11 + 25 = 36 yoshda', "7 yildan keyin: o'g'il 18, ota 43 yoshda", '18 + 43 = 61'], { izoh: "Yillar o'tsa, hammaning yoshi bir xil songa ortadi!" }),
    n(T.mantiq, 2, "🧍 Malika navbatda oldindan sanaganda 11-o'rinda, orqadan sanaganda 14-o'rinda turibdi. Navbatda nechta kishi bor?", '24', 'ta',
      ['Oldida 10 kishi, orqasida 13 kishi', "10 + 13 + 1 (Malikaning o'zi) = 24"], { rasm: pic('t8-q8', QUEUE8), izoh: "Malikani ikki marta sanab qo'yma!" }),
    n(T.mantiq, 3, "📅 Hafta kunlari raqamlangan: Dushanba — 1, Seshanba — 2, Chorshanba — 3, Payshanba — 4, Juma — 5, Shanba — 6, Yakshanba — 7. Bugun shanba. 100 kundan keyin haftaning qaysi kuni bo'ladi? Kunning raqamini yozing.", '1', '',
      ['Har 7 kunda hafta kuni takrorlanadi: 100 = 14 · 7 + 2', 'Shanbadan 2 kun keyin: yakshanba, dushanba', 'Dushanba — 1'], { rasm: pic('t8-q9', DAYS8), izoh: "7 kunlik to'liq haftalarni tashlab yubor!" }),
    n(T.tenglama, 3, "🌷 Lola bir son o'yladi. Uni 6 ga ko'paytirdi, natijadan 14 ni ayirdi va hosil bo'lgan sonni 4 ga bo'ldi. 52 chiqdi. Lola qaysi sonni o'ylagan?", '37', '',
      ['Oxiridan boshlaymiz: 52 · 4 = 208', '208 + 14 = 222', '222 : 6 = 37'], { rasm: pic('t8-q10', CHAIN8), izoh: 'Oxiridan boshla va har bir amalni teskarisiga almashtir!' }),
    n(T.sonlar, 2, "🛤 Shahar bog'idagi yo'lakning uzunligi 2 435 metr. Unda nechta to'liq o'nlik metr bor?", '243', 'ta',
      ["2 435 = 243 · 10 + 5", "To'liq o'nliklar: 243 ta"], { izoh: "O'nliklar sonini topish uchun birlar xonasini tashlab yubor!" }),
    n(T.sonlar, 2, "📋 74 285 soni xonalar jadvaliga yozildi. Bu sonda nechta to'liq yuzlik bor?", '742', 'ta',
      ["Yuzlar xonasigacha bo'lgan raqamlar: 7, 4, 2", "To'liq yuzliklar: 742 ta (faqat 2 ta emas!)"], { rasm: pic('t8-q12', TABLE8), izoh: "Yuzlar xonasi va undan chapdagi hamma raqamlarni ol!" }),
    s(T.sonlar, 2, "🧩 Sonni xona qo'shiluvchilari yig'indisi ko'rinishida yozing. Bo'sh katakni to'ldiring.", '408 060; =; 400 000; +; ?; +; 60', '8000',
      ['408 060: 4 ta yuz minglik, 0 ta o\'n minglik, 8 ta minglik, 0 ta yuzlik, 6 ta o\'nlik', '408 060 = 400 000 + 8 000 + 60'], PLACES),
    n(T.tenglama, 2, '⚖️ Tenglamani yeching: (t − 350) + 1 200 = 5 000', '4150', '',
      ['t − 350 = 5 000 − 1 200 = 3 800', 't = 3 800 + 350 = 4 150'], INV),
    n(T.sonlar, 3, "🔢 703 050 408 sonini xona qo'shiluvchilari yig'indisi ko'rinishida yozsak, nechta qo'shiluvchi hosil bo'ladi?", '5', 'ta',
      ['703 050 408 = 700 000 000 + 3 000 000 + 50 000 + 400 + 8', "Nol turgan xonalar qo'shiluvchi bermaydi", "Jami 5 ta qo'shiluvchi"], PLACES),
    e(T.amal, 3, '🧮 Amallarni tartibi bo\'yicha bajaring', '318 + ((705 − 627) · 6 − 297) − (4 · (153 − 67) − 98)', '243',
      ['705 − 627 = 78, 78 · 6 = 468, 468 − 297 = 171', '153 − 67 = 86, 4 · 86 = 344, 344 − 98 = 246', '318 + 171 − 246 = 243'], ORDER),
    n(T.sonlar, 3, "🔢 Qaysi son 50 000 000 + 3 000 000 + 400 000 + 9 000 + 60 + 2 yig'indiga teng?", '53409062', '',
      ["O'n minglar va yuzlar xonasida qo'shiluvchi yo'q — ularga 0 yoziladi", '53 409 062'], PLACES),
    s(T.sonlar, 2, "🧩 2 080 905 sonini xona qo'shiluvchilari yig'indisi ko'rinishida yozing. Bo'sh katakni to'ldiring.", '2 000 000; +; ?; +; 900; +; 5', '80000',
      ['2 080 905: 2 ta million, 0 ta yuz minglik, 8 ta o\'n minglik, 0 ta minglik, 9 ta yuzlik, 0 ta o\'nlik, 5 ta birlik', '2 080 905 = 2 000 000 + 80 000 + 900 + 5'], PLACES),
    e(T.amal, 2, '🧮 Hisoblang', '(785 + 167) − (289 − 94)', '757', ['785 + 167 = 952', '289 − 94 = 195', '952 − 195 = 757'], BRACKETS),
    n(T.sonlar, 2, "🔢 300 000 000 + 40 000 000 + 6 000 000 + 50 000 yig'indisini toping.", '346050000', '',
      ['300 000 000 + 40 000 000 + 6 000 000 = 346 000 000', '346 000 000 + 50 000 = 346 050 000'], PLACES),
    s(T.mantiq, 3, '🔢 Qonuniyatni toping va oxirgi katakchani to\'ldiring', '3; 4; 7; 13; 23; 38; ?', '59',
      ['Ayirmalar: 1, 3, 6, 10, 15', 'Ayirmalar ham 2, 3, 4, 5 ga ortib boryapti — keyingisi 21', '38 + 21 = 59'], { izoh: "Qo'shni sonlar ayirmasini yozib chiq!" }),
    n(T.mantiq, 3, "🧠 Rasmdagi uchta qatorda sonlar bir xil qoida bilan bog'langan. ? o'rniga qaysi son turadi?", '15', '',
      ["O'rtadagi son = chetdagilar ko'paytmasi : 4", '8 · 3 : 4 = 6, 12 · 3 : 4 = 9', '10 · 6 : 4 = 15'], { rasm: pic('t8-q22', OVALS8), izoh: "Chetdagi sonlarni qo'shib, ayirib, ko'paytirib ko'r!" }),
    n(T.mantiq, 3, "🟦 Rasmda nechta to'rtburchak bor? (Kvadratlar ham to'rtburchak hisoblanadi.)", '30', 'ta',
      ["Bo'yiga: 1 qatorli — 2 xil, 2 qatorli — 1 xil, jami 3 xil", "Eniga: 4 ta katakdan 1, 2, 3, 4 talik — 4 + 3 + 2 + 1 = 10 xil", '3 · 10 = 30'],
      { rasm: pic('t8-q23', GRID8), izoh: 'Kichik shakllardan boshla, keyin kattalarini tartib bilan sana!' }),
    s(T.mantiq, 3, "🪞 Soat devordagi ko'zguda rasmdagidek ko'rinmoqda (soat yuzida raqamlar yo'q, tepada — 12). Haqiqatda soat necha? Kataklarni to'ldiring.", '?; :; ?', '7; 40',
      ["Ko'zguda strelkalar chap-o'ng almashadi", "Rasmda soat 4:20 ga o'xshaydi", 'Haqiqiy vaqt: 12:00 − 4:20 = 7:40'], { rasm: pic('t8-q24', CLOCK8), izoh: "Ko'zgudagi vaqtni 12:00 dan ayir!" }),
    n(T.mantiq, 3, "♟ Sinfda 32 nafar o'quvchi bor. Ulardan 17 nafari shaxmat, 21 nafari shashka o'ynaydi, 3 nafari esa hech qaysi o'yinni o'ynamaydi. Nechta o'quvchi faqat shashka o'ynaydi?", '12', 'ta',
      ["O'yin o'ynaydiganlar: 32 − 3 = 29 nafar", 'Ikkalasini o\'ynaydiganlar: 17 + 21 − 29 = 9 nafar', 'Faqat shashka: 21 − 9 = 12 nafar'],
      { rasm: pic('t8-q25', VENN8), izoh: "Ikki guruhni qo'shib, o'ynaydiganlar sonidan ayir — ortig'i ikkalasida!" }),
  ],
};

function rows() {
  const out = [SHEET_HEADER];
  for (const t of Object.keys(Q)) {
    for (const q of Q[t]) {
      const r = { sinf: 3, test: TESTS[t], izoh: '', rasm: '', ...q, yechim: (q.yechim || []).join(' | ') };
      out.push(SHEET_HEADER.map((h) => r[h] ?? ''));
    }
  }
  return out;
}

module.exports = { TESTS, rows, Q };

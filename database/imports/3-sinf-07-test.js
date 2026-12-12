// 3-sinf, 7-test (14-dars) — takrorlash testi.
// «Ustoz Shogird maktabi» 7-test kitobchasidagi savol turlari asosida tuzilgan: savollar aynan o'sha emas,
// mavzusi va turi bir xil, taxminan 15% qiyinroq (ko'p xonali sonlar, taqqoslash, diagramma, IQ savollar).
// Hammasi ochiq javobli. Javoblar va yechimlar qo'lda tekshirilgan; yuklagich (yukla-3-sinf.js) admin nomidan tasdiqlaydi.
// So'zli javoblar (ism, variant) raqam bilan so'raladi — o'quvchi raqamli klaviatura bilan yozadi.
'use strict';
const { SHEET_HEADER } = require('../../server/services/questions');
const { svg, pic } = require('./pic');

const TESTS = { 7: '7-test: 14-dars takrorlash' };
const T = {
  sonlar: "Ko'p xonali sonlar", amal: "Ko'paytirish va bo'lish", kasr: 'Kasr tushunchasi',
  olchov: "O'lchov birliklari", masala: 'Murakkab matnli masalalar', mantiq: 'Mantiqiy fikrlash',
};

// ---------------------------------------------------------------- chizmalar
// Diagramma: bog'larda bir yilda yig'ilgan hosil (kg) — o'ylab topilgan ma'lumot
const HARVEST = [['Nurafshon', 1284560], ['Yashil vodiy', 2409375], ['Oltin kuz', 896418], ['Bahor', 3025007], ['Gulzor', 1730942], ["Bog'bon", 2518600]];
const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const CHART = svg(560, 330, '<text x="280" y="26" text-anchor="middle" font-size="17" font-weight="bold" fill="#1f3a5f">Bog\'larda yig\'ilgan hosil (kg)</text>'
  + '<line x1="40" y1="270" x2="540" y2="270" stroke="#1f3a5f" stroke-width="2"/>'
  + HARVEST.map(([name, v], i) => {
    const x = 50 + i * 82, h = Math.round((v / 3100000) * 200), y = 270 - h;
    const c = ['#60a5fa', '#4ade80', '#fbbf24', '#f472b6', '#a78bfa', '#34d399'][i];
    return `<rect x="${x}" y="${y}" width="58" height="${h}" rx="6" fill="${c}"/>`
      + `<text x="${x + 29}" y="${y - 8}" text-anchor="middle" font-size="12" font-weight="bold" fill="#1f3a5f">${fmt(v)}</text>`
      + `<text x="${x + 29}" y="292" text-anchor="middle" font-size="13" fill="#1f3a5f">${name}</text>`;
  }).join(''));
// Uchidan 4 ta chiziq (ikki yon tomoni bilan) va 3 ta gorizontal chiziq (asos bilan) — 6 · 3 = 18 ta uchburchak
const TRI7 = (() => {
  const A = [180, 20], yb = 220, xl = 20, xr = 340;
  const edge = (y) => [A[0] - ((y - A[1]) * (A[0] - xl)) / (yb - A[1]), A[0] + ((y - A[1]) * (xr - A[0])) / (yb - A[1])];
  let b = `<polygon points="${A} ${xl},${yb} ${xr},${yb}" fill="#e0f2fe" stroke="#1f3a5f" stroke-width="3"/>`;
  b += [127, 233].map((x) => `<line x1="${A[0]}" y1="${A[1]}" x2="${x}" y2="${yb}" stroke="#1f3a5f" stroke-width="3"/>`).join('');
  b += [87, 153].map((y) => { const [l, r] = edge(y); return `<line x1="${l.toFixed(1)}" y1="${y}" x2="${r.toFixed(1)}" y2="${y}" stroke="#1f3a5f" stroke-width="3"/>`; }).join('');
  return svg(360, 240, b);
})();
// Kub yoyilmasi: pastki qatorda 4, 2, 6, 3; tepasida 1, ostida 5
const NET7 = svg(360, 280, [[2, 0, '1', '#fbe8b0'], [0, 1, '4', '#cfe2f7'], [1, 1, '2', '#f8d3d0'], [2, 1, '6', '#cdeff0'], [3, 1, '3', '#e4dbf5'], [0, 2, '5', '#d7f0d2']]
  .map(([c, r, v, f]) => `<rect x="${20 + c * 80}" y="${20 + r * 80}" width="80" height="80" fill="${f}" stroke="#1f3a5f" stroke-width="3"/>`
    + `<text x="${60 + c * 80}" y="${72 + r * 80}" text-anchor="middle" font-size="36" font-weight="bold" fill="#1f3a5f">${v}</text>`).join(''));
const KIDS7 = svg(480, 150, [['Aziz', '#7ea6d8', '«Men sindirmadim.»'], ['Bobur', '#86c27a', '«Dilshod sindirdi.»'], ['Dilshod', '#e8b84a', '«Aziz sindirdi.»']]
  .map(([nm, c, say], i) => {
    const x = 80 + i * 160;
    return `<rect x="${x - 75}" y="5" width="150" height="34" rx="10" fill="#fff" stroke="#1f3a5f" stroke-width="2"/>`
      + `<text x="${x}" y="28" text-anchor="middle" font-size="14" font-weight="bold" fill="#1f3a5f">${say}</text>`
      + `<circle cx="${x}" cy="62" r="13" fill="${c}"/><rect x="${x - 15}" y="78" width="30" height="40" rx="10" fill="${c}"/>`
      + `<text x="${x}" y="140" text-anchor="middle" font-size="15" font-weight="bold" fill="#1f3a5f">${nm} (${i + 1})</text>`;
  }).join(''));

// n — sonli javob, e — ifoda, s — kataklar, c — taqqoslash
const n = (topic, d, text, ans, unit, steps, extra = {}) => ({ tur: 'number', mavzu: topic, murakkablik: d, savol: text, javob: ans, qoshimcha: unit || '', yechim: steps, ...extra });
const e = (topic, d, text, expr, ans, steps, extra = {}) => ({ tur: 'expression', mavzu: topic, murakkablik: d, savol: text, qoshimcha: expr, javob: ans, yechim: steps, ...extra });
const s = (topic, d, text, items, ans, steps, extra = {}) => ({ tur: 'sequence', mavzu: topic, murakkablik: d, savol: text, qoshimcha: items, javob: ans, yechim: steps, ...extra });
const c = (topic, d, text, left, right, sign, steps, extra = {}) => ({ tur: 'compare', mavzu: topic, murakkablik: d, savol: text, qoshimcha: `${left}|${right}`, javob: sign, yechim: steps, ...extra });

const ORDER = { izoh: 'Avval × va :, keyin + va − amallarini bajar!' };
const CLASSES = { izoh: "Sonni o'ngdan uchtadan sinflarga ajrat!" };
const CHART_HINT = { rasm: pic('t7-q11', CHART), izoh: 'Diagrammadagi sonlarni diqqat bilan o\'qi va xonalarini to\'g\'ri tagma-tag yoz!' };

const Q = {
  7: [
    e(T.amal, 2, '🧮 Ifodaning qiymatini toping', '96 + 8 × 7 − 45 : 5', '143', ['8 × 7 = 56, 45 : 5 = 9', '96 + 56 = 152', '152 − 9 = 143'], ORDER),
    n(T.olchov, 2, "📐 To'g'ri to'rtburchakning uzunligi 12 sm, eni undan 4 sm qisqa. Uning yuzini toping.", '96', 'sm²', ['Eni: 12 − 4 = 8 sm', 'S = 12 · 8 = 96 sm²']),
    n(T.olchov, 2, '⚖️ 4 kg 75 g = ? g', '4075', 'g', ['1 kg = 1000 g', '4 · 1000 + 75 = 4 075 g (4 750 emas!)']),
    n(T.kasr, 2, '🍕 Hisoblang: $\\frac{2}{9} + \\frac{5}{9} - \\frac{3}{9} = ?$  (javobni kasr ko\'rinishida yozing, masalan 1/9)', '4/9', '',
      ['Maxrajlari teng — faqat suratlar bilan ishlaymiz', '2 + 5 − 3 = 4', 'Javob: 4/9'], { izoh: 'Maxraji bir xil kasrlarda maxraj o\'zgarmaydi!' }),
    s(T.olchov, 2, '🎬 Film soat 17:35 da boshlanib, 145 daqiqa davom etdi. U soat nechada tugadi?', '?; :; ?', '20; 00',
      ['145 daqiqa = 2 soat 25 daqiqa', '17:35 + 2 soat = 19:35', '19:35 + 25 daqiqa = 20:00'], { izoh: '1 soat = 60 daqiqa. Soatlarni alohida, daqiqalarni alohida hisobla!' }),
    n(T.masala, 2, "👥 Sinfda 32 nafar o'quvchi bor. Ularni teng 4 ta guruhga bo'lishdi. Har bir guruhdan 2 nafari navbatchi bo'ldi. Har bir guruhda nechta o'quvchi navbatchi emas?", '6', 'ta',
      ['Har bir guruhda: 32 : 4 = 8 nafar', 'Navbatchi emas: 8 − 2 = 6 nafar']),
    n(T.mantiq, 3, "🌳 Uzunligi 120 m bo'lgan yo'lakning ikkala tomoniga boshidan oxirigacha har 15 m dan daraxt ekildi (yo'lak boshida ham, oxirida ham daraxt bor). Jami nechta daraxt ekilgan?", '18', 'ta',
      ['Bir tomonda oraliqlar: 120 : 15 = 8 ta', 'Daraxtlar oraliqdan bittaga ko\'p: 8 + 1 = 9 ta', 'Ikkala tomonda: 9 · 2 = 18 ta'], { izoh: "Rasm chiz: daraxtlar va oraliqlar soni farq qiladi!" }),
    n(T.mantiq, 3, '📮 Anvarda 75 ta, Botirda 37 ta marka bor. Anvar Botirga nechta marka bersa, Botirda Anvardagidan 6 ta ko\'p bo\'ladi?', '22', 'ta',
      ['Jami: 75 + 37 = 112 ta', 'Anvarda qoladi: (112 − 6) : 2 = 53 ta, Botirda 59 ta', 'Anvar beradi: 75 − 53 = 22 ta'], { izoh: 'Avval oxirida kimda nechta bo\'lishini top!' }),
    n(T.mantiq, 2, "🧍 Malika navbatda oldindan sanaganda 12-o'rinda, orqadan sanaganda 9-o'rinda turibdi. Navbatda nechta kishi bor?", '20', 'ta',
      ['Oldida 11 kishi, orqasida 8 kishi', '11 + 8 + 1 (Malikaning o\'zi) = 20'], { izoh: "Malikani ikki marta sanab qo'yma!" }),
    n(T.mantiq, 3, '📖 Kitob betlari 1 dan 120 gacha raqamlab chiqildi. Hammasi bo\'lib nechta raqam yozilgan?', '252', 'ta',
      ['1–9-betlar: 9 · 1 = 9 ta raqam', '10–99-betlar: 90 · 2 = 180 ta', '100–120-betlar: 21 · 3 = 63 ta', 'Jami: 9 + 180 + 63 = 252'], { izoh: 'Bir, ikki va uch xonali betlarni alohida sana!' }),
    n(T.sonlar, 2, "📊 Diagrammaga qarang. «Bahor» bog'ida «Bog'bon» bog'idagidan qancha kilogramm ko'p hosil yig'ilgan?", '506407', 'kg',
      ['Bahor: 3 025 007 kg, Bog\'bon: 2 518 600 kg', '3 025 007 − 2 518 600 = 506 407 kg'], CHART_HINT),
    n(T.sonlar, 3, "📊 Diagrammaga qarang. Eng ko'p va eng kam hosil yig'ilgan bog'lar hosillari farqini toping.", '2128589', 'kg',
      ["Eng ko'p — Bahor: 3 025 007 kg", 'Eng kam — Oltin kuz: 896 418 kg', '3 025 007 − 896 418 = 2 128 589 kg'], CHART_HINT),
    n(T.sonlar, 2, "⚖️ Qaysi taqqoslash to'g'ri? Uning raqamini yozing. 1) 4 096 > 4 960   2) 30 507 < 30 075   3) 612 004 > 98 999   4) 7 080 < 7 008", '3', '',
      ['1) 4 096 < 4 960 (yuzlar: 0 < 9)', '2) 30 507 > 30 075 (yuzlar: 5 > 0)', '3) olti xonali son besh xonalidan katta — to\'g\'ri', '4) 7 080 > 7 008 (o\'nlar: 8 > 0)'], CLASSES),
    n(T.sonlar, 2, "🏫 1907 soni raqamlarining o'rnini almashtirib, eng katta to'rt xonali son tuzing.", '9710', '', ['Raqamlarni kattadan kichikka: 9, 7, 1, 0', '9 710']),
    n(T.sonlar, 3, "🏫 1907 soni raqamlarining o'rnini almashtirib, eng kichik to'rt xonali son tuzing.", '1079', '',
      ['Son 0 bilan boshlana olmaydi — eng kichik nolmas raqam 1 boshda', 'Keyin qolganlari o\'sish tartibida: 0, 7, 9', '1 079'], { izoh: "To'rt xonali son 0 bilan boshlanmaydi!" }),
    n(T.sonlar, 3, "⭐ Sonlardagi ba'zi raqamlar yulduzcha bilan almashtirildi. Qaysi juftlikda «>» belgisi albatta to'g'ri? Raqamini yozing. 1) 54*1 □ 5491   2) 3*** □ 4**   3) 7*6 □ 79*", '2', '',
      ['1) 54*1 ko\'pi bilan 5 491 — katta bo\'lmaydi', '2) 3*** — to\'rt xonali, 4** — uch xonali: albatta katta', '3) 7*6 va 79* — yulduzchaga qarab har xil bo\'ladi'], CLASSES),
    n(T.sonlar, 3, '🔢 Yahyo 4, 5, 7, 8, 9 raqamlari bilan raqamlari takrorlanmaydigan besh xonali sonlarni yozib, o\'sish tartibida joyladi. 59 874 sonidan keyin qaysi son keladi?', '74589', '',
      ['59 874 — 5 bilan boshlanadigan eng katta son', 'Keyingisi 7 bilan boshlanadigan eng kichik son', 'Qolgan raqamlar o\'sish tartibida: 74 589']),
    c(T.sonlar, 2, '⚖️ Taqqoslang', '58 704', '58 740', '<', ["Minglargacha teng, yuzlar ham teng (7 = 7)", "O'nlar: 0 < 4", '58 704 < 58 740']),
    c(T.sonlar, 3, '⚖️ Taqqoslang (hisoblab ko\'ring!)', '999 999 + 1', '1 000 000', '=', ['999 999 + 1 = 1 000 000', 'Ikkala tomon teng']),
    n(T.sonlar, 3, "📈 Sonlarni o'sish tartibida yozing: 40 506, 4 650, 405 060, 4 506, 46 500, 450, 45 060. To'rtinchi o'rinda qaysi son turadi?", '40506', '',
      ['450 < 4 506 < 4 650 < 40 506 < 45 060 < 46 500 < 405 060', "To'rtinchi — 40 506"], CLASSES),
    s(T.mantiq, 3, '🔢 Qonuniyatni toping va oxirgi katakchani to\'ldiring', '3; 8; 15; 24; 35; ?', '48', ['Ayirmalar: 5, 7, 9, 11 — har safar 2 ga ortadi', 'Keyingi ayirma 13: 35 + 13 = 48']),
    n(T.mantiq, 3, "🧠 Uchta qatordagi sonlar bir xil qoida bilan bog'langan. 1-qator: 20, 9, 7. 2-qator: 14, 8, 10. 3-qator: 31, ?, 5. ? o'rniga qaysi son?", '12', '',
      ["O'rtadagi son = (chetdagilar yig'indisi) : 3", '(20 + 7) : 3 = 9, (14 + 10) : 3 = 8', '(31 + 5) : 3 = 12']),
    n(T.mantiq, 3, '🔺 Rasmda nechta uchburchak bor?', '18', 'ta',
      ['Uchidan chiqqan 4 ta chiziqdan ikkitasini 6 xil usulda tanlash mumkin', 'Har bir gorizontal chiziq (3 ta, asos bilan) bilan ular uchburchak hosil qiladi', '6 · 3 = 18'],
      { rasm: pic('t7-q23', TRI7), izoh: 'Kichik shakllardan boshla, keyin kattalarini tartib bilan sana!' }),
    n(T.mantiq, 3, '🎲 Rasmdagi yoyilmadan kub yasaldi. 6 raqamli yoq qarshisida qaysi raqam bo\'ladi?', '4', '',
      ['Pastki qatordagi 4 ta yoq (4, 2, 6, 3) kubni aylanib o\'raydi', 'Bu qatorda bittadan keyingi yoqlar qarama-qarshi: 4 va 6, 2 va 3', '1 va 5 — tepa va past'], { rasm: pic('t7-q24', NET7) }),
    n(T.mantiq, 3, "🏺 Uch bola o'ynayotganda guldon sindi. Bolalarning gaplari rasmda berilgan. Ulardan faqat bittasi yolg'on gapirdi. Guldonni kim sindirgan? Raqamini yozing: Aziz — 1, Bobur — 2, Dilshod — 3.", '3', '',
      ["Aziz sindirgan bo'lsa: Aziz va Bobur yolg'on — ikki yolg'on, mos emas", "Bobur sindirgan bo'lsa: Bobur va Dilshod yolg'on — mos emas", "Dilshod sindirgan bo'lsa: faqat Dilshod yolg'on gapirgan ✔"],
      { rasm: pic('t7-q25', KIDS7), izoh: "Har birini navbat bilan «sindirgan» deb faraz qil va tekshir!" }),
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

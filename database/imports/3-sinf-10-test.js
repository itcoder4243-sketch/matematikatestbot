// 3-sinf, 10-test (18–19-darslar) — takrorlash testi.
// «Ustoz Shogird maktabi» kitobchasidagi savol turlari asosida tuzilgan: savollar aynan o'sha emas,
// mavzusi va turi bir xil, taxminan 15% qiyinroq (qo'shimcha qadam, teskari savol, «tuzoq» raqamlar).
// Hammasi ochiq javobli. Javoblar va yechimlar qo'lda tekshirilgan; yuklagich (yukla-3-sinf.js) admin nomidan tasdiqlaydi.
// So'zli javoblar (hafta kuni, ism) raqam bilan so'raladi — o'quvchi raqamli klaviatura bilan yozadi.
'use strict';
const { SHEET_HEADER } = require('../../server/services/questions');
const { svg, pic } = require('./pic');

const TESTS = { 10: '10-test: 18–19-darslar takrorlash' };
const T = {
  sonlar: "Ko'p xonali sonlar", amal: "Ko'paytirish va bo'lish", kasr: 'Kasr tushunchasi', tenglama: 'Tenglamalar',
  olchov: "O'lchov birliklari", masala: 'Murakkab matnli masalalar', mantiq: 'Mantiqiy fikrlash',
};

// ---------------------------------------------------------------- chizmalar
const COLORS = ['#cfe2f7', '#d7f0d2', '#fbe8b0', '#f8d3d0', '#e4dbf5', '#cdeff0', '#fde2c4', '#e0f2fe', '#fce7f3'];
const grid = (cols, rows, w = 90, h = 70) => svg(30 + cols * w, 30 + rows * h, Array.from({ length: cols * rows }, (_, i) =>
  `<rect x="${15 + (i % cols) * w}" y="${15 + Math.floor(i / cols) * h}" width="${w}" height="${h}" fill="${COLORS[i % COLORS.length]}" stroke="#1f3a5f" stroke-width="3"/>`).join(''));
const net = (cells) => svg(360, 280, cells.map(([c, r, v], i) => `<rect x="${20 + c * 80}" y="${20 + r * 80}" width="80" height="80" fill="${COLORS[i]}" stroke="#1f3a5f" stroke-width="3"/>`
  + `<text x="${60 + c * 80}" y="${72 + r * 80}" text-anchor="middle" font-size="36" font-weight="bold" fill="#1f3a5f">${v}</text>`).join(''));
const kids = (list) => svg(480, 150, list.map(([nm, c, say], i) => {
  const x = 80 + i * 160;
  return `<rect x="${x - 75}" y="5" width="150" height="34" rx="10" fill="#fff" stroke="#1f3a5f" stroke-width="2"/>`
    + `<text x="${x}" y="28" text-anchor="middle" font-size="13" font-weight="bold" fill="#1f3a5f">${say}</text>`
    + `<circle cx="${x}" cy="62" r="13" fill="${c}"/><rect x="${x - 15}" y="78" width="30" height="40" rx="10" fill="${c}"/>`
    + `<text x="${x}" y="140" text-anchor="middle" font-size="15" font-weight="bold" fill="#1f3a5f">${nm} (${i + 1})</text>`;
}).join(''));

// n — sonli javob, e — ifoda, s — kataklar
const n = (topic, d, text, ans, unit, steps, extra = {}) => ({ tur: 'number', mavzu: topic, murakkablik: d, savol: text, javob: ans, qoshimcha: unit || '', yechim: steps, ...extra });
const e = (topic, d, text, expr, ans, steps, extra = {}) => ({ tur: 'expression', mavzu: topic, murakkablik: d, savol: text, qoshimcha: expr, javob: ans, yechim: steps, ...extra });
const s = (topic, d, text, items, ans, steps, extra = {}) => ({ tur: 'sequence', mavzu: topic, murakkablik: d, savol: text, qoshimcha: items, javob: ans, yechim: steps, ...extra });

const BRACKET = { izoh: 'Avval qavs ichidagi amalni bajar!' };
const ORDER = { izoh: 'Avval × va :, keyin + va − amallarini bajar!' };
const FULL = { izoh: 'Avval qavs, keyin × va :, oxirida + va −.' };
const TIME = { izoh: '1 soat = 60 daqiqa. Soatlarni alohida, daqiqalarni alohida hisobla!' };
const INV = { izoh: "Noma'lumni topish uchun teskari amalni bajar!" };
const CLASSES = { izoh: "Sonni o'ngdan uchtadan sinflarga ajrat!" };
const CAREFUL = { izoh: "Shoshilma! Savolni ikki marta o'qib, keyin yech." };
const COUNT = { izoh: 'Kichik shakllardan boshla, keyin kattalarini tartib bilan sana!' };

const Q = {
  10: [
    e(T.amal, 2, '🧮 Ifodaning qiymatini toping', '72 + 8 × 9 − 54 : 6', '135', ['8 × 9 = 72, 54 : 6 = 9', '72 + 72 = 144', '144 − 9 = 135'], ORDER),
    n(T.olchov, 3, "🟦 Kvadratning perimetri tomonlari 15 sm va 9 sm bo'lgan to'g'ri to'rtburchakning perimetriga teng. Kvadratning tomoni necha santimetr?", '12', 'sm',
      ["To'g'ri to'rtburchak: P = 2 · (15 + 9) = 48 sm", 'Kvadrat tomoni: 48 : 4 = 12 sm']),
    n(T.olchov, 2, '📏 9 dm 4 sm − 37 sm = ? sm', '57', 'sm', ['9 dm 4 sm = 94 sm', '94 − 37 = 57 sm'], { izoh: '1 dm = 10 sm' }),
    n(T.kasr, 2, '🍕 42 ning $\\frac{5}{6}$ qismini toping.', '35', '', ['$\\frac{1}{6}$ qismi: 42 : 6 = 7', '5 ta qism: 7 · 5 = 35'], { izoh: 'Avval bitta qismini top, keyin kerakli sonda qismni ol!' }),
    s(T.olchov, 3, '🚆 Poyezd soat 21:40 da jo\'nab, 4 soat 35 daqiqadan keyin manzilga yetib keldi. U soat nechada yetib keldi?', '?; :; ?', '2; 15',
      ['21:40 + 4 soat = 25:40 — yarim tundan o\'tdi', '25:40 − 24:00 = 1:40', '1:40 + 35 daqiqa = 2:15'], { izoh: "Soat 24:00 dan o'tsa, hisob yana 0 dan boshlanadi!" }),
    n(T.masala, 2, "✏️ 9 ta qutining har birida 12 tadan qalam bor. Ulardan 37 tasi o'quvchilarga tarqatildi. Nechta qalam qoldi?", '71', 'ta', ['Jami: 9 · 12 = 108', '108 − 37 = 71']),
    n(T.mantiq, 3, "🛗 Lift 1-qavatdan 4-qavatga 21 soniyada ko'tariladi. Shu tezlikda 2-qavatdan 9-qavatga necha soniyada ko'tariladi?", '49', 'soniya',
      ['1-qavatdan 4-qavatgacha 3 ta oraliq: bir oraliq 21 : 3 = 7 soniya', '2-qavatdan 9-qavatgacha 7 ta oraliq: 7 · 7 = 49 soniya'], { izoh: "Rasm chiz: qavatlar va oraliqlar soni farq qiladi!" }),
    n(T.mantiq, 3, '🐔🐰 Hovlida tovuqlar va quyonlar bor: jami 20 ta bosh va 56 ta oyoq. Tovuqlar nechta?', '12', 'ta',
      ["Hammasi tovuq bo'lsa: 20 · 2 = 40 ta oyoq", 'Ortiqcha oyoqlar: 56 − 40 = 16 — quyonlar: 16 : 2 = 8 ta', 'Tovuqlar: 20 − 8 = 12 ta'], { izoh: "Savolni diqqat bilan o'qi: tovuqlar so'ralyapti!" }),
    n(T.masala, 3, "👨‍👦 Ota 42 yoshda, o'g'li 14 yoshda. Necha yil oldin ota o'g'lidan 5 marta katta bo'lgan?", '7', 'yil',
      ['Yoshlar farqi doim 28 yil', "Ota 5 marta katta bo'lsa, farq o'g'il yoshining 4 baravari: 28 : 4 = 7", "O'g'il 7 yoshda bo'lgan: 14 − 7 = 7 yil oldin"], { izoh: "Yillar o'tsa ham yoshlar farqi o'zgarmaydi!" }),
    n(T.mantiq, 3, '📖 Kitob betlarini raqamlash uchun hammasi bo\'lib 192 ta raqam yozildi. Kitobda nechta bet bor?', '100', 'ta',
      ['1–9-betlar: 9 ta raqam', '10–99-betlar: 90 · 2 = 180 ta raqam — jami 189 ta', 'Qolgan 192 − 189 = 3 ta raqam — bitta uch xonali bet: 100-bet'], { izoh: 'Bir, ikki va uch xonali betlarni alohida sana!' }),
    n(T.amal, 3, '🧮 Amallarni bajarish tartibi bo\'yicha hisoblang: 65 + 8 · (913 − 836) + (748 − 712) : 6 − 238', '449', '',
      ['913 − 836 = 77, 8 · 77 = 616', '748 − 712 = 36, 36 : 6 = 6', '65 + 616 + 6 − 238 = 449'], FULL),
    n(T.masala, 3, "🏭 Elektr stansiyasi qurilishi 1974-yilda boshlanib, 17 yil davom etdi. 2026-yilda stansiya qurib bitkazilganiga necha yil bo'ladi?", '35', 'yil',
      ['Qurilish tugagan yil: 1974 + 17 = 1991', '2026 − 1991 = 35 yil']),
    n(T.masala, 2, "🛢 Kecha stansiyaga 428 ming litr, bugun kechagidan 165 ming litr kam mazut keltirildi. Ikki kunda qancha mazut keltirilgan? (ming litrda)", '691', 'ming litr',
      ['Bugun: 428 − 165 = 263 ming litr', 'Ikki kunda: 428 + 263 = 691 ming litr']),
    n(T.sonlar, 2, '📋 Shahar aholisi: 1990-yilda 48 500, 2005-yilda 63 250, 2015-yilda 81 900, 2025-yilda 104 300 kishi. 2005-yildan 2025-yilgacha aholi qanchaga ortgan?', '41050', 'kishi',
      ['104 300 − 63 250 = 41 050'], { izoh: 'Jadvaldan kerakli yillarni to\'g\'ri tanla!' }),
    n(T.tenglama, 2, 'Tenglamani yeching: 10 000 000 − y = 3 406 580', '6593420', '', ['y = 10 000 000 − 3 406 580', 'y = 6 593 420', 'Tekshirish: 10 000 000 − 6 593 420 = 3 406 580'], INV),
    n(T.masala, 3, "🏫 Maktablarning 4-sinflarida 18 726 nafar o'g'il va 17 948 nafar qiz bola, 3-sinflarida esa 4-sinflardagidan 1 885 nafar kam bola o'qiydi. 3- va 4-sinflarda jami qancha o'quvchi bor?", '71463', 'ta',
      ['4-sinflarda: 18 726 + 17 948 = 36 674', '3-sinflarda: 36 674 − 1 885 = 34 789', 'Jami: 36 674 + 34 789 = 71 463'], CAREFUL),
    n(T.masala, 3, "🚗 Dovondan ish kunlari kuniga 24 600 ta, dam olish kunlari esa kuniga undan 2 750 ta kam avtomobil o'tadi. Bir haftada (5 ta ish kuni va 2 ta dam olish kuni) nechta avtomobil o'tadi?", '166700', 'ta',
      ['Dam olish kuni: 24 600 − 2 750 = 21 850', '5 ish kuni: 24 600 · 5 = 123 000', '2 dam olish kuni: 21 850 · 2 = 43 700', 'Jami: 123 000 + 43 700 = 166 700'], CAREFUL),
    n(T.masala, 2, "🛣 Eski yo'lning uzunligi 648 km. Yangi yo'l undan 127 km qisqa. Yangi yo'l bilan borib-kelish uchun necha kilometr yuriladi?", '1042', 'km',
      ["Yangi yo'l: 648 − 127 = 521 km", 'Borib-kelish: 521 · 2 = 1 042 km']),
    s(T.olchov, 2, "🕐 Dovondagi yo'l dushanba kuni 2 soat 40 min, seshanba 1 soat 55 min, chorshanba 3 soat 35 min ochiq bo'ldi. Uch kunda jami qancha vaqt ochiq bo'lgan?", '?; soat; ?; min', '8; 10',
      ['Soatlar: 2 + 1 + 3 = 6 soat', 'Minutlar: 40 + 55 + 35 = 130 min = 2 soat 10 min', 'Jami: 8 soat 10 min'], TIME),
    n(T.olchov, 3, '📏 Metrlarga aylantiring va hisoblang: 6 km 450 m + 13 km 785 m − 15 km 896 m. Javobni metrda yozing.', '4339', 'm',
      ['6 450 + 13 785 = 20 235', '20 235 − 15 896 = 4 339 m'], CAREFUL),
    s(T.mantiq, 3, '🔢 Qonuniyatni toping va oxirgi katakchani to\'ldiring', '2; 5; 10; 17; 26; ?', '37', ['Ayirmalar: 3, 5, 7, 9 — toq sonlar', 'Keyingi ayirma 11: 26 + 11 = 37']),
    n(T.mantiq, 3, "🧠 Uchta qatordagi sonlar bir xil qoida bilan bog'langan. 1-qator: 3, 4, 12. 2-qator: 5, 6, 30. 3-qator: 7, ?, 56. ? o'rniga qaysi son?", '8', '',
      ["Uchinchi son — birinchi ikkitasining ko'paytmasi: 3 · 4 = 12, 5 · 6 = 30", '7 · ? = 56', '? = 56 : 7 = 8']),
    n(T.mantiq, 3, "▦ Rasmda nechta to'rtburchak bor? (Kvadratlar ham to'rtburchak hisoblanadi.)", '36', 'ta',
      ['1 katakli: 9 ta; 2 katakli: 12 ta (gorizontal 6, vertikal 6)', '3 katakli (qator yoki ustun): 6 ta; 2×2: 4 ta', '2×3 va 3×2: 4 ta; butun shakl: 1 ta', '9 + 12 + 6 + 4 + 4 + 1 = 36'], { rasm: pic('t10-q23', grid(3, 3, 80, 70)), ...COUNT }),
    n(T.mantiq, 3, '🎲 Rasmdagi yoyilmadan kub yasaldi. 5 raqamli yoq qarshisida qaysi raqam bo\'ladi?', '4', '',
      ["O'rta qatordagi 4 ta yoq (1, 5, 2, 4) kubni aylanib o'raydi", 'Bu qatorda bittadan keyingi yoqlar qarama-qarshi: 1 va 2, 5 va 4', '3 va 6 — tepa va past'],
      { rasm: pic('t10-q24', net([[0, 0, '3'], [0, 1, '1'], [1, 1, '5'], [2, 1, '2'], [3, 1, '4'], [3, 2, '6']])) }),
    n(T.mantiq, 3, "🏺 Uch bola o'ynayotganda guldon sindi. Bolalarning gaplari rasmda berilgan. Ulardan faqat bittasi yolg'on gapirdi. Guldonni kim sindirgan? Raqamini yozing: Kamron — 1, Sevara — 2, Doston — 3.", '3', '',
      ["Kamron sindirgan bo'lsa: uchalasi ham yolg'on — mos emas", "Sevara sindirgan bo'lsa: hech kim yolg'on gapirmagan — mos emas", "Doston sindirgan bo'lsa: faqat Kamron yolg'on gapirgan ✔"],
      { rasm: pic('t10-q25', kids([['Kamron', '#7ea6d8', '«Sevara sindirdi.»'], ['Sevara', '#86c27a', '«Kamron sindirmadi.»'], ['Doston', '#e8b84a', '«Kamron sindirmadi.»']])),
        izoh: "Har birini navbat bilan «sindirgan» deb faraz qil va tekshir!" }),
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

// 3-sinf, 5-test (10–11-darslar) va 6-test (12–13-darslar) — takrorlash testlari.
// «Ustoz Shogird maktabi» 5- va 6-test kitobchalaridagi savol turlari asosida tuzilgan: savollar aynan o'sha emas,
// mavzusi va turi bir xil, lekin taxminan 15% qiyinroq (qo'shimcha bitta qadam, teskari savol, «tuzoq» raqamlar).
// Hammasi ochiq javobli. Javoblar va yechimlar qo'lda tekshirilgan; yuklagich (yukla-3-sinf.js) admin nomidan tasdiqlaydi.
// So'zli javoblar (ism) raqam bilan so'raladi — o'quvchi raqamli klaviatura bilan yozadi.
'use strict';
const { SHEET_HEADER } = require('../../server/services/questions');
const { svg, pic } = require('./pic');

const TESTS = { 5: '5-test: 10–11-darslar takrorlash', 6: '6-test: 12–13-darslar takrorlash' };
const T = {
  sonlar: "Ko'p xonali sonlar", amal: "Ko'paytirish va bo'lish", kasr: 'Kasr tushunchasi', tenglama: 'Tenglamalar',
  olchov: "O'lchov birliklari", masala: 'Murakkab matnli masalalar', mantiq: 'Mantiqiy fikrlash',
};

// ---------------------------------------------------------------- chizmalar
const WHEEL5 = (() => {
  const vals = ['2', '3', '4', '6', '18', '12', '9', '?'], cx = 130, cy = 130, r = 115;
  let b = '';
  vals.forEach((v, i) => {
    const a0 = (-90 + i * 45) * Math.PI / 180, a1 = (-90 + (i + 1) * 45) * Math.PI / 180, am = (a0 + a1) / 2;
    const p = (a, rr) => [(cx + rr * Math.cos(a)).toFixed(1), (cy + rr * Math.sin(a)).toFixed(1)];
    b += `<path d="M${cx},${cy} L${p(a0, r)} A${r},${r} 0 0 1 ${p(a1, r)} Z" fill="${i % 2 ? '#dbeafe' : '#fde2e4'}" stroke="#7c3aed" stroke-width="3"/>`;
    const [tx, ty] = p(am, 78);
    b += `<text x="${tx}" y="${Number(ty) + 9}" text-anchor="middle" font-size="26" font-weight="bold" fill="#1f3a5f">${v}</text>`;
  });
  return svg(260, 260, b);
})();
// Uchidan asosga 6 ta chiziq (ikki yon tomoni bilan) — C(6,2) = 15 ta uchburchak
const FAN5 = svg(360, 240, '<polygon points="180,20 20,220 340,220" fill="#fef3c7" stroke="#1f3a5f" stroke-width="3"/>'
  + [84, 148, 212, 276].map((x) => `<line x1="180" y1="20" x2="${x}" y2="220" stroke="#1f3a5f" stroke-width="3"/>`).join(''));
// 2 qator × 3 ustunli to'r — 3 · 6 = 18 ta to'rtburchak
const GRID6 = svg(330, 190, ['#cfe2f7', '#d7f0d2', '#fbe8b0', '#f8d3d0', '#e4dbf5', '#cdeff0']
  .map((c, i) => `<rect x="${15 + (i % 3) * 100}" y="${15 + Math.floor(i / 3) * 80}" width="100" height="80" fill="${c}" stroke="#1f3a5f" stroke-width="3"/>`).join(''));

// n — sonli javob, e — ifoda, s — kataklar (ketma-ketlik)
const n = (topic, d, text, ans, unit, steps, extra = {}) => ({ tur: 'number', mavzu: topic, murakkablik: d, savol: text, javob: ans, qoshimcha: unit || '', yechim: steps, ...extra });
const e = (topic, d, text, expr, ans, steps, extra = {}) => ({ tur: 'expression', mavzu: topic, murakkablik: d, savol: text, qoshimcha: expr, javob: ans, yechim: steps, ...extra });
const s = (topic, d, text, items, ans, steps, extra = {}) => ({ tur: 'sequence', mavzu: topic, murakkablik: d, savol: text, qoshimcha: items, javob: ans, yechim: steps, ...extra });

const BRACKET = { izoh: 'Avval qavs ichidagi amalni bajar!' };
const ORDER = { izoh: 'Avval × va :, keyin + va − amallarini bajar!' };
const TIME = { izoh: '1 soat = 60 daqiqa. Soatlarni alohida, daqiqalarni alohida hisobla!' };
const INV = { izoh: "Noma'lumni topish uchun teskari amalni bajar!" };
const CLASSES = { izoh: "Sonni o'ngdan uchtadan sinflarga ajrat!" };

const Q = {
  5: [
    e(T.amal, 2, '🧮 Ifodaning qiymatini toping', '(38 + 26) × 4 − 56', '200', ['Qavs ichi: 38 + 26 = 64', '64 × 4 = 256', '256 − 56 = 200'], BRACKET),
    n(T.olchov, 2, "📐 To'g'ri to'rtburchakning bo'yi 14 sm, eni undan 5 sm qisqa. Uning perimetrini toping.", '46', 'sm', ['Eni: 14 − 5 = 9 sm', 'P = 2 · (14 + 9) = 46 sm']),
    n(T.olchov, 2, '📏 7 dm 8 sm + 46 sm = ? sm', '124', 'sm', ['7 dm 8 sm = 78 sm', '78 + 46 = 124 sm'], { izoh: '1 dm = 10 sm' }),
    n(T.kasr, 2, '🍫 84 ning $\\frac{3}{4}$ qismini toping.', '63', '', ['Avval $\\frac{1}{4}$ qismi: 84 : 4 = 21', '3 ta shunday qism: 21 · 3 = 63'], { izoh: 'Avval bitta qismini top, keyin kerakli sonda qismni ol!' }),
    s(T.olchov, 2, '🎻 Konsert soat 9:45 da boshlanib, 1 soat 35 daqiqa davom etdi. U soat nechada tugadi?', '?; :; ?', '11; 20',
      ['9:45 + 1 soat = 10:45', '10:45 + 15 daqiqa = 11:00', 'Yana 35 − 15 = 20 daqiqa: 11:20'], TIME),
    n(T.masala, 2, "📚 Do'konda 615 ta kitob bor edi. Birinchi kuni 148 ta, ikkinchi kuni esa undan 26 ta ko'p kitob sotildi. Nechta kitob qoldi?", '293', 'ta',
      ['Ikkinchi kuni: 148 + 26 = 174 ta', 'Jami sotildi: 148 + 174 = 322 ta', 'Qoldi: 615 − 322 = 293 ta'], { izoh: "Shoshilma! Avval ikkinchi kuni nechta sotilganini top." }),
    n(T.mantiq, 3, "🛗 Lift 1-qavatdan 4-qavatga 18 soniyada ko'tariladi. Shu tezlikda 1-qavatdan 9-qavatga necha soniyada ko'tariladi?", '48', 'soniya',
      ['1-qavatdan 4-qavatgacha 3 ta oraliq: bir oraliq 18 : 3 = 6 soniya', '1-qavatdan 9-qavatgacha 8 ta oraliq: 8 · 6 = 48 soniya'], { izoh: "Rasm chiz: qavatlar va oraliqlar soni farq qiladi!" }),
    n(T.mantiq, 3, "🤔 Nodir bir son o'yladi. Uni 6 ga ko'paytirdi, natijadan 14 ni ayirdi va hosil bo'lgan sonni 4 ga bo'ldi. 13 chiqdi. Nodir qaysi sonni o'ylagan?", '11', '',
      ['Oxiridan boshlab teskari amallar: 13 · 4 = 52', '52 + 14 = 66', '66 : 6 = 11'], { izoh: 'Oxiridan boshla va har bir amalni teskarisiga almashtir!' }),
    n(T.mantiq, 3, '⚖️ Tarozilar muvozanatda: 1 ta tarvuz = 3 ta qovun, 1 ta qovun = 5 ta olma. 2 ta tarvuz nechta olmaga teng?', '30', 'ta',
      ['1 ta tarvuz = 3 · 5 = 15 ta olma', '2 ta tarvuz = 2 · 15 = 30 ta olma']),
    n(T.mantiq, 3, "👕 Aziz 4 xil ko'ylak, 3 xil shim va 2 xil kepkadan bittadan tanlab kiyadi. U necha xil usulda kiyinishi mumkin?", '24', 'xil',
      ["Ko'ylak va shim: 4 · 3 = 12 xil", 'Har biriga 2 xil kepka: 12 · 2 = 24 xil'], { izoh: "Har bir ko'ylakka har bir shimni moslab sanab ko'r!" }),
    n(T.tenglama, 2, 'Tenglamani yeching: $a : 8 = 37 + 45$', '656', '', ["O'ng tomon: 37 + 45 = 82", 'a = 82 · 8 = 656'], INV),
    n(T.olchov, 3, "📏 Hisoblang: 10 m − 2 m 35 sm − (3 m 48 sm + 27 dm 7 sm). Javobni santimetrda yozing.", '140', 'sm',
      ['Hammasini sm ga o\'tkazamiz: 1000 − 235 − (348 + 277)', 'Qavs ichi: 348 + 277 = 625', '1000 − 235 = 765', '765 − 625 = 140 sm'], { izoh: 'Avval hamma uzunliklarni bir xil birlikka o\'tkaz!' }),
    n(T.sonlar, 2, "🔢 Sonni raqamlar bilan yozing: «506 ta minglik va 38 ta birlik».", '506038', '',
      ['506 ming 38', 'Birliklar sinfida 3 ta xona: 038', '506 038'], CLASSES),
    n(T.sonlar, 2, "🔢 Sonni raqamlar bilan yozing: «40 ta minglik va 9 ta birlik».", '40009', '',
      ['40 ming 9', 'Birliklar sinfi: 009', '40 009'], CLASSES),
    n(T.sonlar, 2, "🔢 «120 ta minglik va 1 ta yuzlik» soni necha xonali?", '6', 'xonali',
      ['120 ming 100 = 120 100', 'Raqamlari: 1, 2, 0, 1, 0, 0 — 6 ta', '6 xonali son'], CLASSES),
    n(T.sonlar, 3, '🏛 Sonlarni arab raqamlarida yozing va amalni bajaring: XLIV + XXIX = ?', '73', '',
      ['XLIV = 40 + 4 = 44 (XL = 50 − 10, IV = 5 − 1)', 'XXIX = 20 + 9 = 29 (IX = 10 − 1)', '44 + 29 = 73'],
      { izoh: 'X = 10, V = 5, L = 50, I = 1. Kichik raqam kattasidan oldin kelsa — ayiriladi: IV = 4, IX = 9.' }),
    n(T.sonlar, 3, "🔢 3, 7, 0, 9 raqamlari bilan (takrorlamasdan) yozilgan eng katta to'rt xonali sonda nechta to'liq o'nlik bor?", '973', 'ta',
      ['Eng katta son: raqamlarni kattadan kichikka — 9 730', "To'liq o'nliklar: oxirgi raqamni olib tashlaymiz — 973"], CLASSES),
    n(T.sonlar, 3, '🧩 Eng katta uch xonali son bilan eng kichik ikki xonali son ayirmasidan eng katta bir xonali sonning 4 baravarini ayiring.', '953', '',
      ['Eng katta uch xonali son — 999, eng kichik ikki xonali — 10', '999 − 10 = 989', 'Eng katta bir xonali son 9: 9 · 4 = 36', '989 − 36 = 953']),
    n(T.sonlar, 2, '💯 507 300 sonida nechta to\'liq yuzlik bor?', '5073', 'ta', ["To'liq yuzliklar: oxirgi ikki raqamni olib tashlaymiz", '507 300 → 5 073'], CLASSES),
    n(T.sonlar, 2, "🗂 Sonlar: 7, 305, 48, 100, 96, 4, 640, 999, 61, 3 007, 50, 8. Ulardan nechtasi uch xonali?", '4', 'ta',
      ['Uch xonali sonlar: 305, 100, 640, 999', '3 007 — to\'rt xonali, qolganlari bir va ikki xonali', 'Jami: 4 ta']),
    n(T.mantiq, 3, '🎡 Doiradagi ? belgisi o\'rniga qaysi son yetishmayapti? Qonuniyatni toping!', '6', '',
      ["Qarama-qarshi sonlarni ko'paytiramiz: 2 · 18 = 36, 3 · 12 = 36, 4 · 9 = 36", '«?» ning qarshisida 6: 36 : 6 = 6'],
      { rasm: pic('t5-q21', WHEEL5), izoh: "Qarama-qarshi turgan sonlarga e'tibor ber: qo'shib emas, boshqacha bog'langan!" }),
    s(T.mantiq, 3, '🔢 Qonuniyatni toping va oxirgi ikki katakchani to\'ldiring', '5; 8; 14; 26; ?; ?', '50; 98',
      ['Ayirmalar: 3, 6, 12 — har safar 2 marta ortadi', 'Keyingi ayirmalar 24 va 48', '26 + 24 = 50, 50 + 48 = 98']),
    n(T.mantiq, 3, '🔺 Rasmda nechta uchburchak bor?', '15', 'ta',
      ['Uchidan chiqqan 6 ta chiziq (ikki yon tomon bilan) bor', 'Istalgan ikkitasi asos bilan uchburchak hosil qiladi', '5 + 4 + 3 + 2 + 1 = 15'],
      { rasm: pic('t5-q23', FAN5), izoh: 'Kichik shakllardan boshla, keyin kattalarini tartib bilan sana!' }),
    s(T.mantiq, 3, "🪞 Devordagi soat ko'zguda 4:20 ni ko'rsatayotgandek ko'rinmoqda (soat yuzida raqamlar yo'q, tepada — 12). Haqiqatda soat necha?", '?; :; ?', '7; 40',
      ["Ko'zguda strelkalar chap-o'ng almashadi", 'Haqiqiy vaqt = 12:00 − 4:20', '11:60 − 4:20 = 7:40']),
    n(T.mantiq, 3, "♟ Sinfda 32 nafar o'quvchi bor. 21 nafari shaxmat, 17 nafari shashka o'ynaydi, 3 nafari esa hech birini o'ynamaydi. Nechta o'quvchi ikkala o'yinni ham o'ynaydi?", '9', 'ta',
      ["Kamida bitta o'yin o'ynaydiganlar: 32 − 3 = 29", '21 + 17 = 38', 'Ikkalasini o\'ynaydiganlar ikki marta sanalgan: 38 − 29 = 9'],
      { izoh: "Avval hech narsa o'ynamaydiganlarni ayir, keyin ikki guruhni qo'shib solishtir!" }),
  ],
  6: [
    e(T.amal, 2, '🧮 Ifodaning qiymatini toping', '8 × 9 − 4 × 7 + 36 : 4', '53', ['8 × 9 = 72, 4 × 7 = 28, 36 : 4 = 9', '72 − 28 = 44', '44 + 9 = 53'], ORDER),
    n(T.olchov, 2, '🟦 Kvadratning perimetri 52 sm. Uning tomoni necha santimetr?', '13', 'sm', ["Kvadratning 4 ta tomoni teng", '52 : 4 = 13 sm'], { izoh: 'Perimetr — barcha tomonlar yig\'indisi.' }),
    n(T.olchov, 2, '📏 6 m 7 sm = ? sm', '607', 'sm', ['1 m = 100 sm', '6 · 100 + 7 = 607 sm (670 emas!)']),
    n(T.kasr, 2, '🍰 72 ning $\\frac{3}{8}$ qismini toping.', '27', '', ['$\\frac{1}{8}$ qismi: 72 : 8 = 9', '3 ta qism: 9 · 3 = 27'], { izoh: 'Avval bitta qismini top, keyin kerakli sonda qismni ol!' }),
    s(T.olchov, 2, '⏳ 215 daqiqa necha soat necha daqiqa bo\'ladi? Kataklarni to\'ldiring.', '?; soat; ?; daqiqa', '3; 35', ['3 soat = 180 daqiqa', '215 − 180 = 35 daqiqa'], TIME),
    n(T.masala, 2, "✏️ 7 ta qutining har birida 8 tadan qalam bor. Yana 3 ta qutida 5 tadan qalam bor. Jami nechta qalam bor?", '71', 'ta',
      ['7 · 8 = 56', '3 · 5 = 15', '56 + 15 = 71']),
    n(T.mantiq, 3, "🤝 8 nafar do'st uchrashdi va har biri qolganlari bilan bir martadan qo'l siqib salomlashdi. Jami nechta qo'l siqish bo'ldi?", '28', 'ta',
      ["Har biri 7 kishi bilan ko'rishadi: 8 · 7 = 56", "Har bir qo'l siqish ikki marta sanaldi: 56 : 2 = 28"], { izoh: 'Har bir juftlik bir marta sanaladi — takrorlama!' }),
    n(T.mantiq, 3, "🎈 Qutida 6 ta qizil, 5 ta ko'k va 4 ta sariq shar bor. Qaramasdan kamida nechta shar olinsa, ular orasida albatta 3 ta bir xil rangli shar bo'ladi?", '7', 'ta',
      ["Eng omadsiz holat: har rangdan 2 tadan — 6 ta shar, hali 3 ta bir xil yo'q", 'Keyingi 7-shar albatta biror rangni 3 taga yetkazadi'], { izoh: 'Eng omadsiz holatni tasavvur qil!' }),
    n(T.mantiq, 3, '🐔🐰 Hovlida tovuqlar va quyonlar bor: jami 15 ta bosh va 42 ta oyoq. Quyonlar nechta?', '6', 'ta',
      ['Hammasi tovuq bo\'lsa: 15 · 2 = 30 ta oyoq', 'Ortiqcha oyoqlar: 42 − 30 = 12', 'Har bir quyonda 2 ta ortiqcha oyoq: 12 : 2 = 6 ta quyon'], { izoh: "Tovuq — 2 oyoq, quyon — 4 oyoq. Avval hammasini tovuq deb hisobla!" }),
    n(T.masala, 3, "👨‍👦 Ota 40 yoshda, o'g'li 10 yoshda. Necha yildan keyin ota o'g'lidan 3 marta katta bo'ladi?", '5', 'yil',
      ['Yoshlar farqi doim 30 yil', 'Ota 3 marta katta bo\'lsa, farq o\'g\'il yoshining 2 baravari: 30 : 2 = 15', "O'g'il 15 yoshda bo'ladi: 15 − 10 = 5 yildan keyin"], { izoh: "Yillar o'tsa ham yoshlar farqi o'zgarmaydi!" }),
    n(T.sonlar, 2, '🔢 Hisoblang: (17 + 386) · 1 000 = ?', '403000', '', ['Qavs ichi: 17 + 386 = 403', "1 000 ga ko'paytirsak — oxiriga uchta nol: 403 000"], BRACKET),
    n(T.sonlar, 3, "🔢 Sonni raqamlar bilan yozing: «sakkiz yuz uch million qirq ming oltmish yetti».", '803040067', '',
      ['Millionlar sinfi: 803', 'Minglar sinfi: 040', 'Birliklar sinfi: 067', '803 040 067'], CLASSES),
    n(T.tenglama, 2, 'Tenglamani yeching: $x - 486 = 318 + 179$', '983', '', ["O'ng tomon: 318 + 179 = 497", 'x = 497 + 486 = 983'], INV),
    n(T.sonlar, 3, "🔢 Sonni raqamlar bilan yozing: «ikki million yetmish ming uch yuz».", '2070300', '', ['Millionlar: 2', 'Minglar: 070', 'Birliklar: 300', '2 070 300'], CLASSES),
    n(T.sonlar, 2, "🧱 56 ta yuzlik va 7 ta o'nlik — jami necha birlik?", '5670', '', ['56 yuzlik = 5 600 birlik', "7 o'nlik = 70 birlik", '5 600 + 70 = 5 670']),
    n(T.sonlar, 2, "✖️ Ko'paytirishni bajaring: 36 · 4 000 = ?", '144000', '', ['36 · 4 = 144', 'Oxiriga uchta nol: 144 000']),
    n(T.sonlar, 3, "🔢 7 ta minglik, 3 ta yuzlik va 5 ta o'nlikdan iborat sonda nechta to'liq o'nlik bor?", '735', 'ta',
      ['Son: 7 350', "To'liq o'nliklar: oxirgi raqamni olib tashlaymiz — 735"], CLASSES),
    n(T.sonlar, 2, "🔢 48 ta yuzlikda nechta o'nlik bor?", '480', 'ta', ["1 yuzlik = 10 o'nlik", "48 · 10 = 480 o'nlik"]),
    n(T.sonlar, 3, '🔢 0, 4, 9 raqamlari bilan (takrorlamasdan) yozilgan eng katta va eng kichik uch xonali sonlar ayirmasini toping.', '531', '',
      ['Eng katta: 940', 'Eng kichik: 409 (son 0 bilan boshlanmaydi!)', '940 − 409 = 531'], { izoh: 'Uch xonali son 0 raqami bilan boshlana olmaydi!' }),
    n(T.sonlar, 3, "🔢 9 070 sonini 1 000 ga ko'paytiring. Hosil bo'lgan sonda nechta nol bor?", '5', 'ta',
      ['9 070 · 1 000 = 9 070 000', 'Raqamlari: 9, 0, 7, 0, 0, 0, 0', 'Nollar: 5 ta']),
    s(T.mantiq, 3, '🔢 Qonuniyatni toping va oxirgi katakchani to\'ldiring', '2; 5; 11; 20; 32; ?', '47', ['Ayirmalar: 3, 6, 9, 12 — har safar 3 ga ortadi', 'Keyingi ayirma 15: 32 + 15 = 47']),
    n(T.mantiq, 3, "🧠 Uchta qatordagi sonlar bir xil qoida bilan bog'langan. 1-qator: 9, 4, 5. 2-qator: 14, 6, 8. 3-qator: 17, ?, 9. ? o'rniga qaysi son?", '8', '',
      ["Birinchi son qolgan ikkitasining yig'indisi: 4 + 5 = 9, 6 + 8 = 14", '17 = ? + 9', '? = 17 − 9 = 8']),
    n(T.mantiq, 3, "▭ Rasmda nechta to'rtburchak bor? (Kvadratlar ham to'rtburchak hisoblanadi.)", '18', 'ta',
      ['1 katakli: 6 ta, 2 katakli: 7 ta (gorizontal 4, vertikal 3)', '3 katakli: 2 ta, 4 katakli (2×2): 2 ta', '6 katakli: 1 ta', '6 + 7 + 2 + 2 + 1 = 18'],
      { rasm: pic('t6-q23', GRID6), izoh: 'Kichik shakllardan boshla, keyin kattalarini tartib bilan sana!' }),
    n(T.mantiq, 3, '🧊 Piramida bir xil kubiklardan yasalgan: eng tepada 1 ta, uning ostida 2 × 2, keyin 3 × 3, eng pastda 4 × 4 kubik. Piramida nechta kubikdan iborat?', '30', 'ta',
      ['Qavatlar: 1, 4, 9, 16', '1 + 4 + 9 + 16 = 30']),
    n(T.mantiq, 3, "📏 Besh do'st bo'y o'lchashdi: Vali Madinadan past; Malika Madinadan baland; Malika Loladan past; Sardor Validan past. Balanddan sanaganda 3-o'rinda kim turadi? Raqamini yozing: Vali — 1, Madina — 2, Malika — 3, Lola — 4, Sardor — 5.", '2', '',
      ['Malika > Madina > Vali > Sardor', 'Lola Malikadan baland: Lola > Malika', 'Tartib: Lola, Malika, Madina, Vali, Sardor', "3-o'rinda — Madina (2)"],
      { izoh: "Shoshilma! Savolni ikki marta o'qib, keyin yech." }),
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

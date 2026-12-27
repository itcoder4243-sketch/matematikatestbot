// 1-sinf mavzulari bo'yicha testlar: har bir mavzuga alohida test (12 tadan savol).
// 1-sinf darajasida: sonlar asosan 20 gacha, qisqa va tushunarli matnlar. Hammasi ochiq javobli.
// Javoblar va yechimlar tekshirilgan; yuklagich (yukla-mavzular.js) admin nomidan tasdiqlaydi.
// So'zli javoblar (ism, hafta kuni) raqam bilan so'raladi — o'quvchi raqamli klaviatura bilan yozadi.
'use strict';
const { SHEET_HEADER } = require('../../server/services/questions');
const { pic, grid, fan } = require('./pic');

const GRADE = 1, MINUTES = 15;
const T = {
  sonlar: 'Sonlarni tanish va taqqoslash', qoshish: "Qo'shish va ayirish", ketma: 'Sonlar ketma-ketligi', mantiq: 'Sodda mantiqiy masalalar',
  shakl: 'Geometrik shakllar', qonuniyat: 'Matematik qonuniyatlar', masala: 'Matnli masalalar',
};
const TESTS = Object.fromEntries(Object.entries(T).map(([k, v]) => [k, `1-sinf: ${v}`]));

const n = (d, text, ans, unit, steps, extra = {}) => ({ tur: 'number', murakkablik: d, savol: text, javob: ans, qoshimcha: unit || '', yechim: steps, ...extra });
const e = (d, text, expr, ans, steps, extra = {}) => ({ tur: 'expression', murakkablik: d, savol: text, qoshimcha: expr, javob: ans, yechim: steps, ...extra });
const s = (d, text, items, ans, steps, extra = {}) => ({ tur: 'sequence', murakkablik: d, savol: text, qoshimcha: items, javob: ans, yechim: steps, ...extra });
const c = (d, text, left, right, sign, steps, extra = {}) => ({ tur: 'compare', murakkablik: d, savol: text, qoshimcha: `${left}|${right}`, javob: sign, yechim: steps, ...extra });

const NEXT = "🔢 Qonuniyatni toping va bo'sh katakchani to'ldiring";

const Q = {
  sonlar: [
    c(1, '⚖️ Taqqoslang', '7', '9', '<', ['7 soni 9 dan kichik']),
    c(1, '⚖️ Taqqoslang', '15', '12', '>', ['15 soni 12 dan katta']),
    n(1, "🔢 1 ta o'nlik va 4 ta birlikdan iborat son qaysi?", '14', '', ["1 o'nlik = 10", '10 + 4 = 14']),
    n(1, '➡️ 8 dan keyin qaysi son keladi?', '9', '', ['8, 9 — 8 dan keyin 9 keladi']),
    n(1, '⬅️ 13 dan oldin qaysi son keladi?', '12', '', ['12, 13 — 13 dan oldin 12 keladi']),
    n(2, '🔟 Eng kichik ikki xonali son qaysi?', '10', '', ['Ikki xonali sonlar 10 dan boshlanadi']),
    s(1, '📈 Sonlarni kichigidan kattasiga qarab joylang: 9, 3, 6', '?; ?; ?', '3; 6; 9', ['Eng kichigi — 3, keyin 6, eng kattasi — 9']),
    c(2, '⚖️ Hisoblab taqqoslang', '10 + 2', '13', '<', ['10 + 2 = 12', '12 < 13']),
    n(2, '🔢 5 va 9 sonlari orasida nechta son bor?', '3', 'ta', ['5 va 9 orasida: 6, 7, 8', '3 ta son'], { izoh: "5 va 9 ning o'zi kirmaydi!" }),
    n(2, "🔢 18 sonida nechta birlik bor? (o'nlikdan tashqari)", '8', 'ta', ["18 = 1 ta o'nlik va 8 ta birlik"]),
    n(1, "➕ Qaysi son 10 dan 3 ta ko'p?", '13', '', ['10 + 3 = 13']),
    n(1, '🔝 Bir xonali sonlar ichida eng kattasi qaysi?', '9', '', ['Bir xonali sonlar: 0, 1, 2, …, 9', 'Eng kattasi — 9']),
  ],
  qoshish: [
    e(1, '➕ Hisoblang', '4 + 5', '9', ['4 + 5 = 9']),
    e(1, '➖ Hisoblang', '9 − 3', '6', ['9 − 3 = 6']),
    e(1, '➕ Hisoblang', '7 + 6', '13', ['7 + 3 = 10, yana 3: 13'], { izoh: "Avval 10 gacha to'ldir!" }),
    e(2, '➖ Hisoblang', '15 − 8', '7', ['15 − 5 = 10, yana 3 ni ayiramiz: 7'], { izoh: 'Avval 10 gacha ayir!' }),
    e(2, '🧮 Hisoblang', '10 + 7 − 5', '12', ['10 + 7 = 17', '17 − 5 = 12']),
    n(2, '🔲 Katakka qaysi son yoziladi? □ + 4 = 11', '7', '', ['11 − 4 = 7']),
    n(2, '🔲 Katakka qaysi son yoziladi? 12 − □ = 5', '7', '', ['12 − 5 = 7']),
    e(1, '➕ Hisoblang', '8 + 8', '16', ['8 + 2 = 10, yana 6: 16']),
    e(2, '➖ Hisoblang', '20 − 9', '11', ['20 − 10 = 10, 1 ta ortiqcha ayirdik: 10 + 1 = 11']),
    e(1, '➕ Hisoblang', '6 + 3 + 4', '13', ['6 + 4 = 10', '10 + 3 = 13'], { izoh: "10 hosil qiladigan sonlarni avval qo'sh!" }),
    c(2, '⚖️ Hisoblab taqqoslang', '9 + 5', '7 + 7', '=', ['9 + 5 = 14', '7 + 7 = 14', 'Teng']),
    e(2, '➖ Hisoblang', '18 − 6 − 6', '6', ['18 − 6 = 12', '12 − 6 = 6']),
  ],
  ketma: [
    s(1, NEXT, '1; 2; 3; ?; 5', '4', ["Sonlar bittadan ortib boradi"]),
    s(1, NEXT, '2; 4; 6; ?; 10', '8', ['Har safar 2 qo\'shiladi']),
    s(1, NEXT, '10; 9; 8; ?; 6', '7', ['Sonlar bittadan kamayadi']),
    s(1, NEXT, '5; 10; 15; ?', '20', ['Har safar 5 qo\'shiladi']),
    s(2, NEXT, '1; 3; 5; 7; ?', '9', ['Har safar 2 qo\'shiladi']),
    s(2, NEXT, '20; 18; 16; ?', '14', ['Har safar 2 ayiriladi']),
    s(2, NEXT, '3; 6; 9; ?; ?', '12; 15', ['Har safar 3 qo\'shiladi', '9 + 3 = 12, 12 + 3 = 15']),
    s(1, NEXT, '11; 12; ?; 14; ?', '13; 15', ['Sonlar bittadan ortib boradi']),
    s(1, NEXT, '10; 20; 30; ?', '40', ["Har safar 10 qo'shiladi"]),
    s(3, NEXT, '1; 2; 4; 8; ?', '16', ['Har bir son oldingisidan 2 marta katta: 8 + 8 = 16']),
    s(2, NEXT, '19; 17; 15; ?', '13', ['Har safar 2 ayiriladi']),
    s(2, NEXT, '4; 8; 12; ?', '16', ["Har safar 4 qo'shiladi"]),
  ],
  mantiq: [
    n(2, '📏 Ali Validan baland, Vali Salimdan baland. Eng balandi kim? Raqamini yozing: Ali — 1, Vali — 2, Salim — 3.', '1', '', ['Ali > Vali > Salim', 'Eng balandi — Ali (1)']),
    n(1, '🍎 Stolda 3 ta olma va 2 ta nok bor. Mevalar jami nechta?', '5', 'ta', ['3 + 2 = 5']),
    n(1, "✋ Bir qo'lda 5 ta barmoq bor. Ikki qo'lda nechta barmoq bor?", '10', 'ta', ['5 + 5 = 10']),
    n(3, "🧍 Navbatda Lola oldindan sanaganda 3-o'rinda, orqadan sanaganda ham 3-o'rinda turibdi. Navbatda nechta bola bor?", '5', 'ta', ['Loladan oldin 2 bola, keyin 2 bola', '2 + 1 + 2 = 5'], { izoh: 'Rasm chizib ko\'r!' }),
    n(1, '📅 Hafta kunlari: Dushanba — 1, Seshanba — 2, Chorshanba — 3, … Bugun dushanba. Ertaga haftaning qaysi kuni? Raqamini yozing.', '2', '', ['Dushanbadan keyin seshanba keladi', 'Seshanba — 2']),
    n(1, "🐱 Mushukning 4 ta oyog'i bor. 2 ta mushukning nechta oyog'i bor?", '8', 'ta', ['4 + 4 = 8']),
    n(2, '👦 Akam 9 yoshda, men undan 2 yosh kichikman. Men necha yoshdaman?', '7', 'yosh', ['9 − 2 = 7']),
    n(2, "📦 Uchta qutining birida qalam bor. U 1-qutida ham, 2-qutida ham yo'q. Qalam nechanchi qutida?", '3', '', ["1- va 2-qutida yo'q — demak 3-qutida"]),
    n(3, "🧺 Savatda 6 ta olma bor edi. 6 ta bola bittadan olma oldi. Savatda nechta olma qoldi?", '0', 'ta', ['6 − 6 = 0', 'Savat bo\'sh qoldi']),
    n(2, '🪜 Zinapoyada 10 ta pog\'ona bor. Men 4-pog\'onada turibman. Eng tepaga chiqish uchun yana nechta pog\'ona bor?', '6', 'ta', ['10 − 4 = 6']),
    n(3, "🐔🐕 Hovlida 2 ta tovuq va 1 ta it bor. Ularning jami nechta oyog'i bor?", '8', 'ta', ["Tovuqlar: 2 + 2 = 4 ta oyoq", "It: 4 ta oyoq", '4 + 4 = 8'], { izoh: "Tovuqning 2 ta, itning 4 ta oyog'i bor!" }),
    n(2, "🍬 Malikada 4 ta konfet bor, Zarinada undan 3 ta ko'p. Zarinada nechta konfet bor?", '7', 'ta', ['4 + 3 = 7']),
  ],
  shakl: [
    n(1, '🔺 Uchburchakning nechta burchagi bor?', '3', 'ta', ['Uch-burchak — 3 ta burchak']),
    n(1, '🟦 Kvadratning nechta tomoni bor?', '4', 'ta', ['Kvadratning 4 ta teng tomoni bor']),
    n(2, '🔷 Uchburchak va kvadratning burchaklari jami nechta?', '7', 'ta', ['3 + 4 = 7']),
    n(2, '🟦 Kvadratning tomoni 3 sm. Uning hamma tomonlari uzunligi jami qancha?', '12', 'sm', ['3 + 3 + 3 + 3 = 12 sm']),
    n(2, '⚪ Doiraning nechta burchagi bor?', '0', 'ta', ["Doira yumaloq — burchagi yo'q"]),
    n(2, "🎲 Kubning nechta yog'i bor?", '6', 'ta', ['Tepasi, osti va 4 ta yon tomoni: 6 ta']),
    n(2, "▭ Rasmda nechta to'rtburchak bor? (Kvadratlar ham to'rtburchak hisoblanadi.)", '3', 'ta', ['2 ta kichik kvadrat', 'Ikkalasi birga — 1 ta katta to\'rtburchak', '2 + 1 = 3'],
      { rasm: pic('g1-q-tortburchak', grid(2, 1)), izoh: 'Katta shaklni ham sanashni unutma!' }),
    n(1, "📏 Kesma 10 sm edi. Undan 4 sm kesib olindi. Necha santimetr qoldi?", '6', 'sm', ['10 − 4 = 6 sm']),
    n(1, '🔺 Uchburchakning tomonlari 2 sm, 3 sm va 4 sm. Tomonlari uzunligi jami qancha?', '9', 'sm', ['2 + 3 + 4 = 9 sm']),
    n(2, '🔺 Rasmda nechta uchburchak bor?', '3', 'ta', ['Ikkita kichik uchburchak', 'Ikkalasi birga — katta uchburchak', '2 + 1 = 3'],
      { rasm: pic('g1-q-uchburchak', fan([180])), izoh: 'Katta uchburchakni ham sanashni unutma!' }),
    n(1, '🔺 2 ta uchburchakning burchaklari jami nechta?', '6', 'ta', ['3 + 3 = 6']),
    n(3, "📐 To'g'ri to'rtburchakning tomonlari 5 sm va 2 sm. Uning hamma tomonlari uzunligi jami qancha?", '14', 'sm', ['5 + 2 + 5 + 2 = 14 sm'], { izoh: "To'g'ri to'rtburchakning qarama-qarshi tomonlari teng!" }),
  ],
  qonuniyat: [
    s(1, NEXT, '1; 2; 1; 2; ?', '1', ['1 va 2 navbatma-navbat takrorlanadi']),
    s(1, NEXT, '3; 3; 4; 4; 5; ?', '5', ['Har bir son ikki martadan yoziladi']),
    s(1, NEXT, '1; 1; 2; 2; 3; ?', '3', ['Har bir son ikki martadan yoziladi']),
    s(1, NEXT, '7; 5; 7; 5; ?', '7', ['7 va 5 navbatma-navbat takrorlanadi']),
    s(2, NEXT, '2; 3; 2; 3; ?; ?', '2; 3', ['2 va 3 navbatma-navbat takrorlanadi']),
    s(2, NEXT, '1; 2; 3; 1; 2; ?', '3', ['1, 2, 3 guruhi takrorlanadi']),
    s(1, NEXT, '10; 11; 10; 11; ?', '10', ['10 va 11 navbatma-navbat takrorlanadi']),
    s(3, NEXT, '5; 6; 8; 11; ?', '15', ["Avval 1, keyin 2, keyin 3 qo'shildi — endi 4 qo'shiladi", '11 + 4 = 15'], { izoh: "Har safar qancha qo'shilayotganiga qara!" }),
    n(3, "🧠 Uchta qatordagi sonlar bir xil qoida bilan bog'langan. 1-qator: 2, 3, 5. 2-qator: 4, 1, 5. 3-qator: 6, ?, 9. ? o'rniga qaysi son?", '3', '',
      ["Uchinchi son — birinchi ikkitasining yig'indisi: 2 + 3 = 5, 4 + 1 = 5", '6 + ? = 9', '? = 3']),
    n(2, '🧠 2 + 3 = 5, 3 + 4 = 7. Shu qoidani davom ettiring: 4 + 5 = ?', '9', '', ['4 + 5 = 9']),
    s(2, NEXT, '0; 2; 4; 6; ?', '8', ["Har safar 2 qo'shiladi"]),
    s(2, NEXT, '1; 4; 7; 10; ?', '13', ["Har safar 3 qo'shiladi"]),
  ],
  masala: [
    n(1, "✏️ Lolada 5 ta qalam bor edi. Onasi yana 3 ta qalam berdi. Lolada nechta qalam bo'ldi?", '8', 'ta', ['5 + 3 = 8']),
    n(1, '🐦 Daraxtda 9 ta qush o\'tirgan edi. 4 tasi uchib ketdi. Nechta qush qoldi?', '5', 'ta', ['9 − 4 = 5']),
    n(1, '🍎 Azizda 7 ta, Boburda 6 ta olma bor. Ikkalasida jami nechta olma bor?', '13', 'ta', ['7 + 6 = 13']),
    n(2, "🎈 Qutida 12 ta shar bor. Ulardan 5 tasi qizil, qolganlari ko'k. Nechta ko'k shar bor?", '7', 'ta', ['12 − 5 = 7']),
    n(1, '🍬 Malikada 15 ta konfet bor edi. U 6 tasini yedi. Nechta konfet qoldi?', '9', 'ta', ['15 − 6 = 9']),
    n(2, "🚌 Avtobusda 10 ta yo'lovchi bor edi. Bekatda 4 tasi tushdi va 2 tasi chiqdi. Avtobusda nechta yo'lovchi bo'ldi?", '8', 'ta', ['10 − 4 = 6', '6 + 2 = 8']),
    n(1, "👧👦 Sinfda 8 ta qiz va 9 ta o'g'il bola bor. Sinfda jami nechta bola bor?", '17', 'ta', ['8 + 9 = 17']),
    n(2, '📓 Bitta daftarda 10 ta varaq bor. 2 ta daftarda nechta varaq bor?', '20', 'ta', ['10 + 10 = 20']),
    n(2, "👨‍👦 Ota 30 yoshda, o'g'li 6 yoshda. Ota o'g'lidan necha yosh katta?", '24', 'yosh', ['30 − 6 = 24']),
    n(2, "🍦 Bitta muzqaymoq 5 ming so'm turadi. 3 ta muzqaymoq necha ming so'm turadi?", '15', "ming so'm", ['5 + 5 + 5 = 15']),
    n(3, "🌷 Lola 4 ta gul terdi. Zarina Loladan 2 marta ko'p gul terdi. Zarina nechta gul terdi?", '8', 'ta', ['2 marta ko\'p — ikki marta qo\'shamiz: 4 + 4 = 8']),
    n(3, "📮 Akamda 14 ta marka bor, menda undan 5 ta kam. Ikkalamizda jami nechta marka bor?", '23', 'ta', ['Menda: 14 − 5 = 9', 'Jami: 14 + 9 = 23'], { izoh: "Shoshilma! Avval o'zingda nechta borligini top." }),
  ],
};

function rows() {
  const out = [SHEET_HEADER];
  for (const [k, list] of Object.entries(Q)) {
    for (const q of list) {
      const r = { sinf: GRADE, test: TESTS[k], mavzu: T[k], izoh: '', rasm: '', ...q, yechim: (q.yechim || []).join(' | ') };
      out.push(SHEET_HEADER.map((h) => r[h] ?? ''));
    }
  }
  return out;
}

module.exports = { GRADE, MINUTES, TESTS, rows, Q };

// 2-sinf mavzulari bo'yicha testlar: har bir mavzuga alohida test (12 tadan savol).
// Prezident maktabiga tayyorgarlik darajasida — oddiy hisobdan tortib mantiqiy savollargacha. Hammasi ochiq javobli.
// Javoblar va yechimlar tekshirilgan; yuklagich (yukla-mavzular.js) admin nomidan tasdiqlaydi.
// So'zli javoblar (ism, hafta kuni) raqam bilan so'raladi — o'quvchi raqamli klaviatura bilan yozadi.
'use strict';
const { SHEET_HEADER } = require('../../server/services/questions');
const { pic, grid, fan } = require('./pic');

const GRADE = 2, MINUTES = 20;
const T = {
  sonlar: 'Ikki xonali sonlar', kopaytirish: "Ko'paytirish va bo'lish asoslari", tartib: 'Amallar tartibi', ifoda: 'Sonli ifodalar',
  geometriya: 'Geometrik masalalar', mantiq: 'Mantiqiy topshiriqlar', masala: 'Matnli masalalar',
};
const TESTS = Object.fromEntries(Object.entries(T).map(([k, v]) => [k, `2-sinf: ${v}`]));

const n = (d, text, ans, unit, steps, extra = {}) => ({ tur: 'number', murakkablik: d, savol: text, javob: ans, qoshimcha: unit || '', yechim: steps, ...extra });
const e = (d, text, expr, ans, steps, extra = {}) => ({ tur: 'expression', murakkablik: d, savol: text, qoshimcha: expr, javob: ans, yechim: steps, ...extra });
const s = (d, text, items, ans, steps, extra = {}) => ({ tur: 'sequence', murakkablik: d, savol: text, qoshimcha: items, javob: ans, yechim: steps, ...extra });
const c = (d, text, left, right, sign, steps, extra = {}) => ({ tur: 'compare', murakkablik: d, savol: text, qoshimcha: `${left}|${right}`, javob: sign, yechim: steps, ...extra });

const ORDER = { izoh: 'Avval × va :, keyin + va − amallarini bajar!' };
const BRACKET = { izoh: 'Avval qavs ichidagi amalni bajar!' };
const CAREFUL = { izoh: "Shoshilma! Savolni ikki marta o'qib, keyin yech." };

const Q = {
  sonlar: [
    s(1, "🔢 47 sonida nechta o'nlik va nechta birlik bor? Kataklarni to'ldiring.", "?; o'nlik; ?; birlik", '4; 7', ["47 = 40 + 7", "4 ta o'nlik va 7 ta birlik"]),
    n(1, "🔢 6 ta o'nlik va 3 ta birlikdan iborat sonni yozing.", '63', '', ["6 ta o'nlik = 60", '60 + 3 = 63']),
    c(1, '⚖️ Taqqoslang', '58', '85', '<', ["O'nliklarni solishtiramiz: 5 < 8", '58 < 85']),
    c(2, "⚖️ Taqqoslang", "7 o'nlik 2 birlik", '69', '>', ["7 o'nlik 2 birlik = 72", '72 > 69']),
    n(1, '🔝 Eng katta ikki xonali sonni yozing.', '99', '', ['Ikki xonali sonlar 10 dan 99 gacha', 'Eng kattasi — 99']),
    n(2, "➕ Eng kichik ikki xonali son bilan eng katta bir xonali sonning yig'indisini toping.", '19', '', ['Eng kichik ikki xonali son — 10', 'Eng katta bir xonali son — 9', '10 + 9 = 19']),
    n(2, '🃏 3 va 8 raqamlari bilan (takrorlamasdan) yozilgan eng katta ikki xonali son qaysi?', '83', '', ["Kattasini o'nliklar xonasiga qo'yamiz: 8", '83']),
    s(2, "📈 Sonlarni o'sish tartibida joylang: 74, 47, 70, 44.", '?; ?; ?; ?', '44; 47; 70; 74', ["Avval o'nliklarni solishtiramiz: 4 va 7", '44 < 47 < 70 < 74']),
    n(1, '➡️ 56 dan keyin keladigan uchinchi son qaysi?', '59', '', ['56 dan keyin: 57, 58, 59', 'Uchinchisi — 59']),
    n(3, "🧩 Ikki xonali sonning raqamlari yig'indisi 9 ga teng, o'nliklari birliklaridan 3 ta ko'p. Bu qaysi son?", '63', '',
      ["Yig'indisi 9 bo'lgan juftlar: 9 va 0, 8 va 1, 7 va 2, 6 va 3, …", "Farqi 3 bo'lgani — 6 va 3", 'Son: 63'], { izoh: 'Juftlarni birma-bir tekshirib chiq!' }),
    n(2, '🔢 40 dan 50 gacha (40 va 50 ning o\'zi kirmaydi) nechta son bor?', '9', 'ta', ['41, 42, 43, 44, 45, 46, 47, 48, 49', '9 ta son'], CAREFUL),
    n(3, "🔢 Nechta ikki xonali sonning o'nliklar raqami 7 ga teng?", '10', 'ta', ['70, 71, 72, …, 79', '10 ta son']),
  ],
  kopaytirish: [
    e(1, '✖️ Hisoblang', '6 × 7', '42', ['6 × 7 = 42']),
    e(1, '➗ Hisoblang', '56 : 8', '7', ['8 × 7 = 56, demak 56 : 8 = 7']),
    n(1, '🧺 4 ta savatda 9 tadan olma bor. Jami nechta olma bor?', '36', 'ta', ['4 × 9 = 36']),
    n(1, '🍬 30 ta konfetni 5 ta bolaga teng bo\'lishdi. Har biriga nechtadan tegdi?', '6', 'ta', ['30 : 5 = 6']),
    n(2, "❓ Qaysi sonni 8 ga ko'paytirsak, 48 chiqadi?", '6', '', ['? × 8 = 48', '48 : 8 = 6'], { izoh: "Noma'lum ko'paytuvchini topish uchun bo'l!" }),
    n(1, '📅 Bir haftada 7 kun bor. 4 haftada necha kun bor?', '28', 'kun', ['7 × 4 = 28']),
    s(1, "🔢 Qonuniyatni toping va kataklarni to'ldiring", '3; 6; 9; 12; ?; ?', '15; 18', ['Har safar 3 qo\'shiladi', '12 + 3 = 15, 15 + 3 = 18']),
    n(2, '🪑 Har bir stolning 4 ta oyog\'i bor. 9 ta stolning jami nechta oyog\'i bor?', '36', 'ta', ['4 × 9 = 36']),
    n(1, "✏️ 24 ta qalamni qutilarga 6 tadan joylashdi. Nechta quti kerak bo'ldi?", '4', 'ta', ['24 : 6 = 4']),
    c(2, '⚖️ Hisoblab taqqoslang', '7 × 8', '6 × 9', '>', ['7 × 8 = 56', '6 × 9 = 54', '56 > 54']),
    n(3, "🤔 Bir son 3 ga ko'paytirilsa, 27 chiqadi. Shu sonni 2 ga ko'paytirsak, nima chiqadi?", '18', '', ['Son: 27 : 3 = 9', '9 × 2 = 18'], { izoh: 'Avval sonning o\'zini top!' }),
    n(3, "🧩 Ikki sonning ko'paytmasi 24 ga teng, ulardan biri 4. Bu ikki sonning yig'indisini toping.", '10', '', ['Ikkinchi son: 24 : 4 = 6', "Yig'indi: 4 + 6 = 10"]),
  ],
  tartib: [
    e(1, '🧮 Ifodaning qiymatini toping', '20 + 4 × 5', '40', ['Avval ko\'paytiramiz: 4 × 5 = 20', '20 + 20 = 40'], ORDER),
    e(2, '🧮 Ifodaning qiymatini toping', '(12 + 3) × 4', '60', ['Qavs ichi: 12 + 3 = 15', '15 × 4 = 60'], BRACKET),
    e(1, '🧮 Ifodaning qiymatini toping', '36 : 6 + 7', '13', ['36 : 6 = 6', '6 + 7 = 13'], ORDER),
    e(1, '🧮 Ifodaning qiymatini toping', '50 − 3 × 8', '26', ['3 × 8 = 24', '50 − 24 = 26'], ORDER),
    e(2, '🧮 Ifodaning qiymatini toping', '8 × 5 − 4 × 6', '16', ['8 × 5 = 40, 4 × 6 = 24', '40 − 24 = 16'], ORDER),
    e(2, '🧮 Ifodaning qiymatini toping', '(45 − 9) : 4', '9', ['Qavs ichi: 45 − 9 = 36', '36 : 4 = 9'], BRACKET),
    e(2, '🧮 Ifodaning qiymatini toping', '7 + 3 × (10 − 4)', '25', ['Qavs ichi: 10 − 4 = 6', '3 × 6 = 18', '7 + 18 = 25'], { izoh: 'Avval qavs, keyin ×, oxirida +.' }),
    e(2, '🧮 Ifodaning qiymatini toping', '64 : 8 × 3', '24', ['× va : teng huquqli — chapdan o\'ngga', '64 : 8 = 8', '8 × 3 = 24']),
    e(3, '🧮 Ifodaning qiymatini toping', '90 − (17 + 23) : 5', '82', ['Qavs ichi: 17 + 23 = 40', '40 : 5 = 8', '90 − 8 = 82'], { izoh: 'Avval qavs, keyin :, oxirida −.' }),
    n(2, '🧠 3 + 5 × 2 ifodasida 3 + 5 qavsga olinsa, natija nechaga teng bo\'ladi?', '16', '', ['(3 + 5) × 2', 'Qavs ichi: 8', '8 × 2 = 16']),
    c(2, '⚖️ Hisoblab taqqoslang', '4 + 6 × 2', '(4 + 6) × 2', '<', ['4 + 6 × 2 = 4 + 12 = 16', '(4 + 6) × 2 = 10 × 2 = 20', '16 < 20']),
    e(3, '🧮 Ifodaning qiymatini toping', '100 − 9 × 9 + 1', '20', ['9 × 9 = 81', '100 − 81 = 19', '19 + 1 = 20'], ORDER),
  ],
  ifoda: [
    n(1, "➕ 45 va 27 sonlarining yig'indisini toping.", '72', '', ['45 + 27 = 72']),
    n(1, '➖ 83 va 38 sonlarining ayirmasini toping.', '45', '', ['83 − 38 = 45']),
    n(1, "✖️ 6 va 9 sonlarining ko'paytmasini toping.", '54', '', ['6 × 9 = 54']),
    n(1, "➗ 72 ni 8 ga bo'lganda bo'linma nechaga teng?", '9', '', ['72 : 8 = 9']),
    n(2, "❓ Yig'indi 60 ga teng, qo'shiluvchilardan biri 24. Ikkinchi qo'shiluvchini toping.", '36', '', ['60 − 24 = 36'], { izoh: "Noma'lum qo'shiluvchini topish uchun yig'indidan ma'lum qo'shiluvchini ayir!" }),
    n(2, '❓ Kamayuvchi 75, ayirma 28. Ayriluvchini toping.', '47', '', ['75 − 28 = 47']),
    n(2, "🧮 35 sonini 7 marta kamaytiring va natijaga 15 ni qo'shing.", '20', '', ['«7 marta kamaytirish» — 7 ga bo\'lish: 35 : 7 = 5', '5 + 15 = 20'], CAREFUL),
    n(1, "❓ Qaysi sonni 6 ga ko'paytirsak, 54 chiqadi?", '9', '', ['54 : 6 = 9']),
    n(3, "🔲 Katakka qaysi son yoziladi? □ + 18 = 50 − 7", '25', '', ["O'ng tomon: 50 − 7 = 43", '□ = 43 − 18 = 25']),
    n(3, "🔲 Katakka qaysi son yoziladi? 40 − □ = 3 × 9", '13', '', ["O'ng tomon: 3 × 9 = 27", '□ = 40 − 27 = 13']),
    c(2, '⚖️ Hisoblab taqqoslang', '9 × 4 + 5', '6 × 7', '<', ['9 × 4 + 5 = 36 + 5 = 41', '6 × 7 = 42', '41 < 42']),
    n(3, "🤔 Bir son 4 ga ko'paytirilib, natijaga 8 qo'shilsa, 40 chiqadi. Bu qaysi son?", '8', '', ['Oxiridan: 40 − 8 = 32', '32 : 4 = 8'], { izoh: 'Oxiridan boshlab teskari amallarni bajar!' }),
  ],
  geometriya: [
    n(1, '🟦 Kvadratning tomoni 7 sm. Uning perimetrini toping.', '28', 'sm', ['Kvadratning 4 ta tomoni teng', '7 × 4 = 28 sm']),
    n(1, "📐 To'g'ri to'rtburchakning bo'yi 9 sm, eni 4 sm. Uning perimetrini toping.", '26', 'sm', ['9 + 4 + 9 + 4 = 26 sm']),
    n(1, '🔺 Uchburchakning tomonlari 5 sm, 7 sm va 8 sm. Uning perimetrini toping.', '20', 'sm', ['5 + 7 + 8 = 20 sm']),
    n(2, '🟦 Kvadratning perimetri 32 sm. Uning tomoni necha santimetr?', '8', 'sm', ['32 : 4 = 8 sm']),
    n(3, "📐 To'g'ri to'rtburchakning perimetri 30 sm, bo'yi 10 sm. Uning eni necha santimetr?", '5', 'sm', ['Ikki bo\'yi: 10 + 10 = 20 sm', 'Ikki eni: 30 − 20 = 10 sm', 'Eni: 10 : 2 = 5 sm']),
    n(1, '🎲 Kubning nechta yog\'i bor?', '6', 'ta', ['Kubning 6 ta yog\'i bor: tepasi, osti va 4 ta yon tomoni']),
    n(2, "🔷 Uchburchak, kvadrat va beshburchakning burchaklari jami nechta?", '12', 'ta', ['Uchburchak — 3, kvadrat — 4, beshburchak — 5', '3 + 4 + 5 = 12']),
    n(2, "▭ Rasmda nechta to'rtburchak bor? (Kvadratlar ham to'rtburchak hisoblanadi.)", '6', 'ta', ['1 katakli: 3 ta', '2 katakli: 2 ta', '3 katakli: 1 ta', '3 + 2 + 1 = 6'],
      { rasm: pic('g2-q-tortburchak', grid(3, 1)), izoh: 'Kichik shakllardan boshla, keyin kattalarini sana!' }),
    n(2, '🔺 Rasmda nechta uchburchak bor?', '3', 'ta', ['Ikkita kichik uchburchak', 'Va ularning ikkalasidan tashkil topgan katta uchburchak', '2 + 1 = 3'],
      { rasm: pic('g2-q-uchburchak', fan([180])), izoh: 'Katta uchburchakni ham sanashni unutma!' }),
    n(2, '📏 3 dm 4 sm = ? sm', '34', 'sm', ['1 dm = 10 sm', '30 + 4 = 34 sm']),
    n(2, "✂️ Uzunligi 18 sm bo'lgan kesma 3 ta teng bo'lakka bo'lindi. Har bir bo'lak necha santimetr?", '6', 'sm', ['18 : 3 = 6 sm']),
    n(3, "🟦 Tomoni 3 sm bo'lgan ikkita bir xil kvadrat yonma-yon qo'yildi. Hosil bo'lgan shaklning perimetri qancha?", '18', 'sm',
      ["Hosil bo'lgan shakl — bo'yi 6 sm, eni 3 sm bo'lgan to'g'ri to'rtburchak", '6 + 3 + 6 + 3 = 18 sm'], { izoh: 'Rasm chizib ko\'r!' }),
  ],
  mantiq: [
    n(2, "🧍 Ali navbatda oldindan sanaganda 4-o'rinda, orqadan sanaganda 6-o'rinda turibdi. Navbatda nechta kishi bor?", '9', 'ta', ['Oldida 3 kishi, orqasida 5 kishi', '3 + 5 + 1 = 9'], { izoh: "Alini ikki marta sanab qo'yma!" }),
    n(2, '📅 Hafta kunlari raqamlangan: Dushanba — 1, Seshanba — 2, Chorshanba — 3, Payshanba — 4, Juma — 5, Shanba — 6, Yakshanba — 7. Bugun seshanba. 3 kundan keyin qaysi kun bo\'ladi? Raqamini yozing.', '5', '',
      ['Seshanbadan keyin: chorshanba, payshanba, juma', 'Juma — 5']),
    n(2, "📏 Sardor Alidan baland, Ali Validan baland. Eng pasti kim? Raqamini yozing: Sardor — 1, Ali — 2, Vali — 3.", '3', '', ['Sardor > Ali > Vali', 'Eng pasti — Vali (3)']),
    n(3, '🐱 3 ta mushuk 3 ta sichqonni 3 daqiqada tutadi. 1 ta mushuk 1 ta sichqonni necha daqiqada tutadi?', '3', 'daqiqa',
      ['Har bir mushuk bir vaqtda o\'z sichqonini tutadi', 'Bitta mushuk bitta sichqonni ham 3 daqiqada tutadi'], CAREFUL),
    n(2, "🤝 4 nafar do'st uchrashdi va har biri qolganlari bilan bir martadan qo'l siqishdi. Jami nechta qo'l siqish bo'ldi?", '6', 'ta',
      ['Juftliklarni sanaymiz: 1-2, 1-3, 1-4, 2-3, 2-4, 3-4', '6 ta'], { izoh: 'Har bir juftlik bir marta sanaladi!' }),
    n(3, "🎈 Qutida 4 ta qizil va 4 ta ko'k shar bor. Qaramasdan kamida nechta shar olinsa, ular orasida albatta 2 ta bir xil rangli bo'ladi?", '3', 'ta',
      ["Omadsiz holat: 1 ta qizil va 1 ta ko'k", 'Uchinchi shar albatta ulardan biriga mos keladi'], { izoh: 'Eng omadsiz holatni o\'ylab ko\'r!' }),
    s(2, "🔢 Qonuniyatni toping va oxirgi katakchani to'ldiring", '2; 4; 8; 16; ?', '32', ['Har bir son oldingisidan 2 marta katta', '16 × 2 = 32']),
    n(1, '🐦 Daraxtda 6 ta qush o\'tirgan edi. 2 tasi uchib ketdi, keyin 3 tasi qo\'ndi. Daraxtda nechta qush bor?', '7', 'ta', ['6 − 2 = 4', '4 + 3 = 7']),
    n(3, "✂️ Arqonni 4 ta bo'lakka bo'lish uchun necha marta kesish kerak?", '3', 'marta', ['Har bir kesish bo\'laklar sonini bittaga oshiradi', '1 bo\'lakdan 4 bo\'lak: 3 marta kesiladi'], { izoh: 'Rasm chizib ko\'r!' }),
    n(2, '🐔🐰 Hovlida 2 ta tovuq va 3 ta quyon bor. Ularning jami nechta oyog\'i bor?', '16', 'ta', ['Tovuqlar: 2 × 2 = 4', 'Quyonlar: 3 × 4 = 12', '4 + 12 = 16']),
    n(3, "🤔 Bir son o'yladim, unga 5 ni qo'shdim va natijani 2 ga ko'paytirdim. 20 chiqdi. Qaysi sonni o'yladim?", '5', '', ['Oxiridan: 20 : 2 = 10', '10 − 5 = 5'], { izoh: 'Oxiridan boshlab teskari amallarni bajar!' }),
    n(3, '👦 Akam mendan 3 yosh katta. 5 yildan keyin u mendan necha yosh katta bo\'ladi?', '3', 'yosh', ['Yillar o\'tsa, ikkalamiz ham bir xil yoshga kattalashamiz', 'Farq o\'zgarmaydi: 3 yosh'], CAREFUL),
  ],
  masala: [
    n(2, '🍑 Savatdagi 48 ta mevaning 19 tasi olma, 15 tasi nok, qolgani shaftoli. Nechta shaftoli bor?', '14', 'ta', ['19 + 15 = 34', '48 − 34 = 14']),
    n(2, "📚 Lolada 25 ta kitob bor, Malikada undan 9 ta ko'p. Ikkalasida jami nechta kitob bor?", '59', 'ta', ['Malika: 25 + 9 = 34', 'Jami: 25 + 34 = 59'], CAREFUL),
    n(2, '🚌 Avtobusda 40 ta yo\'lovchi bor edi. Bekatda 12 tasi tushdi va 8 tasi chiqdi. Avtobusda nechta yo\'lovchi bo\'ldi?', '36', 'ta', ['40 − 12 = 28', '28 + 8 = 36']),
    n(1, "📓 Bitta daftar 4 ming so'm turadi. 8 ta daftar necha ming so'm turadi?", '32', "ming so'm", ['4 × 8 = 32 ming so\'m']),
    n(1, "🎈 63 ta shar 7 ta qutiga teng joylashtirildi. Har bir qutida nechta shar bor?", '9', 'ta', ['63 : 7 = 9']),
    n(2, "📮 Aziz 15 ta marka yig'di, Bobur Azizdan 6 ta kam yig'di. Ikkalasi jami nechta marka yig'di?", '24', 'ta', ['Bobur: 15 − 6 = 9', 'Jami: 15 + 9 = 24']),
    n(3, "👧👦 Sinfda 28 nafar o'quvchi bor, ulardan 16 nafari qiz. O'g'il bolalar qizlardan nechta kam?", '4', 'ta', ["O'g'il bolalar: 28 − 16 = 12", '16 − 12 = 4'], CAREFUL),
    n(2, "🥚 Bir qutida 6 ta tuxum bor. 7 ta quti va yana 5 ta tuxum bor. Jami nechta tuxum bor?", '47', 'ta', ['6 × 7 = 42', '42 + 5 = 47']),
    n(1, "👨‍👦 Ota 35 yoshda, o'g'li undan 27 yosh kichik. O'g'li necha yoshda?", '8', 'yosh', ['35 − 27 = 8']),
    n(2, '🔔 Bir dars 45 daqiqa, tanaffus 10 daqiqa. 2 ta dars va ular orasidagi 1 ta tanaffus jami necha daqiqa?', '100', 'daqiqa', ['45 + 45 = 90', '90 + 10 = 100']),
    n(3, "🪑 Zalda 6 qator, har qatorda 8 tadan stul bor. 9 ta stul bo'sh qoldi. Nechta o'quvchi o'tiribdi?", '39', 'ta', ['Stullar: 8 × 6 = 48', "O'tirganlar: 48 − 9 = 39"]),
    n(3, "🍬 Malika 20 ta konfetni o'zi va 3 ta dugonasi o'rtasida teng bo'ldi. Har biriga nechtadan tegdi?", '5', 'ta', ["Malika ham bo'lishda qatnashadi: 1 + 3 = 4 kishi", '20 : 4 = 5'], CAREFUL),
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

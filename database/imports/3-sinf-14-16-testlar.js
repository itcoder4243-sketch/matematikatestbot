// 3-sinf, 14-test (23-dars), 15-test (24-dars), 16-test (25-dars) — takrorlash testlari.
// «Ustoz Shogird maktabi» kitobchalaridagi savol turlari asosida tuzilgan: savollar aynan o'sha emas,
// mavzusi va turi bir xil, taxminan 15% qiyinroq (qo'shimcha qadam, teskari savol, «tuzoq» raqamlar).
// 14-testdagi hududlar aholisi jadvali kitobdagi ma'lumotlardan olingan, savollari esa boshqa.
// Hammasi ochiq javobli. Javoblar va yechimlar qo'lda tekshirilgan; yuklagich (yukla-3-sinf.js) admin nomidan tasdiqlaydi.
// So'zli javoblar (hafta kuni, ism, variant) raqam bilan so'raladi — o'quvchi raqamli klaviatura bilan yozadi.
'use strict';
const { SHEET_HEADER } = require('../../server/services/questions');
const { svg, pic, grid, fan, net, kids, KID_COLORS } = require('./pic');

const TESTS = { 14: '14-test: 23-dars takrorlash', 15: '15-test: 24-dars takrorlash', 16: '16-test: 25-dars takrorlash' };
const T = {
  sonlar: "Ko'p xonali sonlar", amal: "Ko'paytirish va bo'lish", kasr: 'Kasr tushunchasi', tenglama: 'Tenglamalar',
  olchov: "O'lchov birliklari", masala: 'Murakkab matnli masalalar', mantiq: 'Mantiqiy fikrlash',
};

// ---------------------------------------------------------------- chizmalar
// Hududlar aholisi (kitobdagi jadval)
const REGIONS = [['Navoiy', 1028352], ['Buxoro', 1968268], ['Jizzax', 1434964], ['Surxondaryo', 2726086], ['Sirdaryo', 873798], ['Qashqadaryo', 3388896],
  ['Xorazm', 1914434], ['Andijon', 3237266], ["Qoraqalpog'iston R.", 1939463], ['Toshkent viloyati', 3008007], ['Samarqand', 4008843], ['Toshkent shahri', 2840830],
  ["Farg'ona", 3878034], ['Namangan', 2914194]];
const fmt = (v) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const POP = svg(620, 340, '<text x="310" y="26" text-anchor="middle" font-size="17" font-weight="bold" fill="#1f3a5f">Hududlar aholisi (kishi)</text>'
  + REGIONS.map(([name, v], i) => {
    const col = i % 2, row = Math.floor(i / 2), x = 20 + col * 300, y = 42 + row * 41;
    return `<rect x="${x}" y="${y}" width="280" height="36" rx="6" fill="${row % 2 ? '#f1f5f9' : '#e0f2fe'}"/>`
      + `<text x="${x + 12}" y="${y + 24}" font-size="15" fill="#1f3a5f">${name}</text>`
      + `<text x="${x + 268}" y="${y + 24}" text-anchor="end" font-size="15" font-weight="bold" fill="#1f3a5f">${fmt(v)}</text>`;
  }).join(''));

// n — sonli javob, e — ifoda, s — kataklar, c — taqqoslash
const n = (topic, d, text, ans, unit, steps, extra = {}) => ({ tur: 'number', mavzu: topic, murakkablik: d, savol: text, javob: ans, qoshimcha: unit || '', yechim: steps, ...extra });
const e = (topic, d, text, expr, ans, steps, extra = {}) => ({ tur: 'expression', mavzu: topic, murakkablik: d, savol: text, qoshimcha: expr, javob: ans, yechim: steps, ...extra });
const s = (topic, d, text, items, ans, steps, extra = {}) => ({ tur: 'sequence', mavzu: topic, murakkablik: d, savol: text, qoshimcha: items, javob: ans, yechim: steps, ...extra });
const c = (topic, d, text, left, right, sign, steps, extra = {}) => ({ tur: 'compare', mavzu: topic, murakkablik: d, savol: text, qoshimcha: `${left}|${right}`, javob: sign, yechim: steps, ...extra });

const BRACKET = { izoh: 'Avval qavs ichidagi amalni bajar!' };
const ORDER = { izoh: 'Avval × va :, keyin + va − amallarini bajar!' };
const FULL = { izoh: 'Avval qavs, keyin × va :, oxirida + va −.' };
const TIME = { izoh: '1 soat = 60 daqiqa. Soatlarni alohida, daqiqalarni alohida hisobla!' };
const INV = { izoh: "Noma'lumni topish uchun teskari amalni bajar!" };
const CLASSES = { izoh: "Sonni o'ngdan uchtadan sinflarga ajrat!" };
const CAREFUL = { izoh: "Shoshilma! Savolni ikki marta o'qib, keyin yech." };
const COUNT = { izoh: 'Kichik shakllardan boshla, keyin kattalarini tartib bilan sana!' };
const TABLE = { rasm: pic('t14-q11', POP), izoh: 'Jadvaldagi sonlarni diqqat bilan o\'qi va xonalarini tagma-tag yoz!' };
const MONEY = { izoh: "Har bir turdagi pulni alohida hisobla, keyin qo'sh!" };
const WEEK = 'Hafta kunlari raqamlangan: Dushanba — 1, Seshanba — 2, Chorshanba — 3, Payshanba — 4, Juma — 5, Shanba — 6, Yakshanba — 7.';

const Q = {
  14: [
    e(T.amal, 2, '🧮 Ifodaning qiymatini toping', '(75 + 9) × 7 − 128', '460', ['Qavs ichi: 75 + 9 = 84', '84 × 7 = 588', '588 − 128 = 460'], BRACKET),
    n(T.olchov, 3, "🟦 Ikkita bir xil kvadrat yonma-yon qo'yilib, to'g'ri to'rtburchak hosil qilindi. Kvadratning tomoni 9 sm. Hosil bo'lgan to'g'ri to'rtburchakning perimetrini toping.", '54', 'sm',
      ["To'g'ri to'rtburchak: uzunligi 9 + 9 = 18 sm, eni 9 sm", 'P = 2 · (18 + 9) = 54 sm'], { izoh: 'Rasm chizib ko\'r!' }),
    n(T.olchov, 2, '🛣 8 km 65 m − 2 km 870 m = ? m', '5195', 'm', ['8 km 65 m = 8 065 m (8 650 emas!)', '2 km 870 m = 2 870 m', '8 065 − 2 870 = 5 195 m']),
    n(T.kasr, 2, "🍰 45 ning $\\frac{3}{5}$ qismi bilan 28 ning $\\frac{1}{4}$ qismi yig'indisini toping.", '34', '', ['45 : 5 · 3 = 27', '28 : 4 = 7', '27 + 7 = 34']),
    s(T.olchov, 2, '⏳ 235 daqiqa necha soat necha daqiqa bo\'ladi? Kataklarni to\'ldiring.', '?; soat; ?; daqiqa', '3; 55', ['3 soat = 180 daqiqa', '235 − 180 = 55 daqiqa'], TIME),
    n(T.masala, 2, "✏️ 6 ta qutida 9 tadan, 4 ta qutida 7 tadan qalam bor. Yana 15 ta alohida qalam bor. Jami nechta qalam bor?", '97', 'ta', ['6 · 9 = 54', '4 · 7 = 28', '54 + 28 + 15 = 97']),
    n(T.mantiq, 3, "➕ 2 + 4 + 6 + … + 50 yig'indisini toping.", '650', '', ["Qo'shiluvchilar soni: 50 : 2 = 25 ta", "Har bir juftlik: 2 + 50 = 52 — 12 ta juftlik va o'rtadagi 26", '12 · 52 + 26 = 650'], { izoh: 'Birinchi va oxirgi sonni juftlab qo\'shib ko\'r!' }),
    n(T.mantiq, 3, '🍎 Ikki savatda jami 84 ta olma bor. Birinchi savatdan ikkinchisiga 9 ta olma olingach, birinchisida ikkinchisidagidan 2 marta ko\'p olma qoldi. Dastlab birinchi savatda nechta olma bo\'lgan?', '65', 'ta',
      ["Keyin: ikkinchisida 1 qism, birinchisida 2 qism — jami 3 qism = 84", 'Bir qism: 84 : 3 = 28, birinchisida 56 ta qoldi', 'Dastlab: 56 + 9 = 65 ta'], { izoh: 'Oxiridan boshlab o\'yla!' }),
    n(T.masala, 3, "👨‍👦 Ota 33 yoshda, o'g'li 7 yoshda. Necha yildan keyin ota o'g'lidan 3 marta katta bo'ladi?", '6', 'yil',
      ['Yoshlar farqi doim 26 yil', "Ota 3 marta katta bo'lsa, farq o'g'il yoshining 2 baravari: 26 : 2 = 13", "O'g'il 13 yoshda bo'ladi: 13 − 7 = 6 yildan keyin"], { izoh: "Yillar o'tsa ham yoshlar farqi o'zgarmaydi!" }),
    n(T.mantiq, 3, '📖 Kitob betlari 1 dan 175 gacha raqamlab chiqildi. Hammasi bo\'lib nechta raqam yozilgan?', '417', 'ta',
      ['1–9-betlar: 9 ta raqam', '10–99-betlar: 90 · 2 = 180 ta', '100–175-betlar: 76 · 3 = 228 ta', 'Jami: 9 + 180 + 228 = 417'], { izoh: 'Bir, ikki va uch xonali betlarni alohida sana!' }),
    n(T.sonlar, 2, '📊 Jadvalga qarang. Nechta hududda aholi soni 3 000 000 dan ko\'p?', '5', 'ta',
      ["3 mln dan ko'p: Samarqand, Farg'ona, Qashqadaryo, Andijon, Toshkent viloyati", '5 ta hudud'], TABLE),
    n(T.sonlar, 3, "📊 Jadvalga qarang. Aholisi 1 500 000 dan kam bo'lgan hududlarda jami qancha aholi yashaydi?", '3337114', 'kishi',
      ['1,5 mln dan kam: Navoiy, Jizzax, Sirdaryo', '1 028 352 + 1 434 964 + 873 798 = 3 337 114'], TABLE),
    n(T.sonlar, 2, '📊 Jadvalga qarang. Qashqadaryo va Surxondaryo viloyatlarida jami qancha aholi yashaydi?', '6114982', 'kishi',
      ['3 388 896 + 2 726 086 = 6 114 982'], TABLE),
    n(T.sonlar, 2, "📊 Jadvalga qarang. Samarqand viloyati aholisi Toshkent shahri aholisidan qanchaga ko'p?", '1168013', 'kishi',
      ['4 008 843 − 2 840 830 = 1 168 013'], TABLE),
    n(T.sonlar, 3, "📊 Jadvalga qarang. Qoraqalpog'iston Respublikasi aholisi Xorazm viloyatinikidan qanchaga ko'p?", '25029', 'kishi',
      ['1 939 463 − 1 914 434 = 25 029'], TABLE),
    c(T.olchov, 3, '⚖️ Taqqoslang (avval bir xil birlikka o\'tkazing!)', '5 km 30 m', '5 300 m', '<', ['5 km 30 m = 5 030 m', '5 030 m < 5 300 m']),
    n(T.masala, 3, "🧳 Bir yilda 312 780 nafar sayyoh keldi. Chimyonga 104 365 nafar, Samarqand, Buxoro va Xivaga Chimyondan 15 890 nafar ko'p keldi, qolganlari Farg'ona vodiysiga borgan. Farg'ona vodiysiga qancha sayyoh kelgan?", '88160', 'kishi',
      ['Samarqand, Buxoro, Xiva: 104 365 + 15 890 = 120 255', 'Ikkalasi: 104 365 + 120 255 = 224 620', "Farg'ona vodiysi: 312 780 − 224 620 = 88 160"], CAREFUL),
    n(T.amal, 3, '🧮 Hisoblang: 12 506 418 + (85 340 200 − 61 275 093) + 10 · (5 438 726 − 3 726)', '90921525', '',
      ['Birinchi qavs: 85 340 200 − 61 275 093 = 24 065 107', 'Ikkinchi qavs: 5 438 726 − 3 726 = 5 435 000, 10 · 5 435 000 = 54 350 000', '12 506 418 + 24 065 107 = 36 571 525', '36 571 525 + 54 350 000 = 90 921 525'], FULL),
    n(T.olchov, 3, "🏊 Hovuz sakkizburchak shaklda: 2 ta tomoni 30 m dan, 2 ta tomoni 22 m dan, qolgan 4 ta tomoni 13 m dan. Uning perimetri bo'ylab quvur o'tkazildi. Quvur uzunligi qancha?", '156', 'm',
      ['2 · 30 = 60 m', '2 · 22 = 44 m', '4 · 13 = 52 m', '60 + 44 + 52 = 156 m'], { izoh: 'Perimetr — barcha tomonlar yig\'indisi. Tomonlar sonini tekshir: 2 + 2 + 4 = 8.' }),
    n(T.masala, 3, "🏕 Dam olish maskaniga Toshkent shahridan 84 nafar dam oluvchi keldi. Bu Toshkent viloyatidan kelganlardan 3 marta ko'p, boshqa viloyatlardan kelganlardan esa 36 nafar kam. Dam oluvchilar jami qancha?", '232', 'kishi',
      ['Toshkent viloyati: 84 : 3 = 28', 'Boshqa viloyatlar: 84 + 36 = 120', 'Jami: 84 + 28 + 120 = 232'], CAREFUL),
    n(T.mantiq, 3, "🧠 Uchta qatordagi sonlar bir xil qoida bilan bog'langan. 1-qator: 5, 4, 20. 2-qator: 6, 3, 18. 3-qator: 9, ?, 54. ? o'rniga qaysi son?", '6', '',
      ["Uchinchi son — birinchi ikkitasining ko'paytmasi: 5 · 4 = 20, 6 · 3 = 18", '9 · ? = 54', '? = 6']),
    s(T.mantiq, 3, '⭕ Doiralardagi sonlar qonuniyat bilan yozilgan. Oxirgi doirada qaysi son bo\'lishi kerak?', '3; 5; 9; 17; 33; ?', '65',
      ['Har bir son oldingisining 2 baravaridan 1 ta kam: 3 · 2 − 1 = 5, 5 · 2 − 1 = 9', '33 · 2 − 1 = 65']),
    n(T.mantiq, 3, "▭ Rasmda nechta to'rtburchak bor? (Kvadratlar ham to'rtburchak hisoblanadi.)", '21', 'ta',
      ['1 katakli: 6 ta, 2 katakli: 5 ta, 3 katakli: 4 ta', '4 katakli: 3 ta, 5 katakli: 2 ta, 6 katakli: 1 ta', '6 + 5 + 4 + 3 + 2 + 1 = 21'], { rasm: pic('t14-q23', grid(6, 1, 80, 70)), ...COUNT }),
    s(T.mantiq, 3, "🪞 Devordagi soat ko'zguda 10:15 ni ko'rsatayotgandek ko'rinmoqda (soat yuzida raqamlar yo'q, tepada — 12). Haqiqatda soat necha?", '?; :; ?', '1; 45',
      ["Ko'zguda strelkalar chap-o'ng almashadi", 'Haqiqiy vaqt = 12:00 − 10:15', '11:60 − 10:15 = 1:45']),
    n(T.mantiq, 3, "♟ Sinfda 22 nafar o'quvchi bor. 10 nafari shaxmat, 12 nafari shashka o'ynaydi, 3 nafari esa ikkalasini ham o'ynaydi. Nechta o'quvchi hech qaysi o'yinni o'ynamaydi?", '3', 'ta',
      ["Kamida bittasini o'ynaydiganlar: 10 + 12 − 3 = 19", "Hech birini o'ynamaydi: 22 − 19 = 3"], { izoh: "Ikkalasini o'ynaydiganlar ikki marta sanalganini unutma!" }),
  ],
  15: [
    e(T.amal, 2, '🧮 Ifodaning qiymatini toping', '8 × 9 − 6 × 3 + 42 : 7', '60', ['8 × 9 = 72, 6 × 3 = 18, 42 : 7 = 6', '72 − 18 = 54', '54 + 6 = 60'], ORDER),
    n(T.olchov, 3, "📐 To'g'ri to'rtburchakning yuzi 63 sm², eni 7 sm. Uning uzunligi enidan necha santimetr ortiq?", '2', 'sm', ['Uzunligi: 63 : 7 = 9 sm', '9 − 7 = 2 sm'], { izoh: "Avval yuzdan uzunligini top!" }),
    n(T.olchov, 2, '📏 5 dm 8 sm + 2 dm 7 sm = ? sm', '85', 'sm', ['5 dm 8 sm = 58 sm, 2 dm 7 sm = 27 sm', '58 + 27 = 85 sm'], { izoh: '1 dm = 10 sm' }),
    n(T.kasr, 2, '🍕 Hisoblang: $\\frac{5}{9} - \\frac{2}{9} + \\frac{4}{9} = ?$  (javobni kasr ko\'rinishida yozing, masalan 1/9)', '7/9', '', ['Maxrajlari teng — faqat suratlar bilan ishlaymiz', '5 − 2 + 4 = 7', 'Javob: 7/9']),
    s(T.olchov, 2, '🔔 Dars soat 15:35 da boshlanib, 125 daqiqa davom etdi. U soat nechada tugadi?', '?; :; ?', '17; 40',
      ['125 daqiqa = 2 soat 5 daqiqa', '15:35 + 2 soat = 17:35', '17:35 + 5 daqiqa = 17:40'], TIME),
    n(T.masala, 2, "👥 182 nafar o'quvchini teng 7 ta guruhga bo'lishdi. Har bir guruhdan 2 nafar sardor tanlandi. Har bir guruhda nechta o'quvchi sardor emas?", '24', 'ta', ['Har bir guruhda: 182 : 7 = 26', 'Sardor emas: 26 − 2 = 24']),
    n(T.mantiq, 3, "🛗 Lift 1-qavatdan 5-qavatga 20 soniyada ko'tariladi. Shu tezlikda 3-qavatdan 10-qavatga necha soniyada ko'tariladi?", '35', 'soniya',
      ['1-qavatdan 5-qavatgacha 4 ta oraliq: bir oraliq 20 : 4 = 5 soniya', '3-qavatdan 10-qavatgacha 7 ta oraliq: 7 · 5 = 35 soniya'], { izoh: "Rasm chiz: qavatlar va oraliqlar soni farq qiladi!" }),
    n(T.mantiq, 2, "🧍 Malika navbatda oldindan sanaganda 8-o'rinda, orqadan sanaganda 19-o'rinda turibdi. Navbatda nechta kishi bor?", '26', 'ta', ['Oldida 7 kishi, orqasida 18 kishi', '7 + 18 + 1 = 26'], { izoh: "Malikani ikki marta sanab qo'yma!" }),
    n(T.mantiq, 3, `📅 ${WEEK} Bugun juma. 250 kundan keyin haftaning qaysi kuni bo'ladi? Raqamini yozing.`, '3', '',
      ["250 = 35 · 7 + 5 — 35 ta to'liq hafta va yana 5 kun", 'Jumadan 5 kun keyin: shanba, yakshanba, dushanba, seshanba, chorshanba', 'Chorshanba — 3'], { izoh: '7 kunlik to\'liq haftalarni tashlab yubor!' }),
    n(T.mantiq, 3, "🤔 Lola bir son o'yladi. Uni 3 ga ko'paytirdi, natijaga 18 ni qo'shdi, hosil bo'lgan sonni 2 ga bo'ldi va 15 ni ayirdi. 18 chiqdi. Lola qaysi sonni o'ylagan?", '16', '',
      ['Oxiridan teskari amallar: 18 + 15 = 33', '33 · 2 = 66', '66 − 18 = 48', '48 : 3 = 16'], { izoh: 'Oxiridan boshla va har bir amalni teskarisiga almashtir!' }),
    n(T.masala, 2, "💵 Boburning otasi oylik maoshini 24 ta 100 000 so'mlik va 15 ta 10 000 so'mlik banknotlarda oldi. U qancha maosh olgan?", '2550000', "so'm",
      ["24 · 100 000 = 2 400 000 so'm", "15 · 10 000 = 150 000 so'm", "Jami: 2 550 000 so'm"], MONEY),
    n(T.amal, 2, "🧮 1 000 sonini 9 marta qo'shib, natijaga 100 sonini 6 marta qo'shing. Nima hosil bo'ladi?", '9600', '', ['1 000 · 9 = 9 000', '100 · 6 = 600', '9 000 + 600 = 9 600'], { izoh: "Bir xil sonlarni qo'shish — bu ko'paytirish!" }),
    n(T.masala, 3, "🛒 Bir quti sut 12 000 so'm, 1 kg yong'oq 95 000 so'm, 1 l o'simlik yog'i 18 000 so'm turadi. 3 quti sut, 2 kg yong'oq va 4 l yog' necha so'm bo'ladi?", '298000', "so'm",
      ['Sut: 3 · 12 000 = 36 000', "Yong'oq: 2 · 95 000 = 190 000", "Yog': 4 · 18 000 = 72 000", "Jami: 298 000 so'm"]),
    n(T.masala, 3, "👛 Akmalda 3 ta 100 000, 6 ta 10 000 va 5 ta 1 000 so'mlik pul bor. Madinada 2 ta 100 000, 15 ta 10 000 va 8 ta 1 000 so'mlik pul bor. Ulardan birining puli ikkinchisinikidan qancha ko'p?", '7000', "so'm",
      ["Akmal: 300 000 + 60 000 + 5 000 = 365 000 so'm", "Madina: 200 000 + 150 000 + 8 000 = 358 000 so'm", "Akmalning puli 7 000 so'm ko'p"], MONEY),
    n(T.tenglama, 2, 'Tenglamani yeching: x · 1 000 = 4 370 000', '4370', '', ["x = 4 370 000 : 1 000", "Oxiridagi uchta nolni olib tashlaymiz: x = 4 370"], INV),
    n(T.tenglama, 2, 'Tenglamani yeching: y : 100 = 52 600', '5260000', '', ['y = 52 600 · 100', 'Oxiriga ikkita nol: y = 5 260 000'], INV),
    n(T.masala, 3, "👠 Ona tufli uchun 2 ta 100 000, 7 ta 10 000 va 6 ta 1 000 so'mlik pul berdi va 4 000 so'm qaytim oldi. Tufli necha so'm turadi?", '272000', "so'm",
      ["Berildi: 200 000 + 70 000 + 6 000 = 276 000 so'm", "Tufli: 276 000 − 4 000 = 272 000 so'm"], MONEY),
    n(T.mantiq, 3, "📒 1 ta albom va 2 quti bo'yoq 52 000 so'm turadi. 1 ta albom va 1 quti bo'yoq esa 37 000 so'm turadi. Bitta albom necha so'm?", '22000', "so'm",
      ["Ikkinchi xarid birinchisidan 1 quti bo'yoqqa kam: bo'yoq = 52 000 − 37 000 = 15 000 so'm", "Albom: 37 000 − 15 000 = 22 000 so'm"], { izoh: 'Ikki xaridni solishtir: nima ortiqcha?' }),
    n(T.mantiq, 3, "🎨 2 ta albom va 3 quti bo'yoq 90 000 so'm turadi. 1 ta albom va 3 quti bo'yoq esa 66 000 so'm turadi. Bir quti bo'yoq necha so'm?", '14000', "so'm",
      ['Birinchi xarid ikkinchisidan 1 ta albomga ko\'p: albom = 90 000 − 66 000 = 24 000 so\'m', "3 quti bo'yoq: 66 000 − 24 000 = 42 000 so'm", "1 quti: 42 000 : 3 = 14 000 so'm"], { izoh: 'Ikki xaridni solishtir: nima ortiqcha?' }),
    n(T.masala, 3, "🧾 Ona do'konda 486 000 so'mlik xarid qildi va sotuvchiga 5 ta 100 000 so'mlik va 3 ta 10 000 so'mlik pul berdi. Sotuvchi qancha qaytim beradi?", '44000', "so'm",
      ["Berildi: 500 000 + 30 000 = 530 000 so'm", "Qaytim: 530 000 − 486 000 = 44 000 so'm"], MONEY),
    n(T.mantiq, 3, "🧠 Uchta qatordagi sonlar bir xil qoida bilan bog'langan. 1-qator: 18, 3, 6. 2-qator: 28, 4, 7. 3-qator: 45, ?, 9. ? o'rniga qaysi son?", '5', '',
      ["Birinchi son qolgan ikkitasining ko'paytmasi: 3 · 6 = 18, 4 · 7 = 28", '? · 9 = 45', '? = 5']),
    s(T.mantiq, 3, '⭕ Doiralardagi sonlar qonuniyat bilan yozilgan. Oxirgi doirada qaysi son bo\'lishi kerak?', '2; 3; 5; 8; 12; ?', '17', ['Ayirmalar: 1, 2, 3, 4 — har safar 1 ga ortadi', 'Keyingi ayirma 5: 12 + 5 = 17']),
    n(T.mantiq, 3, '🔺 Rasmda nechta uchburchak bor?', '20', 'ta',
      ['Uchidan chiqqan 5 ta chiziqdan ikkitasini 10 xil usulda tanlash mumkin', 'Har bir gorizontal chiziq (2 ta: ichkaridagi va asos) bilan ular uchburchak hosil qiladi', '10 · 2 = 20'],
      { rasm: pic('t15-q23', fan([100, 180, 260], [130])), ...COUNT }),
    n(T.mantiq, 3, "📦 Quti to'liq bir xil kubiklar bilan to'ldirildi: uzunligi bo'yicha 4 ta, eni bo'yicha 3 ta, balandligi bo'yicha 3 ta kubik sig'adi. Qutida nechta kubik bor?", '36', 'ta',
      ['Pastki qatlam: 4 · 3 = 12 ta', '3 ta qatlam: 12 · 3 = 36 ta']),
    n(T.mantiq, 3, "📏 Besh do'st bo'y o'lchashdi: Jasur Bekzoddan baland; Sardor Bekzoddan past; Ali Jasurdan baland; Sardor Malikadan baland. Balanddan sanaganda 3-o'rinda kim turadi? Raqamini yozing: Jasur — 1, Bekzod — 2, Sardor — 3, Ali — 4, Malika — 5.", '2', '',
      ['Ali > Jasur > Bekzod', 'Bekzod > Sardor > Malika', "Tartib: Ali, Jasur, Bekzod, Sardor, Malika — 3-o'rinda Bekzod (2)"], CAREFUL),
  ],
  16: [
    e(T.amal, 2, '🧮 Ifodaning qiymatini toping', '94 + 6 × 7 − 81 : 9', '127', ['6 × 7 = 42, 81 : 9 = 9', '94 + 42 = 136', '136 − 9 = 127'], ORDER),
    n(T.olchov, 3, '🔺 Uchburchakning perimetri 60 sm. Uning ikki tomoni teng, uchinchi tomoni 22 sm. Teng tomonlarning har biri necha santimetr?', '19', 'sm', ['Teng tomonlar yig\'indisi: 60 − 22 = 38 sm', 'Har biri: 38 : 2 = 19 sm']),
    n(T.olchov, 2, '📏 7 m 5 sm − 2 m 68 sm = ? sm', '437', 'sm', ['7 m 5 sm = 705 sm (750 emas!)', '2 m 68 sm = 268 sm', '705 − 268 = 437 sm']),
    n(T.kasr, 2, '🍫 Butunning $\\frac{3}{4}$ qismi 51 ga teng. Butunni toping.', '68', '', ['Bitta qism ($\\frac{1}{4}$): 51 : 3 = 17', 'Butun — 4 ta qism: 17 · 4 = 68'], { izoh: 'Avval bitta qismini top!' }),
    s(T.olchov, 2, '⏳ 190 daqiqa necha soat necha daqiqa bo\'ladi? Kataklarni to\'ldiring.', '?; soat; ?; daqiqa', '3; 10', ['3 soat = 180 daqiqa', '190 − 180 = 10 daqiqa'], TIME),
    n(T.masala, 3, "💰 Azizda 800 so'm bor. Boburda Azizdagidan 250 so'm ko'p. Sardorda esa Aziz va Boburning pullari yig'indisining yarmicha pul bor. Uchalasida jami necha so'm bor?", '2775', "so'm",
      ["Bobur: 800 + 250 = 1 050 so'm", "Aziz va Bobur: 1 850 so'm, Sardor: 1 850 : 2 = 925 so'm", "Jami: 1 850 + 925 = 2 775 so'm"], CAREFUL),
    n(T.mantiq, 3, "🤝 18 nafar do'st uchrashdi va har biri qolganlari bilan bir martadan qo'l siqib salomlashdi. Jami nechta qo'l siqish bo'ldi?", '153', 'ta',
      ["Har biri 17 kishi bilan ko'rishadi: 18 · 17 = 306", "Har bir qo'l siqish ikki marta sanaldi: 306 : 2 = 153"], { izoh: 'Har bir juftlik bir marta sanaladi — takrorlama!' }),
    n(T.mantiq, 3, "🤔 Lola bir son o'yladi. Uni 5 ga ko'paytirdi, natijaga 22 ni qo'shdi, hosil bo'lgan sonni 4 ga bo'ldi va 3 ni ayirdi. 15 chiqdi. Lola qaysi sonni o'ylagan?", '10', '',
      ['Oxiridan teskari amallar: 15 + 3 = 18', '18 · 4 = 72', '72 − 22 = 50', '50 : 5 = 10'], { izoh: 'Oxiridan boshla va har bir amalni teskarisiga almashtir!' }),
    n(T.mantiq, 3, '⚖️ Tarozilar muvozanatda: 2 ta tarvuz = 3 ta qovun, 1 ta qovun = 4 ta olma. 4 ta tarvuz nechta olmaga teng?', '24', 'ta',
      ['4 ta tarvuz = 2 · (2 ta tarvuz) = 6 ta qovun', '6 ta qovun = 6 · 4 = 24 ta olma']),
    n(T.mantiq, 3, '🃏 2, 0, 5 va 7 raqamli 4 ta kartochkadan raqamlari takrorlanmaydigan nechta uch xonali toq son tuzish mumkin?', '8', 'ta',
      ['Toq son 5 yoki 7 bilan tugaydi — 2 xil', "Birinchi raqam: qolgan uchtasidan 0 dan boshqasi — 2 xil", "O'rtadagi raqam: qolgan 2 tadan biri — 2 xil", '2 · 2 · 2 = 8'], { izoh: 'Toq son oxirgi raqamiga qarab bilinadi. Son 0 bilan boshlanmaydi!' }),
    n(T.amal, 2, '🔟 Namunaga qarab hisoblang: 30 · 70 = 3 · 7 · 100 = 2 100. 70 · 9 000 = ?', '630000', '', ['7 · 9 = 63', 'Nollar soni: 1 + 3 = 4', '630 000']),
    n(T.amal, 3, '🧮 Amallarning bajarilish tartibiga ko\'ra hisoblang: 8 450 − (70 · 90 + 1 286) + (4 618 + 3 257 − 5 175) · 3', '8964', '',
      ['70 · 90 = 6 300, 6 300 + 1 286 = 7 586', '4 618 + 3 257 = 7 875, 7 875 − 5 175 = 2 700, 2 700 · 3 = 8 100', '8 450 − 7 586 = 864', '864 + 8 100 = 8 964'], FULL),
    n(T.masala, 3, "🚌 Ekskursiya uchun 3 kishiga 270 000 so'm ketadi. 36 kishilik guruh qancha sarflaydi?", '3240000', "so'm",
      ["Bir kishi uchun: 270 000 : 3 = 90 000 so'm", "36 kishi: 90 000 · 36 = 3 240 000 so'm"]),
    n(T.masala, 2, "🖊 Do'kondan 25 ta daftar (biri 600 so'm), 6 ta ruchka (biri 1 500 so'm) va 3 ta bloknot (biri 12 000 so'm) sotib olindi. Hammasi uchun qancha to'landi?", '60000', "so'm",
      ["Daftarlar: 25 · 600 = 15 000", 'Ruchkalar: 6 · 1 500 = 9 000', 'Bloknotlar: 3 · 12 000 = 36 000', "Jami: 60 000 so'm"]),
    n(T.amal, 2, "🧮 58 va 34 sonlari ayirmasini 800 va 4 sonlari bo'linmasiga ko'paytiring.", '4800', '', ['Ayirma: 58 − 34 = 24', "Bo'linma: 800 : 4 = 200", '24 · 200 = 4 800']),
    n(T.amal, 2, "🧮 30 va 4 sonlari ko'paytmasini 175 va 325 sonlari yig'indisiga ko'paytiring.", '60000', '', ["Ko'paytma: 30 · 4 = 120", "Yig'indi: 175 + 325 = 500", '120 · 500 = 60 000']),
    n(T.amal, 3, "✅ Qaysi tenglik to'g'ri? Uning raqamini yozing. 1) 50 · 6 000 = 500 · 60   2) 3 000 · 8 = 8 000 · 3   3) 40 · 20 · 5 = 800 · 3   4) 700 · 40 = 70 · 300", '2', '',
      ['1) 300 000 ≠ 30 000', '2) 24 000 = 24 000 ✔', '3) 4 000 ≠ 2 400', '4) 28 000 ≠ 21 000']),
    n(T.amal, 2, '🧮 Hisoblang: 60 · (485 + 415) − 2 763', '51237', '', ['Qavs ichi: 485 + 415 = 900', '60 · 900 = 54 000', '54 000 − 2 763 = 51 237'], FULL),
    n(T.mantiq, 3, "🍬 Onaga yana 200 000 so'm berilsa va u hamma pulning yarmini shirinlikka ishlatsa, 340 000 so'm qoladi. Onaning dastlab qancha puli bor edi?", '480000', "so'm",
      ["Yarmi 340 000 so'm bo'lsa, hammasi: 340 000 · 2 = 680 000 so'm", "Dastlab: 680 000 − 200 000 = 480 000 so'm"], { izoh: 'Oxiridan boshlab hisobla!' }),
    n(T.masala, 3, "🧥 Kamzul uchun 6 ta 50 000, 12 ta 20 000 va 18 ta 5 000 so'mlik kupyura berildi. Jami qancha pul to'langan?", '630000', "so'm",
      ['6 · 50 000 = 300 000', '12 · 20 000 = 240 000', '18 · 5 000 = 90 000', "Jami: 630 000 so'm"], MONEY),
    n(T.mantiq, 3, "🧠 Uchta qatordagi sonlar bir xil qoida bilan bog'langan. 1-qator: 8, 5, 3. 2-qator: 15, 9, 6. 3-qator: 20, ?, 7. ? o'rniga qaysi son?", '13', '',
      ['Birinchi sondan ikkinchisini ayirsak, uchinchisi chiqadi: 8 − 5 = 3, 15 − 9 = 6', '20 − ? = 7', '? = 13']),
    s(T.mantiq, 3, '🔢 Qonuniyatni toping va oxirgi katakchani to\'ldiring', '5; 6; 8; 11; 15; ?', '20', ['Ayirmalar: 1, 2, 3, 4 — har safar 1 ga ortadi', 'Keyingi ayirma 5: 15 + 5 = 20']),
    n(T.mantiq, 3, "▭ Rasmda nechta to'rtburchak bor? (Kvadratlar ham to'rtburchak hisoblanadi.)", '30', 'ta',
      ['Bir qatorda: 4 + 3 + 2 + 1 = 10 ta, ikki qator bo\'lgani uchun 20 ta', 'Ikki qatorni birga olganda yana 10 ta', '20 + 10 = 30'], { rasm: pic('t16-q23', grid(4, 2)), ...COUNT }),
    n(T.mantiq, 3, '🎲 Rasmdagi yoyilmadan kub yasaldi. 1 raqamli yoq qarshisida qaysi raqam bo\'ladi?', '2', '',
      ["O'rta qatordagi 4 ta yoq (3, 1, 6, 2) kubni aylanib o'raydi", 'Bu qatorda bittadan keyingi yoqlar qarama-qarshi: 3 va 6, 1 va 2', '5 va 4 — tepa va past'],
      { rasm: pic('t16-q24', net([[0, 0, '5'], [0, 1, '3'], [1, 1, '1'], [2, 1, '6'], [3, 1, '2'], [1, 2, '4']])) }),
    n(T.mantiq, 3, "🏺 Uch bola o'ynayotganda guldon sindi. Bolalarning gaplari rasmda berilgan. Ulardan faqat bittasi yolg'on gapirdi. Guldonni kim sindirgan? Raqamini yozing: Sardor — 1, Nilufar — 2, Bekzod — 3.", '1', '',
      ["Sardor sindirgan bo'lsa: faqat Sardor yolg'on gapirgan ✔", "Nilufar sindirgan bo'lsa: Nilufar va Bekzod yolg'on — mos emas", "Bekzod sindirgan bo'lsa: Sardor va Nilufar yolg'on — mos emas"],
      { rasm: pic('t16-q25', kids([['Sardor', KID_COLORS[0], '«Nilufar sindirdi.»'], ['Nilufar', KID_COLORS[1], '«Sardor sindirdi.»'], ['Bekzod', KID_COLORS[2], '«Nilufar sindirmadi.»']])),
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

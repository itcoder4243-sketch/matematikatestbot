// 3-sinf, 17-test (25-dars), 18-test (26-dars), 19-test (27-dars), 20-test (28-dars) — takrorlash testlari.
// «Ustoz Shogird maktabi» kitobchalaridagi savol turlari asosida tuzilgan: savollar aynan o'sha emas,
// mavzusi va turi bir xil, taxminan 15% qiyinroq (qo'shimcha qadam, teskari savol, «tuzoq» raqamlar).
// Valyuta kurslari masala uchun o'ylab topilgan. Hammasi ochiq javobli. Javoblar va yechimlar qo'lda tekshirilgan;
// yuklagich (yukla-3-sinf.js) admin nomidan tasdiqlaydi. So'zli javoblar raqam bilan so'raladi.
'use strict';
const { SHEET_HEADER } = require('../../server/services/questions');
const { pic, grid, fan, net, kids, KID_COLORS } = require('./pic');

const TESTS = { 17: '17-test: 25-dars takrorlash', 18: '18-test: 26-dars takrorlash', 19: '19-test: 27-dars takrorlash', 20: '20-test: 28-dars takrorlash' };
const T = {
  sonlar: "Ko'p xonali sonlar", amal: "Ko'paytirish va bo'lish", kasr: 'Kasr tushunchasi', tenglama: 'Tenglamalar',
  olchov: "O'lchov birliklari", masala: 'Murakkab matnli masalalar', mantiq: 'Mantiqiy fikrlash',
};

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
const COLUMN = { izoh: 'Birliklardan boshla va xotirada qolganni unutma!' };
const ZEROS = { izoh: "Ikkala sondagi bir xil miqdordagi nollarni «qisqartirib» bo'l!" };
const WEEK = 'Hafta kunlari raqamlangan: Dushanba — 1, Seshanba — 2, Chorshanba — 3, Payshanba — 4, Juma — 5, Shanba — 6, Yakshanba — 7.';
const LIAR = { izoh: "Har birini navbat bilan «sindirgan» deb faraz qil va tekshir!" };

const Q = {
  17: [
    e(T.amal, 2, '🧮 Ifodaning qiymatini toping', '(48 + 29) × 6 − 87', '375', ['Qavs ichi: 48 + 29 = 77', '77 × 6 = 462', '462 − 87 = 375'], BRACKET),
    n(T.olchov, 3, "📐 To'g'ri to'rtburchakning perimetri 46 sm, uzunligi enidan 5 sm uzun. Uning eni necha santimetr?", '9', 'sm',
      ["Uzunlik va en yig'indisi: 46 : 2 = 23 sm", 'Agar uzunlikdan 5 sm olib tashlasak, ikkalasi teng: 23 − 5 = 18', 'Eni: 18 : 2 = 9 sm'], { izoh: 'Rasm chizib ko\'r!' }),
    n(T.olchov, 2, '⚖️ 5 kg 80 g − 2 kg 650 g = ? g', '2430', 'g', ['5 kg 80 g = 5 080 g (5 800 emas!)', '2 kg 650 g = 2 650 g', '5 080 − 2 650 = 2 430 g']),
    n(T.kasr, 3, '🍰 135 ning $\\frac{2}{5}$ qismidan uning $\\frac{1}{3}$ qismini ayiring.', '9', '', ['135 : 5 · 2 = 54', '135 : 3 = 45', '54 − 45 = 9']),
    s(T.olchov, 2, '⚽ Mashg\'ulot soat 9:55 da boshlanib, 145 daqiqa davom etdi. U soat nechada tugadi?', '?; :; ?', '12; 20',
      ['145 daqiqa = 2 soat 25 daqiqa', '9:55 + 2 soat = 11:55', '11:55 + 25 daqiqa = 12:20'], TIME),
    n(T.masala, 2, "📚 Do'konda 846 ta kitob bor edi. Birinchi kuni 264 ta, ikkinchi kuni birinchi kundagining yarmicha kitob sotildi. Nechta kitob qoldi?", '450', 'ta',
      ['2-kun: 264 : 2 = 132', 'Sotildi: 264 + 132 = 396', 'Qoldi: 846 − 396 = 450'], CAREFUL),
    n(T.mantiq, 3, "🌳 Uzunligi 80 m bo'lgan yo'lakning ikkala tomoniga boshidan oxirigacha har 8 m dan daraxt ekildi (boshida ham, oxirida ham daraxt bor). Jami nechta daraxt ekildi?", '22', 'ta',
      ['Bir tomonda oraliqlar: 80 : 8 = 10', "Daraxtlar oraliqdan bittaga ko'p: 11 ta", 'Ikkala tomonda: 11 · 2 = 22'], { izoh: "Rasm chiz: daraxtlar va oraliqlar soni farq qiladi!" }),
    n(T.mantiq, 3, "🧦 Qutida 10 ta oq, 8 ta qora va 6 ta kulrang paypoq bor. Qaramasdan kamida nechta paypoq olinsa, ular orasida albatta 2 ta oq paypoq bo'ladi?", '16', 'ta',
      ["Eng omadsiz holat: avval hamma qora va kulranglar chiqadi — 8 + 6 = 14 ta", 'Keyin 2 ta oq kerak: 14 + 2 = 16'], { izoh: 'Eng omadsiz holatni o\'ylab ko\'r!' }),
    n(T.mantiq, 3, '🐔🐰 Hovlida tovuqlar va quyonlar bor: jami 24 ta bosh va 70 ta oyoq. Quyonlar nechta?', '11', 'ta',
      ["Hammasi tovuq bo'lsa: 24 · 2 = 48 ta oyoq", 'Ortiqcha oyoqlar: 70 − 48 = 22', 'Har bir quyonda 2 ta ortiqcha oyoq: 22 : 2 = 11 ta'], { izoh: "Tovuq — 2 oyoq, quyon — 4 oyoq. Avval hammasini tovuq deb hisobla!" }),
    n(T.masala, 3, "👨‍👦 Ota 31 yoshda, o'g'li 5 yoshda. Necha yildan keyin ota o'g'lidan 3 marta katta bo'ladi?", '8', 'yil',
      ['Yoshlar farqi doim 26 yil', "Ota 3 marta katta bo'lsa, farq o'g'il yoshining 2 baravari: 26 : 2 = 13", "O'g'il 13 yoshda bo'ladi: 13 − 5 = 8 yildan keyin"], { izoh: "Yillar o'tsa ham yoshlar farqi o'zgarmaydi!" }),
    n(T.amal, 2, '➗ Hisoblang: 54 000 000 : 6 000 = ?', '9000', '', ['Uchta nolni qisqartiramiz: 54 000 : 6', '54 000 : 6 = 9 000'], ZEROS),
    n(T.amal, 3, '⚙️ Mashina sonni avval 9 000 ga bo\'ladi, keyin natijaga 40 ni qo\'shadi. Mashinaga 630 000 tushsa, qaysi son chiqadi?', '110', '', ['630 000 : 9 000 = 70', '70 + 40 = 110'], ZEROS),
    n(T.olchov, 3, "📐 To'g'ri to'rtburchakning yuzi 540 000 sm², bo'yi 900 sm. Uning perimetrini toping.", '3000', 'sm', ['Eni: 540 000 : 900 = 600 sm', 'P = 2 · (900 + 600) = 3 000 sm']),
    n(T.amal, 2, "➗ Bo'lishni bajaring: 9 000 000 : 300 000", '30', '', ['Beshta nolni qisqartiramiz: 90 : 3', '30'], ZEROS),
    n(T.amal, 2, "➗ Bo'lishni bajaring: 840 000 : 40 000", '21', '', ["To'rtta nolni qisqartiramiz: 84 : 4", '21'], ZEROS),
    n(T.masala, 3, "👔 Maktab formasi 450 000 so'm turadi. Xaridor 7 ta 50 000 so'mlik kupyura berdi. Qolganini faqat 20 000 so'mlik kupyuralar bilan to'lashi uchun yana nechta kupyura kerak?", '5', 'ta',
      ["7 · 50 000 = 350 000 so'm", "Qoldi: 450 000 − 350 000 = 100 000 so'm", '100 000 : 20 000 = 5 ta']),
    n(T.amal, 2, '🧮 Amallarni tartibi bilan bajaring: 90 000 − (78 000 − 46 000) : 100', '89680', '', ['Qavs ichi: 78 000 − 46 000 = 32 000', '32 000 : 100 = 320', '90 000 − 320 = 89 680'], FULL),
    n(T.amal, 3, "❌ Qaysi bo'lish noto'g'ri bajarilgan? Raqamini yozing. 1) 72 000 : 800 = 90   2) 45 000 : 500 = 90   3) 360 000 : 9 000 = 4   4) 96 000 : 3 000 = 32", '3', '',
      ['1) 720 : 8 = 90 ✔', '2) 450 : 5 = 90 ✔', '3) 360 : 9 = 40, 4 emas ✘', '4) 96 : 3 = 32 ✔'], ZEROS),
    n(T.amal, 2, "➗ Bo'lishni bajaring: 186 000 : 600", '310', '', ['Ikkita nolni qisqartiramiz: 1 860 : 6', '1 860 : 6 = 310'], ZEROS),
    n(T.amal, 3, '🧮 Amallar tartibiga qarab hisoblang: 72 000 : 800 + (630 000 : 70 − 480 000 : 600) + 40 · 700', '36290', '',
      ['72 000 : 800 = 90', 'Qavs ichi: 630 000 : 70 = 9 000, 480 000 : 600 = 800, 9 000 − 800 = 8 200', '40 · 700 = 28 000', '90 + 8 200 + 28 000 = 36 290'], FULL),
    n(T.mantiq, 3, "🧠 Uchta qatordagi sonlar bir xil qoida bilan bog'langan. 1-qator: 36, 6, 6. 2-qator: 48, 8, 6. 3-qator: 63, ?, 7. ? o'rniga qaysi son?", '9', '',
      ["Birinchi son qolgan ikkitasining ko'paytmasi: 6 · 6 = 36, 8 · 6 = 48", '? · 7 = 63', '? = 9']),
    s(T.mantiq, 3, '🔢 Qonuniyatni toping va oxirgi katakchani to\'ldiring', '1; 4; 13; 40; ?', '121', ['Har bir son oldingisining 3 baravaridan 1 ta ko\'p: 1 · 3 + 1 = 4, 4 · 3 + 1 = 13', '40 · 3 + 1 = 121']),
    n(T.mantiq, 3, '🔺 Rasmda nechta uchburchak bor?', '30', 'ta',
      ['Uchidan chiqqan 5 ta chiziqdan ikkitasini 10 xil usulda tanlash mumkin', 'Har bir gorizontal chiziq (3 ta: ichkaridagi 2 tasi va asos) bilan ular uchburchak hosil qiladi', '10 · 3 = 30'],
      { rasm: pic('t17-q23', fan([100, 180, 260], [87, 153])), ...COUNT }),
    s(T.mantiq, 3, "🪞 Devordagi soat ko'zguda 5:25 ni ko'rsatayotgandek ko'rinmoqda (soat yuzida raqamlar yo'q, tepada — 12). Haqiqatda soat necha?", '?; :; ?', '6; 35',
      ["Ko'zguda strelkalar chap-o'ng almashadi", 'Haqiqiy vaqt = 12:00 − 5:25', '11:60 − 5:25 = 6:35']),
    n(T.mantiq, 3, "♟ Sinfda 28 nafar o'quvchi bor. 18 nafari shaxmat, 19 nafari shashka o'ynaydi. Har bir o'quvchi kamida bitta o'yinni o'ynaydi. Nechta o'quvchi faqat shashka o'ynaydi?", '10', 'ta',
      ['Ikkalasini o\'ynaydiganlar: 18 + 19 − 28 = 9', 'Faqat shashka: 19 − 9 = 10'], { izoh: 'Avval ikkalasini o\'ynaydiganlarni top!' }),
  ],
  18: [
    e(T.amal, 2, '🧮 Ifodaning qiymatini toping', '9 × 8 − 3 × 5 + 56 : 7', '65', ['9 × 8 = 72, 3 × 5 = 15, 56 : 7 = 8', '72 − 15 = 57', '57 + 8 = 65'], ORDER),
    n(T.olchov, 3, '🟦 Kvadratning perimetri 64 sm. Uning yuzini toping.', '256', 'sm²', ['Tomoni: 64 : 4 = 16 sm', 'S = 16 · 16 = 256 sm²'], { izoh: 'Avval tomonini top!' }),
    n(T.olchov, 2, '⏱ 5 soat 40 daqiqa + 1 soat 35 daqiqa = ? daqiqa', '435', 'daqiqa', ['5 soat 40 daqiqa = 340 daqiqa', '1 soat 35 daqiqa = 95 daqiqa', '340 + 95 = 435 daqiqa'], TIME),
    n(T.kasr, 3, "🍰 48 ning $\\frac{3}{4}$ qismi 36 ning $\\frac{2}{3}$ qismidan qancha ko'p?", '12', '', ['48 : 4 · 3 = 36', '36 : 3 · 2 = 24', '36 − 24 = 12']),
    s(T.olchov, 2, '⏳ 245 daqiqa necha soat necha daqiqa bo\'ladi? Kataklarni to\'ldiring.', '?; soat; ?; daqiqa', '4; 5', ['4 soat = 240 daqiqa', '245 − 240 = 5 daqiqa'], TIME),
    n(T.masala, 2, "✏️ 8 ta qutining har birida 12 tadan qalam bor edi. Har bir qutidan 3 tadan qalam olindi. Qutilarda nechta qalam qoldi?", '72', 'ta', ['Har bir qutida qoldi: 12 − 3 = 9', '8 · 9 = 72']),
    n(T.masala, 3, "👨‍👦 O'g'il 9 yoshda, ota undan 27 yosh katta. Necha yildan keyin ota o'g'lidan 2 marta katta bo'ladi?", '18', 'yil',
      ['Yoshlar farqi doim 27 yil', "Ota 2 marta katta bo'lsa, o'g'il yoshi farqqa teng: 27 yosh", "27 − 9 = 18 yildan keyin"], { izoh: "Yillar o'tsa ham yoshlar farqi o'zgarmaydi!" }),
    n(T.mantiq, 3, "🍎 Ikki savatda jami 90 ta olma bor. Birinchi savatdan ikkinchisiga 12 ta olma olinsa, ikkinchisida birinchisidagidan 2 marta ko'p bo'ladi. Dastlab ikkinchi savatda nechta olma bo'lgan?", '48', 'ta',
      ['Keyin: birinchisida 1 qism, ikkinchisida 2 qism — 3 qism = 90', 'Bir qism: 30, ikkinchisida 60 ta bo\'ldi', 'Dastlab ikkinchisida: 60 − 12 = 48 ta'], { izoh: 'Oxiridan boshlab o\'yla!' }),
    n(T.mantiq, 3, "🪵 Yog'och g'o'lani 6 bo'lakka arralash uchun 15 minut ketdi. Shu tezlikda xuddi shunday g'o'lani 11 bo'lakka arralash uchun necha minut ketadi?", '30', 'minut',
      ['6 bo\'lak uchun 5 marta arralanadi: bir marta 15 : 5 = 3 minut', '11 bo\'lak uchun 10 marta: 10 · 3 = 30 minut'], { izoh: "Rasm chiz: bo'laklar va kesishlar soni farq qiladi!" }),
    n(T.mantiq, 3, '📖 Kitob betlari 1 dan 210 gacha raqamlab chiqildi. Hammasi bo\'lib nechta raqam yozilgan?', '522', 'ta',
      ['1–9-betlar: 9 ta raqam', '10–99-betlar: 90 · 2 = 180 ta', '100–210-betlar: 111 · 3 = 333 ta', 'Jami: 9 + 180 + 333 = 522'], { izoh: 'Bir, ikki va uch xonali betlarni alohida sana!' }),
    e(T.amal, 2, "✖️ Ko'paytirishni ustun ko'rinishida bajaring", '67 × 8', '536', ['7 · 8 = 56: 6 yoziladi, 5 xotirada', '6 · 8 = 48, 48 + 5 = 53', 'Javob: 536'], COLUMN),
    e(T.amal, 2, "✖️ Ko'paytirishni ustun ko'rinishida bajaring", '49 × 7', '343', ['9 · 7 = 63: 3 yoziladi, 6 xotirada', '4 · 7 = 28, 28 + 6 = 34', 'Javob: 343'], COLUMN),
    n(T.masala, 3, "🍰 Bitta tort 16 000 so'm, bitta pishloq 23 000 so'm, bitta non 5 000 so'm turadi. 3 ta tort, 2 ta pishloq va 6 ta non uchun qancha to'lash kerak?", '124000', "so'm",
      ['Tortlar: 3 · 16 000 = 48 000', 'Pishloqlar: 2 · 23 000 = 46 000', 'Nonlar: 6 · 5 000 = 30 000', "Jami: 124 000 so'm"]),
    n(T.amal, 2, '🧮 Qulay usulda hisoblang: 64 · 7 + 36 · 7', '700', '', ['Umumiy ko\'paytuvchi 7: (64 + 36) · 7', '100 · 7 = 700'], { izoh: "Yig'indisi yaxlit son chiqadigan juftlarni top!" }),
    n(T.tenglama, 3, 'Tenglamani yeching: 360 000 : z = 2 400 : 60', '9000', '', ["O'ng tomon: 2 400 : 60 = 40", 'z = 360 000 : 40', 'z = 9 000'], INV),
    e(T.amal, 2, "✖️ Ko'paytirishni ustun ko'rinishida bajaring", '87 × 9', '783', ['7 · 9 = 63: 3 yoziladi, 6 xotirada', '8 · 9 = 72, 72 + 6 = 78', 'Javob: 783'], COLUMN),
    n(T.olchov, 2, "🏷 Narx yorlig'i bo'yi 9 sm, eni 6 sm bo'lgan to'g'ri to'rtburchak. 5 ta shunday yorliqning umumiy yuzi qancha?", '270', 'sm²', ['Bitta yorliq: 9 · 6 = 54 sm²', '5 ta: 54 · 5 = 270 sm²']),
    n(T.masala, 3, "🏷 Har bir peshtaxta uchun 70 ta narx yorlig'i va yana 5 ta zaxira yorliq kerak. 600 ta yorliq nechta peshtaxtaga yetadi?", '8', 'ta', ['Bitta peshtaxtaga: 70 + 5 = 75 ta', '600 : 75 = 8 ta'], CAREFUL),
    e(T.amal, 2, "✖️ Ko'paytirishni ustun ko'rinishida bajaring", '76 × 6', '456', ['6 · 6 = 36: 6 yoziladi, 3 xotirada', '7 · 6 = 42, 42 + 3 = 45', 'Javob: 456'], COLUMN),
    n(T.masala, 3, "🥩 Bozordan 3 kg mol go'shti (1 kg — 62 000 so'm) va 2 kg qo'y go'shti (1 kg — 74 000 so'm) sotib olindi. Hammasi bo'lib qancha pul to'landi?", '334000', "so'm",
      ["Mol go'shti: 3 · 62 000 = 186 000", "Qo'y go'shti: 2 · 74 000 = 148 000", "Jami: 334 000 so'm"]),
    n(T.mantiq, 3, "🧠 Uchta qatordagi sonlar bir xil qoida bilan bog'langan. 1-qator: 7, 8, 56. 2-qator: 6, 9, 54. 3-qator: ?, 7, 63. ? o'rniga qaysi son?", '9', '',
      ["Uchinchi son — birinchi ikkitasining ko'paytmasi: 7 · 8 = 56, 6 · 9 = 54", '? · 7 = 63', '? = 9']),
    s(T.mantiq, 3, '🔢 Qonuniyatni toping va oxirgi katakchani to\'ldiring', '2; 4; 8; 14; 22; ?', '32', ['Ayirmalar: 2, 4, 6, 8 — har safar 2 ga ortadi', 'Keyingi ayirma 10: 22 + 10 = 32']),
    n(T.mantiq, 3, "▭ Rasmda nechta to'rtburchak bor? (Kvadratlar ham to'rtburchak hisoblanadi.)", '18', 'ta',
      ['1 katakli: 6 ta, 2 katakli: 7 ta (gorizontal 4, vertikal 3)', '3 katakli: 2 ta, 4 katakli (2×2): 2 ta', '6 katakli: 1 ta', '6 + 7 + 2 + 2 + 1 = 18'], { rasm: pic('t18-q23', grid(3, 2)), ...COUNT }),
    n(T.mantiq, 3, "🧊 Kubiklardan minora qurildi: har bir qavatda 3 × 2 = 6 ta kubik, minora 4 qavatli. Keyin eng tepa qavatdan 2 ta kubik olib tashlandi. Minorada nechta kubik qoldi?", '22', 'ta',
      ['4 qavat: 6 · 4 = 24 ta', '24 − 2 = 22 ta']),
    n(T.mantiq, 3, "📏 Besh do'st bo'y o'lchashdi: Zarina Nodiradan past; Ali Loladan baland; Nodira Alidan past; Bobur Zarinadan past. Eng balandi kim? Raqamini yozing: Zarina — 1, Nodira — 2, Ali — 3, Lola — 4, Bobur — 5.", '3', '',
      ['Ali > Nodira > Zarina > Bobur', 'Ali Loladan ham baland', 'Eng balandi — Ali (3)'], CAREFUL),
  ],
  19: [
    e(T.amal, 2, '🧮 Ifodaning qiymatini toping', '146 + 7 × 9 − 48 : 6', '201', ['7 × 9 = 63, 48 : 6 = 8', '146 + 63 = 209', '209 − 8 = 201'], ORDER),
    n(T.olchov, 2, "📐 To'g'ri to'rtburchakning uzunligi 14 sm, eni undan 6 sm qisqa. Uning yuzini toping.", '112', 'sm²', ['Eni: 14 − 6 = 8 sm', 'S = 14 · 8 = 112 sm²']),
    n(T.olchov, 2, '🛣 9 km 45 m + 3 km 960 m = ? m', '13005', 'm', ['9 km 45 m = 9 045 m (9 450 emas!)', '3 km 960 m = 3 960 m', '9 045 + 3 960 = 13 005 m']),
    n(T.kasr, 2, '🍕 Hisoblang: $\\frac{3}{8} + \\frac{3}{8} + \\frac{1}{8} = ?$  (javobni kasr ko\'rinishida yozing, masalan 1/8)', '7/8', '', ['Maxrajlari teng — suratlarni qo\'shamiz: 3 + 3 + 1 = 7', 'Javob: 7/8']),
    s(T.olchov, 2, '🎻 Konsert soat 18:50 da boshlanib, 135 daqiqa davom etdi. U soat nechada tugadi?', '?; :; ?', '21; 05',
      ['135 daqiqa = 2 soat 15 daqiqa', '18:50 + 2 soat = 20:50', '20:50 + 15 daqiqa = 21:05'], TIME),
    n(T.masala, 2, "👥 126 nafar o'quvchini teng 9 ta guruhga bo'lishdi, keyin har bir guruh teng 2 ta jamoaga bo'lindi. Har bir jamoada nechta o'quvchi bor?", '7', 'ta', ['Har bir guruhda: 126 : 9 = 14', 'Har bir jamoada: 14 : 2 = 7']),
    n(T.mantiq, 3, "➕ 2 + 4 + 6 + … + 60 yig'indisini toping.", '930', '', ["Qo'shiluvchilar soni: 60 : 2 = 30 ta", 'Chetlardan juftlaymiz: 2 + 60 = 62 — 15 ta juftlik', '15 · 62 = 930'], { izoh: 'Birinchi va oxirgi sonni juftlab qo\'shib ko\'r!' }),
    n(T.mantiq, 3, "🧍 Navbatda Malikadan oldinda 16 kishi, Malikadan keyin esa undan 9 ta kam kishi turibdi. Navbatda nechta kishi bor?", '24', 'ta', ['Malikadan keyin: 16 − 9 = 7 kishi', '16 + 1 (Malika) + 7 = 24'], { izoh: "Malikaning o'zini unutma!" }),
    n(T.mantiq, 3, `📅 ${WEEK} Bugun payshanba. 365 kundan keyin haftaning qaysi kuni bo'ladi? Raqamini yozing.`, '5', '',
      ["365 = 52 · 7 + 1 — 52 ta to'liq hafta va yana 1 kun", 'Payshanbadan 1 kun keyin — juma', 'Juma — 5'], { izoh: '7 kunlik to\'liq haftalarni tashlab yubor!' }),
    n(T.mantiq, 3, "🤔 Lola bir son o'yladi. Uni 5 ga ko'paytirdi, natijaga 17 ni qo'shdi, hosil bo'lgan sonni 2 ga bo'ldi va 9 ni ayirdi. 37 chiqdi. Lola qaysi sonni o'ylagan?", '15', '',
      ['Oxiridan teskari amallar: 37 + 9 = 46', '46 · 2 = 92', '92 − 17 = 75', '75 : 5 = 15'], { izoh: 'Oxiridan boshla va har bir amalni teskarisiga almashtir!' }),
    e(T.amal, 2, "✖️ Ko'paytirishni ustun ko'rinishida bajaring", '507 × 6', '3042', ['7 · 6 = 42: 2 yoziladi, 4 xotirada', '0 · 6 = 0, 0 + 4 = 4', '5 · 6 = 30', 'Javob: 3 042'], COLUMN),
    n(T.amal, 2, "🧩 Ko'paytmani xona qo'shiluvchilari yordamida hisoblang: 438 · 7 = (400 + 30 + 8) · 7 = ?", '3066', '', ['400 · 7 = 2 800', '30 · 7 = 210', '8 · 7 = 56', '2 800 + 210 + 56 = 3 066']),
    e(T.amal, 2, "✖️ Ko'paytirishni ustun ko'rinishida bajaring", '869 × 4', '3476', ['9 · 4 = 36: 6 yoziladi, 3 xotirada', '6 · 4 = 24, 24 + 3 = 27: 7 yoziladi, 2 xotirada', '8 · 4 = 32, 32 + 2 = 34', 'Javob: 3 476'], COLUMN),
    c(T.amal, 3, '⚖️ Hisoblab taqqoslang', '345 · 6', '354 · 5', '>', ['345 · 6 = 2 070', '354 · 5 = 1 770', '2 070 > 1 770']),
    n(T.masala, 3, "🏷 Maktab formasi 436 000 so'm edi, chegirmada 318 000 so'm bo'ldi. Chegirmada 4 ta forma olinsa, qancha pul tejaladi?", '472000', "so'm",
      ["Bitta formada tejaladi: 436 000 − 318 000 = 118 000 so'm", "4 ta formada: 118 000 · 4 = 472 000 so'm"]),
    n(T.masala, 3, "🎁 Har bir sovg'ada bitta guldasta (135 000 so'm), bir quti konfet (58 000 so'm) va bitta otkritka (7 000 so'm) bor. 4 ta sovg'aga qancha pul kerak?", '800000', "so'm",
      ["Bitta sovg'a: 135 000 + 58 000 + 7 000 = 200 000 so'm", "4 ta: 200 000 · 4 = 800 000 so'm"]),
    c(T.amal, 3, '⚖️ Hisoblab taqqoslang', '612 · 7', '524 · 8', '>', ['612 · 7 = 4 284', '524 · 8 = 4 192', '4 284 > 4 192']),
    n(T.masala, 3, "🛒 Ro'yxat: 3 kg sabzi (1 kg — 7 000 so'm), 4 kg guruch (1 kg — 11 000 so'm), 2 kg go'sht (1 kg — 64 000 so'm), 2 l yog' (1 l — 15 000 so'm). Hammasi uchun qancha pul ketadi?", '223000', "so'm",
      ['Sabzi: 21 000', 'Guruch: 44 000', "Go'sht: 128 000", "Yog': 30 000", "Jami: 223 000 so'm"], CAREFUL),
    n(T.amal, 3, "🃏 Qaysi kartochkadagi ko'paytma eng katta? Raqamini yozing. 1) 236 · 4   2) 418 · 3   3) 189 · 7   4) 145 · 9", '3', '',
      ['1) 944', '2) 1 254', '3) 1 323', '4) 1 305', 'Eng kattasi — 3-kartochka']),
    e(T.amal, 2, "✖️ Ko'paytmani hisoblang", '867 × 9', '7803', ['7 · 9 = 63: 3 yoziladi, 6 xotirada', '6 · 9 = 54, 54 + 6 = 60: 0 yoziladi, 6 xotirada', '8 · 9 = 72, 72 + 6 = 78', 'Javob: 7 803'], COLUMN),
    n(T.mantiq, 3, "🧠 Uchta qatordagi sonlar bir xil qoida bilan bog'langan. 1-qator: 4, 6, 5. 2-qator: 9, 3, 6. 3-qator: 8, ?, 7. ? o'rniga qaysi son?", '6', '',
      ["Uchinchi son — birinchi ikkitasi yig'indisining yarmi: (4 + 6) : 2 = 5, (9 + 3) : 2 = 6", '(8 + ?) : 2 = 7 → 8 + ? = 14', '? = 6']),
    s(T.mantiq, 3, '🔢 Qonuniyatni toping va oxirgi katakchani to\'ldiring', '1; 2; 4; 7; 11; 16; ?', '22', ['Ayirmalar: 1, 2, 3, 4, 5 — har safar 1 ga ortadi', 'Keyingi ayirma 6: 16 + 6 = 22']),
    n(T.mantiq, 3, '🔺 Rasmda nechta uchburchak bor?', '12', 'ta',
      ['Uchidan chiqqan 4 ta chiziqdan ikkitasini 6 xil usulda tanlash mumkin', 'Har bir gorizontal chiziq (2 ta: ichkaridagi va asos) bilan ular uchburchak hosil qiladi', '6 · 2 = 12'],
      { rasm: pic('t19-q23', fan([140, 220], [130])), ...COUNT }),
    n(T.mantiq, 3, '🎲 Rasmdagi yoyilmadan kub yasaldi. 3 raqamli yoq qarshisida qaysi raqam bo\'ladi?', '4', '',
      ["O'rta qatordagi 4 ta yoq (5, 3, 6, 4) kubni aylanib o'raydi", 'Bu qatorda bittadan keyingi yoqlar qarama-qarshi: 5 va 6, 3 va 4', '1 va 2 — tepa va past'],
      { rasm: pic('t19-q24', net([[2, 0, '1'], [0, 1, '5'], [1, 1, '3'], [2, 1, '6'], [3, 1, '4'], [0, 2, '2']])) }),
    n(T.mantiq, 3, "🏺 Uch bola o'ynayotganda guldon sindi. Bolalarning gaplari rasmda berilgan. Ulardan faqat bittasi yolg'on gapirdi. Guldonni kim sindirgan? Raqamini yozing: Lola — 1, Ali — 2, Nodira — 3.", '1', '',
      ["Lola sindirgan bo'lsa: faqat Lola yolg'on gapirgan ✔", "Ali sindirgan bo'lsa: hech kim yolg'on gapirmagan — mos emas", "Nodira sindirgan bo'lsa: Ali va Nodira yolg'on — mos emas"],
      { rasm: pic('t19-q25', kids([['Lola', KID_COLORS[0], '«Men sindirmadim.»'], ['Ali', KID_COLORS[1], '«Nodira sindirmadi.»'], ['Nodira', KID_COLORS[2], '«Men sindirmadim.»']])), ...LIAR }),
  ],
  20: [
    e(T.amal, 2, '🧮 Ifodaning qiymatini toping', '(27 + 45) × 8 − 96', '480', ['Qavs ichi: 27 + 45 = 72', '72 × 8 = 576', '576 − 96 = 480'], BRACKET),
    n(T.olchov, 2, "🔺 Uchburchakning bir tomoni 17 sm, ikkinchisi undan 4 sm uzun, uchinchisi esa ikkinchisidan 6 sm qisqa. Perimetrini toping.", '53', 'sm',
      ['Ikkinchi tomon: 17 + 4 = 21 sm', 'Uchinchi tomon: 21 − 6 = 15 sm', 'P = 17 + 21 + 15 = 53 sm']),
    n(T.olchov, 2, '📏 8 dm 3 sm − 4 dm 7 sm = ? sm', '36', 'sm', ['8 dm 3 sm = 83 sm, 4 dm 7 sm = 47 sm', '83 − 47 = 36 sm'], { izoh: '1 dm = 10 sm' }),
    n(T.kasr, 2, '🍫 Butunning $\\frac{3}{10}$ qismi 27 ga teng. Butunni toping.', '90', '', ['Bitta qism ($\\frac{1}{10}$): 27 : 3 = 9', 'Butun — 10 ta qism: 9 · 10 = 90'], { izoh: 'Avval bitta qismini top!' }),
    s(T.olchov, 2, '⏳ 195 daqiqa necha soat necha daqiqa bo\'ladi? Kataklarni to\'ldiring.', '?; soat; ?; daqiqa', '3; 15', ['3 soat = 180 daqiqa', '195 − 180 = 15 daqiqa'], TIME),
    n(T.masala, 3, "💰 Azizda 650 so'm bor. Boburda Azizdagidan 450 so'm ko'p, Sardorda esa Boburdagidan 2 marta kam. Uchalasida jami necha so'm bor?", '2300', "so'm",
      ["Bobur: 650 + 450 = 1 100 so'm", "Sardor: 1 100 : 2 = 550 so'm", "Jami: 650 + 1 100 + 550 = 2 300 so'm"], CAREFUL),
    n(T.mantiq, 3, "🛗 Lift 1-qavatdan 5-qavatga 36 soniyada ko'tariladi. Shu tezlikda 2-qavatdan 8-qavatga necha soniyada ko'tariladi?", '54', 'soniya',
      ['1-qavatdan 5-qavatgacha 4 ta oraliq: bir oraliq 36 : 4 = 9 soniya', '2-qavatdan 8-qavatgacha 6 ta oraliq: 6 · 9 = 54 soniya'], { izoh: "Rasm chiz: qavatlar va oraliqlar soni farq qiladi!" }),
    n(T.mantiq, 3, '⚖️ Tarozilar muvozanatda: 1 ta tarvuz = 1 ta qovun + 3 ta olma, 1 ta qovun = 6 ta olma. 3 ta tarvuz nechta olmaga teng?', '27', 'ta',
      ['1 ta tarvuz = 6 + 3 = 9 ta olma', '3 ta tarvuz = 3 · 9 = 27 ta olma']),
    n(T.mantiq, 3, '🃏 1, 2, 3 va 4 raqamli 4 ta kartochkadan raqamlari takrorlanmaydigan nechta uch xonali juft son tuzish mumkin?', '12', 'ta',
      ['Juft son 2 yoki 4 bilan tugaydi — 2 xil', 'Birinchi raqam: qolgan 3 tadan biri, ikkinchisi: qolgan 2 tadan biri', '2 · 3 · 2 = 12'], { izoh: 'Juft son oxirgi raqamiga qarab bilinadi!' }),
    n(T.mantiq, 3, "🎈 Qutida 5 ta qizil, 7 ta yashil va 9 ta sariq shar bor. Qaramasdan kamida nechta shar olinsa, ular orasida albatta 4 ta bir xil rangli shar bo'ladi?", '10', 'ta',
      ["Eng omadsiz holat: har rangdan 3 tadan — 9 ta shar, hali 4 ta bir xil yo'q", 'Keyingi 10-shar albatta biror rangni 4 taga yetkazadi'], { izoh: 'Eng omadsiz holatni tasavvur qil!' }),
    n(T.masala, 2, "💵 Tadbirkor bankdan 1 200 dollar sotib oldi. Kurs: 1 dollar = 12 650 so'm. U necha so'm to'lagan?", '15180000', "so'm",
      ["12 650 · 1 200 = 12 650 · 12 · 100", "12 650 · 12 = 151 800", "151 800 · 100 = 15 180 000 so'm"], CLASSES),
    n(T.masala, 3, "💱 Tadbirkor 200 dollarni 1 dollari 12 650 so'mdan sotib olib, keyin 1 dollari 12 380 so'mdan sotdi. U necha so'm zarar ko'rdi?", '54000', "so'm",
      ["Har bir dollarda zarar: 12 650 − 12 380 = 270 so'm", "200 dollarda: 270 · 200 = 54 000 so'm"]),
    e(T.amal, 2, "✖️ Ko'paytirishni ustun ko'rinishida bajaring", '7 548 × 6', '45288', ['Birliklardan boshlaymiz: 8 · 6 = 48, 4 · 6 + 4 = 28, 5 · 6 + 2 = 32, 7 · 6 + 3 = 45', 'Javob: 45 288'], COLUMN),
    e(T.amal, 3, "✖️ Ko'paytirishni ustun ko'rinishida bajaring", '84 067 × 7', '588469', ['7 · 7 = 49, 6 · 7 + 4 = 46, 0 · 7 + 4 = 4, 4 · 7 = 28, 8 · 7 + 2 = 58', 'Javob: 588 469'], COLUMN),
    n(T.amal, 3, '🧮 Ifodaning qiymatini toping: 387 452 · 6 + 4 076 · 5', '2345092', '', ['387 452 · 6 = 2 324 712', '4 076 · 5 = 20 380', '2 324 712 + 20 380 = 2 345 092'], ORDER),
    n(T.masala, 3, "💶 Iroda 6 yevro va 4 funt sterlingni so'mga almashtirdi. Kurs: 1 yevro — 13 450 so'm, 1 funt — 15 820 so'm. U necha so'm oldi?", '143980', "so'm",
      ["6 · 13 450 = 80 700 so'm", "4 · 15 820 = 63 280 so'm", "Jami: 143 980 so'm"]),
    n(T.masala, 3, "💴 Madina 9 Yaponiya iyenasi, Aziza 6 Rossiya rubli sotib oldi. Kurs: 1 iyena — 82 so'm, 1 rubl — 138 so'm. Ulardan biri ikkinchisidan necha so'm ko'p sarflagan?", '90', "so'm",
      ["Madina: 9 · 82 = 738 so'm", "Aziza: 6 · 138 = 828 so'm", "Aziza 828 − 738 = 90 so'm ko'p sarflagan"]),
    n(T.amal, 3, '🧮 Amallar tartibiga rioya qilib hisoblang: (318 645 + 81 355) : 800 + 306 418 · 7', '2145426', '',
      ['Qavs ichi: 318 645 + 81 355 = 400 000', '400 000 : 800 = 500', '306 418 · 7 = 2 144 926', '500 + 2 144 926 = 2 145 426'], FULL),
    n(T.sonlar, 2, "🧩 Xona qo'shiluvchilari yig'indisi qaysi sonni beradi? 2 000 000 + 30 000 + 400 + 5", '2030405', '', ["Yuz minglik, minglik va o'nlik yo'q — o'rniga 0", '2 030 405'], CLASSES),
    n(T.amal, 3, '🧮 Hisoblang: 214 536 · 3 − 8 457 · 6', '592866', '', ['214 536 · 3 = 643 608', '8 457 · 6 = 50 742', '643 608 − 50 742 = 592 866'], ORDER),
    n(T.mantiq, 3, "🧠 Uchta qatordagi sonlar bir xil qoida bilan bog'langan. 1-qator: 3, 5, 17. 2-qator: 4, 6, 26. 3-qator: 5, 7, ?. ? o'rniga qaysi son?", '37', '',
      ["Uchinchi son = birinchi ikkitasining ko'paytmasi + 2: 3 · 5 + 2 = 17, 4 · 6 + 2 = 26", '5 · 7 + 2 = 37']),
    s(T.mantiq, 3, '🔢 Qonuniyatni toping va oxirgi katakchani to\'ldiring', '81; 27; 9; 3; ?', '1', ['Har bir son oldingisidan 3 marta kichik', '3 : 3 = 1']),
    n(T.mantiq, 3, "▭ Rasmda nechta to'rtburchak bor? (Kvadratlar ham to'rtburchak hisoblanadi.)", '9', 'ta',
      ['1 katakli: 4 ta', '2 katakli: 4 ta (gorizontal 2, vertikal 2)', '4 katakli (butun shakl): 1 ta', '4 + 4 + 1 = 9'], { rasm: pic('t20-q23', grid(2, 2, 100, 80)), ...COUNT }),
    s(T.mantiq, 3, "🪞 Devordagi soat ko'zguda 3:40 ni ko'rsatayotgandek ko'rinmoqda (soat yuzida raqamlar yo'q, tepada — 12). Haqiqatda soat necha?", '?; :; ?', '8; 20',
      ["Ko'zguda strelkalar chap-o'ng almashadi", 'Haqiqiy vaqt = 12:00 − 3:40', '11:60 − 3:40 = 8:20']),
    n(T.mantiq, 3, "♟ Sinfda 25 nafar o'quvchi bor. 17 nafari shaxmat, 16 nafari shashka o'ynaydi. Har bir o'quvchi kamida bitta o'yinni o'ynaydi. Nechta o'quvchi ikkala o'yinni ham o'ynaydi?", '8', 'ta',
      ['17 + 16 = 33', 'Ikkalasini o\'ynaydiganlar ikki marta sanalgan: 33 − 25 = 8'], { izoh: "Ikki guruhni qo'shib, umumiy sondan ayir — ortig'i ikkalasida!" }),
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

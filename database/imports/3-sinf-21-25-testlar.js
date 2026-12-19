// 3-sinf, 21-test (29-dars) … 25-test (33-dars) — takrorlash testlari.
// «Ustoz Shogird maktabi» kitobchalaridagi savol turlari asosida tuzilgan: savollar aynan o'sha emas,
// mavzusi va turi bir xil, taxminan 15% qiyinroq (qo'shimcha qadam, teskari savol, «tuzoq» raqamlar).
// Narx va kurslar masala uchun o'ylab topilgan. Hammasi ochiq javobli. Javoblar va yechimlar tekshirilgan;
// yuklagich (yukla-3-sinf.js) admin nomidan tasdiqlaydi. So'zli javoblar raqam bilan so'raladi.
'use strict';
const { SHEET_HEADER } = require('../../server/services/questions');
const { pic, grid, fan, net, kids, KID_COLORS } = require('./pic');

const TESTS = {
  21: '21-test: 29-dars takrorlash', 22: '22-test: 30-dars takrorlash', 23: '23-test: 31-dars takrorlash',
  24: '24-test: 32-dars takrorlash', 25: '25-test: 33-dars takrorlash',
};
const T = {
  sonlar: "Ko'p xonali sonlar", amal: "Ko'paytirish va bo'lish", kasr: 'Kasr tushunchasi', tenglama: 'Tenglamalar',
  olchov: "O'lchov birliklari", masala: 'Murakkab matnli masalalar', mantiq: 'Mantiqiy fikrlash',
};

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
const COLUMN = { izoh: 'Birliklardan boshla va xotirada qolganni unutma!' };
const ROUND = { izoh: "Avval nollarsiz ko'paytir, keyin hamma nollarni oxiriga qo'sh!" };
const WEEK = 'Hafta kunlari raqamlangan: Dushanba — 1, Seshanba — 2, Chorshanba — 3, Payshanba — 4, Juma — 5, Shanba — 6, Yakshanba — 7.';
const LIAR = { izoh: "Har birini navbat bilan «sindirgan» deb faraz qil va tekshir!" };
const BACK = { izoh: 'Oxiridan boshla va har bir amalni teskarisiga almashtir!' };
const AGE = { izoh: "Yillar o'tsa ham yoshlar farqi o'zgarmaydi!" };
const PAGES = { izoh: 'Bir, ikki va uch xonali betlarni alohida sana!' };

const Q = {
  21: [
    e(T.amal, 2, '🧮 Ifodaning qiymatini toping', '8 × 6 − 6 × 6 + 72 : 9', '20', ['8 × 6 = 48, 6 × 6 = 36, 72 : 9 = 8', '48 − 36 = 12', '12 + 8 = 20'], ORDER),
    n(T.olchov, 3, "📐 To'g'ri to'rtburchakning perimetri 54 sm, eni 9 sm. Uning yuzini toping.", '162', 'sm²', ["Uzunlik va en yig'indisi: 54 : 2 = 27 sm", 'Uzunligi: 27 − 9 = 18 sm', 'S = 18 · 9 = 162 sm²']),
    n(T.olchov, 2, '📏 7 m 7 sm + 2 m 95 sm = ? sm', '1002', 'sm', ['7 m 7 sm = 707 sm (770 emas!)', '2 m 95 sm = 295 sm', '707 + 295 = 1 002 sm']),
    n(T.kasr, 2, "🍰 340 ning $\\frac{1}{10}$ qismi va $\\frac{1}{4}$ qismi yig'indisini toping.", '119', '', ['340 : 10 = 34', '340 : 4 = 85', '34 + 85 = 119']),
    s(T.olchov, 2, '🔔 Dars soat 14:35 da boshlanib, 185 daqiqa davom etdi. U soat nechada tugadi?', '?; :; ?', '17; 40', ['185 daqiqa = 3 soat 5 daqiqa', '14:35 + 3 soat = 17:35', '17:35 + 5 daqiqa = 17:40'], TIME),
    n(T.masala, 3, "📚 Do'konda 735 ta kitob bor edi. Birinchi kuni 248 ta, ikkinchi kuni undan 69 ta kam, uchinchi kuni 115 ta kitob sotildi. Nechta kitob qoldi?", '193', 'ta',
      ['2-kun: 248 − 69 = 179', 'Sotildi: 248 + 179 + 115 = 542', 'Qoldi: 735 − 542 = 193'], CAREFUL),
    n(T.mantiq, 3, "🤝 11 nafar do'st uchrashdi va har biri qolganlari bilan bir martadan qo'l siqib salomlashdi. Jami nechta qo'l siqish bo'ldi?", '55', 'ta',
      ["Har biri 10 kishi bilan ko'rishadi: 11 · 10 = 110", "Har bir qo'l siqish ikki marta sanaldi: 110 : 2 = 55"], { izoh: 'Har bir juftlik bir marta sanaladi — takrorlama!' }),
    n(T.mantiq, 3, '🐔🐰 Hovlida tovuqlar va quyonlar bor: jami 26 ta bosh va 80 ta oyoq. Tovuqlar nechta?', '12', 'ta',
      ["Hammasi tovuq bo'lsa: 26 · 2 = 52 ta oyoq", 'Ortiqcha oyoqlar: 80 − 52 = 28 — quyonlar: 28 : 2 = 14 ta', 'Tovuqlar: 26 − 14 = 12 ta'], { izoh: "Savolni diqqat bilan o'qi: tovuqlar so'ralyapti!" }),
    n(T.masala, 3, "👨‍👦 Ota 41 yoshda, o'g'li 5 yoshda. Necha yildan keyin ota o'g'lidan 4 marta katta bo'ladi?", '7', 'yil',
      ['Yoshlar farqi doim 36 yil', "Ota 4 marta katta bo'lsa, farq o'g'il yoshining 3 baravari: 36 : 3 = 12", "O'g'il 12 yoshda bo'ladi: 12 − 5 = 7 yildan keyin"], AGE),
    n(T.mantiq, 3, '📖 Kitob betlari 1 dan 236 gacha raqamlab chiqildi. Hammasi bo\'lib nechta raqam yozilgan?', '600', 'ta',
      ['1–9-betlar: 9 ta raqam', '10–99-betlar: 90 · 2 = 180 ta', '100–236-betlar: 137 · 3 = 411 ta', 'Jami: 9 + 180 + 411 = 600'], PAGES),
    e(T.amal, 2, "✖️ Ko'paytirishni ustun ko'rinishida bajaring", '3 487 × 5', '17435', ['7 · 5 = 35, 8 · 5 + 3 = 43, 4 · 5 + 4 = 24, 3 · 5 + 2 = 17', 'Javob: 17 435'], COLUMN),
    e(T.amal, 2, "✖️ Ko'paytirishni ustun ko'rinishida bajaring", '58 306 × 4', '233224', ['6 · 4 = 24, 0 · 4 + 2 = 2, 3 · 4 = 12, 8 · 4 + 1 = 33, 5 · 4 + 3 = 23', 'Javob: 233 224'], COLUMN),
    n(T.amal, 2, '🧩 Hisoblang: (5 000 + 300 + 20 + 9) · 6 = ?', '31974', '', ['5 000 · 6 = 30 000', '300 · 6 = 1 800', '20 · 6 = 120, 9 · 6 = 54', '30 000 + 1 800 + 120 + 54 = 31 974']),
    n(T.masala, 3, "👕 Internet-do'kondagi ko'ylak 12 dollar turadi. Dollar kursi 12 480 so'mdan 12 730 so'mga oshdi. Ko'ylakning so'mdagi narxi qanchaga oshdi?", '3000', "so'm",
      ["Har bir dollar: 12 730 − 12 480 = 250 so'm qimmatladi", "12 dollar: 250 · 12 = 3 000 so'm"]),
    n(T.olchov, 2, '💶 Bir yevroda 100 yevrosent bor. 2 750 yevroda nechta yevrosent bor?', '275000', 'sent', ['2 750 · 100 = 275 000 sent']),
    n(T.sonlar, 3, '🔢 3 000 000 + 50 000 + 700 + 8 sonini raqamlar bilan yozing. Bu sonda nechta nol bor?', '3', 'ta',
      ['Son: 3 050 708', 'Raqamlari: 3, 0, 5, 0, 7, 0, 8', 'Nollar: 3 ta'], CLASSES),
    n(T.amal, 3, '🧮 Amallar tartibiga rioya qilib hisoblang: 86 504 − (47 819 + 2 965 · 4) + 8 · 6 437 · 3', '181313', '',
      ['Qavs ichi: 2 965 · 4 = 11 860, 47 819 + 11 860 = 59 679', '8 · 6 437 · 3 = 154 488', '86 504 − 59 679 = 26 825', '26 825 + 154 488 = 181 313'], FULL),
    n(T.masala, 3, "🐷 Aziza 428 000 so'm qog'oz pul, 57 000 so'm tanga va 12 dollar yig'di. Kurs: 1 dollar = 12 650 so'm. U so'm hisobida jami qancha pul yig'gan?", '636800', "so'm",
      ["12 dollar: 12 · 12 650 = 151 800 so'm", "So'mda: 428 000 + 57 000 = 485 000", "Jami: 485 000 + 151 800 = 636 800 so'm"], CAREFUL),
    e(T.amal, 2, "✖️ Ko'paytirishni ustun ko'rinishida bajaring", '64 709 × 8', '517672', ['9 · 8 = 72, 0 · 8 + 7 = 7, 7 · 8 = 56, 4 · 8 + 5 = 37, 6 · 8 + 3 = 51', 'Javob: 517 672'], COLUMN),
    e(T.amal, 3, "✖️ Ko'paytirishni ustun ko'rinishida bajaring", '305 806 × 6', '1834836', ['6 · 6 = 36, 0 · 6 + 3 = 3, 8 · 6 = 48, 5 · 6 + 4 = 34, 0 · 6 + 3 = 3, 3 · 6 = 18', 'Javob: 1 834 836'], COLUMN),
    s(T.mantiq, 3, '⭕ Doiralardagi sonlar qonuniyat bilan yozilgan. Oxirgi doirada qaysi son bo\'lishi kerak?', '4; 9; 19; 39; ?', '79', ['Har bir son oldingisining 2 baravaridan 1 ta ko\'p: 4 · 2 + 1 = 9, 9 · 2 + 1 = 19', '39 · 2 + 1 = 79']),
    s(T.mantiq, 3, '🔢 Qonuniyatni toping va oxirgi katakchani to\'ldiring', '1; 8; 27; 64; ?', '125', ['1 = 1 · 1 · 1, 8 = 2 · 2 · 2, 27 = 3 · 3 · 3, 64 = 4 · 4 · 4', '5 · 5 · 5 = 125'], { izoh: "Har bir sonni bir xil uchta sonning ko'paytmasi deb ko'r!" }),
    n(T.mantiq, 3, '🔺 Rasmda nechta uchburchak bor?', '18', 'ta',
      ['Uchidan chiqqan 4 ta chiziqdan ikkitasini 6 xil usulda tanlash mumkin', 'Har bir gorizontal chiziq (3 ta: ichkaridagi 2 tasi va asos) bilan ular uchburchak hosil qiladi', '6 · 3 = 18'],
      { rasm: pic('t21-q23', fan([127, 233], [100, 160])), ...COUNT }),
    n(T.mantiq, 3, "🧊 27 ta bir xil kubikdan 3 × 3 × 3 katta kub yig'ildi. Keyin katta kubning har bir burchagidagi kubik olib tashlandi. Nechta kubik qoldi?", '19', 'ta',
      ['Katta kubda 8 ta burchak bor', '27 − 8 = 19 ta'], { izoh: 'Kubning nechta burchagi borligini sanab ko\'r!' }),
    n(T.mantiq, 3, "📏 Besh do'st bo'y o'lchashdi: Sardor Bekzoddan past; Aziz Validan baland; Bekzod Validan past; Sardor Nodiradan baland. Eng pasti kim? Raqamini yozing: Sardor — 1, Bekzod — 2, Aziz — 3, Vali — 4, Nodira — 5.", '5', '',
      ['Aziz > Vali > Bekzod > Sardor', 'Sardor > Nodira', 'Eng pasti — Nodira (5)'], CAREFUL),
  ],
  22: [
    e(T.amal, 2, '🧮 Ifodaning qiymatini toping', '47 + 9 × 8 − 35 : 7', '114', ['9 × 8 = 72, 35 : 7 = 5', '47 + 72 = 119', '119 − 5 = 114'], ORDER),
    n(T.olchov, 3, '🟦 Kvadratning yuzi 144 sm². Uning perimetrini toping.', '48', 'sm', ['Qaysi son o\'ziga ko\'paytirilsa 144? 12 · 12 = 144 — tomoni 12 sm', 'P = 4 · 12 = 48 sm']),
    n(T.olchov, 2, '⚖️ 6 kg 22 g + 3 kg 989 g = ? g', '10011', 'g', ['6 kg 22 g = 6 022 g (6 220 emas!)', '3 kg 989 g = 3 989 g', '6 022 + 3 989 = 10 011 g']),
    n(T.kasr, 3, "🍰 66 ning $\\frac{4}{6}$ qismi 45 ning $\\frac{3}{5}$ qismidan qancha ko'p?", '17', '', ['66 : 6 · 4 = 44', '45 : 5 · 3 = 27', '44 − 27 = 17']),
    s(T.olchov, 2, '⏳ 285 daqiqa necha soat necha daqiqa bo\'ladi? Kataklarni to\'ldiring.', '?; soat; ?; daqiqa', '4; 45', ['4 soat = 240 daqiqa', '285 − 240 = 45 daqiqa'], TIME),
    n(T.masala, 3, "✏️ 7 ta qutida 8 tadan, 5 ta qutida 12 tadan qalam bor. Hamma qalamlarni 4 ta sinfga teng bo'lib berishdi. Har bir sinfga nechta qalam tegdi?", '29', 'ta',
      ['7 · 8 = 56', '5 · 12 = 60', 'Jami: 116', '116 : 4 = 29'], CAREFUL),
    n(T.mantiq, 3, "🌳 Uzunligi 45 m bo'lgan yo'lakning bir chetiga boshidan oxirigacha har 5 m dan daraxt ekildi. Keyin har ikki qo'shni daraxt o'rtasiga bittadan gul ekildi. Jami nechta daraxt va gul ekildi?", '19', 'ta',
      ['Oraliqlar: 45 : 5 = 9 ta', "Daraxtlar: 9 + 1 = 10 ta", 'Gullar har oraliqqa bittadan: 9 ta', 'Jami: 10 + 9 = 19'], { izoh: "Rasm chiz: daraxtlar va oraliqlar soni farq qiladi!" }),
    n(T.mantiq, 3, '🍎 Ikki savatda jami 96 ta olma bor. Birinchi savatdan ikkinchisiga 14 ta olma olinsa, ikkinchisida birinchisidagidan 8 ta ko\'p bo\'ladi. Dastlab birinchi savatda nechta olma bo\'lgan?', '58', 'ta',
      ["Olib o'tilgandan keyin: birinchisida (96 − 8) : 2 = 44 ta", 'Dastlab: 44 + 14 = 58 ta'], { izoh: 'Oxiridan boshlab o\'yla!' }),
    n(T.mantiq, 2, "🧍 Malika navbatda oldindan sanaganda 11-o'rinda, orqadan sanaganda 15-o'rinda turibdi. Navbatda nechta kishi bor?", '25', 'ta', ['Oldida 10 kishi, orqasida 14 kishi', '10 + 14 + 1 = 25'], { izoh: "Malikani ikki marta sanab qo'yma!" }),
    n(T.mantiq, 3, `📅 ${WEEK} Bugun dushanba. 300 kundan keyin haftaning qaysi kuni bo'ladi? Raqamini yozing.`, '7', '',
      ["300 = 42 · 7 + 6 — 42 ta to'liq hafta va yana 6 kun", 'Dushanbadan 6 kun keyin — yakshanba', 'Yakshanba — 7'], { izoh: '7 kunlik to\'liq haftalarni tashlab yubor!' }),
    n(T.amal, 2, "🔟 Namunaga qarab ko'paytiring: 32 · 12 = 32 · (10 + 2) = 320 + 64 = 384. 43 · 32 = 43 · (30 + 2) = ?", '1376', '', ['43 · 30 = 1 290', '43 · 2 = 86', '1 290 + 86 = 1 376']),
    e(T.amal, 3, "✖️ Ko'paytirishni ustun ko'rinishida bajaring", '67 × 58', '3886', ['67 · 8 = 536', '67 · 50 = 3 350', '536 + 3 350 = 3 886'], COLUMN),
    n(T.masala, 2, "🏠 Oila har oyda 38 000 so'm qarz to'laydi. 1 yil 6 oy davomida qancha to'laydi?", '684000', "so'm", ['1 yil 6 oy = 12 + 6 = 18 oy', "38 000 · 18 = 684 000 so'm"], CAREFUL),
    e(T.amal, 3, "✖️ Ko'paytirishni ustun ko'rinishida bajaring", '47 × 56', '2632', ['47 · 6 = 282', '47 · 50 = 2 350', '282 + 2 350 = 2 632'], COLUMN),
    e(T.amal, 3, "✖️ Ko'paytirishni ustun ko'rinishida bajaring", '93 × 27', '2511', ['93 · 7 = 651', '93 · 20 = 1 860', '651 + 1 860 = 2 511'], COLUMN),
    n(T.olchov, 2, "📐 Xonaning uzunligi 19 m, eni undan 4 m kam. Xonaning yuzi qancha?", '285', 'm²', ['Eni: 19 − 4 = 15 m', 'S = 19 · 15 = 285 m²']),
    n(T.mantiq, 3, "🎬 2 ta katta odam va 3 ta bola uchun kino chiptasi 140 000 so'm. Kattalar chiptasi bolalarnikidan 2 marta qimmat. 3 ta katta va 4 ta bola uchun qancha to'lanadi?", '200000', "so'm",
      ['Katta chipta = 2 ta bola chiptasi: 2 katta + 3 bola = 7 ta bola chiptasi', "Bola chiptasi: 140 000 : 7 = 20 000 so'm, katta — 40 000 so'm", "3 · 40 000 + 4 · 20 000 = 200 000 so'm"], { izoh: 'Katta chiptani ikkita bola chiptasi deb hisobla!' }),
    n(T.masala, 3, "📱 Planshetni birdaniga 348 dollarga yoki 12 oy davomida oyiga 33 dollardan to'lab olish mumkin. Birdaniga to'lansa, necha dollar tejaladi?", '48', 'dollar',
      ["Muddatli to'lov: 12 · 33 = 396 dollar", '396 − 348 = 48 dollar']),
    n(T.amal, 3, "✅ Qaysi taqqoslash to'g'ri? Raqamini yozing. 1) 857 · 14 > 857 · 19   2) 624 · 38 < 624 · 41   3) 516 : 4 > 516 · 2   4) 619 + 387 > 3 · 402", '2', '',
      ['1) Bir xil son 14 ga ko\'paytirilsa, 19 ga ko\'paytirilganidan kichik — noto\'g\'ri', '2) 38 < 41 — to\'g\'ri ✔', '3) Bo\'lsak kamayadi, ko\'paytirsak ortadi — noto\'g\'ri', '4) 1 006 < 1 206 — noto\'g\'ri']),
    n(T.amal, 2, '🧮 Ifodaning qiymatini toping: 84 · 6 + 17 · 4', '572', '', ['84 · 6 = 504', '17 · 4 = 68', '504 + 68 = 572'], ORDER),
    s(T.mantiq, 3, '⭕ Doiralardagi sonlar qonuniyat bilan yozilgan. Oxirgi doirada qaysi son bo\'lishi kerak?', '2; 5; 11; 23; 47; ?', '95', ['Har bir son oldingisining 2 baravaridan 1 ta ko\'p', '47 · 2 + 1 = 95']),
    s(T.mantiq, 3, '🔢 Qonuniyatni toping va oxirgi katakchani to\'ldiring', '100; 91; 83; 76; 70; ?', '65', ['Ayirmalar: 9, 8, 7, 6 — har safar 1 ga kamayadi', 'Keyingi ayirma 5: 70 − 5 = 65']),
    n(T.mantiq, 3, "▭ Rasmda nechta to'rtburchak bor? (Kvadratlar ham to'rtburchak hisoblanadi.)", '18', 'ta',
      ['1 katakli: 6 ta, 2 katakli: 7 ta (gorizontal 3, vertikal 4)', '3 katakli (ustun): 2 ta, 2×2: 2 ta', 'Butun shakl: 1 ta', '6 + 7 + 2 + 2 + 1 = 18'], { rasm: pic('t22-q23', grid(2, 3)), ...COUNT }),
    n(T.mantiq, 3, '🎲 Rasmdagi yoyilmadan kub yasaldi. 3 raqamli yoq qarshisida qaysi raqam bo\'ladi?', '6', '',
      ["O'rta qatordagi 4 ta yoq (2, 3, 5, 6) kubni aylanib o'raydi", 'Bu qatorda bittadan keyingi yoqlar qarama-qarshi: 2 va 5, 3 va 6', '4 va 1 — tepa va past'],
      { rasm: pic('t22-q24', net([[1, 0, '4'], [0, 1, '2'], [1, 1, '3'], [2, 1, '5'], [3, 1, '6'], [3, 2, '1']])) }),
    n(T.mantiq, 3, "🏺 Uch bola o'ynayotganda guldon sindi. Bolalarning gaplari rasmda berilgan. Ulardan faqat bittasi yolg'on gapirdi. Guldonni kim sindirgan? Raqamini yozing: Madina — 1, Kamol — 2, Jasur — 3.", '1', '',
      ["Madina sindirgan bo'lsa: faqat Madina yolg'on gapirgan ✔", "Kamol sindirgan bo'lsa: Kamol va Jasur yolg'on — mos emas", "Jasur sindirgan bo'lsa: Kamol va Jasur yolg'on — mos emas"],
      { rasm: pic('t22-q25', kids([['Madina', KID_COLORS[0], '«Men sindirmadim.»'], ['Kamol', KID_COLORS[1], '«Madina sindirdi.»'], ['Jasur', KID_COLORS[2], '«Madina sindirdi.»']])), ...LIAR }),
  ],
  23: [
    e(T.amal, 2, '🧮 Ifodaning qiymatini toping', '(18 + 27) × 4 − 63 : 9', '173', ['Qavs ichi: 18 + 27 = 45', '45 × 4 = 180, 63 : 9 = 7', '180 − 7 = 173'], FULL),
    n(T.olchov, 3, "📐 To'g'ri to'rtburchakning yuzi 120 sm², uzunligi 12 sm. Uning perimetrini toping.", '44', 'sm', ['Eni: 120 : 12 = 10 sm', 'P = 2 · (12 + 10) = 44 sm']),
    n(T.olchov, 2, '⏱ 4 soat 55 daqiqa − 2 soat 48 daqiqa = ? daqiqa', '127', 'daqiqa', ['4 soat 55 daqiqa = 295 daqiqa', '2 soat 48 daqiqa = 168 daqiqa', '295 − 168 = 127 daqiqa'], TIME),
    n(T.kasr, 2, '🍕 Hisoblang: $\\frac{11}{12} - \\frac{4}{12} + \\frac{1}{12} = ?$  (javobni kasr ko\'rinishida yozing, masalan 1/12)', '8/12', '', ['Maxrajlari teng — faqat suratlar bilan ishlaymiz', '11 − 4 + 1 = 8', 'Javob: 8/12']),
    s(T.olchov, 2, '🎻 Konsert soat 19:45 da boshlanib, 155 daqiqa davom etdi. U soat nechada tugadi?', '?; :; ?', '22; 20', ['155 daqiqa = 2 soat 35 daqiqa', '19:45 + 2 soat = 21:45', '21:45 + 35 daqiqa = 22:20'], TIME),
    n(T.masala, 2, "👥 72 nafar o'quvchini teng 4 ta guruhga bo'lishdi, keyin har bir guruhni teng 3 ta jamoaga bo'lishdi. Har bir jamoada nechta o'quvchi bor?", '6', 'ta', ['Har bir guruhda: 72 : 4 = 18', 'Har bir jamoada: 18 : 3 = 6']),
    n(T.masala, 3, "👨‍👦 O'g'il 12 yoshda, ota undan 28 yosh katta. Necha yildan keyin ota o'g'lidan 2 marta katta bo'ladi?", '16', 'yil',
      ['Yoshlar farqi doim 28 yil', "Ota 2 marta katta bo'lsa, o'g'il yoshi farqqa teng: 28 yosh", '28 − 12 = 16 yildan keyin'], AGE),
    n(T.mantiq, 3, `📅 ${WEEK} Bugun shanba. 500 kundan keyin haftaning qaysi kuni bo'ladi? Raqamini yozing.`, '2', '',
      ["500 = 71 · 7 + 3 — 71 ta to'liq hafta va yana 3 kun", 'Shanbadan 3 kun keyin: yakshanba, dushanba, seshanba', 'Seshanba — 2'], { izoh: '7 kunlik to\'liq haftalarni tashlab yubor!' }),
    n(T.mantiq, 3, "🤔 Lola bir son o'yladi. Uni 5 ga ko'paytirdi, natijaga 19 ni qo'shdi, hosil bo'lgan sonni 3 ga bo'ldi va 8 ni ayirdi. 15 chiqdi. Lola qaysi sonni o'ylagan?", '10', '',
      ['Oxiridan teskari amallar: 15 + 8 = 23', '23 · 3 = 69', '69 − 19 = 50', '50 : 5 = 10'], BACK),
    n(T.mantiq, 3, "⚖️ Tarozilar muvozanatda: 2 ta tarvuz = 3 ta qovun, 1 ta qovun = 8 ta o'rik. 1 ta tarvuz nechta o'rikka teng?", '12', 'ta',
      ["3 ta qovun = 3 · 8 = 24 ta o'rik", "2 ta tarvuz = 24 ta o'rik", "1 ta tarvuz = 24 : 2 = 12 ta o'rik"]),
    e(T.amal, 3, "✖️ Ko'paytirishni ustun ko'rinishida bajaring", '206 037 × 42', '8653554', ['206 037 · 2 = 412 074', '206 037 · 40 = 8 241 480', '412 074 + 8 241 480 = 8 653 554'], COLUMN),
    e(T.amal, 3, "✖️ Ko'paytirishni bajaring", '480 025 × 36', '17280900', ['480 025 · 6 = 2 880 150', '480 025 · 30 = 14 400 750', '2 880 150 + 14 400 750 = 17 280 900'], COLUMN),
    n(T.masala, 2, "🧺 Iste'mol savatidagi mahsulotlar narxi: 85 400, 215 000, 148 600, 79 000, 56 500, 61 300 va 82 200 so'm. Savatning umumiy qiymatini aniqlang.", '728000', "so'm",
      ['Yaxlit sonlar chiqadigan juftlarni qo\'shamiz: 85 400 + 148 600 = 234 000', '56 500 + 61 300 + 82 200 = 200 000', '215 000 + 79 000 = 294 000', "234 000 + 200 000 + 294 000 = 728 000 so'm"], { izoh: "Yig'indisi yaxlit son chiqadigan juftlarni top!" }),
    n(T.amal, 3, '🧮 Amallar tartibiga rioya qilib hisoblang: 31 457 · 24 + 18 · (36 750 + 14 250) − (54 382 − 32 157)', '1650743', '',
      ['31 457 · 24 = 754 968', '36 750 + 14 250 = 51 000, 18 · 51 000 = 918 000', '54 382 − 32 157 = 22 225', '754 968 + 918 000 − 22 225 = 1 650 743'], FULL),
    n(T.masala, 3, "💡 Aprelda kommunal xizmatlar uchun 136 000 so'm to'landi. Iyunda apreldan 28 000 so'm arzon, fevralda esa apreldan 47 000 so'm qimmat to'landi. Iyun va fevral oylaridagi to'lov jami qancha?", '291000', "so'm",
      ["Iyun: 136 000 − 28 000 = 108 000", "Fevral: 136 000 + 47 000 = 183 000", "Jami: 108 000 + 183 000 = 291 000 so'm"], CAREFUL),
    n(T.mantiq, 3, '🐻 4 ta katta ayiq va 2 ta ayiqchaga haftasiga 50 kg olma beriladi. Ayiqcha katta ayiqdan 2 marta kam yeydi. Katta ayiqlar jami necha kg olma yeydi?', '40', 'kg',
      ['Ayiqcha 1 ulush, katta ayiq 2 ulush yeydi', 'Ulushlar: 4 · 2 + 2 · 1 = 10 ta, bir ulush: 50 : 10 = 5 kg', 'Katta ayiqlar: 4 · 2 · 5 = 40 kg'], { izoh: 'Ayiqcha ulushini 1 qism deb ol!' }),
    n(T.amal, 3, '🧮 Amallar tartibi bo\'yicha hisoblang: 35 · (28 400 − 320 · 80) + 5 600 : (68 240 − 85 · 802)', '98080', '',
      ['320 · 80 = 25 600, 28 400 − 25 600 = 2 800, 35 · 2 800 = 98 000', '85 · 802 = 68 170, 68 240 − 68 170 = 70', '5 600 : 70 = 80', '98 000 + 80 = 98 080'], FULL),
    n(T.masala, 3, "🍲 Bir kishiga kunlik ovqat uchun 38 450 so'm kerak. Qish faslida (dekabr — 31, yanvar — 31, fevral — 28 kun) qancha pul sarflanadi?", '3460500', "so'm",
      ['Qish: 31 + 31 + 28 = 90 kun', "38 450 · 90 = 3 460 500 so'm"]),
    e(T.amal, 3, "✖️ Ko'paytirishni bajaring", '600 783 × 27', '16221141', ['600 783 · 7 = 4 205 481', '600 783 · 20 = 12 015 660', '4 205 481 + 12 015 660 = 16 221 141'], COLUMN),
    e(T.amal, 3, "✖️ Ko'paytirishni bajaring", '473 092 × 35', '16558220', ['473 092 · 5 = 2 365 460', '473 092 · 30 = 14 192 760', '2 365 460 + 14 192 760 = 16 558 220'], COLUMN),
    s(T.mantiq, 3, '⭕ Doiralardagi sonlar qonuniyat bilan yozilgan. Oxirgi doirada qaysi son bo\'lishi kerak?', '3; 4; 6; 9; 13; ?', '18', ['Ayirmalar: 1, 2, 3, 4 — har safar 1 ga ortadi', 'Keyingi ayirma 5: 13 + 5 = 18']),
    s(T.mantiq, 3, '🔢 Qonuniyatni toping va oxirgi katakchani to\'ldiring', '2; 6; 18; 54; ?', '162', ['Har bir son oldingisidan 3 marta katta', '54 · 3 = 162']),
    n(T.mantiq, 3, '🔺 Rasmda nechta uchburchak bor?', '18', 'ta',
      ['Uchidan chiqqan 4 ta chiziqdan ikkitasini 6 xil usulda tanlash mumkin', 'Har bir gorizontal chiziq (3 ta: ichkaridagi 2 tasi va asos) bilan ular uchburchak hosil qiladi', '6 · 3 = 18'],
      { rasm: pic('t23-q23', fan([140, 220], [87, 153])), ...COUNT }),
    s(T.mantiq, 3, "🪞 Devordagi soat ko'zguda 9:35 ni ko'rsatayotgandek ko'rinmoqda (soat yuzida raqamlar yo'q, tepada — 12). Haqiqatda soat necha?", '?; :; ?', '2; 25',
      ["Ko'zguda strelkalar chap-o'ng almashadi", 'Haqiqiy vaqt = 12:00 − 9:35', '11:60 − 9:35 = 2:25']),
    n(T.mantiq, 3, "♟ Sinfda 31 nafar o'quvchi bor. 17 nafari shaxmat, 16 nafari shashka o'ynaydi, 5 nafari esa ikkalasini ham o'ynaydi. Nechta o'quvchi hech qaysi o'yinni o'ynamaydi?", '3', 'ta',
      ["Kamida bittasini o'ynaydi: 17 + 16 − 5 = 28", "Hech birini o'ynamaydi: 31 − 28 = 3"], { izoh: "Ikkalasini o'ynaydiganlar ikki marta sanalganini unutma!" }),
  ],
  24: [
    e(T.amal, 2, '🧮 Ifodaning qiymatini toping', '9 × 7 − 6 × 3 + 54 : 9', '51', ['9 × 7 = 63, 6 × 3 = 18, 54 : 9 = 6', '63 − 18 = 45', '45 + 6 = 51'], ORDER),
    n(T.olchov, 2, '🔺 Uchburchakning perimetri 48 sm. Bir tomoni 15 sm, ikkinchisi undan 2 sm qisqa. Uchinchi tomoni necha santimetr?', '20', 'sm', ['Ikkinchi tomon: 15 − 2 = 13 sm', 'Uchinchi tomon: 48 − 15 − 13 = 20 sm']),
    n(T.olchov, 2, '🛣 5 km 85 m − 1 km 960 m = ? m', '3125', 'm', ['5 km 85 m = 5 085 m (5 850 emas!)', '1 km 960 m = 1 960 m', '5 085 − 1 960 = 3 125 m']),
    n(T.kasr, 2, '🍫 Butunning $\\frac{4}{7}$ qismi 36 ga teng. Butunni toping.', '63', '', ['Bitta qism ($\\frac{1}{7}$): 36 : 4 = 9', 'Butun — 7 ta qism: 9 · 7 = 63'], { izoh: 'Avval bitta qismini top!' }),
    s(T.olchov, 2, '⏱ 1 soat 50 daqiqa + 2 soat 35 daqiqa = ? Kataklarni to\'ldiring.', '?; soat; ?; daqiqa', '4; 25', ['Soatlar: 1 + 2 = 3 soat', 'Daqiqalar: 50 + 35 = 85 daqiqa = 1 soat 25 daqiqa', 'Jami: 4 soat 25 daqiqa'], TIME),
    n(T.masala, 3, "💰 Azizda 480 so'm bor. Boburda Azizdagidan 3 marta ko'p, Sardorda esa Boburdagidan 560 so'm kam. Uchalasida jami necha so'm bor?", '2800', "so'm",
      ["Bobur: 480 · 3 = 1 440 so'm", "Sardor: 1 440 − 560 = 880 so'm", "Jami: 480 + 1 440 + 880 = 2 800 so'm"], CAREFUL),
    n(T.mantiq, 3, "➕ 2 + 4 + 6 + … + 44 yig'indisini toping.", '506', '', ["Qo'shiluvchilar soni: 44 : 2 = 22 ta", 'Chetlardan juftlaymiz: 2 + 44 = 46 — 11 ta juftlik', '11 · 46 = 506'], { izoh: 'Birinchi va oxirgi sonni juftlab qo\'shib ko\'r!' }),
    n(T.mantiq, 3, '🃏 0, 2, 4, 6 va 8 raqamli 5 ta kartochkadan raqamlari takrorlanmaydigan nechta uch xonali son tuzish mumkin?', '48', 'ta',
      ["Birinchi raqam 0 bo'la olmaydi — 4 xil tanlov", 'Ikkinchi raqam — qolgan 4 tadan biri, uchinchisi — qolgan 3 tadan biri', '4 · 4 · 3 = 48'], { izoh: 'Uch xonali son 0 bilan boshlanmaydi!' }),
    n(T.mantiq, 3, "🎈 Qutida 6 ta qizil, 6 ta ko'k, 6 ta yashil va 6 ta sariq shar bor. Qaramasdan kamida nechta shar olinsa, ular orasida albatta 3 ta bir xil rangli shar bo'ladi?", '9', 'ta',
      ["Eng omadsiz holat: har rangdan 2 tadan — 8 ta shar, hali 3 ta bir xil yo'q", 'Keyingi 9-shar albatta biror rangni 3 taga yetkazadi'], { izoh: 'Eng omadsiz holatni tasavvur qil!' }),
    n(T.mantiq, 3, '🐔🐰 Hovlida tovuqlar va quyonlar bor: jami 30 ta bosh va 84 ta oyoq. Quyonlar nechta?', '12', 'ta',
      ["Hammasi tovuq bo'lsa: 30 · 2 = 60 ta oyoq", 'Ortiqcha oyoqlar: 84 − 60 = 24', 'Har bir quyonda 2 ta ortiqcha oyoq: 24 : 2 = 12 ta'], { izoh: "Tovuq — 2 oyoq, quyon — 4 oyoq. Avval hammasini tovuq deb hisobla!" }),
    e(T.amal, 3, "✖️ Ko'paytirishni ustun ko'rinishida bajaring", '48 048 × 25', '1201200', ['48 048 · 5 = 240 240', '48 048 · 20 = 960 960', '240 240 + 960 960 = 1 201 200'], COLUMN),
    e(T.amal, 3, "✖️ Ko'paytirishni ustun ko'rinishida bajaring", '609 × 347', '211323', ['609 · 7 = 4 263', '609 · 40 = 24 360', '609 · 300 = 182 700', '4 263 + 24 360 + 182 700 = 211 323'], COLUMN),
    n(T.masala, 3, "🏫 Maktab narxi 845 600 so'mdan 120 ta parta va narxi 512 300 so'mdan 15 ta doska sotib oldi. Jami qancha pul to'landi?", '109156500', "so'm",
      ['Partalar: 845 600 · 120 = 101 472 000', 'Doskalar: 512 300 · 15 = 7 684 500', "Jami: 109 156 500 so'm"]),
    n(T.tenglama, 3, 'Tenglamani yeching: (x + 37 418) : 214 = 405', '49252', '', ['x + 37 418 = 405 · 214 = 86 670', 'x = 86 670 − 37 418', 'x = 49 252'], INV),
    n(T.tenglama, 3, 'Tenglamani yeching: (700 000 − y) : 56 = 8 125', '245000', '', ['700 000 − y = 8 125 · 56 = 455 000', 'y = 700 000 − 455 000', 'y = 245 000'], INV),
    n(T.masala, 2, "🖍 Do'kon egasi bittasi 2 845 so'mdan 148 ta marker sotib oldi. Hammasi uchun qancha to'landi?", '421060', "so'm", ["2 845 · 148 = 421 060 so'm"], COLUMN),
    n(T.amal, 2, '🧮 Qulay usulda hisoblang (8 · 125 = 1 000): 8 · 125 · 739 = ?', '739000', '', ['8 · 125 = 1 000', '1 000 · 739 = 739 000']),
    n(T.amal, 2, '🧮 Qulay usulda hisoblang (4 · 25 = 100): 25 · 8 406 · 4 = ?', '840600', '', ["O'rin almashtiramiz: 25 · 4 · 8 406", '100 · 8 406 = 840 600']),
    n(T.masala, 3, "🎁 Taqvim 8 650 so'm turadi, qalam undan 4 275 so'm arzon, daftar esa taqvim va qalam narxlari yig'indisiga teng. Har bir sovg'ada taqvim, qalam va daftar bor. 6 ta sovg'a necha so'm?", '156300', "so'm",
      ["Qalam: 8 650 − 4 275 = 4 375", "Daftar: 8 650 + 4 375 = 13 025", "Bitta sovg'a: 8 650 + 4 375 + 13 025 = 26 050", "6 ta: 26 050 · 6 = 156 300 so'm"], CAREFUL),
    e(T.amal, 3, "✖️ Ko'paytirishni bajaring", '36 418 × 205', '7465690', ['36 418 · 5 = 182 090', '36 418 · 200 = 7 283 600', '182 090 + 7 283 600 = 7 465 690'], COLUMN),
    s(T.mantiq, 3, '⭕ Doiralardagi sonlar qonuniyat bilan yozilgan. Oxirgi doirada qaysi son bo\'lishi kerak?', '5; 7; 11; 19; 35; ?', '67', ['Ayirmalar: 2, 4, 8, 16 — har safar 2 marta ortadi', 'Keyingi ayirma 32: 35 + 32 = 67']),
    s(T.mantiq, 3, '🔢 Qonuniyatni toping va oxirgi katakchani to\'ldiring', '1; 3; 6; 10; 15; ?', '21', ['Ayirmalar: 2, 3, 4, 5 — har safar 1 ga ortadi', 'Keyingi ayirma 6: 15 + 6 = 21']),
    n(T.mantiq, 3, "▭ Rasmda nechta to'rtburchak bor? (Kvadratlar ham to'rtburchak hisoblanadi.)", '10', 'ta',
      ['1 katakli: 4 ta, 2 katakli: 3 ta', '3 katakli: 2 ta, 4 katakli: 1 ta', '4 + 3 + 2 + 1 = 10'], { rasm: pic('t24-q23', grid(4, 1, 100, 80)), ...COUNT }),
    n(T.mantiq, 3, "📦 Quti to'liq kubiklar bilan to'ldirilgan: tagi 5 × 4 kubik, balandligi 3 kubik. Keyin eng ustki qatlamdagi hamma kubiklar olib tashlandi. Qutida nechta kubik qoldi?", '40', 'ta',
      ['Bitta qatlam: 5 · 4 = 20 ta', '3 ta qatlam: 60 ta', 'Ustki qatlam olindi: 60 − 20 = 40 ta']),
    n(T.mantiq, 3, "📏 Besh do'st bo'y o'lchashdi: Lola Azizdan baland; Malika Loladan baland; Aziz Bekzoddan baland; Saida Azizdan past, lekin Bekzoddan baland. Eng pasti kim? Raqamini yozing: Lola — 1, Aziz — 2, Malika — 3, Bekzod — 4, Saida — 5.", '4', '',
      ['Malika > Lola > Aziz', 'Aziz > Saida > Bekzod', 'Eng pasti — Bekzod (4)'], CAREFUL),
  ],
  25: [
    e(T.amal, 2, '🧮 Ifodaning qiymatini toping', '46 + 3 × 9 − 64 : 8', '65', ['3 × 9 = 27, 64 : 8 = 8', '46 + 27 = 73', '73 − 8 = 65'], ORDER),
    n(T.olchov, 3, "📐 To'g'ri to'rtburchakning perimetri 38 sm, uzunligi 13 sm. Uning yuzini toping.", '78', 'sm²', ["Uzunlik va en yig'indisi: 38 : 2 = 19 sm", 'Eni: 19 − 13 = 6 sm', 'S = 13 · 6 = 78 sm²']),
    n(T.olchov, 2, '📏 4 dm 7 sm + 3 dm 8 sm − 29 sm = ? sm', '56', 'sm', ['4 dm 7 sm = 47 sm, 3 dm 8 sm = 38 sm', '47 + 38 = 85', '85 − 29 = 56 sm'], { izoh: '1 dm = 10 sm' }),
    n(T.kasr, 2, '🍕 48 ning $\\frac{3}{8}$ qismini toping.', '18', '', ['$\\frac{1}{8}$ qismi: 48 : 8 = 6', '3 ta qism: 6 · 3 = 18'], { izoh: 'Avval bitta qismini top, keyin kerakli sonda qismni ol!' }),
    s(T.olchov, 2, "⚽ O'yin soat 7:35 da boshlanib, 125 daqiqa davom etdi. U soat nechada tugadi?", '?; :; ?', '9; 40', ['125 daqiqa = 2 soat 5 daqiqa', '7:35 + 2 soat = 9:35', '9:35 + 5 daqiqa = 9:40'], TIME),
    n(T.masala, 2, "📚 Do'konda 628 ta kitob bor edi. Birinchi kuni 254 ta, ikkinchi kuni birinchi kundagidan 88 ta kam kitob sotildi. Nechta kitob qoldi?", '208', 'ta',
      ['2-kun: 254 − 88 = 166', 'Sotildi: 254 + 166 = 420', 'Qoldi: 628 − 420 = 208'], CAREFUL),
    n(T.mantiq, 3, "🛗 Lift 1-qavatdan 4-qavatga 24 soniyada ko'tariladi. Shu tezlikda 3-qavatdan 9-qavatga necha soniyada ko'tariladi?", '48', 'soniya',
      ['1-qavatdan 4-qavatgacha 3 ta oraliq: bir oraliq 24 : 3 = 8 soniya', '3-qavatdan 9-qavatgacha 6 ta oraliq: 6 · 8 = 48 soniya'], { izoh: "Rasm chiz: qavatlar va oraliqlar soni farq qiladi!" }),
    n(T.mantiq, 3, '🍎 Ikki savatda jami 64 ta olma bor. Birinchi savatdan ikkinchisiga 7 ta olma olinsa, ikkalasida teng bo\'ladi. Dastlab birinchi savatda nechta olma bo\'lgan?', '39', 'ta',
      ["Teng bo'lganda har birida: 64 : 2 = 32 ta", 'Dastlab birinchisida: 32 + 7 = 39 ta'], { izoh: 'Oxiridan boshlab o\'yla!' }),
    n(T.masala, 3, "👨‍👦 Ota 38 yoshda, o'g'li 8 yoshda. Necha yildan keyin ota o'g'lidan 3 marta katta bo'ladi?", '7', 'yil',
      ['Yoshlar farqi doim 30 yil', "Ota 3 marta katta bo'lsa, farq o'g'il yoshining 2 baravari: 30 : 2 = 15", "O'g'il 15 yoshda bo'ladi: 15 − 8 = 7 yildan keyin"], AGE),
    n(T.mantiq, 3, '📖 Kitob betlari 1 dan 158 gacha raqamlab chiqildi. Hammasi bo\'lib nechta raqam yozilgan?', '366', 'ta',
      ['1–9-betlar: 9 ta raqam', '10–99-betlar: 90 · 2 = 180 ta', '100–158-betlar: 59 · 3 = 177 ta', 'Jami: 9 + 180 + 177 = 366'], PAGES),
    n(T.mantiq, 2, "🎀 Tasmaning har bir bo'lagida 8 ga karrali sonlar ketma-ket yozilgan: 8, 16, 24, 32, … Qirq beshinchi bo'lakda qanday son turadi?", '360', '', ["n-bo'lakda 8 · n turadi", '8 · 45 = 360']),
    n(T.amal, 2, '✖️ Hisoblang: 7 000 · 9 000 = ?', '63000000', '', ['7 · 9 = 63', 'Nollar: 3 + 3 = 6 ta', '63 000 000'], ROUND),
    n(T.amal, 2, "✖️ Yaxlit sonlarni ko'paytiring. Qiymatli qism: 74 · 26 = 1 924. 740 · 2 600 = ?", '1924000', '', ['74 · 26 = 1 924', 'Nollar: 1 + 2 = 3 ta', '1 924 000'], ROUND),
    n(T.masala, 3, "🎭 Teatrda bola chiptasi 34 000 so'm, katta chiptasi undan 18 000 so'm qimmat. 25 ta bola va 15 ta katta uchun qancha to'lash kerak?", '1630000', "so'm",
      ["Katta chiptasi: 34 000 + 18 000 = 52 000", 'Bolalar: 25 · 34 000 = 850 000', 'Kattalar: 15 · 52 000 = 780 000', "Jami: 1 630 000 so'm"], CAREFUL),
    n(T.amal, 2, "✖️ Yaxlit sonlarni ko'paytiring: 8 300 · 160 = ?", '1328000', '', ['83 · 16 = 1 328', 'Nollar: 2 + 1 = 3 ta', '1 328 000'], ROUND),
    n(T.masala, 2, '🚗 Avtomobil har 100 km ga 8 litr yoqilg\'i sarflaydi. 450 km yo\'l uchun qancha yoqilg\'i kerak?', '36', 'l', ['450 km = 4 ta 100 km va yana 50 km (yarim)', '4 · 8 = 32 l, yarimiga 4 l', '32 + 4 = 36 l']),
    n(T.masala, 3, "✈️ Bir yo'nalishdagi chipta narxi 3 857 600 so'm. 8 kishilik guruhga borish va qaytish uchun qancha pul kerak?", '61721600', "so'm",
      ['Har bir kishiga 2 ta chipta: 8 · 2 = 16 ta', "3 857 600 · 16 = 61 721 600 so'm"], CAREFUL),
    n(T.amal, 3, '🧮 Ifodaning qiymatini toping: 760 · 42 500 + 13 500 · 60 − 4 250 · 800', '29710000', '',
      ['760 · 42 500 = 32 300 000', '13 500 · 60 = 810 000', '4 250 · 800 = 3 400 000', '32 300 000 + 810 000 − 3 400 000 = 29 710 000'], ORDER),
    n(T.masala, 3, "🪑 Mebel to'plami stol va 6 ta stuldan iborat bo'lib, 8 425 000 so'm turadi. Har bir stul 615 000 so'm. Stol qancha turadi?", '4735000', "so'm",
      ["6 ta stul: 615 000 · 6 = 3 690 000", "Stol: 8 425 000 − 3 690 000 = 4 735 000 so'm"]),
    n(T.amal, 3, '🧮 Ifodaning qiymatini hisoblang: 26 400 · (500 − 320) + 1 800 · (42 700 − 25 450)', '35802000', '',
      ['500 − 320 = 180, 26 400 · 180 = 4 752 000', '42 700 − 25 450 = 17 250, 1 800 · 17 250 = 31 050 000', '4 752 000 + 31 050 000 = 35 802 000'], FULL),
    s(T.mantiq, 3, '⭕ Doiralardagi sonlar qonuniyat bilan yozilgan. Oxirgi doirada qaysi son bo\'lishi kerak?', '1; 2; 5; 14; 41; ?', '122', ['Har bir son oldingisining 3 baravaridan 1 ta kam: 2 · 3 − 1 = 5, 5 · 3 − 1 = 14', '41 · 3 − 1 = 122']),
    s(T.mantiq, 3, '🔢 Qonuniyatni toping va oxirgi katakchani to\'ldiring', '64; 32; 16; 8; 4; ?', '2', ['Har bir son oldingisidan 2 marta kichik', '4 : 2 = 2']),
    n(T.mantiq, 3, '🔺 Rasmda nechta uchburchak bor?', '10', 'ta',
      ['Uchidan chiqqan 5 ta chiziq (ikki yon tomon bilan) bor', 'Istalgan ikkitasi asos bilan uchburchak hosil qiladi', '4 + 3 + 2 + 1 = 10'],
      { rasm: pic('t25-q23', fan([100, 180, 260])), ...COUNT }),
    n(T.mantiq, 3, '🎲 Rasmdagi yoyilmadan kub yasaldi. 5 raqamli yoq qarshisida qaysi raqam bo\'ladi?', '1', '',
      ["O'rta qatordagi 4 ta yoq (2, 5, 4, 1) kubni aylanib o'raydi", 'Bu qatorda bittadan keyingi yoqlar qarama-qarshi: 2 va 4, 5 va 1', '6 va 3 — tepa va past'],
      { rasm: pic('t25-q24', net([[0, 0, '6'], [0, 1, '2'], [1, 1, '5'], [2, 1, '4'], [3, 1, '1'], [2, 2, '3']])) }),
    n(T.mantiq, 3, "🏺 Uch bola o'ynayotganda guldon sindi. Bolalarning gaplari rasmda berilgan. Ulardan faqat bittasi yolg'on gapirdi. Guldonni kim sindirgan? Raqamini yozing: Farhod — 1, Gulnoza — 2, Ravshan — 3.", '1', '',
      ["Farhod sindirgan bo'lsa: faqat Farhod yolg'on gapirgan ✔", "Gulnoza sindirgan bo'lsa: Gulnoza va Ravshan yolg'on — mos emas", "Ravshan sindirgan bo'lsa: uchalasi ham yolg'on — mos emas"],
      { rasm: pic('t25-q25', kids([['Farhod', KID_COLORS[0], '«Gulnoza sindirdi.»'], ['Gulnoza', KID_COLORS[1], '«Farhod sindirdi.»'], ['Ravshan', KID_COLORS[2], '«Farhod sindirdi.»']])), ...LIAR }),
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

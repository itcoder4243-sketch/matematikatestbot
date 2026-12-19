// 3-sinf, 11-test (20-dars), 12-test (21-dars), 13-test (22-dars) — takrorlash testlari.
// «Ustoz Shogird maktabi» kitobchalaridagi savol turlari asosida tuzilgan: savollar aynan o'sha emas,
// mavzusi va turi bir xil, taxminan 15% qiyinroq (qo'shimcha qadam, teskari savol, «tuzoq» raqamlar).
// Hammasi ochiq javobli. Javoblar va yechimlar qo'lda tekshirilgan; yuklagich (yukla-3-sinf.js) admin nomidan tasdiqlaydi.
// So'zli javoblar (hafta kuni, ism) raqam bilan so'raladi — o'quvchi raqamli klaviatura bilan yozadi.
'use strict';
const { SHEET_HEADER } = require('../../server/services/questions');
const { pic, grid, fan, net, kids, KID_COLORS } = require('./pic');

const TESTS = { 11: '11-test: 20-dars takrorlash', 12: '12-test: 21-dars takrorlash', 13: '13-test: 22-dars takrorlash' };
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
const EASY = { izoh: "Yig'indisi yaxlit son chiqadigan juftlarni top!" };
const WEEK = 'Hafta kunlari raqamlangan: Dushanba — 1, Seshanba — 2, Chorshanba — 3, Payshanba — 4, Juma — 5, Shanba — 6, Yakshanba — 7.';

const Q = {
  11: [
    e(T.amal, 2, '🧮 Ifodaning qiymatini toping', '(26 + 38) × 5 − 75 : 3', '295', ['Qavs ichi: 26 + 38 = 64', '64 × 5 = 320, 75 : 3 = 25', '320 − 25 = 295'], FULL),
    n(T.olchov, 3, "📐 To'g'ri to'rtburchakning yuzi 72 sm², uzunligi 9 sm. Uning perimetrini toping.", '34', 'sm', ['Eni: 72 : 9 = 8 sm', 'P = 2 · (9 + 8) = 34 sm'], { izoh: "Avval yuzdan enini top!" }),
    n(T.olchov, 2, '📏 3 m 4 dm 7 sm = ? sm', '347', 'sm', ['1 m = 100 sm, 1 dm = 10 sm', '300 + 40 + 7 = 347 sm']),
    n(T.kasr, 2, '🍕 Hisoblang: $\\frac{3}{7} + \\frac{2}{7} + \\frac{1}{7} = ?$  (javobni kasr ko\'rinishida yozing, masalan 1/7)', '6/7', '', ['Maxrajlari teng — suratlarni qo\'shamiz: 3 + 2 + 1 = 6', 'Javob: 6/7']),
    s(T.olchov, 2, '🎬 Film soat 11:45 da boshlanib, 1 soat 50 daqiqa davom etdi. U soat nechada tugadi?', '?; :; ?', '13; 35',
      ['11:45 + 1 soat = 12:45', '12:45 + 15 daqiqa = 13:00', 'Yana 50 − 15 = 35 daqiqa: 13:35'], TIME),
    n(T.masala, 3, "👥 168 nafar o'quvchini teng 8 ta guruhga bo'lishdi. Har bir guruhdan 5 nafari musobaqaga tanlandi. Musobaqaga tanlanmagan o'quvchilar jami nechta?", '128', 'ta',
      ['Har bir guruhda: 168 : 8 = 21 nafar', 'Tanlanmaganlar har guruhda: 21 − 5 = 16', 'Jami: 16 · 8 = 128'], CAREFUL),
    n(T.mantiq, 3, "🤝 15 nafar do'st uchrashdi va har biri qolganlari bilan bir martadan qo'l siqib salomlashdi. Jami nechta qo'l siqish bo'ldi?", '105', 'ta',
      ["Har biri 14 kishi bilan ko'rishadi: 15 · 14 = 210", "Har bir qo'l siqish ikki marta sanaldi: 210 : 2 = 105"], { izoh: 'Har bir juftlik bir marta sanaladi — takrorlama!' }),
    n(T.mantiq, 3, '🍎 Ikki savatda jami 50 ta olma bor. Birinchi savatdan ikkinchisiga 7 ta olma olinsa, ikkinchisida birinchisidagidan 4 ta ko\'p bo\'ladi. Dastlab birinchi savatda nechta olma bo\'lgan?', '30', 'ta',
      ["Olib o'tilgandan keyin: birinchisida (50 − 4) : 2 = 23 ta", 'Dastlab birinchisida: 23 + 7 = 30 ta'], { izoh: 'Oxiridan boshlab o\'yla!' }),
    n(T.mantiq, 3, "🪵 Yog'och g'o'lani 5 bo'lakka arralash uchun 12 minut ketdi. Shu tezlikda xuddi shunday g'o'lani 9 bo'lakka arralash uchun necha minut ketadi?", '24', 'minut',
      ['5 bo\'lak uchun 4 marta arralanadi: bir marta 12 : 4 = 3 minut', '9 bo\'lak uchun 8 marta: 8 · 3 = 24 minut'], { izoh: "Rasm chiz: bo'laklar va kesishlar soni farq qiladi!" }),
    n(T.mantiq, 3, "🧍 Navbatda Malikadan oldinda 6 kishi turibdi. Orqadan sanaganda Malika 15-o'rinda. Navbatda nechta kishi bor?", '21', 'ta',
      ["Orqadan 15-o'rin — Malika va undan keyingi 14 kishi", '6 + 15 = 21'], { izoh: "Malikani ikki marta sanab qo'yma!" }),
    n(T.tenglama, 2, 'Tenglamani yeching: x − 48 675 = 36 829', '85504', '', ['x = 36 829 + 48 675', 'x = 85 504'], INV),
    n(T.tenglama, 2, 'Tenglamani yeching: 100 000 − y = 63 458', '36542', '', ['y = 100 000 − 63 458', 'y = 36 542'], INV),
    n(T.masala, 3, "🧵 Fabrikaga 4 kunda jami 312 nafar sayyoh keldi. 1-kuni 58 nafar, 2-kuni 1-kundan 23 nafar ko'p, 3-kuni 2-kundan 15 nafar kam keldi. 4-kuni nechta sayyoh kelgan?", '107', 'ta',
      ['2-kun: 58 + 23 = 81', '3-kun: 81 − 15 = 66', 'Uch kunda: 58 + 81 + 66 = 205', '4-kun: 312 − 205 = 107'], CAREFUL),
    e(T.amal, 2, '🧮 Ifodaning qiymatini toping', '(156 − 84) : 6 + 9', '21', ['Qavs ichi: 156 − 84 = 72', '72 : 6 = 12', '12 + 9 = 21'], BRACKET),
    e(T.amal, 2, '🧮 Amallar tartibiga rioya qilib hisoblang', '905 − 72 : 8 × 3', '878', ['72 : 8 = 9, 9 × 3 = 27 (chapdan o\'ngga)', '905 − 27 = 878'], ORDER),
    n(T.amal, 2, "🧮 68 va 47 sonlari yig'indisini 6 ga ko'paytiring va natijadan 90 ni ayiring.", '600', '', ["Yig'indi: 68 + 47 = 115", '115 · 6 = 690', '690 − 90 = 600']),
    n(T.amal, 3, "🧮 78 va 9 sonlari ko'paytmasidan 348 ni ayiring va natijani 6 ga bo'ling.", '59', '', ["Ko'paytma: 78 · 9 = 702", '702 − 348 = 354', '354 : 6 = 59']),
    n(T.amal, 3, '🧮 Hisoblang: 8 806 − 3 947 − (65 004 − 64 918 + 1 349) − 2 485', '939', '',
      ['Qavs ichi: 65 004 − 64 918 = 86, 86 + 1 349 = 1 435', '8 806 − 3 947 = 4 859', '4 859 − 1 435 = 3 424', '3 424 − 2 485 = 939'], FULL),
    n(T.masala, 3, "👗 Xonatlasdan yubka uchun 15 m, nimcha uchun yubkadan 3 marta kam, ko'ylak uchun esa yubka va nimchaga ketganidan 2 m ko'p mato kerak. Jami qancha xonatlas kerak?", '42', 'm',
      ['Nimcha: 15 : 3 = 5 m', "Ko'ylak: 15 + 5 + 2 = 22 m", 'Jami: 15 + 5 + 22 = 42 m'], CAREFUL),
    s(T.olchov, 2, '🎀 Tasma uzunligi 1 069 sm. Uni metr, detsimetr va santimetrlarda ifodalang.', '?; m; ?; dm; ?; sm', '10; 6; 9',
      ['1 m = 100 sm: 1 069 sm = 10 m 69 sm', '69 sm = 6 dm 9 sm', '10 m 6 dm 9 sm']),
    n(T.mantiq, 3, "🧠 Uchta qatordagi sonlar bir xil qoida bilan bog'langan. 1-qator: 6, 3, 15. 2-qator: 8, 5, 21. 3-qator: 7, ?, 23. ? o'rniga qaysi son?", '9', '',
      ['Uchinchi son = birinchi son · 2 + ikkinchi son: 6 · 2 + 3 = 15, 8 · 2 + 5 = 21', '7 · 2 + ? = 23', '? = 23 − 14 = 9']),
    s(T.mantiq, 3, '⭕ Doiralardagi sonlar qonuniyat bilan yozilgan. Oxirgi doirada qaysi son bo\'lishi kerak?', '1; 3; 7; 15; 31; ?', '63',
      ['Har bir son oldingisining 2 baravaridan 1 ta ko\'p: 1 · 2 + 1 = 3, 3 · 2 + 1 = 7', '31 · 2 + 1 = 63']),
    n(T.mantiq, 3, '🔺 Rasmda nechta uchburchak bor?', '12', 'ta',
      ['Uchidan chiqqan 4 ta chiziqdan ikkitasini 6 xil usulda tanlash mumkin', 'Har bir gorizontal chiziq (2 ta: ichkaridagi va asos) bilan ular uchburchak hosil qiladi', '6 · 2 = 12'],
      { rasm: pic('t11-q23', fan([127, 233], [120])), ...COUNT }),
    s(T.mantiq, 3, "🪞 Devordagi soat ko'zguda 7:50 ni ko'rsatayotgandek ko'rinmoqda (soat yuzida raqamlar yo'q, tepada — 12). Haqiqatda soat necha?", '?; :; ?', '4; 10',
      ["Ko'zguda strelkalar chap-o'ng almashadi", 'Haqiqiy vaqt = 12:00 − 7:50', '11:60 − 7:50 = 4:10']),
    n(T.mantiq, 3, "♟ Sinfda 26 nafar o'quvchi bor. 15 nafari shaxmat, 13 nafari shashka o'ynaydi, 5 nafari esa hech birini o'ynamaydi. Nechta o'quvchi ikkala o'yinni ham o'ynaydi?", '7', 'ta',
      ["Kamida bittasini o'ynaydi: 26 − 5 = 21", '15 + 13 = 28', 'Ikkalasini o\'ynaydiganlar: 28 − 21 = 7'], { izoh: "Avval hech narsa o'ynamaydiganlarni ayir!" }),
  ],
  12: [
    e(T.amal, 2, '🧮 Ifodaning qiymatini toping', '9 × 7 − 4 × 6 + 48 : 8', '45', ['9 × 7 = 63, 4 × 6 = 24, 48 : 8 = 6', '63 − 24 = 39', '39 + 6 = 45'], ORDER),
    n(T.olchov, 2, '🔺 Uchburchakning perimetri 52 sm. Uning ikki tomoni 18 sm va 15 sm. Uchinchi tomoni necha santimetr?', '19', 'sm', ['18 + 15 = 33 sm', '52 − 33 = 19 sm']),
    n(T.olchov, 2, '⚖️ 8 kg 45 g + 1 kg 970 g = ? g', '10015', 'g', ['8 kg 45 g = 8 045 g (8 450 emas!)', '1 kg 970 g = 1 970 g', '8 045 + 1 970 = 10 015 g']),
    n(T.kasr, 2, '🍫 Butunning $\\frac{2}{3}$ qismi 36 ga teng. Butunni toping.', '54', '', ['Bitta qism ($\\frac{1}{3}$): 36 : 2 = 18', 'Butun — 3 ta qism: 18 · 3 = 54'], { izoh: 'Avval bitta qismini top!' }),
    s(T.olchov, 2, '⏳ 175 daqiqa necha soat necha daqiqa bo\'ladi? Kataklarni to\'ldiring.', '?; soat; ?; daqiqa', '2; 55', ['2 soat = 120 daqiqa', '175 − 120 = 55 daqiqa'], TIME),
    n(T.masala, 3, "💰 Azizda 640 so'm bor. Boburda Azizdagidan 180 so'm kam, Sardorda esa Aziz va Boburnikini qo'shganda chiqadigan puldan 100 so'm kam. Uchalasida jami necha so'm bor?", '2100', "so'm",
      ["Bobur: 640 − 180 = 460 so'm", "Sardor: 640 + 460 − 100 = 1 000 so'm", "Jami: 640 + 460 + 1 000 = 2 100 so'm"], CAREFUL),
    n(T.mantiq, 3, "🌳 Uzunligi 36 m bo'lgan yo'lakning bir chetiga boshidan oxirigacha har 4 m dan daraxt ekildi. Keyin har ikki qo'shni daraxt orasiga bittadan buta ekildi. Nechta buta ekildi?", '9', 'ta',
      ['Oraliqlar: 36 : 4 = 9 ta', "Daraxtlar: 9 + 1 = 10 ta", 'Butalar har bir oraliqqa bittadan: 9 ta'], { izoh: "Rasm chiz: daraxtlar va oraliqlar soni farq qiladi!" }),
    n(T.mantiq, 3, `📅 ${WEEK} Bugun yakshanba. 200 kundan keyin haftaning qaysi kuni bo'ladi? Raqamini yozing.`, '4', '',
      ["200 = 28 · 7 + 4 — 28 ta to'liq hafta va yana 4 kun", 'Yakshanbadan 4 kun keyin: dushanba, seshanba, chorshanba, payshanba', 'Payshanba — 4'], { izoh: '7 kunlik to\'liq haftalarni tashlab yubor!' }),
    n(T.mantiq, 3, "🤔 Lola bir son o'yladi. Uni 6 ga ko'paytirdi, natijaga 18 ni qo'shdi, hosil bo'lgan sonni 3 ga bo'ldi va 10 ni ayirdi. 20 chiqdi. Lola qaysi sonni o'ylagan?", '12', '',
      ['Oxiridan teskari amallar: 20 + 10 = 30', '30 · 3 = 90', '90 − 18 = 72', '72 : 6 = 12'], { izoh: 'Oxiridan boshla va har bir amalni teskarisiga almashtir!' }),
    n(T.mantiq, 3, '⚖️ Tarozilar muvozanatda: 3 ta qovun = 2 ta tarvuz, 1 ta qovun = 4 ta olma. 1 ta tarvuz nechta olmaga teng?', '6', 'ta',
      ['3 ta qovun = 3 · 4 = 12 ta olma', '2 ta tarvuz = 12 ta olma', '1 ta tarvuz = 12 : 2 = 6 ta olma']),
    n(T.masala, 2, "🔭 Mirzo Ulug'bek 1394-yilda tug'ilib, 1449-yilda vafot etgan. U necha yil umr ko'rgan? (tug'ilgan kuni o'tgan deb hisoblang)", '55', 'yil', ['1449 − 1394 = 55 yil']),
    n(T.masala, 2, "🔭 Ulug'bek 1394-yilda tug'ilgan va 1409-yilda Samarqand hokimi bo'lgan. U necha yoshida hokim bo'lgan?", '15', 'yosh', ['1409 − 1394 = 15 yosh']),
    n(T.masala, 2, "🕌 Samarqanddagi Ulug'bek madrasasi 1420-yilda qurib bitkazilgan. 2026-yilda madrasa qurilganiga necha yil bo'ladi?", '606', 'yil', ['2026 − 1420 = 606 yil']),
    n(T.sonlar, 2, '🧮 Qulay usulda hisoblang: 58 000 + 736 + 42 000 + 264', '101000', '', ['58 000 + 42 000 = 100 000', '736 + 264 = 1 000', '100 000 + 1 000 = 101 000'], EASY),
    n(T.sonlar, 2, '🧮 Qulay usulda hisoblang: 50 000 000 − 3 650 000 − 6 350 000', '40000000', '', ['Ayriluvchilarni birlashtiramiz: 3 650 000 + 6 350 000 = 10 000 000', '50 000 000 − 10 000 000 = 40 000 000'], EASY),
    n(T.sonlar, 3, '🧮 Qulay usulda hisoblang: 76 482 + 28 739 + 23 518 + 11 261', '140000', '', ['76 482 + 23 518 = 100 000', '28 739 + 11 261 = 40 000', '100 000 + 40 000 = 140 000'], EASY),
    n(T.amal, 3, '🧮 Amallar tartibiga rioya qilib hisoblang: 90 000 − (6 300 : 9 + 53 487) + 36 000 : 400', '35903', '',
      ['Qavs ichi: 6 300 : 9 = 700, 700 + 53 487 = 54 187', '36 000 : 400 = 90', '90 000 − 54 187 = 35 813', '35 813 + 90 = 35 903'], FULL),
    n(T.masala, 3, "🔪 8 ta pichoq 640 000 so'm, 5 ta do'ppi 900 000 so'm turadi. Bitta do'ppi bitta pichoqdan qancha qimmat?", '100000', "so'm",
      ["Bitta pichoq: 640 000 : 8 = 80 000 so'm", "Bitta do'ppi: 900 000 : 5 = 180 000 so'm", "180 000 − 80 000 = 100 000 so'm"]),
    n(T.masala, 3, "🏺 Ko'rgazmaga Rishton ustalari 84 ta buyum olib kelishdi. Andijonniki Rishtonnikidan 24 ta kam, G'ijduvonniki Andijonnikidan 5 marta kam. Jami nechta buyum keltirilgan?", '156', 'ta',
      ['Andijon: 84 − 24 = 60', "G'ijduvon: 60 : 5 = 12", 'Jami: 84 + 60 + 12 = 156'], CAREFUL),
    n(T.masala, 3, "🛍 Bitta pichoq 75 000 so'm, bitta do'ppi undan 2 marta qimmat. 3 ta pichoq va 2 ta do'ppi uchun necha so'm to'lanadi?", '525000', "so'm",
      ["Do'ppi: 75 000 · 2 = 150 000 so'm", "3 ta pichoq: 225 000 so'm", "2 ta do'ppi: 300 000 so'm", "Jami: 525 000 so'm"]),
    n(T.mantiq, 3, "🧠 Uchta qatordagi sonlar bir xil qoida bilan bog'langan. 1-qator: 12, 4, 3. 2-qator: 20, 5, 4. 3-qator: 42, ?, 6. ? o'rniga qaysi son?", '7', '',
      ["Birinchi son qolgan ikkitasining ko'paytmasi: 4 · 3 = 12, 5 · 4 = 20", '? · 6 = 42', '? = 42 : 6 = 7']),
    s(T.mantiq, 3, '⭕ Doiralardagi sonlar qonuniyat bilan yozilgan. Oxirgi doirada qaysi son bo\'lishi kerak?', '2; 6; 12; 20; 30; ?', '42',
      ['Ayirmalar: 4, 6, 8, 10 — har safar 2 ga ortadi', 'Keyingi ayirma 12: 30 + 12 = 42']),
    n(T.mantiq, 3, "▭ Rasmda nechta to'rtburchak bor? (Kvadratlar ham to'rtburchak hisoblanadi.)", '15', 'ta',
      ['1 katakli: 5 ta, 2 katakli: 4 ta, 3 katakli: 3 ta', '4 katakli: 2 ta, 5 katakli: 1 ta', '5 + 4 + 3 + 2 + 1 = 15'], { rasm: pic('t12-q23', grid(5, 1)), ...COUNT }),
    n(T.mantiq, 3, "🧱 Kubiklardan devor qurildi: pastki qatorda 6 ta, o'rtada 5 ta, tepada 4 ta kubik. Devorning qalinligi 3 kubik (oldingi qatorning orqasida yana xuddi shunday 2 ta qator bor). Devor nechta kubikdan iborat?", '45', 'ta',
      ['Bitta qator: 6 + 5 + 4 = 15 ta', 'Uchta qator: 15 · 3 = 45 ta']),
    n(T.mantiq, 3, "📏 Besh do'st bo'y o'lchashdi: Ali Bekzoddan baland; Sardor Malikadan past; Bekzod Malikadan baland; Dilnoza Alidan baland. Eng pasti kim? Raqamini yozing: Ali — 1, Bekzod — 2, Sardor — 3, Malika — 4, Dilnoza — 5.", '3', '',
      ['Dilnoza > Ali > Bekzod', 'Bekzod > Malika > Sardor', 'Tartib: Dilnoza, Ali, Bekzod, Malika, Sardor — eng pasti Sardor (3)'], CAREFUL),
  ],
  13: [
    e(T.amal, 2, '🧮 Ifodaning qiymatini toping', '134 + 7 × 8 − 63 : 9', '183', ['7 × 8 = 56, 63 : 9 = 7', '134 + 56 = 190', '190 − 7 = 183'], ORDER),
    n(T.olchov, 2, "📐 To'g'ri to'rtburchakning uzunligi 16 sm, eni uzunligidan 2 marta qisqa. Uning perimetrini toping.", '48', 'sm', ['Eni: 16 : 2 = 8 sm', 'P = 2 · (16 + 8) = 48 sm']),
    n(T.olchov, 2, '⏱ 6 soat 45 daqiqa − 95 daqiqa = ? daqiqa', '310', 'daqiqa', ['6 soat 45 daqiqa = 6 · 60 + 45 = 405 daqiqa', '405 − 95 = 310 daqiqa'], TIME),
    n(T.kasr, 2, '🍰 180 ning $\\frac{3}{10}$ qismini toping.', '54', '', ['$\\frac{1}{10}$ qismi: 180 : 10 = 18', '3 ta qism: 18 · 3 = 54'], { izoh: 'Avval bitta qismini top, keyin kerakli sonda qismni ol!' }),
    s(T.olchov, 3, '🔔 Dars soat 13:25 da boshlanib, 45 daqiqa davom etdi. Keyin 15 daqiqa tanaffus bo\'ldi va yana 45 daqiqalik dars o\'tildi. Ikkinchi dars soat nechada tugadi?', '?; :; ?', '15; 10',
      ['13:25 + 45 daqiqa = 14:10', '14:10 + 15 daqiqa = 14:25', '14:25 + 45 daqiqa = 15:10'], TIME),
    n(T.masala, 2, "📚 Do'konda 815 ta kitob bor edi. Birinchi kuni 237 ta, ikkinchi kuni birinchi kundagidan 58 ta kam kitob sotildi. Nechta kitob qoldi?", '399', 'ta',
      ['2-kun: 237 − 58 = 179', 'Sotildi: 237 + 179 = 416', 'Qoldi: 815 − 416 = 399'], CAREFUL),
    n(T.masala, 3, "👨‍👦 O'g'il 8 yoshda, ota undan 4 marta katta. Ota 40 yoshga to'lganda o'g'li necha yoshda bo'ladi?", '16', 'yosh',
      ['Ota hozir: 8 · 4 = 32 yosh', '40 yoshga 40 − 32 = 8 yildan keyin to\'ladi', "O'g'il: 8 + 8 = 16 yosh"], { izoh: "Yillar o'tsa, hammaning yoshi bir xil songa ortadi!" }),
    n(T.mantiq, 3, '🃏 1, 3, 5 va 0 raqamli 4 ta kartochkadan raqamlari takrorlanmaydigan nechta uch xonali son tuzish mumkin?', '18', 'ta',
      ["Birinchi raqam 0 bo'la olmaydi — 3 xil tanlov (1, 3, 5)", 'Ikkinchi raqam — qolgan 3 tadan biri, uchinchisi — qolgan 2 tadan biri', '3 · 3 · 2 = 18'], { izoh: 'Uch xonali son 0 bilan boshlanmaydi!' }),
    n(T.mantiq, 3, "🎈 Qutida 7 ta qizil, 6 ta ko'k, 5 ta yashil va 4 ta sariq shar bor. Qaramasdan kamida nechta shar olinsa, ular orasida albatta 2 ta ko'k shar bo'ladi?", '18', 'ta',
      ["Eng omadsiz holat: avval ko'k bo'lmagan hamma sharlar chiqadi — 7 + 5 + 4 = 16 ta", "Keyin 2 ta ko'k kerak: 16 + 2 = 18"], { izoh: 'Eng omadsiz holatni o\'ylab ko\'r!' }),
    n(T.mantiq, 3, '🐔🐰 Hovlida tovuqlar va quyonlar bor: jami 18 ta bosh va 50 ta oyoq. Quyonlar nechta?', '7', 'ta',
      ["Hammasi tovuq bo'lsa: 18 · 2 = 36 ta oyoq", 'Ortiqcha oyoqlar: 50 − 36 = 14', 'Har bir quyonda 2 ta ortiqcha oyoq: 14 : 2 = 7 ta quyon'], { izoh: "Tovuq — 2 oyoq, quyon — 4 oyoq. Avval hammasini tovuq deb hisobla!" }),
    n(T.sonlar, 2, "🔢 48 306 sonida nechta to'liq o'nlik bor?", '4830', 'ta', ["To'liq o'nliklar: oxirgi raqamni olib tashlaymiz", '48 306 → 4 830'], CLASSES),
    e(T.sonlar, 2, "➕ Qo'shishni bajaring", '648 527 + 279 694', '928221', ['Birliklardan boshlab ustun ko\'rinishida qo\'shamiz', '648 527 + 279 694 = 928 221'], { izoh: 'Birliklardan boshla va xotirada qolganni unutma!' }),
    e(T.sonlar, 3, '➖ Ayirishni bajaring', '905 213 − 376 856', '528357', ['Birliklardan boshlab ustun ko\'rinishida ayiramiz, kerak bo\'lsa qo\'shni xonadan qarz olamiz', '905 213 − 376 856 = 528 357'], { izoh: "Qarz olgan xonani unutma!" }),
    n(T.tenglama, 2, 'Tenglamani yeching: x + 365 = 742 + 489', '866', '', ["O'ng tomon: 742 + 489 = 1 231", 'x = 1 231 − 365 = 866'], INV),
    n(T.masala, 2, "🏔 Katta Chimyon cho'qqisining balandligi 3 309 m. Birinchi belgi cho'qqidan 47 m pastda, ikkinchi belgi birinchisidan 128 m pastda o'rnatilgan. Ikkinchi belgi qanday balandlikda turibdi?", '3134', 'm',
      ['Birinchi belgi: 3 309 − 47 = 3 262 m', 'Ikkinchi belgi: 3 262 − 128 = 3 134 m']),
    n(T.masala, 2, '🎒 Uch guruh sayohatga chiqdi. 1-guruhda 23 nafar, 2-guruhda undan 9 nafar ko\'p, 3-guruhda 2-guruhdan 6 nafar kam sayyoh bor. Hammasi bo\'lib nechta sayyoh?', '81', 'ta',
      ['2-guruh: 23 + 9 = 32', '3-guruh: 32 − 6 = 26', 'Jami: 23 + 32 + 26 = 81']),
    n(T.masala, 3, "🥾 Sayohat yo'nalishi 3 qismdan iborat. 1-qism 4 268 m, 2-qism undan 1 579 m qisqa, 3-qism esa 2-qismdan 2 436 m uzun. Yo'nalishning umumiy uzunligi qancha?", '12082', 'm',
      ['2-qism: 4 268 − 1 579 = 2 689 m', '3-qism: 2 689 + 2 436 = 5 125 m', 'Jami: 4 268 + 2 689 + 5 125 = 12 082 m'], CAREFUL),
    n(T.masala, 2, "💧 Birinchi ko'lda 4 350 000 m³ suv bor, ikkinchisida undan 680 000 m³ kam. Ikkala ko'lda jami qancha suv bor?", '8020000', 'm³',
      ["Ikkinchi ko'l: 4 350 000 − 680 000 = 3 670 000 m³", 'Jami: 4 350 000 + 3 670 000 = 8 020 000 m³'], CLASSES),
    n(T.mantiq, 3, "👥 Birinchi guruhda ikkinchisiga qaraganda 24 nafar ko'p sayohatchi bor. Birinchi guruhdan ikkinchisiga nechta kishi o'tkazilsa, ikkinchi guruhda birinchisidagidan 4 nafar ko'p bo'ladi?", '14', 'ta',
      ["Har bir o'tgan kishi farqni 2 taga o'zgartiradi", 'Farq +24 dan −4 ga o\'zgarishi kerak: 24 + 4 = 28', '28 : 2 = 14 kishi'], { izoh: "Bir kishi o'tsa, farq 2 taga o'zgaradi!" }),
    n(T.masala, 3, "🚡 Har bir kanat yo'liga o'z uzunligidan 2 marta uzun arqon kerak. Chimyon kanat yo'li 900 m, Beldersoy yo'li undan 1 300 m uzun. Ta'mirlash uchun 10 000 m arqon olindi. Ta'mirdan keyin necha metr arqon ortadi?", '3800', 'm',
      ["Beldersoy: 900 + 1 300 = 2 200 m", 'Ikkala yo\'l: 900 + 2 200 = 3 100 m', 'Arqon kerak: 3 100 · 2 = 6 200 m', 'Ortadi: 10 000 − 6 200 = 3 800 m'], CAREFUL),
    n(T.mantiq, 3, "🧠 Uchta qatordagi sonlar bir xil qoida bilan bog'langan. 1-qator: 9, 2, 5. 2-qator: 12, 4, 6. 3-qator: 15, ?, 7. ? o'rniga qaysi son?", '6', '',
      ['Birinchi sondan qolgan ikkitasini ayirsak, doim 2 qoladi: 9 − 2 − 5 = 2, 12 − 4 − 6 = 2', '15 − ? − 7 = 2', '? = 6']),
    s(T.mantiq, 3, '⭕ Doiralardagi sonlar qonuniyat bilan yozilgan. Oxirgi doirada qaysi son bo\'lishi kerak?', '1; 2; 6; 24; ?', '120',
      ['1 · 2 = 2, 2 · 3 = 6, 6 · 4 = 24 — har safar ko\'paytuvchi 1 ga ortadi', '24 · 5 = 120']),
    n(T.mantiq, 3, '🔺 Rasmda nechta uchburchak bor?', '9', 'ta',
      ['Uchidan chiqqan 3 ta chiziqdan ikkitasini 3 xil usulda tanlash mumkin', 'Har bir gorizontal chiziq (3 ta: ichkaridagi 2 tasi va asos) bilan ular uchburchak hosil qiladi', '3 · 3 = 9'],
      { rasm: pic('t13-q23', fan([180], [87, 153])), ...COUNT }),
    n(T.mantiq, 3, '🎲 Rasmdagi yoyilmadan kub yasaldi. 5 raqamli yoq qarshisida qaysi raqam bo\'ladi?', '1', '',
      ["O'rta qatordagi 4 ta yoq (6, 1, 3, 5) kubni aylanib o'raydi", 'Bu qatorda bittadan keyingi yoqlar qarama-qarshi: 6 va 3, 1 va 5', '2 va 4 — tepa va past'],
      { rasm: pic('t13-q24', net([[1, 0, '2'], [0, 1, '6'], [1, 1, '1'], [2, 1, '3'], [3, 1, '5'], [2, 2, '4']])) }),
    n(T.mantiq, 3, "🏺 Uch bola o'ynayotganda guldon sindi. Bolalarning gaplari rasmda berilgan. Ulardan faqat bittasi yolg'on gapirdi. Guldonni kim sindirgan? Raqamini yozing: Zarina — 1, Javohir — 2, Malika — 3.", '1', '',
      ["Zarina sindirgan bo'lsa: faqat Zarina yolg'on gapirgan ✔", "Javohir sindirgan bo'lsa: Javohir va Malika yolg'on — mos emas", "Malika sindirgan bo'lsa: hech kim yolg'on gapirmagan — mos emas"],
      { rasm: pic('t13-q25', kids([['Zarina', KID_COLORS[0], '«Men sindirmadim.»'], ['Javohir', KID_COLORS[1], '«Men sindirmadim.»'], ['Malika', KID_COLORS[2], '«Javohir sindirmadi.»']])),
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

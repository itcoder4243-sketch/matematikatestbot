// 3-sinf, 26-test (34-dars) … 30-test (39-dars va yakuniy dars) — takrorlash testlari.
// «Ustoz Shogird maktabi» kitobchalaridagi savol turlari asosida tuzilgan: savollar aynan o'sha emas,
// mavzusi va turi bir xil, taxminan 15% qiyinroq (qo'shimcha qadam, teskari savol, «tuzoq» raqamlar).
// Narxlar masala uchun o'ylab topilgan. Hammasi ochiq javobli. Javoblar va yechimlar tekshirilgan;
// yuklagich (yukla-3-sinf.js) admin nomidan tasdiqlaydi. So'zli javoblar raqam bilan so'raladi.
'use strict';
const { SHEET_HEADER } = require('../../server/services/questions');
const { pic, grid, fan, net, kids, KID_COLORS } = require('./pic');

const TESTS = {
  26: '26-test: 34-dars takrorlash', 27: '27-test: 35–36-darslar takrorlash', 28: '28-test: 37-dars takrorlash',
  29: '29-test: 38-dars takrorlash', 30: '30-test: 39-dars va yakuniy takrorlash',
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
const CAREFUL = { izoh: "Shoshilma! Savolni ikki marta o'qib, keyin yech." };
const COUNT = { izoh: 'Kichik shakllardan boshla, keyin kattalarini tartib bilan sana!' };
const COLUMN = { izoh: 'Birliklardan boshla va xotirada qolganni unutma!' };
const ROUND = { izoh: "Avval nollarsiz ko'paytir, keyin hamma nollarni oxiriga qo'sh!" };
const WEEK = 'Hafta kunlari raqamlangan: Dushanba — 1, Seshanba — 2, Chorshanba — 3, Payshanba — 4, Juma — 5, Shanba — 6, Yakshanba — 7.';
const LIAR = { izoh: "Har birini navbat bilan «sindirgan» deb faraz qil va tekshir!" };
const BACK = { izoh: 'Oxiridan boshla va har bir amalni teskarisiga almashtir!' };
const PAGES = { izoh: 'Bir, ikki va uch xonali betlarni alohida sana!' };
const PRICE = { izoh: "Qiymat = narx · miqdor. Miqdor = qiymat : narx. Narx = qiymat : miqdor." };

const Q = {
  26: [
    e(T.amal, 2, '🧮 Ifodaning qiymatini toping', '(36 + 47) × 6 − 98', '400', ['Qavs ichi: 36 + 47 = 83', '83 × 6 = 498', '498 − 98 = 400'], BRACKET),
    n(T.olchov, 3, '🟦 Kvadratning perimetri 96 sm. Uning yuzini toping.', '576', 'sm²', ['Tomoni: 96 : 4 = 24 sm', 'S = 24 · 24 = 576 sm²'], { izoh: 'Avval tomonini top!' }),
    n(T.olchov, 2, '📏 3 m 8 sm + 4 m 97 sm = ? sm', '805', 'sm', ['3 m 8 sm = 308 sm (380 emas!)', '4 m 97 sm = 497 sm', '308 + 497 = 805 sm']),
    n(T.kasr, 2, '🍕 64 ning $\\frac{5}{8}$ qismini toping.', '40', '', ['$\\frac{1}{8}$ qismi: 64 : 8 = 8', '5 ta qism: 8 · 5 = 40'], { izoh: 'Avval bitta qismini top, keyin kerakli sonda qismni ol!' }),
    s(T.olchov, 2, '⏳ 325 daqiqa necha soat necha daqiqa bo\'ladi? Kataklarni to\'ldiring.', '?; soat; ?; daqiqa', '5; 25', ['5 soat = 300 daqiqa', '325 − 300 = 25 daqiqa'], TIME),
    n(T.masala, 3, "✏️ 9 ta qutida 11 tadan, 4 ta qutida 15 tadan qalam bor edi. Ulardan 27 tasi tarqatildi. Nechta qalam qoldi?", '132', 'ta', ['9 · 11 = 99', '4 · 15 = 60', '99 + 60 = 159', '159 − 27 = 132'], CAREFUL),
    n(T.mantiq, 3, "🤝 14 nafar do'st uchrashdi va har biri qolganlari bilan bir martadan qo'l siqib salomlashdi. Jami nechta qo'l siqish bo'ldi?", '91', 'ta',
      ["Har biri 13 kishi bilan ko'rishadi: 14 · 13 = 182", "Har bir qo'l siqish ikki marta sanaldi: 182 : 2 = 91"], { izoh: 'Har bir juftlik bir marta sanaladi — takrorlama!' }),
    n(T.mantiq, 3, "🪵 Yog'och g'o'lani 5 bo'lakka arralash uchun 16 minut ketdi. Shu tezlikda xuddi shunday g'o'lani 9 bo'lakka arralash uchun necha minut ketadi?", '32', 'minut',
      ['5 bo\'lak uchun 4 marta arralanadi: bir marta 16 : 4 = 4 minut', '9 bo\'lak uchun 8 marta: 8 · 4 = 32 minut'], { izoh: "Rasm chiz: bo'laklar va kesishlar soni farq qiladi!" }),
    n(T.mantiq, 2, "🧍 Malika navbatda oldindan sanaganda 10-o'rinda, orqadan sanaganda 13-o'rinda turibdi. Navbatda nechta kishi bor?", '22', 'ta', ['Oldida 9 kishi, orqasida 12 kishi', '9 + 12 + 1 = 22'], { izoh: "Malikani ikki marta sanab qo'yma!" }),
    n(T.mantiq, 3, `📅 ${WEEK} Bugun chorshanba. 400 kundan keyin haftaning qaysi kuni bo'ladi? Raqamini yozing.`, '4', '',
      ["400 = 57 · 7 + 1 — 57 ta to'liq hafta va yana 1 kun", 'Chorshanbadan 1 kun keyin — payshanba', 'Payshanba — 4'], { izoh: '7 kunlik to\'liq haftalarni tashlab yubor!' }),
    e(T.amal, 3, '✖️ Hisoblang', '654 000 × 203', '132762000', ['654 · 203 = 654 · 200 + 654 · 3 = 130 800 + 1 962 = 132 762', 'Uchta nolni qo\'shamiz: 132 762 000'], ROUND),
    n(T.amal, 3, '✖️ Hisoblang: 708 · 46 000 = ?', '32568000', '', ['708 · 46 = 708 · 40 + 708 · 6 = 28 320 + 4 248 = 32 568', 'Uchta nolni qo\'shamiz: 32 568 000'], ROUND),
    n(T.masala, 3, "📱 Ma'ruf planshetni bir yo'la 6 240 000 so'mga yoki 12 oy davomida oyiga 548 000 so'mdan kreditga olishi mumkin. Kreditga olsa, qancha ko'p pul to'laydi?", '336000', "so'm",
      ["Kredit: 548 000 · 12 = 6 576 000 so'm", "6 576 000 − 6 240 000 = 336 000 so'm"]),
    n(T.olchov, 3, '🔷 Muntazam shakllar: kvadratning tomoni 512 sm, teng tomonli uchburchakning tomoni 307 sm. Kvadrat va uchburchak perimetrlari yig\'indisini toping.', '2969', 'sm',
      ['Kvadrat: 512 · 4 = 2 048 sm', 'Uchburchak: 307 · 3 = 921 sm', '2 048 + 921 = 2 969 sm'], { izoh: 'Muntazam shaklning hamma tomonlari teng!' }),
    n(T.masala, 2, "⭐ Bino 18 ta yulduzcha bilan bezatildi. Bitta yulduzchaga 236 000 so'm ketdi. Hammasiga qancha pul sarflandi?", '4248000', "so'm", ["236 000 · 18 = 4 248 000 so'm"]),
    n(T.masala, 3, "🏦 Bankning 500 nafar mijoziga kredit berildi: 286 nafariga 485 000 so'mdan, qolganlariga 213 500 so'mdan. Kredit uchun jami qancha pul ajratildi?", '184399000', "so'm",
      ['Qolganlar: 500 − 286 = 214 nafar', '286 · 485 000 = 138 710 000', '214 · 213 500 = 45 689 000', "Jami: 184 399 000 so'm"], CAREFUL),
    e(T.amal, 3, "✖️ Ko'paytirishni ustun ko'rinishida bajaring", '248 150 × 603', '149634450', ['248 150 · 3 = 744 450', '248 150 · 600 = 148 890 000', '744 450 + 148 890 000 = 149 634 450'], COLUMN),
    n(T.masala, 3, "🏦 Bank Furqat akaga har oy 287 000 so'm to'laydi. 15 yilda u qancha pul oladi?", '51660000', "so'm", ['15 yil = 15 · 12 = 180 oy', "287 000 · 180 = 51 660 000 so'm"], CAREFUL),
    n(T.amal, 3, '🧮 Amallar tartibi bo\'yicha hisoblang: 748 000 − 507 · 16 + 302 · 365 000', '110969888', '',
      ['507 · 16 = 8 112', '302 · 365 000 = 110 230 000', '748 000 − 8 112 = 739 888', '739 888 + 110 230 000 = 110 969 888'], ORDER),
    n(T.tenglama, 3, 'Tenglamani yeching: (x + 248) · 7 = 40 · 56', '72', '', ["O'ng tomon: 40 · 56 = 2 240", 'x + 248 = 2 240 : 7 = 320', 'x = 320 − 248 = 72'], INV),
    s(T.mantiq, 3, '🔢 Qonuniyatni toping va oxirgi katakchani to\'ldiring', '2; 3; 5; 9; 17; ?', '33', ['Ayirmalar: 1, 2, 4, 8 — har safar 2 marta ortadi', 'Keyingi ayirma 16: 17 + 16 = 33']),
    n(T.mantiq, 3, "🧠 Uchta qatordagi sonlar bir xil qoida bilan bog'langan. 1-qator: 9, 4, 13. 2-qator: 12, 7, 19. 3-qator: 15, ?, 23. ? o'rniga qaysi son?", '8', '',
      ["Uchinchi son — birinchi ikkitasining yig'indisi: 9 + 4 = 13, 12 + 7 = 19", '15 + ? = 23', '? = 8']),
    n(T.mantiq, 3, "▭ Rasmda nechta to'rtburchak bor? (Kvadratlar ham to'rtburchak hisoblanadi.)", '21', 'ta',
      ['1 katakli: 6 ta, 2 katakli: 5 ta, 3 katakli: 4 ta', '4 katakli: 3 ta, 5 katakli: 2 ta, 6 katakli: 1 ta', '6 + 5 + 4 + 3 + 2 + 1 = 21'], { rasm: pic('t26-q23', grid(6, 1, 80, 70)), ...COUNT }),
    s(T.mantiq, 3, "🪞 Devordagi soat ko'zguda 11:20 ni ko'rsatayotgandek ko'rinmoqda (soat yuzida raqamlar yo'q, tepada — 12). Haqiqatda soat necha?", '?; :; ?', '12; 40',
      ["Ko'zguda strelkalar chap-o'ng almashadi", 'Haqiqiy vaqt = 12:00 − 11:20 = 0:40', "Soat yuzida bu 12:40 bo'ladi"], { izoh: "Ko'zgudagi va haqiqiy vaqt yig'indisi 12 soat bo'ladi!" }),
    n(T.mantiq, 3, "♟ Sinfda 24 nafar o'quvchi bor. 15 nafari shaxmat, 14 nafari shashka o'ynaydi, 2 nafari esa hech birini o'ynamaydi. Nechta o'quvchi faqat shaxmat o'ynaydi?", '8', 'ta',
      ["Kamida bittasini o'ynaydi: 24 − 2 = 22", 'Ikkalasini: 15 + 14 − 22 = 7', 'Faqat shaxmat: 15 − 7 = 8'], { izoh: 'Avval ikkalasini o\'ynaydiganlarni top!' }),
  ],
  27: [
    e(T.amal, 2, '🧮 Ifodaning qiymatini toping', '6 × 9 − 4 × 5 + 63 : 7', '43', ['6 × 9 = 54, 4 × 5 = 20, 63 : 7 = 9', '54 − 20 = 34', '34 + 9 = 43'], ORDER),
    n(T.olchov, 3, "📐 To'g'ri to'rtburchakning yuzi 56 sm², eni 7 sm. Uning perimetrini toping.", '30', 'sm', ['Uzunligi: 56 : 7 = 8 sm', 'P = 2 · (8 + 7) = 30 sm'], { izoh: "Avval yuzdan uzunligini top!" }),
    n(T.olchov, 2, '⚖️ 8 kg 69 g − 3 kg 875 g = ? g', '4194', 'g', ['8 kg 69 g = 8 069 g (8 690 emas!)', '3 kg 875 g = 3 875 g', '8 069 − 3 875 = 4 194 g']),
    n(T.kasr, 2, '🍕 Hisoblang: $\\frac{4}{9} + \\frac{3}{9} - \\frac{5}{9} = ?$  (javobni kasr ko\'rinishida yozing, masalan 1/9)', '2/9', '', ['Maxrajlari teng — faqat suratlar bilan ishlaymiz', '4 + 3 − 5 = 2', 'Javob: 2/9']),
    s(T.olchov, 2, '🎬 Film soat 20:40 da boshlanib, 145 daqiqa davom etdi. U soat nechada tugadi?', '?; :; ?', '23; 05', ['145 daqiqa = 2 soat 25 daqiqa', '20:40 + 2 soat = 22:40', '22:40 + 25 daqiqa = 23:05'], TIME),
    n(T.masala, 2, "👥 64 nafar o'quvchini teng 8 ta guruhga bo'lishdi. Har bir guruhdan 3 nafari navbatchi bo'ldi. Navbatchi bo'lmagan o'quvchilar jami nechta?", '40', 'ta',
      ['Har bir guruhda: 64 : 8 = 8', 'Navbatchilar: 8 · 3 = 24', 'Navbatchi emas: 64 − 24 = 40'], CAREFUL),
    n(T.mantiq, 3, "🌳 Uzunligi 24 m bo'lgan yo'lakning ikkala tomoniga boshidan oxirigacha har 3 m dan daraxt ekildi (boshida ham, oxirida ham daraxt bor). Jami nechta daraxt ekildi?", '18', 'ta',
      ['Bir tomonda oraliqlar: 24 : 3 = 8', "Daraxtlar oraliqdan bittaga ko'p: 9 ta", 'Ikkala tomonda: 9 · 2 = 18'], { izoh: "Rasm chiz: daraxtlar va oraliqlar soni farq qiladi!" }),
    n(T.mantiq, 3, "🤔 Lola bir son o'yladi. Uni 5 ga ko'paytirdi, natijadan 6 ni ayirdi, hosil bo'lgan sonni 7 ga bo'ldi va 3 ni qo'shdi. 10 chiqdi. Lola qaysi sonni o'ylagan?", '11', '',
      ['Oxiridan teskari amallar: 10 − 3 = 7', '7 · 7 = 49', '49 + 6 = 55', '55 : 5 = 11'], BACK),
    n(T.mantiq, 3, "⚖️ Tarozilar muvozanatda: 3 ta tarvuz = 4 ta qovun, 1 ta qovun = 9 ta o'rik. 1 ta tarvuz nechta o'rikka teng?", '12', 'ta',
      ["4 ta qovun = 4 · 9 = 36 ta o'rik", "3 ta tarvuz = 36 ta o'rik", "1 ta tarvuz = 36 : 3 = 12 ta o'rik"]),
    n(T.mantiq, 3, '🃏 1, 3, 5, 7 va 9 raqamli 5 ta kartochkadan raqamlari takrorlanmaydigan nechta uch xonali son tuzish mumkin?', '60', 'ta',
      ['Birinchi raqam — 5 xil tanlov', 'Ikkinchisi — qolgan 4 tadan biri, uchinchisi — qolgan 3 tadan biri', '5 · 4 · 3 = 60']),
    n(T.masala, 3, "🛒 Hamid bozordan 6 kg kartoshka (1 kg — 7 200 so'm) va 4 shisha yog' (1 shisha — 18 400 so'm) oldi. 150 000 so'mdan qancha puli qoldi?", '33200', "so'm",
      ["Kartoshka: 6 · 7 200 = 43 200", "Yog': 4 · 18 400 = 73 600", 'Xarid: 116 800', "Qoldi: 150 000 − 116 800 = 33 200 so'm"], CAREFUL),
    n(T.masala, 3, "🧱 6 dona g'isht uchun 27 kg loy kerak. 12 400 dona g'isht uchun qancha loy kerak?", '55800', 'kg',
      ["6 dona — 27 kg, demak 2 dona g'ishtga: 27 : 3 = 9 kg", '12 400 dona = 6 200 ta juftlik', '6 200 · 9 = 55 800 kg'], { izoh: "Avval 2 dona g'isht uchun qancha loy ketishini top!" }),
    n(T.tenglama, 3, "🤔 Elbek bir sonni o'yladi, unga 15 800 ni qo'shib, 60 va 7 400 ning ko'paytmasini oldi. Elbek qanday sonni o'ylagan?", '428200', '',
      ["Ko'paytma: 60 · 7 400 = 444 000", 'x + 15 800 = 444 000', 'x = 428 200'], INV),
    n(T.masala, 2, "🥐 Qandolat sexida xamir uchun: un 120 kg, tuz 2 kg, shakar 75 kg, sariyog' 48 kg, tuxum kukuni 19 kg, tvorog 135 kg, qatiq 30 kg, murabbo 46 kg olindi. Xamirning massasi necha kilogramm?", '475', 'kg',
      ['Qulay juftlar: 120 + 30 = 150, 75 + 135 = 210', "2 + 48 = 50, 19 + 46 = 65", '150 + 210 + 50 + 65 = 475 kg'], { izoh: "Yig'indisi yaxlit son chiqadigan juftlarni top!" }),
    n(T.masala, 3, '🥯 Novvoyxona soatiga 750 paket teshikkulcha tayyorlaydi va kuniga 9 soat ishlaydi. May oyida (31 kun) har kuni ishlab, necha paket tayyorlagan?', '209250', 'paket',
      ['Bir kunda: 750 · 9 = 6 750 paket', 'May oyida: 6 750 · 31 = 209 250 paket']),
    n(T.olchov, 3, "✅ Qaysi taqqoslash to'g'ri? Raqamini yozing. 1) 7 m < 69 dm   2) 54 sm < 5 sm 4 mm   3) 3 dm > 299 mm   4) 40 000 · 12 000 < 40 000 · 8 000", '3', '',
      ['1) 7 m = 70 dm > 69 dm — noto\'g\'ri', '2) 54 sm = 540 mm, 5 sm 4 mm = 54 mm — noto\'g\'ri', '3) 3 dm = 300 mm > 299 mm — to\'g\'ri ✔', '4) 12 000 > 8 000 — noto\'g\'ri'], { izoh: 'Avval bir xil birlikka o\'tkaz!' }),
    n(T.masala, 2, "💍 Anora har bir taqinchoqqa 135 000 so'm sarflab, 210 000 so'mdan sotadi. 15 ta taqinchoq sotsa, qancha foyda oladi?", '1125000', "so'm",
      ["Bittasidan foyda: 210 000 − 135 000 = 75 000 so'm", "15 ta: 75 000 · 15 = 1 125 000 so'm"]),
    n(T.mantiq, 3, "🎯 Viktorinada har bir to'g'ri javob uchun 5 ochko beriladi, har bir noto'g'ri javob uchun 3 ochko olib tashlanadi. Farida 10 ta savolga javob berib, 26 ochko to'pladi. U nechta to'g'ri javob bergan?", '7', 'ta',
      ['Hammasi to\'g\'ri bo\'lsa: 10 · 5 = 50 ochko', 'Har bir noto\'g\'ri javob 5 + 3 = 8 ochko kamaytiradi', '50 − 26 = 24, 24 : 8 = 3 ta noto\'g\'ri', "To'g'ri: 10 − 3 = 7 ta"], { izoh: 'Avval hammasini to\'g\'ri deb faraz qil!' }),
    n(T.olchov, 3, "🧵 Uchta mato bo'lagi bor: A — tomoni 26 sm bo'lgan kvadrat; B — bo'yi 34 sm, eni 19 sm; D — bo'yi 29 sm, eni 23 sm. Eng katta bo'lakning yuzi qancha?", '676', 'sm²',
      ['A: 26 · 26 = 676 sm²', 'B: 34 · 19 = 646 sm²', 'D: 29 · 23 = 667 sm²', 'Eng kattasi — A: 676 sm²'], { izoh: "To'g'ri to'rtburchak yuzi = bo'yi × eni." }),
    n(T.masala, 3, "🪟 Darparda uchun 20 m shoyi, 10 m tafta va 6 m bog'ich kerak. 1-do'konda 1 metri: shoyi 70 000, tafta 32 000, bog'ich 14 000 so'm. 2-do'konda: shoyi 68 000, tafta 30 000, bog'ich 25 000 so'm. Arzonroq do'kondan olinsa, qancha to'lanadi?", '1804000', "so'm",
      ['1-do\'kon: 1 400 000 + 320 000 + 84 000 = 1 804 000', '2-do\'kon: 1 360 000 + 300 000 + 150 000 = 1 810 000', "Arzonrog'i — 1-do'kon: 1 804 000 so'm"], CAREFUL),
    s(T.mantiq, 3, '🔢 Qonuniyatni toping va oxirgi katakchani to\'ldiring', '1; 4; 10; 22; 46; ?', '94', ['Har bir son oldingisining 2 baravaridan 2 ta ko\'p: 1 · 2 + 2 = 4, 4 · 2 + 2 = 10', '46 · 2 + 2 = 94']),
    n(T.mantiq, 3, "🧠 Uchta qatordagi sonlar bir xil qoida bilan bog'langan. 1-qator: 6, 2, 3. 2-qator: 24, 4, 6. 3-qator: 56, 7, ?. ? o'rniga qaysi son?", '8', '',
      ["Birinchi son qolgan ikkitasining ko'paytmasi: 2 · 3 = 6, 4 · 6 = 24", '7 · ? = 56', '? = 8']),
    n(T.mantiq, 3, '🔺 Rasmda nechta uchburchak bor?', '20', 'ta',
      ['Uchidan chiqqan 5 ta chiziqdan ikkitasini 10 xil usulda tanlash mumkin', 'Har bir gorizontal chiziq (2 ta: ichkaridagi va asos) bilan ular uchburchak hosil qiladi', '10 · 2 = 20'],
      { rasm: pic('t27-q23', fan([100, 180, 260], [120])), ...COUNT }),
    n(T.mantiq, 3, "🧊 Kubiklardan 3 qavatli piramida yasaldi: pastki qavat 4 × 4, o'rtadagisi 3 × 3, eng tepada 2 × 2 kubik. Piramida nechta kubikdan iborat?", '29', 'ta',
      ['Qavatlar: 16, 9, 4', '16 + 9 + 4 = 29']),
    n(T.mantiq, 3, "📏 Besh do'st bo'y o'lchashdi: Sardor Validan past; Vali Alidan past; Ali Jasurdan past; Bobur Sardordan past. Balanddan sanaganda 2-o'rinda kim turadi? Raqamini yozing: Sardor — 1, Vali — 2, Ali — 3, Jasur — 4, Bobur — 5.", '3', '',
      ['Jasur > Ali > Vali > Sardor > Bobur', "2-o'rinda — Ali (3)"], CAREFUL),
  ],
  28: [
    e(T.amal, 2, '🧮 Ifodaning qiymatini toping', '24 + 5 × 9 − 36 : 4', '60', ['5 × 9 = 45, 36 : 4 = 9', '24 + 45 = 69', '69 − 9 = 60'], ORDER),
    n(T.olchov, 2, '🔺 Uchburchakning perimetri 40 sm. Bir tomoni 12 sm, ikkinchisi undan 5 sm uzun. Uchinchi tomoni necha santimetr?', '11', 'sm', ['Ikkinchi tomon: 12 + 5 = 17 sm', 'Uchinchi tomon: 40 − 12 − 17 = 11 sm']),
    n(T.olchov, 2, '⏱ 4 soat 30 daqiqa + 3 soat 45 daqiqa = ? daqiqa', '495', 'daqiqa', ['4 soat 30 daqiqa = 270 daqiqa', '3 soat 45 daqiqa = 225 daqiqa', '270 + 225 = 495 daqiqa'], TIME),
    n(T.kasr, 2, '🍫 Butunning $\\frac{5}{6}$ qismi 45 ga teng. Butunni toping.', '54', '', ['Bitta qism ($\\frac{1}{6}$): 45 : 5 = 9', 'Butun — 6 ta qism: 9 · 6 = 54'], { izoh: 'Avval bitta qismini top!' }),
    s(T.olchov, 2, '⏱ 1 soat 25 daqiqa + 55 daqiqa = ? Kataklarni to\'ldiring.', '?; soat; ?; daqiqa', '2; 20', ['25 + 55 = 80 daqiqa = 1 soat 20 daqiqa', '1 soat + 1 soat 20 daqiqa = 2 soat 20 daqiqa'], TIME),
    n(T.masala, 3, "💰 Azizda 450 so'm bor. Boburda Azizdagidan 2 marta ko'p, Sardorda esa Aziz va Boburning pullari yig'indisidan 3 marta kam. Uchalasida jami necha so'm bor?", '1800', "so'm",
      ["Bobur: 450 · 2 = 900 so'm", "Aziz va Bobur: 1 350 so'm, Sardor: 1 350 : 3 = 450 so'm", "Jami: 1 350 + 450 = 1 800 so'm"], CAREFUL),
    n(T.masala, 3, "👨‍👦 O'g'il 8 yoshda, ota undan 30 yosh katta. Necha yildan keyin ularning yoshlari yig'indisi 70 ga teng bo'ladi?", '12', 'yil',
      ['Ota: 8 + 30 = 38 yosh, hozir yig\'indi: 46', 'Har yili yig\'indi 2 ga ortadi', '70 − 46 = 24, 24 : 2 = 12 yil'], { izoh: "Har yili ikkala yosh ham bir yoshga ortadi!" }),
    n(T.mantiq, 3, "🎈 Qutida 4 ta oq, 7 ta qora va 9 ta qizil shar bor. Qaramasdan kamida nechta shar olinsa, ular orasida albatta har bir rangdan kamida bittadan shar bo'ladi?", '17', 'ta',
      ["Eng omadsiz holat: avval hamma qizil va qora sharlar chiqadi — 9 + 7 = 16 ta", 'Keyingi 17-shar albatta oq bo\'ladi'], { izoh: 'Eng omadsiz holatni o\'ylab ko\'r!' }),
    n(T.mantiq, 3, '🐔🐰 Hovlida tovuqlar va quyonlar bor: jami 22 ta bosh va 62 ta oyoq. Quyonlar nechta?', '9', 'ta',
      ["Hammasi tovuq bo'lsa: 22 · 2 = 44 ta oyoq", 'Ortiqcha oyoqlar: 62 − 44 = 18', 'Har bir quyonda 2 ta ortiqcha oyoq: 18 : 2 = 9 ta'], { izoh: "Tovuq — 2 oyoq, quyon — 4 oyoq. Avval hammasini tovuq deb hisobla!" }),
    n(T.mantiq, 3, '📖 Kitob betlari 1 dan 199 gacha raqamlab chiqildi. Hammasi bo\'lib nechta raqam yozilgan?', '489', 'ta',
      ['1–9-betlar: 9 ta raqam', '10–99-betlar: 90 · 2 = 180 ta', '100–199-betlar: 100 · 3 = 300 ta', 'Jami: 9 + 180 + 300 = 489'], PAGES),
    n(T.masala, 2, "🍎 Olmaning narxi 1 kg uchun 23 600 so'm, miqdori 6 kg. Qiymatini toping.", '141600', "so'm", ['Qiymat = narx · miqdor', "23 600 · 6 = 141 600 so'm"], PRICE),
    n(T.masala, 2, "✏️ Qalamning narxi 3 500 so'm, xaridning qiymati 84 000 so'm. Nechta qalam olingan?", '24', 'ta', ['Miqdor = qiymat : narx', '84 000 : 3 500 = 24 ta'], PRICE),
    n(T.masala, 2, "🎀 6 m tasma 57 000 so'm turadi. 1 metr tasmaning narxi qancha?", '9500', "so'm", ['Narx = qiymat : miqdor', "57 000 : 6 = 9 500 so'm"], PRICE),
    n(T.masala, 3, "🍦 Murod 9 ta muzqaymoq (biri 11 000 so'm) va 2 ta tort (biri 34 000 so'm) oldi. Hamyonidagi 200 000 so'mdan qancha qoladi?", '33000', "so'm",
      ['Muzqaymoqlar: 9 · 11 000 = 99 000', 'Tortlar: 2 · 34 000 = 68 000', 'Xarid: 167 000', "Qoldi: 200 000 − 167 000 = 33 000 so'm"], CAREFUL),
    n(T.masala, 3, "🥔 6 kg kartoshka 39 000 so'm bo'lsa, 10 kg kartoshka qancha bo'ladi?", '65000', "so'm", ["1 kg: 39 000 : 6 = 6 500 so'm", "10 kg: 6 500 · 10 = 65 000 so'm"], { izoh: "Avval 1 kg narxini top!" }),
    n(T.masala, 3, "🧈 Bir shisha yog' 14 000 so'm, u bir quti sutdan 5 000 so'm arzon. 4 shisha yog' va 3 quti sut qancha turadi?", '113000', "so'm",
      ["Sut: 14 000 + 5 000 = 19 000 so'm", "4 shisha yog': 56 000", '3 quti sut: 57 000', "Jami: 113 000 so'm"], { izoh: '«Arzon» so\'ziga e\'tibor ber: sut qimmatroq!' }),
    n(T.masala, 3, "🎪 7 kishilik oila sirkka borish uchun 350 000 so'm ajratdi. 3 ta 55 000 so'mlik va 4 ta 25 000 so'mlik chipta olishdi. Qancha pul qoldi?", '85000', "so'm",
      ['3 · 55 000 = 165 000', '4 · 25 000 = 100 000', 'Chiptalar: 265 000', "Qoldi: 350 000 − 265 000 = 85 000 so'm"]),
    n(T.tenglama, 3, 'Tenglamani yeching: 52 300 + (815 470 − y) = 643 680', '224090', '', ['815 470 − y = 643 680 − 52 300 = 591 380', 'y = 815 470 − 591 380', 'y = 224 090'], INV),
    n(T.tenglama, 3, 'Tenglamani yeching: 374 520 − (x + 18 245) = 92 185', '264090', '', ['x + 18 245 = 374 520 − 92 185 = 282 335', 'x = 282 335 − 18 245', 'x = 264 090'], INV),
    n(T.masala, 3, "🧵 Chitning narxi 1 metr uchun 28 400 so'm, miqdori 8 m. Atlasning narxi 1 metr uchun 51 600 so'm, miqdori 6 m. Ikkala mato uchun jami qancha to'lanadi?", '536800', "so'm",
      ['Chit: 28 400 · 8 = 227 200', 'Atlas: 51 600 · 6 = 309 600', "Jami: 536 800 so'm"], PRICE),
    s(T.mantiq, 3, '🔢 Qonuniyatni toping va oxirgi katakchani to\'ldiring', '2; 4; 12; 48; ?', '240', ['2 · 2 = 4, 4 · 3 = 12, 12 · 4 = 48 — har safar ko\'paytuvchi 1 ga ortadi', '48 · 5 = 240']),
    n(T.mantiq, 3, "🧠 Uchta qatordagi sonlar bir xil qoida bilan bog'langan. 1-qator: 8, 3, 2. 2-qator: 10, 4, 2. 3-qator: 23, 7, ?. ? o'rniga qaysi son?", '3', '',
      ["Birinchi son = qolgan ikkitasining ko'paytmasi + 2: 3 · 2 + 2 = 8, 4 · 2 + 2 = 10", '7 · ? + 2 = 23 → 7 · ? = 21', '? = 3']),
    n(T.mantiq, 3, "▭ Rasmda nechta to'rtburchak bor? (Kvadratlar ham to'rtburchak hisoblanadi.)", '15', 'ta',
      ['1 katakli: 5 ta, 2 katakli: 4 ta, 3 katakli: 3 ta', '4 katakli: 2 ta, 5 katakli: 1 ta', '5 + 4 + 3 + 2 + 1 = 15'], { rasm: pic('t28-q23', grid(5, 1)), ...COUNT }),
    n(T.mantiq, 3, '🎲 Rasmdagi yoyilmadan kub yasaldi. 1 raqamli yoq qarshisida qaysi raqam bo\'ladi?', '3', '',
      ["O'rta qatordagi 4 ta yoq (1, 4, 3, 5) kubni aylanib o'raydi", 'Bu qatorda bittadan keyingi yoqlar qarama-qarshi: 1 va 3, 4 va 5', '2 va 6 — tepa va past'],
      { rasm: pic('t28-q24', net([[3, 0, '2'], [0, 1, '1'], [1, 1, '4'], [2, 1, '3'], [3, 1, '5'], [1, 2, '6']])) }),
    n(T.mantiq, 3, "🏺 Uch bola o'ynayotganda guldon sindi. Bolalarning gaplari rasmda berilgan. Ulardan faqat bittasi yolg'on gapirdi. Guldonni kim sindirgan? Raqamini yozing: Ulug'bek — 1, Sabina — 2, Diyor — 3.", '1', '',
      ["Ulug'bek sindirgan bo'lsa: faqat Ulug'bek yolg'on gapirgan ✔", "Sabina sindirgan bo'lsa: Sabina va Diyor yolg'on — mos emas", "Diyor sindirgan bo'lsa: Ulug'bek va Diyor yolg'on — mos emas"],
      { rasm: pic('t28-q25', kids([["Ulug'bek", KID_COLORS[0], '«Sabina sindirdi.»'], ['Sabina', KID_COLORS[1], '«Men sindirmadim.»'], ['Diyor', KID_COLORS[2], "«Ulug'bek sindirdi.»"]])), ...LIAR }),
  ],
  29: [
    e(T.amal, 2, '🧮 Ifodaning qiymatini toping', '(17 + 29) × 8 − 68', '300', ['Qavs ichi: 17 + 29 = 46', '46 × 8 = 368', '368 − 68 = 300'], BRACKET),
    n(T.olchov, 3, "📐 To'g'ri to'rtburchakning perimetri 50 sm, eni 11 sm. Uning yuzini toping.", '154', 'sm²', ["Uzunlik va en yig'indisi: 50 : 2 = 25 sm", 'Uzunligi: 25 − 11 = 14 sm', 'S = 14 · 11 = 154 sm²']),
    n(T.olchov, 2, '🛣 6 km 7 m − 2 km 950 m = ? m', '3057', 'm', ['6 km 7 m = 6 007 m (6 700 emas!)', '2 km 950 m = 2 950 m', '6 007 − 2 950 = 3 057 m']),
    n(T.kasr, 3, '🍰 96 ning $\\frac{1}{2}$ qismidan uning $\\frac{1}{3}$ qismini ayiring.', '16', '', ['96 : 2 = 48', '96 : 3 = 32', '48 − 32 = 16']),
    s(T.olchov, 2, "⚽ O'yin soat 13:45 da boshlanib, 155 daqiqa davom etdi. U soat nechada tugadi?", '?; :; ?', '16; 20', ['155 daqiqa = 2 soat 35 daqiqa', '13:45 + 2 soat = 15:45', '15:45 + 35 daqiqa = 16:20'], TIME),
    n(T.masala, 2, "📚 Do'konda 920 ta kitob bor edi. Birinchi kuni 165 ta, ikkinchi kuni undan 2 marta ko'p kitob sotildi. Nechta kitob qoldi?", '425', 'ta', ['2-kun: 165 · 2 = 330', 'Sotildi: 165 + 330 = 495', 'Qoldi: 920 − 495 = 425'], CAREFUL),
    n(T.mantiq, 3, "➕ 2 + 4 + 6 + … + 70 yig'indisini toping.", '1260', '', ["Qo'shiluvchilar soni: 70 : 2 = 35 ta", "Har bir juftlik: 2 + 70 = 72 — 17 ta juftlik va o'rtadagi 36", '17 · 72 + 36 = 1 260'], { izoh: 'Birinchi va oxirgi sonni juftlab qo\'shib ko\'r!' }),
    n(T.mantiq, 3, "🍎 Ikki savatda jami 60 ta olma bor. Birinchi savatdan ikkinchisiga 8 ta olma olinsa, ikkinchisida birinchisidagidan 3 marta ko'p bo'ladi. Dastlab birinchi savatda nechta olma bo'lgan?", '23', 'ta',
      ['Keyin: birinchisida 1 qism, ikkinchisida 3 qism — 4 qism = 60', 'Bir qism: 15 — birinchisida 15 ta qoldi', 'Dastlab: 15 + 8 = 23 ta'], { izoh: 'Oxiridan boshlab o\'yla!' }),
    n(T.mantiq, 3, "🪵 Yog'och g'o'lani 6 bo'lakka arralash uchun 25 minut ketdi. Shu tezlikda xuddi shunday g'o'lani 10 bo'lakka arralash uchun necha minut ketadi?", '45', 'minut',
      ['6 bo\'lak uchun 5 marta arralanadi: bir marta 25 : 5 = 5 minut', '10 bo\'lak uchun 9 marta: 9 · 5 = 45 minut'], { izoh: "Rasm chiz: bo'laklar va kesishlar soni farq qiladi!" }),
    n(T.mantiq, 3, '📖 Kitob betlarini raqamlash uchun hammasi bo\'lib 300 ta raqam yozildi. Kitobda nechta bet bor?', '136', 'ta',
      ['1–9-betlar: 9 ta raqam, 10–99-betlar: 180 ta — jami 189 ta', 'Qolgan 300 − 189 = 111 ta raqam — uch xonali betlar: 111 : 3 = 37 ta', 'Betlar: 99 + 37 = 136'], PAGES),
    n(T.masala, 3, "📊 Furqat aka sentabr–dekabr oylarida 420 000, 390 000, 650 000 va 810 000 so'm ishlab topdi, 360 000, 430 000, 510 000 va 920 000 so'm sarfladi. To'rt oyda u foyda ko'rdi. Qanchaga?", '50000', "so'm",
      ["Ishlab topdi: 420 000 + 390 000 + 650 000 + 810 000 = 2 270 000", "Sarfladi: 360 000 + 430 000 + 510 000 + 920 000 = 2 220 000", "Foyda: 2 270 000 − 2 220 000 = 50 000 so'm"], CAREFUL),
    n(T.masala, 3, "🥔 Farhod 60 kg kartoshkani 1 kg uchun 4 500 so'mdan olib, 6 500 so'mdan sotdi. Yo'lkiraga 25 000 so'm, joy ijarasiga 35 000 so'm sarfladi. Uning sof foydasi qancha?", '60000', "so'm",
      ["1 kg dan foyda: 6 500 − 4 500 = 2 000 so'm", '60 kg: 2 000 · 60 = 120 000', "Xarajatlar: 25 000 + 35 000 = 60 000", "Sof foyda: 120 000 − 60 000 = 60 000 so'm"], CAREFUL),
    n(T.masala, 3, "🏪 Do'kon sentabrda 3 245 000 so'm foyda ko'rdi. Keyingi ikki oyning har birida foyda oldingi oyga nisbatan 2 marta ko'paydi. Kuzda jami qancha foyda bo'ldi?", '22715000', "so'm",
      ['Oktabr: 3 245 000 · 2 = 6 490 000', 'Noyabr: 6 490 000 · 2 = 12 980 000', "Jami: 3 245 000 + 6 490 000 + 12 980 000 = 22 715 000 so'm"]),
    n(T.masala, 2, "🔘 Bitta tugma 2 700 so'm. Muslima n ta tugma uchun 2 700 · n so'm to'laydi. n = 45 bo'lsa, qancha to'laydi?", '121500', "so'm", ["2 700 · 45 = 121 500 so'm"]),
    n(T.masala, 3, "🎭 Ahmad har bir niqobga 900 so'm sarflab, 650 so'mdan sotdi. n ta niqobdan qancha zarar ko'rdi (n = 80)?", '20000', "so'm", ["Bittasidan zarar: 900 − 650 = 250 so'm", "80 ta: 250 · 80 = 20 000 so'm"]),
    n(T.olchov, 2, '⏱ 8 soat 25 minut necha minutga teng?', '505', 'minut', ['8 soat = 8 · 60 = 480 minut', '480 + 25 = 505 minut'], TIME),
    s(T.olchov, 3, "🕰 Bahrom ishni soat 6:30 da boshlab, 17:15 da tugatdi. Uning ish kuni qancha davom etdi?", '?; soat; ?; min', '10; 45',
      ['6:30 dan 16:30 gacha — 10 soat', '16:30 dan 17:15 gacha — 45 minut', '10 soat 45 minut'], TIME),
    n(T.amal, 2, "🧮 915 va 768 sonlari ayirmasini 7 ga ko'paytiring.", '1029', '', ['915 − 768 = 147', '147 · 7 = 1 029']),
    n(T.amal, 3, '🧮 To\'g\'ri tartibda hisoblang: (720 : 9 + 1 500 : 50) · 11 + 3 · (720 − 386)', '2212', '',
      ['720 : 9 = 80, 1 500 : 50 = 30, 80 + 30 = 110', '110 · 11 = 1 210', '720 − 386 = 334, 3 · 334 = 1 002', '1 210 + 1 002 = 2 212'], FULL),
    n(T.masala, 3, "🧶 Aziza 4 oyda 28 ta bosh kiyim to'qidi. Shu tezlikda 49 ta bosh kiyimni necha oyda to'qiydi?", '7', 'oy', ['Bir oyda: 28 : 4 = 7 ta', '49 : 7 = 7 oy'], { izoh: "Avval bir oyda nechta to'qishini top!" }),
    s(T.mantiq, 3, '🔢 Qonuniyatni toping va oxirgi katakchani to\'ldiring', '3; 6; 11; 18; 27; ?', '38', ['Ayirmalar: 3, 5, 7, 9 — toq sonlar', 'Keyingi ayirma 11: 27 + 11 = 38']),
    n(T.mantiq, 3, "🧠 Uchta qatordagi sonlar bir xil qoida bilan bog'langan. 1-qator: 20, 4, 5. 2-qator: 27, 3, 9. 3-qator: 32, ?, 4. ? o'rniga qaysi son?", '8', '',
      ["Birinchi son qolgan ikkitasining ko'paytmasi: 4 · 5 = 20, 3 · 9 = 27", '? · 4 = 32', '? = 8']),
    n(T.mantiq, 3, '🔺 Rasmda nechta uchburchak bor?', '30', 'ta',
      ['Uchidan chiqqan 5 ta chiziqdan ikkitasini 10 xil usulda tanlash mumkin', 'Har bir gorizontal chiziq (3 ta: ichkaridagi 2 tasi va asos) bilan ular uchburchak hosil qiladi', '10 · 3 = 30'],
      { rasm: pic('t29-q23', fan([100, 180, 260], [100, 160])), ...COUNT }),
    s(T.mantiq, 3, "🪞 Devordagi soat ko'zguda 6:50 ni ko'rsatayotgandek ko'rinmoqda (soat yuzida raqamlar yo'q, tepada — 12). Haqiqatda soat necha?", '?; :; ?', '5; 10',
      ["Ko'zguda strelkalar chap-o'ng almashadi", 'Haqiqiy vaqt = 12:00 − 6:50', '11:60 − 6:50 = 5:10']),
    n(T.mantiq, 3, "♟ Sinfda 23 nafar o'quvchi bor. 16 nafari shaxmat, 12 nafari shashka o'ynaydi, 3 nafari esa hech birini o'ynamaydi. Nechta o'quvchi ikkala o'yinni ham o'ynaydi?", '8', 'ta',
      ["Kamida bittasini o'ynaydi: 23 − 3 = 20", '16 + 12 = 28', 'Ikkalasini: 28 − 20 = 8'], { izoh: "Avval hech narsa o'ynamaydiganlarni ayir!" }),
  ],
  30: [
    e(T.amal, 2, '🧮 Ifodaning qiymatini toping', '9 × 7 − 6 × 6 + 45 : 5', '36', ['9 × 7 = 63, 6 × 6 = 36, 45 : 5 = 9', '63 − 36 = 27', '27 + 9 = 36'], ORDER),
    n(T.olchov, 3, '🟦 Kvadratning perimetri 80 sm. Uning yuzini toping.', '400', 'sm²', ['Tomoni: 80 : 4 = 20 sm', 'S = 20 · 20 = 400 sm²'], { izoh: 'Avval tomonini top!' }),
    n(T.olchov, 2, '📏 3 dm 6 sm + 5 dm 9 sm = ? sm', '95', 'sm', ['3 dm 6 sm = 36 sm, 5 dm 9 sm = 59 sm', '36 + 59 = 95 sm'], { izoh: '1 dm = 10 sm' }),
    n(T.kasr, 2, '🍕 45 ning $\\frac{4}{5}$ qismini toping.', '36', '', ['$\\frac{1}{5}$ qismi: 45 : 5 = 9', '4 ta qism: 9 · 4 = 36'], { izoh: 'Avval bitta qismini top, keyin kerakli sonda qismni ol!' }),
    s(T.olchov, 2, '⏳ 310 daqiqa necha soat necha daqiqa bo\'ladi? Kataklarni to\'ldiring.', '?; soat; ?; daqiqa', '5; 10', ['5 soat = 300 daqiqa', '310 − 300 = 10 daqiqa'], TIME),
    n(T.masala, 2, "✏️ 5 ta qutida 6 tadan, 3 ta qutida 8 tadan qalam bor. Yana 13 ta alohida qalam bor. Jami nechta qalam bor?", '67', 'ta', ['5 · 6 = 30', '3 · 8 = 24', '30 + 24 + 13 = 67']),
    n(T.mantiq, 3, "🛗 Lift 1-qavatdan 3-qavatga 18 soniyada ko'tariladi. Shu tezlikda 4-qavatdan 12-qavatga necha soniyada ko'tariladi?", '72', 'soniya',
      ['1-qavatdan 3-qavatgacha 2 ta oraliq: bir oraliq 18 : 2 = 9 soniya', '4-qavatdan 12-qavatgacha 8 ta oraliq: 8 · 9 = 72 soniya'], { izoh: "Rasm chiz: qavatlar va oraliqlar soni farq qiladi!" }),
    n(T.mantiq, 2, "🧍 Malika navbatda oldindan sanaganda 12-o'rinda, orqadan sanaganda 14-o'rinda turibdi. Navbatda nechta kishi bor?", '25', 'ta', ['Oldida 11 kishi, orqasida 13 kishi', '11 + 13 + 1 = 25'], { izoh: "Malikani ikki marta sanab qo'yma!" }),
    n(T.mantiq, 3, `📅 ${WEEK} Bugun chorshanba. 1 000 kundan keyin haftaning qaysi kuni bo'ladi? Raqamini yozing.`, '2', '',
      ["1 000 = 142 · 7 + 6 — 142 ta to'liq hafta va yana 6 kun", 'Chorshanbadan 6 kun keyin — seshanba', 'Seshanba — 2'], { izoh: '7 kunlik to\'liq haftalarni tashlab yubor!' }),
    n(T.mantiq, 3, "🤔 Lola bir son o'yladi. Uni 2 ga ko'paytirdi, natijaga 30 ni qo'shdi, hosil bo'lgan sonni 4 ga bo'ldi va 5 ni ayirdi. 10 chiqdi. Lola qaysi sonni o'ylagan?", '15', '',
      ['Oxiridan teskari amallar: 10 + 5 = 15', '15 · 4 = 60', '60 − 30 = 30', '30 : 2 = 15'], BACK),
    n(T.olchov, 2, "🏫 Madina maktabga soat 7:45 da keladi va 14:15 da ketadi. U maktabda necha minut bo'ladi?", '390', 'minut', ['7:45 dan 13:45 gacha — 6 soat = 360 minut', '13:45 dan 14:15 gacha — 30 minut', '360 + 30 = 390 minut'], TIME),
    n(T.olchov, 2, '🌍 3 sutkada necha minut bor? (1 sutka = 24 soat, 1 soat = 60 minut)', '4320', 'minut', ['3 sutka = 3 · 24 = 72 soat', '72 · 60 = 4 320 minut']),
    n(T.masala, 3, "👩‍🏫 O'qituvchiga ish vaqtining har bir minuti uchun 300 so'm to'lanadi. U kuniga 7 soat, oyiga 24 kun ishlaydi. Uning oylik maoshi qancha?", '3024000', "so'm",
      ['Bir kunda: 7 · 60 = 420 minut', "Bir kunlik maosh: 420 · 300 = 126 000 so'm", "Oylik: 126 000 · 24 = 3 024 000 so'm"], CAREFUL),
    n(T.sonlar, 3, "🧩 Berilgan tenglikdan foydalanib hisoblang: 322 578 + 789 456 = 1 112 034. 322 580 + 789 453 = ?", '1112033', '',
      ["Birinchi qo'shiluvchi 2 taga ortdi, ikkinchisi 3 taga kamaydi", "Yig'indi 1 taga kamayadi: 1 112 034 − 1 = 1 112 033"], { izoh: "Qo'shiluvchilar qanchaga o'zgarganini solishtir — qayta hisoblash shart emas!" }),
    s(T.olchov, 2, '⏱ Hisoblang: 6 soat 12 min − 3 soat 47 min = ?', '?; soat; ?; min', '2; 25', ['12 min dan 47 min ayrilmaydi — 1 soatni 60 minutga aylantiramiz: 5 soat 72 min', '5 soat 72 min − 3 soat 47 min = 2 soat 25 min'], TIME),
    n(T.amal, 3, '🧮 Amallarni bajaring: 8 · 5 : 1 + (90 − 9 · 9) : 3 + 0 · 25', '43', '',
      ['8 · 5 : 1 = 40', 'Qavs ichi: 90 − 81 = 9, 9 : 3 = 3', '0 · 25 = 0', '40 + 3 + 0 = 43'], FULL),
    n(T.masala, 3, "🖼 Maktab uchun bittasi 3 500 so'mdan 420 ta foto qog'oz va bittasi 14 200 so'mdan 85 ta foto ramka sotib olindi. Xaridning umumiy qiymati qancha?", '2677000', "so'm",
      ["Foto qog'oz: 3 500 · 420 = 1 470 000", 'Ramkalar: 14 200 · 85 = 1 207 000', "Jami: 2 677 000 so'm"], PRICE),
    n(T.masala, 3, "🏠 Uyni ta'mirlash uchun 18 qop suvoq (qopi 31 000 so'm), 6 o'ram gulqog'oz (o'rami 685 000 so'm) va 4 banka bo'yoq (bankasi 34 750 so'm) olindi. Jami qancha pul sarflandi?", '4807000', "so'm",
      ['Suvoq: 31 000 · 18 = 558 000', "Gulqog'oz: 685 000 · 6 = 4 110 000", "Bo'yoq: 34 750 · 4 = 139 000", "Jami: 4 807 000 so'm"], CAREFUL),
    s(T.olchov, 2, '⏱ Hisoblang: 7 soat 48 min + 4 soat 57 min = ?', '?; soat; ?; min', '12; 45', ['Soatlar: 7 + 4 = 11', 'Minutlar: 48 + 57 = 105 min = 1 soat 45 min', '12 soat 45 min'], TIME),
    n(T.amal, 2, "✖️ Yaxlit sonlarni ko'paytiring: 70 500 · 4 000 = ?", '282000000', '', ['705 · 4 = 2 820', 'Nollar: 2 + 3 = 5 ta', '282 000 000'], ROUND),
    s(T.mantiq, 3, '🔢 Qonuniyatni toping va oxirgi katakchani to\'ldiring', '1; 2; 6; 15; 31; ?', '56', ['Ayirmalar: 1, 4, 9, 16 — bular 1 · 1, 2 · 2, 3 · 3, 4 · 4', 'Keyingi ayirma 5 · 5 = 25: 31 + 25 = 56']),
    n(T.mantiq, 3, "🧠 Uchta qatordagi sonlar bir xil qoida bilan bog'langan. 1-qator: 5, 6, 31. 2-qator: 4, 7, 29. 3-qator: 8, 3, ?. ? o'rniga qaysi son?", '25', '',
      ["Uchinchi son = birinchi ikkitasining ko'paytmasi + 1: 5 · 6 + 1 = 31, 4 · 7 + 1 = 29", '8 · 3 + 1 = 25']),
    n(T.mantiq, 3, "▭ Rasmda nechta to'rtburchak bor? (Kvadratlar ham to'rtburchak hisoblanadi.)", '30', 'ta',
      ['Har bir ustunda (4 katak): 4 + 3 + 2 + 1 = 10 ta, ikkita ustun — 20 ta', 'Ikki ustunni birga olganda yana 10 ta', '20 + 10 = 30'], { rasm: pic('t30-q23', grid(2, 4, 90, 60)), ...COUNT }),
    n(T.mantiq, 3, "🧊 Kubiklardan shakl yasaldi: pastki qavat 4 × 3, uning ustida 2 × 3 kubik, eng tepada yana 1 ta kubik turibdi. Shakl nechta kubikdan iborat?", '19', 'ta',
      ['Pastki qavat: 12 ta', "O'rtadagi qavat: 6 ta", 'Tepada: 1 ta', '12 + 6 + 1 = 19']),
    n(T.mantiq, 3, "📏 Besh do'st bo'y o'lchashdi: Malika Bekzoddan past; Zarina Bekzoddan baland; Zarina Saidadan past; Malika Doniyordan baland. Eng balandi kim? Raqamini yozing: Malika — 1, Bekzod — 2, Zarina — 3, Saida — 4, Doniyor — 5.", '4', '',
      ['Saida > Zarina > Bekzod > Malika > Doniyor', 'Eng balandi — Saida (4)'], CAREFUL),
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

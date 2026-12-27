// 4-sinf: Prezident maktabiga kirish imtihoniga tayyorgarlik — 3 ta to'liq variant (har birida 20 ta savol).
// Imtihon uslubida: hisob, kasrlar, tenglamalar, qonuniyatlar, geometriya, harakat, mantiq va nostandart topshiriqlar.
// Hammasi ochiq javobli. Javoblar va yechimlar tekshirilgan; yuklagich (yukla-mavzular.js) admin nomidan tasdiqlaydi.
'use strict';
const { SHEET_HEADER } = require('../../server/services/questions');

const GRADE = 4, MINUTES = 40;
const M = {
  amallar: "Ko'p xonali sonlar bilan amallar", kasr: 'Kasrlar', tenglama: 'Murakkab tenglamalar', qonuniyat: 'Sonli qonuniyatlar',
  geometriya: 'Geometrik masalalar', harakat: 'Tezlik, vaqt va masofa', mantiq: 'Mantiqiy masalalar',
  olimpiada: 'Prezident maktabi darajasidagi nostandart topshiriqlar',
};
const TESTS = { v1: '4-sinf: Prezident maktabiga tayyorgarlik — 1-variant', v2: '4-sinf: Prezident maktabiga tayyorgarlik — 2-variant', v3: '4-sinf: Prezident maktabiga tayyorgarlik — 3-variant' };

const n = (m, d, text, ans, unit, steps, extra = {}) => ({ tur: 'number', mavzu: M[m], murakkablik: d, savol: text, javob: ans, qoshimcha: unit || '', yechim: steps, ...extra });
const s = (m, d, text, items, ans, steps, extra = {}) => ({ tur: 'sequence', mavzu: M[m], murakkablik: d, savol: text, qoshimcha: items, javob: ans, yechim: steps, ...extra });

const NEXT = "🔢 Qonuniyatni toping va oxirgi katakchani to'ldiring";
const INV = { izoh: "Noma'lumni topish uchun teskari amalni bajar!" };
const MOVE = { izoh: 'Masofa = tezlik × vaqt.' };

const Q = {
  v1: [
    n('amallar', 2, '🧮 Hisoblang: (2 024 + 976) · 25 : 100', '750', '', ['Qavs ichi: 2 024 + 976 = 3 000', '3 000 · 25 = 75 000', '75 000 : 100 = 750']),
    n('kasr', 2, "📖 Kitobning $\\frac{2}{7}$ qismi o'qildi, 150 bet qoldi. Kitobda necha bet bor?", '210', 'bet', ["Qolgan qism: 5/7", 'Bitta qism: 150 : 5 = 30', 'Butun kitob: 30 · 7 = 210 bet']),
    n('tenglama', 3, 'Tenglamani yeching: 3 · (x − 15) = x + 25', '35', '', ['3 · x − 45 = x + 25', '2 · x = 70', 'x = 35', 'Tekshirish: 3 · 20 = 60, 35 + 25 = 60 ✔'], { izoh: "Qavsni och va noma'lumlarni bir tomonga yig'!" }),
    s('qonuniyat', 2, NEXT, '2; 3; 5; 8; 12; 17; ?', '23', ['Ayirmalar: 1, 2, 3, 4, 5', 'Keyingisi 6: 17 + 6 = 23']),
    n('geometriya', 3, "🟦 Kvadrat parallel chiziqlar bilan 4 ta bir xil to'g'ri to'rtburchakka bo'lindi. Har bir to'g'ri to'rtburchakning perimetri 30 sm. Kvadratning perimetrini toping.", '48', 'sm',
      ["Kvadrat tomoni a bo'lsa, bo'lakning o'lchamlari: a va a/4", 'Bo\'lak perimetri: 2 · (a + a/4) = a · 5/2 = 30 sm → a = 12 sm', 'Kvadrat perimetri: 4 · 12 = 48 sm'], { izoh: 'Rasm chizib ko\'r!' }),
    n('harakat', 3, "🚆 Oralig'i 600 km bo'lgan ikki shahardan bir vaqtda ikki poyezd bir-biriga qarab yo'lga chiqdi: biri 70 km/soat, ikkinchisi 80 km/soat tezlikda. Uchrashguncha birinchi poyezd qancha yo'l bosadi?", '280', 'km',
      ['Yaqinlashish tezligi: 70 + 80 = 150 km/soat', 'Uchrashish vaqti: 600 : 150 = 4 soat', 'Birinchi poyezd: 70 · 4 = 280 km'], MOVE),
    n('mantiq', 2, "⚽ Sinfda 30 nafar o'quvchi bor. 18 nafari futbol, 15 nafari shaxmat bilan shug'ullanadi, 5 nafari ikkalasi bilan. Nechta o'quvchi faqat shaxmat bilan shug'ullanadi?", '10', 'ta', ['Faqat shaxmat: 15 − 5 = 10']),
    n('olimpiada', 2, "🔢 1 dan 50 gacha bo'lgan sonlarning nechtasi ham 3 ga, ham 5 ga bo'linadi?", '3', 'ta', ['Ham 3 ga, ham 5 ga bo\'linadigan sonlar 15 ga bo\'linadi', '15, 30, 45 — 3 ta']),
    n('mantiq', 3, '📚 4 ta har xil kitobni javonga necha xil tartibda terish mumkin?', '24', 'xil', ['1-o\'ringa 4 xil, 2-o\'ringa 3 xil, 3-o\'ringa 2 xil, 4-o\'ringa 1 xil', '4 · 3 · 2 · 1 = 24']),
    n('amallar', 2, '🧮 Qulay usulda hisoblang: 999 · 7 + 7', '7000', '', ['999 · 7 + 1 · 7 = (999 + 1) · 7', '1 000 · 7 = 7 000'], { izoh: "Umumiy ko'paytuvchini qavsdan tashqariga chiqar!" }),
    n('olimpiada', 1, '🕕 Soat 6:00 da soat va daqiqa strelkalari orasidagi burchak necha gradus?', '180', 'gradus', ['Strelkalar bir to\'g\'ri chiziqda, qarama-qarshi', '180°']),
    n('kasr', 2, '⏰ $\\frac{3}{4}$ soat va $\\frac{2}{3}$ soat jami necha daqiqa?', '85', 'daqiqa', ['3/4 soat = 60 : 4 · 3 = 45 daqiqa', '2/3 soat = 60 : 3 · 2 = 40 daqiqa', '45 + 40 = 85 daqiqa']),
    n('harakat', 2, '🚲 Velosipedchi 2 soatda 24 km, piyoda 3 soatda 18 km yurdi. Velosipedchining tezligi piyodanikidan necha marta katta?', '2', 'marta', ['Velosipedchi: 24 : 2 = 12 km/soat', 'Piyoda: 18 : 3 = 6 km/soat', '12 : 6 = 2 marta']),
    s('qonuniyat', 3, NEXT, '1; 4; 10; 22; 46; ?', '94', ['Har bir son oldingisining 2 baravaridan 2 ta ko\'p', '46 · 2 + 2 = 94']),
    n('geometriya', 3, "📐 To'g'ri to'rtburchakning bo'yi 3 marta oshirildi, eni esa 3 marta kamaytirildi. Uning yuzi necha marta o'zgaradi? (O'zgarmasa, 1 deb yozing.)", '1', '',
      ['Yangi yuz = (bo\'yi · 3) · (eni : 3) = bo\'yi · eni', "Yuz o'zgarmaydi — javob 1"], { izoh: 'Misol bilan tekshir: 6 × 3 va 18 × 1.' }),
    n('mantiq', 3, "👨‍👩‍👧‍👦 Oilada har bir o'g'il bolaning 2 ta opa-singlisi, har bir qiz bolaning esa 2 ta aka-ukasi bor. Oilada nechta farzand bor?", '4', 'ta',
      ["O'g'il bolaning opa-singillari — oiladagi hamma qizlar: 2 ta qiz", "Qiz bolaning aka-ukalari — hamma o'g'illar: 2 ta o'g'il", '2 + 2 = 4']),
    n('olimpiada', 3, "🔢 Raqamlari har xil va raqamlari yig'indisi 15 ga teng bo'lgan eng kichik uch xonali son qaysi?", '159', '',
      ['Eng kichik bo\'lishi uchun yuzlar xonasi 1', "Qolgan ikki raqam yig'indisi 14: o'nliklarni iloji boricha kichik — 5 va 9", '159']),
    n('tenglama', 3, "🤔 Bir son 5 ga ko'paytirilib, natijadan 18 ayirilsa, shu sonning 3 baravariga 12 qo'shilganiga teng chiqadi. Bu qaysi son?", '15', '',
      ['5 · x − 18 = 3 · x + 12', '2 · x = 30', 'x = 15'], INV),
    n('amallar', 3, "🍎 Do'kon 1 kg olmani 12 000 so'mdan olib, 15 000 so'mdan sotadi. 360 000 so'm foyda ko'rish uchun necha kilogramm olma sotish kerak?", '120', 'kg', ["1 kg dan foyda: 3 000 so'm", '360 000 : 3 000 = 120 kg']),
    n('olimpiada', 3, "🔢 Raqamlarining ko'paytmasi 12 ga teng bo'lgan nechta ikki xonali son bor?", '4', 'ta', ['12 = 2 · 6 = 3 · 4', '26, 62, 34, 43 — 4 ta']),
  ],
  v2: [
    n('amallar', 2, '🧮 Qulay usulda hisoblang: 25 · 36 · 4 : 9', '400', '', ['25 · 4 = 100', '36 : 9 = 4', '100 · 4 = 400'], { izoh: "Qulay juftlarni birlashtir!" }),
    n('kasr', 2, "🏊 Hovuzning $\\frac{3}{5}$ qismi suv bilan to'ldirilgan. Yana 240 l suv quyilsa, hovuz to'ladi. Hovuz necha litr?", '600', 'l', ["Bo'sh qism: 2/5 = 240 l", 'Bitta qism: 120 l', 'Hovuz: 120 · 5 = 600 l']),
    n('tenglama', 3, 'Tenglamani yeching: (x + 3) · 4 = (x − 3) · 6', '15', '', ['4 · x + 12 = 6 · x − 18', '2 · x = 30', 'x = 15', 'Tekshirish: 18 · 4 = 72, 12 · 6 = 72 ✔'], INV),
    s('qonuniyat', 1, NEXT, '81; 27; 9; 3; ?', '1', ['Har bir son oldingisidan 3 marta kichik', '3 : 3 = 1']),
    n('geometriya', 3, "🟦 Kvadratning yuzi 64 sm². Uning tomonlarining o'rtalari tutashtirilib, ichida yangi kvadrat chizildi. Ichki kvadratning yuzi qancha?", '32', 'sm²',
      ["Ichki kvadrat katta kvadratni 4 ta burchakdagi uchburchak bilan birga to'ldiradi", 'Burchakdagi 4 ta uchburchakni ichkariga buksak, ichki kvadratni aynan qoplaydi', 'Demak, ichki kvadrat — kattasining yarmi: 64 : 2 = 32 sm²'], { izoh: 'Rasm chizib, burchaklarni ichkariga «bukib» ko\'r!' }),
    n('harakat', 3, "🚶 O'g'il uydan 4 km/soat tezlikda yo'lga chiqdi. 1 soatdan keyin ota o'sha yo'ldan 6 km/soat tezlikda chiqdi. Ota o'g'lini necha soatda quvib yetadi?", '2', 'soat',
      ["Ota chiqqanda o'g'il 4 km oldinda", 'Har soatda masofa 6 − 4 = 2 km ga qisqaradi', '4 : 2 = 2 soat'], { izoh: "Bir yo'nalishda harakatlansa, tezliklar ayiriladi!" }),
    n('mantiq', 3, "🪙 Uchta qutining birida tanga bor. 1-qutida «Tanga shu yerda», 2-qutida «Tanga 1-qutida emas», 3-qutida «Tanga 2-qutida emas» deb yozilgan. Yozuvlardan faqat bittasi rost. Tanga qaysi qutida?", '2', '',
      ["Tanga 1-qutida bo'lsa: 1- va 3-yozuv rost — ikkita, mos emas", "Tanga 2-qutida bo'lsa: faqat 2-yozuv rost ✔", "Tanga 3-qutida bo'lsa: 2- va 3-yozuv rost — mos emas"], { izoh: 'Har bir qutini navbat bilan tekshir!' }),
    n('olimpiada', 3, "🔢 1 dan 100 gacha bo'lgan barcha sonlarning raqamlari yig'indisini toping.", '901', '',
      ["1–99: birliklar xonasida har bir raqam (1–9) 10 martadan — 45 · 10 = 450", "O'nliklar xonasida ham 450", '100 ning raqamlari: 1', '450 + 450 + 1 = 901'], { izoh: 'Birliklar va o\'nliklar xonasini alohida hisobla!' }),
    n('mantiq', 2, "⚽ Turnirda 6 ta jamoa qatnashdi, har bir jamoa boshqalari bilan bir martadan o'ynadi. Jami nechta o'yin bo'ldi?", '15', 'ta', ['6 · 5 = 30', "Har bir o'yin ikki marta sanaldi: 30 : 2 = 15"]),
    n('amallar', 3, '🧮 Qulay usulda hisoblang: 48 · 52', '2496', '', ['48 · 52 = (50 − 2) · (50 + 2)', '50 · 50 − 2 · 2 = 2 500 − 4 = 2 496'], { izoh: '50 dan qancha kam va qancha ko\'pligiga qara!' }),
    n('olimpiada', 1, '🕘 Soat 9:00 da soat va daqiqa strelkalari orasidagi kichik burchak necha gradus?', '90', 'gradus', ['Soat yuzining har bir bo\'lagi 30°', '9 dan 12 gacha 3 ta bo\'lak: 90°']),
    n('kasr', 3, "💰 Pulning $\\frac{1}{4}$ qismiga kitob, qolganining $\\frac{1}{3}$ qismiga daftar olindi. 24 000 so'm qoldi. Dastlab qancha pul bor edi?", '48000', "so'm",
      ['Kitobdan keyin: 3/4 qism qoldi', 'Daftarga: 3/4 ning 1/3 qismi = 1/4', 'Qoldi: 1 − 1/4 − 1/4 = 1/2 = 24 000', "Dastlab: 48 000 so'm"], { izoh: "«Qolganining» so'ziga e'tibor ber!" }),
    n('harakat', 3, '🚤 Qayiq oqim bo\'ylab 20 km/soat, oqimga qarshi 14 km/soat tezlikda suzadi. Daryo oqimining tezligi qancha?', '3', 'km/soat',
      ['Oqim bo\'ylab: qayiq + oqim = 20', 'Oqimga qarshi: qayiq − oqim = 14', 'Farq — 2 ta oqim: 20 − 14 = 6, oqim = 3 km/soat']),
    s('qonuniyat', 2, NEXT, '2; 6; 12; 20; 30; 42; ?', '56', ['1 · 2, 2 · 3, 3 · 4, … , 6 · 7', '7 · 8 = 56']),
    n('geometriya', 3, "🎨 Hamma yog'lari bo'yalgan kub 4 × 4 × 4 = 64 ta kichik kubga bo'lindi. Nechta kichik kubning birorta ham yog'i bo'yalmagan?", '8', 'ta',
      ["Bo'yalmaganlar — ichkaridagi kub: har tomondan bittadan qatlam olib tashlanadi", 'Ichki kub: 2 × 2 × 2 = 8'], { izoh: 'Tashqi qatlamni olib tashlasang, nima qoladi?' }),
    n('mantiq', 2, "🧦 Qutida 5 ta oq va 5 ta qora paypoq bor. Qorong'ida kamida nechta paypoq olinsa, ular orasida albatta bir juft bir xil rangli paypoq bo'ladi?", '3', 'ta', ["Omadsiz holat: 1 ta oq, 1 ta qora", 'Uchinchisi albatta ulardan biriga juft bo\'ladi']),
    n('olimpiada', 3, "🔢 Raqamlari faqat 1 va 2 dan iborat nechta to'rt xonali son bor?", '16', 'ta', ['Har bir xonaga 2 xil raqam', '2 · 2 · 2 · 2 = 16']),
    n('tenglama', 2, "🧩 Ikki sonning yig'indisi 72 ga teng, ulardan biri ikkinchisidan 3 marta katta. Kichik sonni toping.", '18', '', ['Kichigi 1 qism, kattasi 3 qism — jami 4 qism = 72', '72 : 4 = 18']),
    n('amallar', 2, '🔧 Ishchi 6 kunda 210 ta detal tayyorladi. Shu tezlikda 14 kunda nechta detal tayyorlaydi?', '490', 'ta', ['Bir kunda: 210 : 6 = 35', '14 kunda: 35 · 14 = 490']),
    n('olimpiada', 3, "🔢 1 · 2 · 3 · … · 20 ko'paytmasi oxirida nechta nol bor?", '4', 'ta',
      ["Har bir nol 2 · 5 dan hosil bo'ladi; 2 lar ko'p, 5 larni sanaymiz", "5, 10, 15, 20 — har birida bittadan 5", '4 ta nol'], { izoh: "5 ga bo'linadigan ko'paytuvchilarni sana!" }),
  ],
  v3: [
    n('amallar', 3, '🧮 Hisoblang: 1 000 000 − 999 · 1 001', '1', '', ['999 · 1 001 = 999 · 1 000 + 999 = 999 999', '1 000 000 − 999 999 = 1']),
    n('kasr', 3, "🛣 Yo'lning $\\frac{3}{8}$ qismi asfalt, qolgani shag'al. Shag'al qism asfaltdan 60 km uzun. Yo'lning uzunligi qancha?", '240', 'km',
      ["Shag'al: 5/8, asfalt: 3/8 — farqi 2/8 = 60 km", 'Bitta qism (1/8): 30 km', "Butun yo'l: 30 · 8 = 240 km"]),
    n('tenglama', 3, 'Tenglamani yeching: x : 4 + x : 6 = 25', '60', '', ['x ni 12 qism desak: x : 4 = 3 qism, x : 6 = 2 qism', '5 qism = 25, 1 qism = 5', 'x = 12 · 5 = 60'], { izoh: "4 ga ham, 6 ga ham bo'linadigan qismlarga ajrat!" }),
    s('qonuniyat', 2, NEXT, '1; 2; 6; 24; 120; ?', '720', ['1 · 2, 2 · 3, 6 · 4, 24 · 5', '120 · 6 = 720']),
    n('geometriya', 2, "🔺🟦 Kvadrat va teng tomonli uchburchakning perimetrlari teng. Uchburchakning tomoni 16 sm. Kvadratning yuzini toping.", '144', 'sm²', ['Perimetr: 16 · 3 = 48 sm', 'Kvadrat tomoni: 48 : 4 = 12 sm', 'Yuzi: 12 · 12 = 144 sm²']),
    n('harakat', 2, "🏍 Mototsiklchi A dan B ga 60 km/soat tezlikda 3 soatda yetib bordi, qaytishda esa 4 soat yo'l yurdi. Qaytishdagi tezligi qancha?", '45', 'km/soat', ['Masofa: 60 · 3 = 180 km', '180 : 4 = 45 km/soat'], MOVE),
    n('mantiq', 2, "🗣 Sinfda 25 nafar o'quvchi bor, har biri kamida bitta til o'rganadi: 17 nafari ingliz, 14 nafari nemis tilini. Nechta o'quvchi ikkala tilni ham o'rganadi?", '6', 'ta', ['17 + 14 = 31', '31 − 25 = 6']),
    n('olimpiada', 3, "📖 Kitob betlarini raqamlash uchun 189 ta raqam ishlatilgan. Kitobda nechta bet bor?", '99', 'ta', ['1–9: 9 ta raqam', '10–99: 90 · 2 = 180 ta', '9 + 180 = 189 — 99-betda tugaydi']),
    n('mantiq', 2, "👕 3 xil ko'ylak, 4 xil shim va 2 xil oyoq kiyimdan bittadan tanlab, necha xil kiyinish mumkin?", '24', 'xil', ['3 · 4 · 2 = 24']),
    n('amallar', 2, '🧮 Hisoblang: 37 · 3 · 9', '999', '', ['37 · 3 = 111', '111 · 9 = 999']),
    n('olimpiada', 1, '🕓 Soat 4:00 da soat va daqiqa strelkalari orasidagi burchak necha gradus?', '120', 'gradus', ['Har bir bo\'lak 30°', '4 ta bo\'lak: 4 · 30 = 120°']),
    n('kasr', 2, "🧩 Ikki sonning biri 48 ga teng, ikkinchisi birinchisining $\\frac{5}{6}$ qismiga teng. Bu sonlarning yig'indisini toping.", '88', '', ['Ikkinchisi: 48 : 6 · 5 = 40', '48 + 40 = 88']),
    n('harakat', 2, "🚶 Oralig'i 18 km bo'lgan ikki qishloqdan ikki piyoda bir vaqtda bir-biriga qarab yo'lga chiqdi: biri 4 km/soat, ikkinchisi 5 km/soat tezlikda. Ular necha soatdan keyin uchrashadi?", '2', 'soat', ['Yaqinlashish tezligi: 4 + 5 = 9 km/soat', '18 : 9 = 2 soat'], MOVE),
    s('qonuniyat', 3, NEXT, '3; 5; 9; 17; 33; ?', '65', ['Har bir son oldingisining 2 baravaridan 1 ta kam', '33 · 2 − 1 = 65']),
    n('geometriya', 3, "📐 To'g'ri to'rtburchakning perimetri 36 sm, bo'yi enidan 2 marta uzun. Uning yuzini toping.", '72', 'sm²',
      ["Bo'yi va eni yig'indisi: 18 sm — eni 1 qism, bo'yi 2 qism, jami 3 qism", 'Eni: 6 sm, bo\'yi: 12 sm', 'S = 12 · 6 = 72 sm²']),
    n('mantiq', 2, "🌳 Bir qatorda 7 ta daraxt bor, har ikki qo'shni daraxt orasi 4 m. Birinchi va oxirgi daraxt orasidagi masofa qancha?", '24', 'm', ['7 ta daraxt orasida 6 ta oraliq', '6 · 4 = 24 m'], { izoh: "Daraxtlar va oraliqlar soni farq qiladi!" }),
    n('olimpiada', 2, "🔢 Raqamlari yig'indisi 20 ga teng bo'lgan eng kichik uch xonali son qaysi?", '299', '', ["Oxirgi ikki raqam eng katta bo'lishi kerak: 9 va 9 — yig'indisi 18", 'Yuzlar xonasi: 20 − 18 = 2', '299']),
    n('tenglama', 2, "👨‍👦 Otaning yoshi o'g'lining yoshidan 4 marta katta, ikkalasining yoshlari yig'indisi 45. Ota necha yoshda?", '36', 'yosh', ["O'g'il 1 qism, ota 4 qism — 5 qism = 45", '1 qism = 9', 'Ota: 9 · 4 = 36']),
    n('amallar', 1, "📦 Bir qutida 24 ta qalam bor, quti 36 000 so'm turadi. Bitta qalam necha so'm?", '1500', "so'm", ["36 000 : 24 = 1 500 so'm"]),
    n('olimpiada', 3, '⏰ Soat har soatda 2 daqiqa oldinga ketadi. U hozir to\'g\'ri vaqtni ko\'rsatyapti. Necha soatdan keyin u yana to\'g\'ri vaqtni ko\'rsatadi? (Soat yuzi 12 soatlik)', '360', 'soat',
      ["Soat yana to'g'ri ko'rsatishi uchun 12 soat = 720 daqiqa oldinga ketishi kerak", '720 : 2 = 360 soat'], { izoh: "Soat yuzi 12 soatdan keyin yana takrorlanadi!" }),
  ],
};

function rows() {
  const out = [SHEET_HEADER];
  for (const [k, list] of Object.entries(Q)) {
    for (const q of list) {
      const r = { sinf: GRADE, test: TESTS[k], izoh: '', rasm: '', ...q, yechim: (q.yechim || []).join(' | ') };
      out.push(SHEET_HEADER.map((h) => r[h] ?? ''));
    }
  }
  return out;
}

module.exports = { GRADE, MINUTES, TESTS, rows, Q };

// 4-sinf mavzulari bo'yicha testlar: har bir mavzuga alohida test (12 tadan savol).
// Prezident maktabiga tayyorgarlik darajasida, oxirgi mavzu — nostandart (olimpiada uslubidagi) topshiriqlar.
// Hammasi ochiq javobli. Javoblar va yechimlar tekshirilgan; yuklagich (yukla-mavzular.js) admin nomidan tasdiqlaydi.
// So'zli javoblar (ism, hafta kuni) raqam bilan so'raladi — o'quvchi raqamli klaviatura bilan yozadi.
'use strict';
const { SHEET_HEADER } = require('../../server/services/questions');
const { pic, grid, fan } = require('./pic');

const GRADE = 4, MINUTES = 25;
const T = {
  amallar: "Ko'p xonali sonlar bilan amallar", kasr: 'Kasrlar', tenglama: 'Murakkab tenglamalar', qonuniyat: 'Sonli qonuniyatlar',
  geometriya: 'Geometrik masalalar', harakat: 'Tezlik, vaqt va masofa', mantiq: 'Mantiqiy masalalar',
  olimpiada: 'Prezident maktabi darajasidagi nostandart topshiriqlar',
};
const TESTS = Object.fromEntries(Object.entries(T).map(([k, v]) => [k, `4-sinf: ${v}`]));

const n = (d, text, ans, unit, steps, extra = {}) => ({ tur: 'number', murakkablik: d, savol: text, javob: ans, qoshimcha: unit || '', yechim: steps, ...extra });
const e = (d, text, expr, ans, steps, extra = {}) => ({ tur: 'expression', murakkablik: d, savol: text, qoshimcha: expr, javob: ans, yechim: steps, ...extra });
const s = (d, text, items, ans, steps, extra = {}) => ({ tur: 'sequence', murakkablik: d, savol: text, qoshimcha: items, javob: ans, yechim: steps, ...extra });
const c = (d, text, left, right, sign, steps, extra = {}) => ({ tur: 'compare', murakkablik: d, savol: text, qoshimcha: `${left}|${right}`, javob: sign, yechim: steps, ...extra });

const COLUMN = { izoh: 'Birliklardan boshla va xotirada qolganni unutma!' };
const INV = { izoh: "Noma'lumni topish uchun teskari amalni bajar!" };
const CAREFUL = { izoh: "Shoshilma! Savolni ikki marta o'qib, keyin yech." };
const PATTERN = { izoh: "Qo'shni sonlar orasidagi farqni yoki nisbatni top!" };
const MOVE = { izoh: 'Masofa = tezlik × vaqt. Tezlik = masofa : vaqt. Vaqt = masofa : tezlik.' };
const FRAC = { izoh: 'Avval bitta qismini top, keyin kerakli sonda qismni ol!' };

const Q = {
  amallar: [
    e(1, "➕ Qo'shishni bajaring", '48 375 + 26 849', '75224', ['Birliklardan boshlab ustun ko\'rinishida qo\'shamiz', '48 375 + 26 849 = 75 224'], COLUMN),
    e(2, '➖ Ayirishni bajaring', '90 004 − 37 658', '52346', ['Nollar ko\'p — qarz olishni diqqat bilan bajaramiz', '90 004 − 37 658 = 52 346'], { izoh: 'Qarz olgan xonani unutma!' }),
    e(1, "✖️ Ko'paytirishni bajaring", '3 708 × 6', '22248', ['8 · 6 = 48, 0 · 6 + 4 = 4, 7 · 6 = 42, 3 · 6 + 4 = 22', 'Javob: 22 248'], COLUMN),
    e(2, "➗ Bo'lishni bajaring", '45 360 : 8', '5670', ['45 : 8 = 5 (qoldiq 5), 53 : 8 = 6 (qoldiq 5), 56 : 8 = 7, 0 : 8 = 0', 'Javob: 5 670']),
    e(2, "✖️ Ko'paytirishni bajaring", '527 × 34', '17918', ['527 · 4 = 2 108', '527 · 30 = 15 810', '2 108 + 15 810 = 17 918'], COLUMN),
    e(3, "➗ Bo'lishni bajaring", '7 056 : 24', '294', ['70 : 24 = 2 (qoldiq 22), 225 : 24 = 9 (qoldiq 9), 96 : 24 = 4', 'Javob: 294']),
    n(2, '🧮 Hisoblang: (16 450 − 9 875) × 4', '26300', '', ['Qavs ichi: 16 450 − 9 875 = 6 575', '6 575 × 4 = 26 300'], { izoh: 'Avval qavs ichidagi amalni bajar!' }),
    n(3, '🧮 Hisoblang: 83 412 : 6 + 2 589 × 3', '21669', '', ['83 412 : 6 = 13 902', '2 589 × 3 = 7 767', '13 902 + 7 767 = 21 669'], { izoh: 'Avval × va :, keyin +.' }),
    n(2, '🔢 Eng kichik olti xonali son bilan eng katta besh xonali sonning ayirmasini toping.', '1', '', ['Eng kichik olti xonali son — 100 000', 'Eng katta besh xonali son — 99 999', '100 000 − 99 999 = 1']),
    n(2, '🧮 Qulay usulda hisoblang: 125 · 8 · 37', '37000', '', ['125 · 8 = 1 000', '1 000 · 37 = 37 000'], { izoh: '125 · 8 = 1 000 ekanini esla!' }),
    n(2, '🏭 Zavod kuniga 1 248 ta detal tayyorlaydi. 25 kunda nechta detal tayyorlaydi?', '31200', 'ta', ['1 248 · 25 = 31 200']),
    n(3, "🧩 Ikki sonning yig'indisi 15 300 ga teng, ulardan biri ikkinchisidan 2 100 ga katta. Katta sonni toping.", '8700', '',
      ["Agar kichik songa 2 100 qo'shsak, ikkala son teng bo'ladi: 15 300 + 2 100 = 17 400", 'Katta son: 17 400 : 2 = 8 700'], CAREFUL),
  ],
  kasr: [
    n(1, '🍕 48 ning $\\frac{3}{8}$ qismini toping.', '18', '', ['48 : 8 = 6', '6 · 3 = 18'], FRAC),
    n(2, '🍫 Butunning $\\frac{2}{5}$ qismi 36 ga teng. Butunni toping.', '90', '', ['Bitta qism: 36 : 2 = 18', 'Butun: 18 · 5 = 90'], FRAC),
    n(1, "➕ Hisoblang: $\\frac{3}{7} + \\frac{2}{7}$  (javobni kasr ko'rinishida yozing, masalan 1/7)", '5/7', '', ['Maxrajlari teng — suratlarni qo\'shamiz: 3 + 2 = 5', 'Javob: 5/7']),
    n(1, "➖ Hisoblang: $\\frac{8}{9} - \\frac{5}{9}$  (javobni kasr ko'rinishida yozing, masalan 1/9)", '3/9', '', ['Suratlarni ayiramiz: 8 − 5 = 3', 'Javob: 3/9 (= 1/3)']),
    c(2, '⚖️ Taqqoslang', '3/5', '3/7', '>', ['Suratlari teng bo\'lsa, maxraji kichigi katta', '5 < 7, demak 3/5 > 3/7'], { izoh: 'Bir xil narsani 5 ga yoki 7 ga bo\'lsak, qaysi bo\'lak katta?' }),
    c(1, '⚖️ Taqqoslang', '4/9', '7/9', '<', ['Maxrajlari teng — suratlarni solishtiramiz', '4 < 7']),
    n(2, '⏰ 1 soatning $\\frac{3}{4}$ qismi necha daqiqa?', '45', 'daqiqa', ['1 soat = 60 daqiqa', '60 : 4 = 15', '15 · 3 = 45 daqiqa']),
    n(2, '📏 1 metrning $\\frac{2}{5}$ qismi necha santimetr?', '40', 'sm', ['1 m = 100 sm', '100 : 5 = 20', '20 · 2 = 40 sm']),
    n(2, "👧 Sinfda 30 nafar o'quvchi bor, ularning $\\frac{2}{5}$ qismi qizlar. O'g'il bolalar nechta?", '18', 'ta', ['Qizlar: 30 : 5 · 2 = 12', "O'g'il bolalar: 30 − 12 = 18"], CAREFUL),
    n(3, "🧵 Arqonning $\\frac{3}{8}$ qismi kesib olindi, 25 m qoldi. Arqonning uzunligi qancha edi?", '40', 'm',
      ['Qolgan qism: 1 − 3/8 = 5/8', '5/8 qismi 25 m — bitta qism: 25 : 5 = 5 m', 'Butun arqon: 5 · 8 = 40 m'], { izoh: 'Avval qancha qism qolganini top!' }),
    n(3, "🚗 Mashina yo'lning $\\frac{1}{3}$ qismini birinchi soatda, $\\frac{1}{4}$ qismini ikkinchi soatda bosdi. Hali 50 km qoldi. Butun yo'l necha kilometr?", '120', 'km',
      ["Butun yo'lni 12 qism deb olamiz: 1/3 = 4 qism, 1/4 = 3 qism", 'Bosib o\'tildi: 7 qism, qoldi: 5 qism = 50 km', 'Bitta qism: 10 km, butun yo\'l: 120 km'], { izoh: "Yo'lni 3 ga ham, 4 ga ham bo'linadigan qismlarga ajrat!" }),
    n(2, "➖ Hisoblang: $1 - \\frac{3}{10}$  (javobni kasr ko'rinishida yozing)", '7/10', '', ['1 = 10/10', '10/10 − 3/10 = 7/10']),
  ],
  tenglama: [
    n(1, 'Tenglamani yeching: x + 4 568 = 9 213', '4645', '', ['x = 9 213 − 4 568', 'x = 4 645'], INV),
    n(1, 'Tenglamani yeching: x − 2 750 = 1 985', '4735', '', ['x = 1 985 + 2 750', 'x = 4 735'], INV),
    n(1, 'Tenglamani yeching: 8 · x = 5 624', '703', '', ['x = 5 624 : 8', 'x = 703'], INV),
    n(1, 'Tenglamani yeching: x : 7 = 1 306', '9142', '', ['x = 1 306 · 7', 'x = 9 142'], INV),
    n(2, 'Tenglamani yeching: (x + 125) · 4 = 1 000', '125', '', ['x + 125 = 1 000 : 4 = 250', 'x = 250 − 125 = 125'], INV),
    n(2, 'Tenglamani yeching: (x − 48) : 6 = 37', '270', '', ['x − 48 = 37 · 6 = 222', 'x = 222 + 48 = 270'], INV),
    n(3, 'Tenglamani yeching: 540 : (x − 3) = 12', '48', '', ['x − 3 = 540 : 12 = 45', 'x = 45 + 3 = 48'], INV),
    n(2, 'Tenglamani yeching: 5 · x + 230 = 1 005', '155', '', ['5 · x = 1 005 − 230 = 775', 'x = 775 : 5 = 155'], INV),
    n(2, 'Tenglamani yeching: x · 8 − 1 264 = 2 600', '483', '', ['x · 8 = 2 600 + 1 264 = 3 864', 'x = 3 864 : 8 = 483'], INV),
    n(2, 'Tenglamani yeching: x : 5 + 47 = 120', '365', '', ['x : 5 = 120 − 47 = 73', 'x = 73 · 5 = 365'], INV),
    n(3, 'Tenglamani yeching: 1 200 − 3 · x = 450', '250', '', ['3 · x = 1 200 − 450 = 750', 'x = 750 : 3 = 250'], INV),
    n(3, 'Tenglamani yeching: x + x + x + 150 = 900', '250', '', ['x + x + x = 3 · x', '3 · x = 900 − 150 = 750', 'x = 250'], { izoh: 'Bir xil sonlarni qo\'shish — ko\'paytirish!' }),
  ],
  qonuniyat: [
    s(1, "🔢 Qonuniyatni toping va oxirgi katakchani to'ldiring", '7; 14; 28; 56; ?', '112', ['Har bir son oldingisidan 2 marta katta', '56 · 2 = 112'], PATTERN),
    s(1, "🔢 Qonuniyatni toping va oxirgi katakchani to'ldiring", '1; 4; 9; 16; 25; ?', '36', ['1 · 1, 2 · 2, 3 · 3, 4 · 4, 5 · 5', '6 · 6 = 36'], { izoh: "Har bir sonni bir xil ikki sonning ko'paytmasi deb ko'r!" }),
    s(2, "🔢 Qonuniyatni toping va oxirgi katakchani to'ldiring", '2; 5; 10; 17; 26; ?', '37', ['Ayirmalar: 3, 5, 7, 9 — toq sonlar', 'Keyingisi 11: 26 + 11 = 37'], PATTERN),
    s(2, "🔢 Qonuniyatni toping va oxirgi katakchani to'ldiring", '1; 1; 2; 3; 5; 8; ?', '13', ['Har bir son oldingi ikkitasining yig\'indisi: 1 + 1 = 2, 1 + 2 = 3, …', '5 + 8 = 13'], { izoh: "Oldingi ikkita sonni qo'shib ko'r!" }),
    s(2, "🔢 Qonuniyatni toping va oxirgi katakchani to'ldiring", '100; 96; 88; 76; 60; ?', '40', ['Ayirmalar: 4, 8, 12, 16 — har safar 4 ga ortadi', 'Keyingisi 20: 60 − 20 = 40'], PATTERN),
    s(2, "🔢 Qonuniyatni toping va oxirgi katakchani to'ldiring", '3; 7; 15; 31; ?', '63', ['Har bir son oldingisining 2 baravaridan 1 ta ko\'p', '31 · 2 + 1 = 63'], PATTERN),
    s(2, "🔢 Qonuniyatni toping va oxirgi katakchani to'ldiring", '1; 3; 7; 13; 21; ?', '31', ['Ayirmalar: 2, 4, 6, 8 — har safar 2 ga ortadi', 'Keyingisi 10: 21 + 10 = 31'], PATTERN),
    s(2, "🔢 Qonuniyatni toping va oxirgi katakchani to'ldiring", '2; 6; 12; 20; 30; ?', '42', ['1 · 2, 2 · 3, 3 · 4, 4 · 5, 5 · 6', '6 · 7 = 42'], PATTERN),
    s(3, "🔢 Qonuniyatni toping va oxirgi katakchani to'ldiring", '1; 2; 6; 24; ?', '120', ['1 · 2 = 2, 2 · 3 = 6, 6 · 4 = 24', '24 · 5 = 120'], PATTERN),
    s(3, "🔢 Qonuniyatni toping va oxirgi katakchani to'ldiring", '5; 9; 17; 33; ?', '65', ['Har bir son oldingisining 2 baravaridan 1 ta kam', '33 · 2 − 1 = 65'], PATTERN),
    s(3, "🔢 Qonuniyatni toping va oxirgi katakchani to'ldiring", '1; 8; 27; 64; ?', '125', ['1 · 1 · 1, 2 · 2 · 2, 3 · 3 · 3, 4 · 4 · 4', '5 · 5 · 5 = 125'], { izoh: "Har bir sonni bir xil uchta sonning ko'paytmasi deb ko'r!" }),
    s(3, "🔢 Qonuniyatni toping va oxirgi katakchani to'ldiring", '0; 3; 8; 15; 24; ?', '35', ['Ayirmalar: 3, 5, 7, 9 — toq sonlar', 'Keyingisi 11: 24 + 11 = 35'], PATTERN),
  ],
  geometriya: [
    n(2, "📐 To'g'ri to'rtburchakning yuzi 96 sm², bo'yi 12 sm. Uning perimetrini toping.", '40', 'sm', ['Eni: 96 : 12 = 8 sm', 'P = 2 · (12 + 8) = 40 sm']),
    n(2, '🟦 Kvadratning perimetri 52 sm. Uning yuzini toping.', '169', 'sm²', ['Tomoni: 52 : 4 = 13 sm', 'S = 13 · 13 = 169 sm²']),
    n(3, "📐 To'g'ri to'rtburchakning perimetri 46 sm, bo'yi enidan 7 sm uzun. Uning yuzini toping.", '120', 'sm²',
      ["Bo'yi va eni yig'indisi: 46 : 2 = 23 sm", 'Eni: (23 − 7) : 2 = 8 sm, bo\'yi: 15 sm', 'S = 15 · 8 = 120 sm²'], { izoh: 'Rasm chizib ko\'r!' }),
    n(2, '🎲 Kubning qirrasi 4 sm. Uning barcha qirralari uzunliklari yig\'indisini toping.', '48', 'sm', ['Kubning 12 ta qirrasi bor', '12 · 4 = 48 sm']),
    n(2, '🎲 Kubning qirrasi 3 sm. Uning hajmini toping.', '27', 'sm³', ['V = 3 · 3 · 3 = 27 sm³'], { izoh: 'Hajm = bo\'yi × eni × balandligi.' }),
    n(2, "🏠 Xonaning poli 6 m × 4 m. 1 m² plitka 25 000 so'm turadi. Butun polga plitka qancha turadi?", '600000', "so'm", ['Pol yuzi: 6 · 4 = 24 m²', "24 · 25 000 = 600 000 so'm"]),
    n(3, '🟦 Kvadratning tomoni 2 marta oshirilsa, uning yuzi necha marta oshadi?', '4', 'marta', ['Tomoni a bo\'lsa, yuzi a · a', 'Tomoni 2a bo\'lsa, yuzi 2a · 2a = 4 · a · a', '4 marta oshadi'], { izoh: 'Misol bilan tekshirib ko\'r: tomoni 1 va 2 bo\'lgan kvadratlar.' }),
    n(3, "▦ Rasmda nechta to'rtburchak bor? (Kvadratlar ham to'rtburchak hisoblanadi.)", '36', 'ta',
      ['1 katakli: 9 ta; 2 katakli: 12 ta', '3 katakli: 6 ta; 2×2: 4 ta', '2×3 va 3×2: 4 ta; butun shakl: 1 ta', '9 + 12 + 6 + 4 + 4 + 1 = 36'],
      { rasm: pic('g4-q-tortburchak', grid(3, 3, 80, 70)), izoh: 'Kichik shakllardan boshla, keyin kattalarini tartib bilan sana!' }),
    n(3, '🔺 Rasmda nechta uchburchak bor?', '20', 'ta',
      ['Uchidan chiqqan 5 ta chiziqdan ikkitasini 10 xil usulda tanlash mumkin', 'Har bir gorizontal chiziq (2 ta) bilan ular uchburchak hosil qiladi', '10 · 2 = 20'],
      { rasm: pic('g4-q-uchburchak', fan([100, 180, 260], [120])), izoh: 'Kichik shakllardan boshla, keyin kattalarini tartib bilan sana!' }),
    n(2, "📦 Quti 5 × 4 × 3 bir xil kubik bilan to'liq to'ldirilgan. Qutida nechta kubik bor?", '60', 'ta', ['Bitta qatlam: 5 · 4 = 20', '3 ta qatlam: 20 · 3 = 60']),
    n(3, "🌳 Bog' to'g'ri to'rtburchak shaklida: 40 m × 25 m. Uning atrofiga har 5 m da ustun qo'yildi (burchaklarda ham ustun bor). Nechta ustun qo'yildi?", '26', 'ta',
      ['Perimetr: 2 · (40 + 25) = 130 m', "Yopiq chiziqda ustunlar soni oraliqlar soniga teng: 130 : 5 = 26"], { izoh: 'Yopiq chiziqda (aylanib chiqsa) ustunlar va oraliqlar soni teng!' }),
    n(2, "📐 Ikki to'g'ri to'rtburchak: biri 8 sm × 5 sm, ikkinchisi 6 sm × 7 sm. Ularning yuzlari farqi qancha?", '2', 'sm²', ['8 · 5 = 40 sm²', '6 · 7 = 42 sm²', '42 − 40 = 2 sm²']),
  ],
  harakat: [
    n(1, '🚗 Mashina 3 soatda 240 km yurdi. Uning tezligi qancha?', '80', 'km/soat', ['240 : 3 = 80 km/soat'], MOVE),
    n(1, '🚲 Velosipedchi 15 km/soat tezlikda 4 soat yurdi. U qancha masofani bosdi?', '60', 'km', ['15 · 4 = 60 km'], MOVE),
    n(1, '🚶 Piyoda 5 km/soat tezlikda yuradi. 20 km yo\'lni necha soatda bosadi?', '4', 'soat', ['20 : 5 = 4 soat'], MOVE),
    n(3, '🚙 Ikki shahar orasidagi masofa 360 km. Ikki mashina bir vaqtda bir-biriga qarab yo\'lga chiqdi: biri 50 km/soat, ikkinchisi 70 km/soat tezlikda. Ular necha soatdan keyin uchrashadi?', '3', 'soat',
      ['Har soatda ular orasidagi masofa 50 + 70 = 120 km ga qisqaradi', '360 : 120 = 3 soat'], { izoh: 'Bir-biriga qarab harakatlansa, tezliklar qo\'shiladi!' }),
    n(3, '🚲 Ikki velosipedchi bir joydan qarama-qarshi tomonga yo\'lga chiqdi: biri 12 km/soat, ikkinchisi 15 km/soat tezlikda. 3 soatdan keyin ular orasidagi masofa qancha bo\'ladi?', '81', 'km',
      ['Har soatda ular 12 + 15 = 27 km ga uzoqlashadi', '27 · 3 = 81 km'], { izoh: 'Qarama-qarshi tomonga harakatlansa, tezliklar qo\'shiladi!' }),
    n(2, '🚆 Poyezd soat 9:00 da jo\'nab, 90 km/soat tezlikda yurib, soat 13:00 da yetib keldi. U qancha masofani bosdi?', '360', 'km', ["Yo'lda: 13 − 9 = 4 soat", '90 · 4 = 360 km'], MOVE),
    n(2, '🚗 Mashina birinchi 2 soatda 60 km/soat, keyingi 3 soatda 70 km/soat tezlikda yurdi. U jami qancha masofani bosdi?', '330', 'km', ['60 · 2 = 120 km', '70 · 3 = 210 km', '120 + 210 = 330 km'], CAREFUL),
    n(3, "🏍 Velosipedchi mototsikldan 30 km oldinda bo'lib, ikkalasi bir yo'nalishda yo'lga chiqdi: velosipedchi 12 km/soat, mototsikl 42 km/soat tezlikda. Mototsikl velosipedchini necha soatda quvib yetadi?", '1', 'soat',
      ['Har soatda oradagi masofa 42 − 12 = 30 km ga qisqaradi', '30 : 30 = 1 soat'], { izoh: "Bir yo'nalishda harakatlansa, tezliklar ayiriladi!" }),
    n(2, '🚤 Qayiqning tezligi 15 km/soat, daryo oqimining tezligi 3 km/soat. Qayiqning oqim bo\'ylab tezligi qancha?', '18', 'km/soat', ['Oqim qayiqni itaradi: 15 + 3 = 18 km/soat']),
    n(3, "🚗 Masofa 420 km. Mashina 4 soatda 280 km yurdi. Shu tezlikda qolgan yo'lni necha soatda bosadi?", '2', 'soat', ['Tezlik: 280 : 4 = 70 km/soat', "Qolgan yo'l: 420 − 280 = 140 km", '140 : 70 = 2 soat'], CAREFUL),
    n(2, '✈️ Samolyot 1 daqiqada 15 km uchadi. U 1 soatda necha kilometr uchadi?', '900', 'km', ['1 soat = 60 daqiqa', '15 · 60 = 900 km']),
    n(3, '🐢 Toshbaqa 1 daqiqada 5 m yuradi. U 2 km yo\'lni necha daqiqada bosadi?', '400', 'daqiqa', ['2 km = 2 000 m', '2 000 : 5 = 400 daqiqa'], { izoh: 'Avval bir xil birlikka o\'tkaz!' }),
  ],
  mantiq: [
    n(2, "🤝 9 nafar do'st uchrashdi va har biri qolganlari bilan bir martadan qo'l siqib salomlashdi. Jami nechta qo'l siqish bo'ldi?", '36', 'ta', ['9 · 8 = 72', 'Har bir qo\'l siqish ikki marta sanaldi: 72 : 2 = 36'], { izoh: 'Har bir juftlik bir marta sanaladi!' }),
    n(3, "✏️ Qutida 10 ta qizil, 8 ta ko'k va 6 ta yashil qalam bor. Qaramasdan kamida nechta qalam olinsa, ular orasida albatta 3 ta bir xil rangli bo'ladi?", '7', 'ta',
      ["Omadsiz holat: har rangdan 2 tadan — 6 ta", 'Keyingi 7-qalam albatta biror rangni 3 taga yetkazadi'], { izoh: 'Eng omadsiz holatni tasavvur qil!' }),
    n(3, "🏺 Guldon sindi. Aziz: «Bobur sindirdi». Bobur: «Aziz sindirdi». Dilshod: «Bobur sindirmadi». Ulardan faqat bittasi yolg'on gapirdi. Kim sindirgan? Raqamini yozing: Aziz — 1, Bobur — 2, Dilshod — 3.", '1', '',
      ["Aziz sindirgan bo'lsa: faqat Aziz yolg'on gapirgan ✔", "Bobur sindirgan bo'lsa: Bobur va Dilshod yolg'on — mos emas", "Dilshod sindirgan bo'lsa: Aziz va Bobur yolg'on — mos emas"],
      { izoh: "Har birini navbat bilan «sindirgan» deb faraz qil va tekshir!" }),
    n(3, '📅 Hafta kunlari raqamlangan: Dushanba — 1, Seshanba — 2, Chorshanba — 3, Payshanba — 4, Juma — 5, Shanba — 6, Yakshanba — 7. Bugun juma. 100 kundan keyin haftaning qaysi kuni bo\'ladi? Raqamini yozing.', '7', '',
      ["100 = 14 · 7 + 2 — 14 ta to'liq hafta va yana 2 kun", 'Jumadan 2 kun keyin: shanba, yakshanba', 'Yakshanba — 7'], { izoh: '7 kunlik to\'liq haftalarni tashlab yubor!' }),
    n(3, '🐔🐰 Hovlida tovuqlar va quyonlar bor: jami 35 ta bosh va 94 ta oyoq. Quyonlar nechta?', '12', 'ta',
      ["Hammasi tovuq bo'lsa: 35 · 2 = 70 ta oyoq", 'Ortiqcha oyoqlar: 94 − 70 = 24', 'Quyonlar: 24 : 2 = 12'], { izoh: 'Avval hammasini tovuq deb hisobla!' }),
    n(3, "👨‍👦 Ota 40 yoshda, o'g'li 12 yoshda. Necha yil oldin ota o'g'lidan 5 marta katta bo'lgan?", '5', 'yil',
      ['Yoshlar farqi doim 28 yil', "Ota 5 marta katta bo'lsa, farq o'g'il yoshining 4 baravari: 28 : 4 = 7", "O'g'il 7 yoshda bo'lgan: 12 − 7 = 5 yil oldin"], { izoh: "Yillar o'tsa ham yoshlar farqi o'zgarmaydi!" }),
    n(3, '📖 Kitob betlarini raqamlash uchun hammasi bo\'lib 252 ta raqam yozildi. Kitobda nechta bet bor?', '120', 'ta',
      ['1–9-betlar: 9 ta, 10–99-betlar: 180 ta raqam — jami 189', 'Qolgan 252 − 189 = 63 ta raqam — uch xonali betlar: 63 : 3 = 21 ta', 'Betlar: 99 + 21 = 120'], { izoh: 'Bir, ikki va uch xonali betlarni alohida sana!' }),
    n(3, "📏 Besh do'st bo'y o'lchashdi: Ali Boburdan baland; Sardor Alidan baland; Bobur Doniyordan baland; Eldor Doniyordan past. Eng pasti kim? Raqamini yozing: Ali — 1, Bobur — 2, Sardor — 3, Doniyor — 4, Eldor — 5.", '5', '',
      ['Sardor > Ali > Bobur > Doniyor > Eldor', 'Eng pasti — Eldor (5)'], CAREFUL),
    n(3, '🕛 Bir kecha-kunduzda (24 soatda) soatning katta va kichik strelkalari necha marta ustma-ust tushadi?', '22', 'marta',
      ['12 soatda strelkalar 11 marta ustma-ust tushadi (soat 12:00 da va har taxminan 1 soat 5 daqiqada)', '24 soatda: 11 · 2 = 22 marta'], { izoh: "Katta strelka kichigidan 12 soatda 11 marta o'tib ketadi!" }),
    n(2, "🗣 40 nafar o'quvchidan 25 nafari ingliz, 18 nafari rus tilini o'rganadi, 7 nafari esa ikkalasini ham o'rganadi. Nechta o'quvchi hech qaysi tilni o'rganmaydi?", '4', 'ta',
      ["Kamida bittasini o'rganadi: 25 + 18 − 7 = 36", "Hech birini o'rganmaydi: 40 − 36 = 4"], { izoh: "Ikkalasini o'rganadiganlar ikki marta sanalganini unutma!" }),
    n(3, "🎁 Uchta qutida jami 60 ta shar bor. Birinchi qutida ikkinchisidagidan 2 marta ko'p, uchinchisida birinchisidagidan 5 ta kam. Birinchi qutida nechta shar bor?", '26', 'ta',
      ['Ikkinchi qutini 1 qism desak, birinchisi 2 qism, uchinchisi 2 qism − 5', '5 qism − 5 = 60, 5 qism = 65, 1 qism = 13', 'Birinchi quti: 2 · 13 = 26'], { izoh: 'Ikkinchi qutini 1 qism deb ol!' }),
    n(3, "✏️ 3 ta qalam va 2 ta daftar 17 000 so'm, 1 ta qalam va 2 ta daftar esa 11 000 so'm turadi. Bitta qalam necha so'm?", '3000', "so'm",
      ["Birinchi xarid ikkinchisidan 2 ta qalamga ko'p: 2 ta qalam = 17 000 − 11 000 = 6 000 so'm", "1 ta qalam: 3 000 so'm"], { izoh: 'Ikki xaridni solishtir: nima ortiqcha?' }),
  ],
  olimpiada: [
    n(3, '🔢 1 dan 100 gacha bo\'lgan sonlarning nechtasida 7 raqami qatnashadi?', '19', 'ta',
      ["Birliklarida 7: 7, 17, 27, …, 97 — 10 ta", "O'nliklarida 7: 70, 71, …, 79 — 10 ta", '77 ikki marta sanaldi: 10 + 10 − 1 = 19'], { izoh: '77 sonini ikki marta sanab qo\'yma!' }),
    n(3, "🔢 Raqamlari yig'indisi 5 ga teng bo'lgan nechta uch xonali son bor?", '15', 'ta',
      ['Birinchi raqam 5 bo\'lsa: 500 — 1 ta', '4 bo\'lsa: 410, 401 — 2 ta; 3 bo\'lsa: 3 ta; 2 bo\'lsa: 4 ta; 1 bo\'lsa: 5 ta', '1 + 2 + 3 + 4 + 5 = 15'], { izoh: 'Birinchi raqam bo\'yicha guruhlab sana!' }),
    n(3, "➕ 1 + 2 + 3 + … + 50 yig'indisini toping.", '1275', '', ['Juftlaymiz: 1 + 50 = 51, 2 + 49 = 51, … — 25 ta juftlik', '25 · 51 = 1 275'], { izoh: 'Birinchi va oxirgi sonni juftlab qo\'sh!' }),
    n(2, '🕒 Soat 3:00 da strelkalar orasidagi burchak necha gradus?', '90', 'gradus', ['Soat yuzi 360°, 12 ta bo\'lak — har biri 30°', '3 ta bo\'lak: 3 · 30 = 90°']),
    n(3, '🎲 Kubni 3 ta tekis kesish bilan eng ko\'pi bilan nechta bo\'lakka bo\'lish mumkin?', '8', 'ta',
      ['Har bir kesish bo\'laklar sonini 2 baravar oshirishi mumkin', '1 → 2 → 4 → 8'], { izoh: 'Kubni uch xil yo\'nalishda kesib ko\'r!' }),
    n(3, "🎨 Hamma yog'lari bo'yalgan 3 × 3 × 3 kub 27 ta kichik kubga bo'lindi. Nechta kichik kubning faqat 2 ta yog'i bo'yalgan?", '12', 'ta',
      ["Ikki yog'i bo'yalganlar — qirralarning o'rtasidagi kubiklar", 'Kubning 12 ta qirrasi bor, har birida 1 ta shunday kubik', '12 ta'], { izoh: "Burchakdagilarda 3 ta, qirra o'rtasidagilarda 2 ta yog' bo'yalgan!" }),
    n(3, "🔁 Ikki xonali sonning raqamlari o'rni almashtirilsa, son 27 ga kattalashadi. Raqamlari yig'indisi 11 ga teng. Bu qaysi son?", '47', '',
      ["Raqamlar o'rni almashganda son 9 · (raqamlar farqi) ga o'zgaradi: 27 : 9 = 3", "Yig'indisi 11, farqi 3 bo'lgan raqamlar: 4 va 7", "Kattalashgani uchun birliklar raqami katta: 47 (74 − 47 = 27)"], { izoh: 'Raqamlarni juftlab tekshirib ko\'r!' }),
    n(2, "➗ Bir sonni 7 ga bo'lganda bo'linma 12, qoldiq 5 chiqdi. Bu qaysi son?", '89', '', ['Son = 7 · 12 + 5', '84 + 5 = 89']),
    n(3, "🔢 2 ga, 3 ga, 4 ga va 5 ga bo'lganda har safar 1 qoldiq qoladigan, 1 dan katta eng kichik son qaysi?", '61', '',
      ['Bu sondan 1 ayirsak, u 2, 3, 4 va 5 ga bo\'linadi', '2, 3, 4, 5 ga bo\'linadigan eng kichik son — 60', '60 + 1 = 61']),
    n(3, '📜 Tasmaga 1 dan boshlab sonlar ketma-ket yozilgan: 123456789101112… 25-o\'rinda qaysi raqam turadi?', '7', '',
      ['1–9: 9 ta raqam', '25 − 9 = 16 — ikki xonali sonlarning 16-raqami', 'Har bir son 2 ta raqam: 16 : 2 = 8-sonning 2-raqami; 8-son — 17', 'Javob: 7'], { izoh: 'Avval bir xonali sonlar nechta raqam egallashini sana!' }),
    n(3, '🐱 3 ta mushuk 3 ta sichqonni 3 daqiqada tutadi. 100 ta sichqonni 100 daqiqada tutish uchun nechta mushuk kerak?', '3', 'ta',
      ["3 ta mushuk 3 daqiqada 3 ta sichqon tutadi — har daqiqada o'rtacha 1 ta", '100 daqiqada ular 100 ta sichqon tutadi', "Demak, o'sha 3 ta mushukning o'zi yetadi"], CAREFUL),
    n(2, "🧩 Ikki sonning yig'indisi 100, ayirmasi 36. Kichik sonni toping.", '32', '', ['Ikkala sondan farqni olib tashlasak: 100 − 36 = 64 — bu kichik sonning 2 baravari', '64 : 2 = 32']),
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

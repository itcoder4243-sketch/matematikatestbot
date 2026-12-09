// 3-sinf, 1–3-testlar (Darslik I qism, 1–7-darslar) — «Ustoz Shogird maktabi» test kitobchasi va javoblar varag'i asosida.
// Savollar va javoblar o'sha manbadan olingan; faqat ko'rinishi ochiq javobli (variantsiz) va qiziqarli formatga o'tkazilgan.
// Bu fayl avtomatik savol yaratmaydi: u admin panel orqali import qilinadigan Excel faylini tuzadi.
// Import qilingan savollar QORALAMA bo'ladi — admin ko'rib chiqib tasdiqlagandan keyingina o'quvchilarga ko'rinadi.
//
//   node database/imports/3-sinf-01-03-testlar.js   →   database/imports/3-sinf-01-03-testlar.xlsx
//
// Import qilishdan oldin admin panelda 3-sinf uchun quyidagi nomli testlarni yarating (TESTS).
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { SHEET_HEADER } = require('../../server/services/questions');
const { toXlsx } = require('../../server/utils/sheets');

const TESTS = { 1: '1-test: 1–3-darslar', 2: '2-test: 4–5-darslar', 3: '3-test: 6–7-darslar' };
const T = {
  sonlar: "Ko'p xonali sonlar", amal: "Ko'paytirish va bo'lish", kasr: 'Kasr tushunchasi', tenglama: 'Tenglamalar',
  olchov: "O'lchov birliklari", masala: 'Murakkab matnli masalalar', mantiq: 'Mantiqiy fikrlash',
};
const img = (name) => 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'rasmlar', name + '.png')).toString('base64');

// Qisqa yozuvlar: n — sonli javob, e — ifoda, s — ketma-ketlik (yoki «? : ?» kabi kataklar), m — moslashtirish, c — taqqoslash
const n = (topic, d, text, ans, unit, steps, extra = {}) => ({ tur: 'number', mavzu: topic, murakkablik: d, savol: text, javob: ans, qoshimcha: unit || '', yechim: steps, ...extra });
const e = (topic, d, text, expr, ans, steps, extra = {}) => ({ tur: 'expression', mavzu: topic, murakkablik: d, savol: text, qoshimcha: expr, javob: ans, yechim: steps, ...extra });
const s = (topic, d, text, items, ans, steps, extra = {}) => ({ tur: 'sequence', mavzu: topic, murakkablik: d, savol: text, qoshimcha: items, javob: ans, yechim: steps, ...extra });
const m = (topic, d, text, pairs, steps, extra = {}) => ({ tur: 'match', mavzu: topic, murakkablik: d, savol: text, pairs, yechim: steps, ...extra });
const c = (topic, d, text, left, right, sign, steps, extra = {}) => ({ tur: 'compare', mavzu: topic, murakkablik: d, savol: text, qoshimcha: `${left}|${right}`, javob: sign, yechim: steps, ...extra });

const Q = {
  1: [
    e(T.amal, 1, '🧮 Ifodaning qiymatini toping', '125 + 8 × 9', '197', ['Avval ko\'paytiramiz: 8 × 9 = 72', 'Keyin qo\'shamiz: 125 + 72 = 197'], { izoh: 'Avval × va :, keyin + va − amallarini bajar!' }),
    n(T.olchov, 1, "📐 To'g'ri to'rtburchakning tomonlari 11 sm va 8 sm. Uning perimetrini toping.", '38', 'sm', ['P = 2 · (11 + 8)', 'P = 2 · 19 = 38 sm']),
    n(T.olchov, 1, '📏 7 m 17 sm = ? sm', '717', 'sm', ['1 m = 100 sm', '7 · 100 + 17 = 717 sm']),
    n(T.kasr, 1, '🍰 120 ning $\\frac{1}{5}$ qismini toping.', '24', '', ['Butunning beshdan biri — 5 ga bo\'lamiz', '120 : 5 = 24']),
    s(T.olchov, 1, '⏰ Dars soat 10:55 da boshlanib, 20 daqiqa davom etdi. U soat nechada tugadi? Kataklarga soat va daqiqani yozing.', '?; :; ?', '11; 15',
      ['10:55 dan 11:00 gacha — 5 daqiqa', 'Yana 20 − 5 = 15 daqiqa', 'Dars 11:15 da tugadi'], { izoh: '1 soat = 60 daqiqa. Soatlarni alohida, daqiqalarni alohida hisobla!' }),
    n(T.masala, 1, "📚 Do'konda 601 ta kitob bor edi. Birinchi kuni 224 ta, ikkinchi kuni 114 ta kitob sotildi. Nechta kitob qoldi?", '263', 'ta', ['Sotilgan: 224 + 114 = 338', 'Qoldi: 601 − 338 = 263 ta']),
    n(T.mantiq, 3, "🤝 14 nafar do'st uchrashdi va har biri qolganlari bilan bir martadan qo'l siqib salomlashdi. Jami nechta qo'l siqish bo'ldi?", '91', 'ta',
      ['Har biri 13 kishi bilan qo\'l siqadi: 14 · 13 = 182', 'Har bir qo\'l siqish ikki marta sanaldi: 182 : 2 = 91'], { izoh: 'Har bir juftlik bir marta sanaladi — takrorlama!' }),
    n(T.mantiq, 3, "📅 Bugun dushanba. 60 kundan keyin haftaning qaysi kuni bo'ladi?\nHafta kunlarining tartib raqami: Du — 1, Se — 2, Ch — 3, Pa — 4, Ju — 5, Sh — 6, Ya — 7. Javobga kunning raqamini yozing.", '5', '',
      ['Har 7 kunda hafta kuni takrorlanadi: 60 = 7 · 8 + 4', 'Dushanbadan 4 kun keyin — juma (5)'], { rasm: img('t1-q8') }),
    n(T.mantiq, 3, "🤔 Lola bir son o'yladi. Uni 3 ga ko'paytirdi, natijaga 8 ni qo'shdi va hosil bo'lgan sonni 2 ga bo'ldi. 31 chiqdi. Lola qaysi sonni o'ylagan?", '18', '',
      ['Oxiridan boshlab teskari amallar: 31 · 2 = 62', '62 − 8 = 54', '54 : 3 = 18']),
    n(T.mantiq, 3, '⚖️ Tarozilar muvozanatda: 1 qovun = 2 olma, 1 tarvuz = 4 qovun. 1 ta tarvuz nechta olmaga teng?', '8', 'ta', ['1 tarvuz = 4 qovun', '1 qovun = 2 olma', '4 · 2 = 8 olma']),
    n(T.tenglama, 2, 'Tenglamani yeching: $x + 46 = 100 - 18$', '36', '', ['100 − 18 = 82', 'x = 82 − 46 = 36'], { izoh: "Noma'lumni topish uchun teskari amalni bajar!" }),
    n(T.sonlar, 2, "🔢 3 va 4 raqamlaridan tashkil topgan (raqamlari har xil) ikki xonali sonlar yig'indisini toping.", '77', '', ['Bunday sonlar: 34 va 43', '34 + 43 = 77']),
    n(T.masala, 2, '🏙 Toshkent va Peterburg — nomdosh shaharlar. Toshkent 22 asrdan, Peterburg esa 3 asrdan beri mavjud. Toshkent Peterburgdan necha asr oldin tashkil topgan?', '19', 'asr', ['22 − 3 = 19 asr']),
    n(T.tenglama, 2, 'Tenglamani yeching: $71 - z = 7 \\cdot 6$', '29', '', ['7 · 6 = 42', 'z = 71 − 42 = 29'], { izoh: "Noma'lumni topish uchun teskari amalni bajar!" }),
    n(T.masala, 2, '🕰 Toshkent kurantining ikkinchi minorasi birinchisidan 62 yil keyin qurildi. Eski minora qurilganiga 75 yil bo\'ldi. Yangi minora qurilganiga necha yil bo\'ldi?', '13', 'yil', ['75 − 62 = 13 yil']),
    n(T.masala, 2, '🗼 Toshkentdagi teleminoraning balandligi 375 m, Milliy bank binosining balandligi 108 m. Teleminora bank binosidan qancha baland?', '267', 'm', ['375 − 108 = 267 m']),
    n(T.olchov, 2, "⛲ «Mustaqillik» maydonidagi favvora hovuzi to'g'ri to'rtburchak shaklida: bo'yi 114 m, eni 50 m. Perimetri bo'ylab tortiladigan diodli tasmaning uzunligi qancha?", '328', 'm', ['P = 2 · (114 + 50)', 'P = 2 · 164 = 328 m']),
    n(T.masala, 2, '🚇 Toshkent metropolitenida 43 ta bekat bor. Bu Barselonadagidan 144 ta, Shanxaydagidan 370 ta bekat kam. Barselona metrosida bekatlar Shanxaydagidan nechta kam?', '226', 'ta',
      ['Barselona: 43 + 144 = 187', 'Shanxay: 43 + 370 = 413', '413 − 187 = 226 ta'], { izoh: "Shoshilma! Savolni ikki marta o'qib, keyin yech." }),
    n(T.sonlar, 2, "🧩 1, 2, 0 raqamlaridan (har birini bir marta ishlatib) har xil uch xonali sonlar tuzing. Nechta son hosil bo'ladi?", '4', 'ta', ['102, 120, 201, 210', 'Son 0 bilan boshlanmaydi — jami 4 ta']),
    n(T.masala, 2, "🗺 Sayyohlik yo'nalishining birinchi qismi 247 km. Ikkinchi qismi birinchisidan 67 km uzunroq. Butun yo'nalish uzunligini toping.", '561', 'km', ['2-qism: 247 + 67 = 314 km', 'Jami: 247 + 314 = 561 km']),
    n(T.mantiq, 3, '🔵 Doiradagi ? belgisi o\'rniga qaysi son yetishmayapti? Qonuniyatni toping!', '14', '',
      ['Qarama-qarshi turgan juftlarning yig\'indisi bir xil — 20', '«?» juftidagi son 6: 20 − 6 = 14'], { rasm: img('t1-q21') }),
    s(T.mantiq, 3, '🔢 Qonuniyatni toping va oxirgi katakchani to\'ldiring', '1; 2; 4; 8; 16; ?', '32', ['Har bir son oldingisidan 2 marta katta', '16 + 16 = 32']),
    n(T.mantiq, 3, '🔺 Rasmda nechta uchburchak bor?', '12', 'ta',
      ['Uchidan chiqqan 4 ta chiziqdan ikkitasini 6 xil usulda tanlash mumkin', 'Har bir gorizontal chiziq (2 ta) bilan ular uchburchak hosil qiladi: 6 · 2 = 12'], { rasm: img('t1-q23') }),
    n(T.mantiq, 3, '🎲 Rasmdagi yoyilmadan kub yasaldi. 5 raqamli yoq qarshisida qaysi raqam bo\'ladi?', '6', '',
      ['4 ta kvadratli tasmada bitta oraliq bilan turgan yoqlar qarama-qarshi bo\'ladi', '5 qarshisida — 6'], { rasm: img('t1-q24') }),
    n(T.mantiq, 3, "🏺 Uch bola o'ynayotganda guldon sindi. Bolalarning gaplari rasmda. Ulardan faqat bittasi yolg'on gapirdi. Guldonni kim sindirgan?\nJavobga raqamini yozing: Madina — 1, Vali — 2, Aziz — 3.", '3', '',
      ['Har bir bolani navbat bilan «sindirgan» deb tekshiramiz', 'Faqat Aziz bo\'lganda rost gaplar 2 ta chiqadi — Aziz (3)'], { rasm: img('t1-q25'), izoh: 'Har birini navbat bilan «rost» deb faraz qil va tekshir!' }),
  ],
  2: [
    e(T.amal, 1, '🧮 Ifodaning qiymatini toping', '(55 + 37) × 4', '368', ['Avval qavs ichi: 55 + 37 = 92', '92 × 4 = 368'], { izoh: 'Avval qavs ichidagi amalni bajar!' }),
    n(T.olchov, 1, '🟦 Kvadratning tomoni 24 sm. Uning perimetrini toping.', '96', 'sm', ['P = 4 · 24 = 96 sm']),
    n(T.olchov, 1, '⚖️ 8 kg 830 g = ? g', '8830', 'g', ['1 kg = 1000 g', '8 · 1000 + 830 = 8830 g']),
    n(T.kasr, 1, '🍕 60 ning $\\frac{4}{5}$ qismini toping.', '48', '', ['60 : 5 = 12', '12 · 4 = 48']),
    s(T.olchov, 1, '⏳ 250 daqiqa necha soat necha daqiqa bo\'ladi? Kataklarni to\'ldiring.', '250 daqiqa; =; ?; soat; ?; daqiqa', '4; 10',
      ['250 = 60 · 4 + 10', '4 soat 10 daqiqa'], { izoh: '1 soat = 60 daqiqa. Soatlarni alohida, daqiqalarni alohida hisobla!' }),
    n(T.masala, 1, "✏️ Har bir qutida 9 tadan qalam bor. 8 ta quti va yana 36 ta alohida qalam bor. Jami nechta qalam bor?", '108', 'ta', ['9 · 8 = 72', '72 + 36 = 108']),
    n(T.mantiq, 3, "🌳 Uzunligi 40 m bo'lgan yo'lakning ikki chetiga ham, oralig'iga ham har 5 m dan daraxt ekildi. Jami nechta daraxt ekilgan?", '9', 'ta',
      ['Oraliqlar: 40 : 5 = 8', 'Daraxtlar oraliqlardan bitta ko\'p: 9'], { izoh: 'Rasm chiz: bo\'laklar va oraliqlar soni farq qiladi!' }),
    n(T.mantiq, 3, '👕 Aziz 5 xil ko\'ylak va 6 xil shimdan bitta ko\'ylak va bitta shim tanlab kiyadi. U necha xil usulda kiyinishi mumkin?', '30', 'xil', ['Har bir ko\'ylakka 6 xil shim to\'g\'ri keladi', '5 · 6 = 30']),
    n(T.mantiq, 3, '🎈 Qutida rasmdagi sharlar bor. Qaramasdan kamida nechta shar olinsa, ular orasida albatta 2 ta bir xil rangli shar bo\'ladi?', '4', 'ta',
      ['Eng yomon holda dastlab har rangdan bittadan — 3 ta shar chiqadi', 'Keyingi (4-) shar albatta birortasi bilan bir xil rangli bo\'ladi'], { rasm: img('t2-q9') }),
    n(T.mantiq, 3, '🐔🐰 Hovlida tovuqlar va quyonlar bor. Jami 12 ta bosh va 36 ta oyoq. Tovuqning 2 ta, quyonning 4 ta oyog\'i bor. Quyonlar nechta?', '6', 'ta',
      ['Hammasi tovuq bo\'lsa: 12 · 2 = 24 ta oyoq', 'Ortiqcha 36 − 24 = 12 ta oyoq quyonlarniki', 'Har quyonda 2 tadan ortiq: 12 : 2 = 6']),
    e(T.amal, 2, "➕ Qo'shishni ko'paytirish bilan almashtiring va hisoblang", '6 + 6 + 6 + 6 + 6 + 6 + 6', '42', ['6 soni 7 marta qo\'shilgan: 6 · 7', '6 · 7 = 42'], { izoh: "Bir xil sonlarni qo'shish — bu ko'paytirish!" }),
    e(T.amal, 2, "🧮 Amallarning bajarilish tartibiga e'tibor bering va hisoblang", '90 · 8 + 210 : 70 − 7 · 50', '373', ['90 · 8 = 720', '210 : 70 = 3', '7 · 50 = 350', '720 + 3 − 350 = 373']),
    e(T.amal, 2, '🧮 Ifodaning qiymatini hisoblang', '(4 + 5) · (8 − 1) − 32 : 4', '55', ['(4 + 5) · (8 − 1) = 9 · 7 = 63', '32 : 4 = 8', '63 − 8 = 55'], { izoh: 'Avval × va :, keyin + va − amallarini bajar!' }),
    n(T.masala, 2, "🦢 Hayvonot bog'idagi qafasda 12 ta oqqush, undan 2 marta kam baliqchi qush bor. Qafasda jami 35 ta qush bo'lsa, ularning nechtasi saqoqush?", '17', 'ta',
      ['Baliqchi qush: 12 : 2 = 6', 'Saqoqush: 35 − 12 − 6 = 17']),
    n(T.tenglama, 2, 'Tenglamani yeching: $x + 70 \\cdot 5 = 988 - 137$', '501', '', ['988 − 137 = 851', '70 · 5 = 350', 'x = 851 − 350 = 501']),
    n(T.masala, 2, "🐍 Qora ilonning uzunligi 7 dm, kobraning uzunligi undan 3 m 5 dm ko'proq. Kobra qora ilondan necha marta uzun?", '6', 'marta',
      ['3 m 5 dm = 35 dm', 'Kobra: 7 + 35 = 42 dm', '42 : 7 = 6 marta']),
    n(T.tenglama, 2, 'Tenglamani yeching: $x \\cdot (42 - 41) = 118 + 121$', '239', '', ['42 − 41 = 1', '118 + 121 = 239', 'x · 1 = 239, x = 239'], { izoh: "Noma'lumni topish uchun teskari amalni bajar!" }),
    c(T.amal, 2, "🧠 Qoidani eslang: har qanday son 0 ga ko'paytirilsa, nima hosil bo'ladi? Belgini qo'ying.", 'a · 0', '0', '=', ['Har qanday sonni 0 ga ko\'paytirsak, nol chiqadi', 'a · 0 = 0']),
    n(T.mantiq, 3, "🦌 Kiyik 2 bog'lam pichan yeguncha qulon 7 bog'lam yeydi. Qulon 3 bog'lam yeguncha tuya 5 bog'lam yeydi. Kiyik va qulon birgalikda 27 bog'lam yegan bo'lsa, shu vaqtda tuya qancha yegan?", '35', "bog'lam",
      ['Kiyik va qulon 2 : 7 nisbatda: kiyik 6, qulon 21 bog\'lam', 'Qulon 21 = 7 · 3, demak tuya 7 · 5 = 35 bog\'lam'], { izoh: "Shoshilma! Savolni ikki marta o'qib, keyin yech." }),
    m(T.amal, 2, '🧠 Hisoblamasdan moslang: har bir ifodaning qiymatini toping (y > 0).', ['173 · 0=0', '638 : 638=1', '256 : 1=256', 'y · 1=y'],
      ['0 ga ko\'paytma 0', 'Sonni o\'ziga bo\'lsak 1', '1 ga bo\'lish va 1 ga ko\'paytirish sonni o\'zgartirmaydi']),
    n(T.mantiq, 3, '🔵 Doiradagi ? belgisi o\'rniga qaysi son yetishmayapti? Qonuniyatni toping!', '11', '',
      ['Qarama-qarshi turgan juftlarning yig\'indisi bir xil — 12', '«?» juftidagi son 1: 12 − 1 = 11'], { rasm: img('t2-q21') }),
    s(T.mantiq, 3, '🔢 Qonuniyatni toping va oxirgi katakchani to\'ldiring', '7; 8; 10; 14; 22; ?', '38', ['Ayirmalar har safar 2 marta ortadi: 1, 2, 4, 8', 'Keyingisi 16: 22 + 16 = 38']),
    n(T.mantiq, 3, "▭ Rasmda nechta to'rtburchak bor? (Kvadratlar ham to'rtburchak hisoblanadi.)", '10', 'ta',
      ['Vertikal chiziqlar 5 ta — ulardan 2 tasini 10 xil usulda tanlash mumkin', 'Gorizontal tomonlar 1 xil: 10 · 1 = 10'], { rasm: img('t2-q23'), izoh: 'Kichik shakllardan boshla, keyin kattalarini tartib bilan sana!' }),
    s(T.mantiq, 3, "🪞 Soat devordagi ko'zguda rasmdagidek ko'rinmoqda (soat yuzida raqamlar yo'q, tepada — 12). Haqiqatda soat necha? Kataklarni to'ldiring.", '?; :; ?', '1; 00',
      ['Ko\'zguda strelkalar chap-o\'ng almashadi', 'Rasmda soat 11:00 ga o\'xshaydi', 'Haqiqiy vaqt: 12:00 − 11:00 = 1:00'], { rasm: img('t2-q24') }),
    n(T.mantiq, 3, "♟ Sinfda 28 nafar o'quvchi bor. Ulardan 10 nafari shaxmat, 21 nafari shashka o'ynaydi. Har bir o'quvchi kamida bitta o'yinni o'ynaydi. Nechta o'quvchi ikkala o'yinni ham o'ynaydi?", '3', 'ta',
      ['10 + 21 = 31', 'Ikkalasini o\'ynaydiganlar ikki marta sanalgan: 31 − 28 = 3'], { izoh: "Ikki guruhni qo'shib, umumiy sondan ayir — ortig'i ikkalasida!" }),
  ],
  3: [
    e(T.amal, 1, '🧮 Ifodaning qiymatini toping', '9 × 8 − 4 × 6', '48', ['9 × 8 = 72', '4 × 6 = 24', '72 − 24 = 48'], { izoh: 'Avval × va :, keyin + va − amallarini bajar!' }),
    n(T.olchov, 1, "📐 To'g'ri to'rtburchakning uzunligi 12 sm, eni 9 sm. Uning yuzini toping.", '108', 'sm²', ['S = 12 · 9 = 108 sm²']),
    n(T.olchov, 1, '⏱ 5 soat 15 daqiqa = ? daqiqa', '315', 'daqiqa', ['1 soat = 60 daqiqa', '5 · 60 + 15 = 315 daqiqa']),
    n(T.kasr, 1, '🍕 Hisoblang: $\\frac{5}{8} + \\frac{2}{8} = ?$  (javobni kasr ko\'rinishida yozing, masalan 3/8)', '7/8', '', ['Maxrajlari teng — suratlarni qo\'shamiz: 5 + 2 = 7', 'Javob: 7/8']),
    s(T.olchov, 1, '🎬 Film soat 7:50 da boshlanib, 175 daqiqa davom etdi. U soat nechada tugadi? Kataklarga soat va daqiqani yozing.', '?; :; ?', '10; 45',
      ['175 daqiqa = 2 soat 55 daqiqa', '7:50 + 2 soat = 9:50', '9:50 + 55 daqiqa = 10:45'], { izoh: '1 soat = 60 daqiqa. Soatlarni alohida, daqiqalarni alohida hisobla!' }),
    n(T.amal, 1, "👥 176 nafar o'quvchini teng 8 ta guruhga bo'lishdi. Har bir guruhda nechta o'quvchi bor?", '22', 'ta', ['176 : 8 = 22']),
    n(T.masala, 3, "👨‍👦 O'g'il 5 yoshda, ota undan 31 yosh katta. 6 yildan keyin ota necha yoshda bo'ladi?", '42', 'yosh', ['Ota hozir: 5 + 31 = 36 yosh', '6 yildan keyin: 36 + 6 = 42 yosh'], { izoh: "Yillar o'tsa, hammaning yoshi bir xil songa ortadi!" }),
    n(T.mantiq, 3, '📮 Anvarda 57 ta, Botirda 29 ta marka bor. Anvar Botirga nechta marka bersa, ikkalasida teng bo\'ladi?', '14', 'ta', ['Farq: 57 − 29 = 28', 'Farqning yarmi beriladi: 28 : 2 = 14']),
    n(T.mantiq, 3, "🪵 Yog'och g'o'lani 4 bo'lakka arralash uchun 9 minut ketdi. Shu tezlikda xuddi shunday g'o'lani 8 bo'lakka arralash uchun necha minut ketadi?", '21', 'minut',
      ['4 bo\'lak uchun 3 marta arralanadi: bir marta 9 : 3 = 3 minut', '8 bo\'lak uchun 7 marta: 7 · 3 = 21 minut'], { rasm: img('t3-q9') }),
    n(T.mantiq, 3, "📖 Kitob betlari 1 dan 45 gacha raqamlab chiqildi. Hammasi bo'lib nechta raqam yozilgan?", '81', 'ta', ['1–9-betlar: 9 ta raqam', '10–45-betlar: 36 · 2 = 72 ta', 'Jami: 9 + 72 = 81']),
    e(T.amal, 2, '🔟 Namuna bo\'yicha hisoblang: 50 · 70 = 5 · 7 · 10 · 10 = 3 500', '90 · 70', '6300', ['9 · 7 = 63', 'Ikki nol qo\'shamiz: 6 300']),
    n(T.masala, 2, '🌱 Har bir yashikda 10 ta ko\'chat bor. 30 ta yashikda rayhon, 50 ta yashikda yalpiz ko\'chati bor. Hamma ko\'chatlar nechta?', '800', 'ta', ['(30 + 50) · 10', '80 · 10 = 800']),
    n(T.masala, 2, "🌹 Gul do'konida katta guldonda 46 ta, kichik guldonda 25 ta atirgul bor. Chinnigullar atirguldan 10 marta ko'p. Atirgul chinniguldan nechta kam?", '639', 'ta',
      ['Atirgul: 46 + 25 = 71', 'Chinnigul: 71 · 10 = 710', '710 − 71 = 639']),
    n(T.tenglama, 2, 'Tenglamani yeching: $70 \\cdot x = 237 + 61 \\cdot 3$', '6', '', ['61 · 3 = 183', '237 + 183 = 420', 'x = 420 : 70 = 6'], { izoh: "Noma'lumni topish uchun teskari amalni bajar!" }),
    n(T.tenglama, 2, 'Tenglamani yeching: $640 : y = 197 - 13 \\cdot 9$', '8', '', ['13 · 9 = 117', '197 − 117 = 80', 'y = 640 : 80 = 8']),
    e(T.amal, 2, '✨ Taqsimot xossasidan foydalanib hisoblang', '8 · (60 + 3)', '504', ['8 · 60 + 8 · 3', '480 + 24 = 504'], { izoh: 'Avval qavs ichidagi amalni bajar!' }),
    m(T.amal, 2, '🧠 Moslang: har bir ifodaning qiymatini toping (a — noldan katta istalgan son).', ['a · 1=a', 'a · 0=0', 'a : a=1'],
      ['Sonni 1 ga ko\'paytirsak, o\'zi qoladi', '0 ga ko\'paytirsak — 0', 'Sonni o\'ziga bo\'lsak — 1']),
    e(T.amal, 2, '✨ Taqsimot xossasidan foydalanib hisoblang: 91 · 7 = (90 + 1) · 7', '91 · 7', '637', ['(90 + 1) · 7 = 90 · 7 + 1 · 7', '630 + 7 = 637']),
    n(T.masala, 2, "💎 Geologiya muzeyida og'irligi 26 kg bo'lgan 3 ta va og'irligi 28 kg bo'lgan 5 ta mineral turibdi. Eksponatlarning umumiy massasi qancha?", '218', 'kg',
      ['3 · 26 = 78', '5 · 28 = 140', '78 + 140 = 218 kg'], { izoh: "Shoshilma! Savolni ikki marta o'qib, keyin yech." }),
    n(T.masala, 2, '💍 Zargar 18 ta uzukni yoqut bilan va undan ikki marta ko\'p uzukni feruza bilan bezatdi. Zargar jami nechta uzukni bezagan?', '54', 'ta', ['Feruza: 18 · 2 = 36', 'Jami: 18 + 36 = 54']),
    n(T.mantiq, 3, '🔵 Doiradagi ? belgisi o\'rniga qaysi son yetishmayapti? Qonuniyatni toping!', '12', '',
      ['Qarama-qarshi turgan juftlarning yig\'indisi bir xil — 17', '«?» juftidagi son 5: 17 − 5 = 12'], { rasm: img('t3-q21') }),
    s(T.mantiq, 3, '🔢 Qonuniyatni toping va oxirgi katakchani to\'ldiring', '3; 4; 6; 10; 18; ?', '34', ['Ayirmalar har safar 2 marta ortadi: 1, 2, 4, 8', 'Keyingisi 16: 18 + 16 = 34']),
    n(T.mantiq, 3, '🔺 Rasmda nechta uchburchak bor?', '20', 'ta',
      ['Uchidan chiqqan 5 ta chiziqdan ikkitasini 10 xil usulda tanlash mumkin', 'Har bir gorizontal chiziq (2 ta) bilan ular uchburchak hosil qiladi: 10 · 2 = 20'], { rasm: img('t3-q23') }),
    n(T.mantiq, 3, "🧊 Shakl bir xil kubiklardan yasalgan. Har bir ustun yerdan boshlanadi, ko'rinmay turgan joylarda ham kubiklar bor. Shakl nechta kubikdan iborat?", '9', 'ta',
      ['Ustunlar bo\'yicha sanaymiz: 4 + 1 + 1 + 1 + 1 + 1 = 9'], { rasm: img('t3-q24') }),
    m(T.mantiq, 3, "📏 To'rt do'st bo'y o'lchashdi: Lola Doniyordan baland; Sardor Alidan past; Doniyor Alidan baland. Ularni bo'yi bo'yicha joylashtiring!",
      ["1-o'rin (eng baland)=Lola", "2-o'rin=Doniyor", "3-o'rin=Ali", "4-o'rin (eng past)=Sardor"],
      ['Gaplardan tartib: Lola > Doniyor > Ali > Sardor', 'Eng pasti — Sardor'], { rasm: img('t3-q25'), izoh: "Shoshilma! Savolni ikki marta o'qib, keyin yech." }),
  ],
};

function rows() {
  const out = [SHEET_HEADER];
  for (const t of [1, 2, 3]) {
    for (const q of Q[t]) {
      const r = { sinf: 3, test: TESTS[t], izoh: '', rasm: '', ...q, yechim: (q.yechim || []).join(' | ') };
      (q.pairs || []).forEach((p, i) => { r['ABCDEF'[i]] = p; });
      out.push(SHEET_HEADER.map((h) => r[h] ?? ''));
    }
  }
  return out;
}

if (require.main === module) {
  const file = path.join(__dirname, '3-sinf-01-03-testlar.xlsx');
  const data = rows();
  fs.writeFileSync(file, toXlsx(data));
  console.log(`${data.length - 1} ta savol → ${file}`);
}

module.exports = { TESTS, rows };

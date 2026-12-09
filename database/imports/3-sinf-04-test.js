// 3-sinf, 4-test (Darslik I qism, 8–9-darslar) — takrorlash testi.
// «Ustoz Shogird maktabi» 4-test kitobchasidagi savol turlari asosida tuzilgan: savollar aynan o'sha emas,
// sonlari va shartlari boshqa, lekin turi bir xil (amallar tartibi, perimetr va yuz, o'lchov birliklari, vaqt,
// hafta kunlari, arralash, navbat, kub yoyilmasi, yolg'onchi topish kabi IQ savollar). Hammasi ochiq javobli.
// Javoblar va yechimlar qo'lda tekshirilgan; import qilingan savollar admin nomidan tasdiqlanadi (yukla-3-sinf.js).
'use strict';
const { SHEET_HEADER } = require('../../server/services/questions');

const TESTS = { 4: '4-test: 8–9-darslar takrorlash' };
const T = {
  amal: "Ko'paytirish va bo'lish", kasr: 'Kasr tushunchasi', tenglama: 'Tenglamalar',
  olchov: "O'lchov birliklari", masala: 'Murakkab matnli masalalar', mantiq: 'Mantiqiy fikrlash',
};
const svg = (w, h, body) => 'data:image/svg+xml;base64,' + Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="Arial, sans-serif">`
  + `<rect width="${w}" height="${h}" fill="#fff"/>${body}</svg>`).toString('base64');

// Rasmlar (SVG — kichik va tiniq)
const LOG = svg(420, 110, '<rect x="20" y="25" width="380" height="50" rx="25" fill="#d9a066" stroke="#8a5a2b" stroke-width="3"/>'
  + [115, 210, 305].map((x) => `<line x1="${x}" y1="15" x2="${x}" y2="85" stroke="#e5484d" stroke-width="3" stroke-dasharray="7 5"/>`).join('')
  + '<text x="210" y="104" text-anchor="middle" font-size="16" font-weight="bold" fill="#1f3a5f">4 bo\'lak — 6 minut</text>');
const QUEUE = svg(460, 120, Array.from({ length: 9 }, (_, i) => {
  const x = 30 + i * 50, c = i === 4 ? '#3b82f6' : '#a3b1bf';
  return `<circle cx="${x}" cy="28" r="14" fill="${c}"/><rect x="${x - 15}" y="45" width="30" height="42" rx="10" fill="${c}"/>`;
}).join('') + '<text x="230" y="112" text-anchor="middle" font-size="16" font-weight="bold" fill="#1f3a5f">… Jasur …</text>');
const WHEEL = (() => {
  const vals = ['13', '4', '11', '?', '7', '16', '9', '6'], cx = 130, cy = 130, r = 115;
  let b = '';
  vals.forEach((v, i) => {
    const a0 = (-90 + i * 45) * Math.PI / 180, a1 = (-90 + (i + 1) * 45) * Math.PI / 180, am = (a0 + a1) / 2;
    const p = (a, rr) => `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
    b += `<path d="M${cx},${cy} L${p(a0, r)} A${r},${r} 0 0 1 ${p(a1, r)} Z" fill="${i % 2 ? '#fdecc8' : '#fde2e4'}" stroke="#2f7d4f" stroke-width="3"/>`;
    const [tx, ty] = p(am, 78).split(',');
    b += `<text x="${tx}" y="${Number(ty) + 9}" text-anchor="middle" font-size="26" font-weight="bold" fill="#1f3a5f">${v}</text>`;
  });
  return svg(260, 260, b);
})();
const STRIP = svg(470, 100, ['#cfe2f7', '#d7f0d2', '#fbe8b0', '#f8d3d0', '#e4dbf5', '#cdeff0', '#fde2c4']
  .map((c, i) => `<rect x="${15 + i * 63}" y="15" width="63" height="70" fill="${c}" stroke="#1f3a5f" stroke-width="3"/>`).join(''));
const NET = svg(360, 280, [[1, 0, '3', '#fbe8b0'], [0, 1, '2', '#cfe2f7'], [1, 1, '4', '#f8d3d0'], [2, 1, '6', '#cdeff0'], [3, 1, '1', '#e4dbf5'], [1, 2, '5', '#d7f0d2']]
  .map(([c, r, v, f]) => `<rect x="${20 + c * 80}" y="${20 + r * 80}" width="80" height="80" fill="${f}" stroke="#1f3a5f" stroke-width="3"/>`
    + `<text x="${60 + c * 80}" y="${72 + r * 80}" text-anchor="middle" font-size="36" font-weight="bold" fill="#1f3a5f">${v}</text>`).join(''));
const KIDS = svg(480, 150, [['Kamola', '#7ea6d8', '«Nilufar sindirdi.»'], ['Nilufar', '#86c27a', '«Ozoda sindirdi.»'], ['Ozoda', '#e8b84a', '«Men sindirmadim.»']]
  .map(([n, c, say], i) => {
    const x = 80 + i * 160;
    return `<rect x="${x - 75}" y="5" width="150" height="34" rx="10" fill="#fff" stroke="#1f3a5f" stroke-width="2"/>`
      + `<text x="${x}" y="28" text-anchor="middle" font-size="14" font-weight="bold" fill="#1f3a5f">${say}</text>`
      + `<circle cx="${x}" cy="62" r="13" fill="${c}"/><rect x="${x - 15}" y="78" width="30" height="40" rx="10" fill="${c}"/>`
      + `<text x="${x}" y="140" text-anchor="middle" font-size="15" font-weight="bold" fill="#1f3a5f">${n} (${i + 1})</text>`;
  }).join(''));

// n — sonli javob, e — ifoda, s — kataklar (ketma-ketlik). O'quvchi raqamli klaviatura bilan yozadi,
// shuning uchun so'zli javoblar (hafta kuni, ism) raqam bilan so'raladi.
const n = (topic, d, text, ans, unit, steps, extra = {}) => ({ tur: 'number', mavzu: topic, murakkablik: d, savol: text, javob: ans, qoshimcha: unit || '', yechim: steps, ...extra });
const e = (topic, d, text, expr, ans, steps, extra = {}) => ({ tur: 'expression', mavzu: topic, murakkablik: d, savol: text, qoshimcha: expr, javob: ans, yechim: steps, ...extra });
const s = (topic, d, text, items, ans, steps, extra = {}) => ({ tur: 'sequence', mavzu: topic, murakkablik: d, savol: text, qoshimcha: items, javob: ans, yechim: steps, ...extra });

const ORDER = { izoh: 'Avval × va :, keyin + va − amallarini bajar!' };
const TIME = { izoh: '1 soat = 60 daqiqa. Soatlarni alohida, daqiqalarni alohida hisobla!' };
const INV = { izoh: "Noma'lumni topish uchun teskari amalni bajar!" };

const Q = {
  4: [
    e(T.amal, 1, '🧮 Ifodaning qiymatini toping', '148 + 7 × 9', '211', ['Avval ko\'paytiramiz: 7 × 9 = 63', 'Keyin qo\'shamiz: 148 + 63 = 211'], ORDER),
    n(T.olchov, 1, "🔺 Uchburchakning tomonlari 12 sm, 15 sm va 9 sm. Uning perimetrini toping.", '36', 'sm', ['P = 12 + 15 + 9', 'P = 36 sm']),
    n(T.olchov, 1, '🛣 4 km 380 m = ? m', '4380', 'm', ['1 km = 1000 m', '4 · 1000 + 380 = 4 380 m']),
    n(T.kasr, 1, '🍫 Butunning $\\frac{1}{7}$ qismi 13 ga teng. Butunni toping.', '91', '', ['Butun 7 ta shunday qismdan iborat', '13 · 7 = 91']),
    s(T.olchov, 1, '⏳ 230 daqiqa necha soat necha daqiqa bo\'ladi? Kataklarni to\'ldiring.', '?; soat; ?; daqiqa', '3; 50',
      ['3 soat = 180 daqiqa', '230 − 180 = 50 daqiqa', 'Javob: 3 soat 50 daqiqa'], TIME),
    n(T.masala, 1, "💰 Lolada 700 so'm bor. Nodirada Loladagidan 150 so'm kam. Ikkalasida jami necha so'm bor?", '1250', "so'm",
      ["Nodirada: 700 − 150 = 550 so'm", "Jami: 700 + 550 = 1 250 so'm"], { izoh: "Shoshilma! Avval ikkinchi bolada qancha borligini top." }),
    n(T.mantiq, 2, "➕ 1 + 3 + 5 + 7 + … + 19 yig'indisini toping.", '100', '',
      ['Chetlardan juftlab qo\'shamiz: 1 + 19 = 20, 3 + 17 = 20, …', '10 ta son — 5 ta juftlik', '5 · 20 = 100'], { izoh: 'Birinchi va oxirgi sonni juftlab qo\'shib ko\'r!' }),
    n(T.mantiq, 3, "🪵 Yog'och g'o'lani 4 bo'lakka arralash uchun 6 minut ketdi. Shu tezlikda xuddi shunday g'o'lani 10 bo'lakka arralash uchun necha minut ketadi?", '18', 'minut',
      ['4 bo\'lak uchun 3 marta arralanadi: bir marta 6 : 3 = 2 minut', '10 bo\'lak uchun 9 marta arralanadi: 9 · 2 = 18 minut'],
      { rasm: LOG, izoh: "Rasm chiz: bo'laklar va kesishlar soni farq qiladi!" }),
    n(T.mantiq, 3, "🧍 Jasur navbatda oldindan sanaganda 7-o'rinda, orqadan sanaganda 11-o'rinda turibdi. Navbatda nechta kishi bor?", '17', 'ta',
      ['Oldida 6 kishi, orqasida 10 kishi', '6 + 10 + 1 (Jasurning o\'zi) = 17'], { rasm: QUEUE, izoh: "Jasurni ikki marta sanab qo'yma!" }),
    n(T.mantiq, 3, '📅 Hafta kunlari raqamlangan: Dushanba — 1, Seshanba — 2, Chorshanba — 3, Payshanba — 4, Juma — 5, Shanba — 6, Yakshanba — 7. Bugun seshanba. 38 kundan keyin haftaning qaysi kuni bo\'ladi? Kunning raqamini yozing.', '5', '',
      ['Har 7 kunda hafta kuni takrorlanadi: 38 = 5 · 7 + 3', 'Seshanbadan 3 kun keyin: chorshanba, payshanba, juma', 'Juma — 5'], { izoh: '7 kunlik to\'liq haftalarni tashlab yubor!' }),
    s(T.tenglama, 2, 'Tenglamani yeching: 8 soat 15 min − y = 3 soat 48 min + 2 soat 39 min. Kataklarga y ni yozing.', '?; soat; ?; min', '1; 48',
      ['O\'ng tomon: 3 soat 48 min + 2 soat 39 min = 5 soat 87 min = 6 soat 27 min', 'y = 8 soat 15 min − 6 soat 27 min', 'y = 1 soat 48 min'], INV),
    n(T.olchov, 3, "🌳 Bog'ning uzunligi 32 m, eni undan 4 marta qisqa. Uni yopish uchun eni 5 m, uzunligi 50 m bo'lgan to'r bor. Bog'ning yuzi to'rning yuzidan necha m² katta?", '6', 'm²',
      ['Bog\'ning eni: 32 : 4 = 8 m', 'Bog\'ning yuzi: 32 · 8 = 256 m²', 'To\'rning yuzi: 50 · 5 = 250 m²', '256 − 250 = 6 m² — to\'r biroz yetmaydi']),
    s(T.olchov, 2, "⏰ Dilnoza soat 6:30 da uyg'ondi. 25 minut badantarbiya qildi, nonushtaga undan 10 minut kam, yo'lga esa nonushtadan 20 minut ko'p vaqt sarfladi. U soat nechada maktabga keldi?", '?; :; ?', '7; 45',
      ['Nonushta: 25 − 10 = 15 minut', 'Yo\'l: 15 + 20 = 35 minut', 'Jami: 25 + 15 + 35 = 75 minut = 1 soat 15 minut', '6:30 + 1:15 = 7:45'], TIME),
    s(T.tenglama, 2, 'Tenglamani yeching: x + 3 soat 26 min = 8 soat 05 min − 2 soat 47 min. Kataklarga x ni yozing.', '?; soat; ?; min', '1; 52',
      ['O\'ng tomon: 8 soat 05 min − 2 soat 47 min = 5 soat 18 min', 'x = 5 soat 18 min − 3 soat 26 min', 'x = 1 soat 52 min'], INV),
    s(T.olchov, 3, "🌡 Qurilma haroratni har 35 minutda o'lchaydi. 1-o'lchov soat 9:10 da (18°C), 2-o'lchov 9:45 da (19°C), 3-o'lchov — 19°C, 4-o'lchov — 20°C, 5-o'lchov — 21°C. Qurilma 20°C ni soat nechada ko'rsatgan?", '?; :; ?', '10; 55',
      ['20°C — 4-o\'lchov', '1-o\'lchovdan keyin yana 3 marta 35 minut o\'tdi: 3 · 35 = 105 minut = 1 soat 45 minut', '9:10 + 1:45 = 10:55']),
    s(T.mantiq, 3, "🗓 Oktabr oyining 5-sanasi juma. Oktabrda yana qaysi sanalar juma bo'ladi? Kataklarni to'ldiring.", '5; ?; ?; ?', '12; 19; 26',
      ['Har 7 kunda yana juma keladi', '5 + 7 = 12, 12 + 7 = 19, 19 + 7 = 26', '26 + 7 = 33 — oktabrda bunday sana yo\'q'], { izoh: 'Hafta — 7 kun!' }),
    s(T.olchov, 2, '🎬 Birinchi film soat 9:25 da boshlanib, 1 soat 50 minut davom etdi. U tugagach, 2 soat 45 minutdan so\'ng ikkinchi film boshlandi. Ikkinchi film soat nechada boshlandi?', '?; :; ?', '14; 00',
      ['9:25 + 1 soat 50 min = 11:15', '11:15 + 2 soat 45 min = 14:00'], TIME),
    n(T.olchov, 3, '🟦 Birinchi kvadratning perimetri 2 dm 4 sm. Ikkinchi kvadratning perimetri undan 40 mm katta. Ikkinchi kvadratning tomoni birinchisinikidan necha sm uzun?', '1', 'sm',
      ['2 dm 4 sm = 24 sm, 40 mm = 4 sm', 'Ikkinchisining perimetri: 24 + 4 = 28 sm', 'Tomonlar: 24 : 4 = 6 sm va 28 : 4 = 7 sm', '7 − 6 = 1 sm'], { izoh: 'Avval hamma uzunliklarni bir xil birlikka o\'tkaz!' }),
    n(T.olchov, 2, "⚽ To'g'ri to'rtburchak shaklidagi maydonning bo'yi 60 m, eni undan 3 marta kichik. Maydonning yuzi nechaga teng?", '1200', 'm²',
      ['Eni: 60 : 3 = 20 m', 'S = 60 · 20 = 1 200 m²']),
    e(T.olchov, 1, '📐 Kattaliklar bilan amallarni bajaring (javob m² da)', '615 m² − 287 m² + 154 m²', '482', ['615 − 287 = 328', '328 + 154 = 482 m²'], { izoh: 'Qavs bo\'lmasa — chapdan o\'ngga tartib bilan!' }),
    n(T.mantiq, 3, '🎡 Doiradagi ? belgisi o\'rniga qaysi son yetishmayapti? Qonuniyatni toping!', '14', '',
      ['Qarama-qarshi turgan sonlar juftini qo\'shamiz: 13 + 7 = 20, 4 + 16 = 20, 11 + 9 = 20', '«?» ning qarshisida 6 turibdi: 20 − 6 = 14'], { rasm: WHEEL }),
    s(T.mantiq, 2, '🔢 Qonuniyatni toping va oxirgi katakchani to\'ldiring', '3; 6; 12; 24; 48; ?', '96', ['Har bir son oldingisidan 2 marta katta', '48 · 2 = 96']),
    n(T.mantiq, 3, "▭ Rasmda nechta to'rtburchak bor? (Kvadratlar ham to'rtburchak hisoblanadi.)", '28', 'ta',
      ['1 katakli: 7 ta, 2 katakli: 6 ta, 3 katakli: 5 ta, 4 katakli: 4 ta', '5 katakli: 3 ta, 6 katakli: 2 ta, 7 katakli: 1 ta', '7 + 6 + 5 + 4 + 3 + 2 + 1 = 28'],
      { rasm: STRIP, izoh: 'Kichik shakllardan boshla, keyin kattalarini tartib bilan sana!' }),
    n(T.mantiq, 3, '🎲 Rasmdagi yoyilmadan kub yasaldi. 2 raqamli yoq qarshisida qaysi raqam bo\'ladi?', '6', '',
      ['Pastki qatordagi 4 ta yoq (2, 4, 6, 1) kubni aylanib o\'raydi', 'Bu qatorda bittadan keyingi yoqlar qarama-qarshi: 2 va 6, 4 va 1', '3 va 5 — tepa va past'], { rasm: NET }),
    n(T.mantiq, 3, "🏺 Uch qiz o'ynayotganda guldon sindi. Qizlarning gaplari rasmda berilgan. Ulardan faqat bittasi yolg'on gapirdi. Guldonni kim sindirgan? Uning raqamini yozing: Kamola — 1, Nilufar — 2, Ozoda — 3.", '2', '',
      ['Kamola sindirgan bo\'lsa: Kamola ham, Nilufar ham yolg\'on — ikki yolg\'on, mos emas', 'Ozoda sindirgan bo\'lsa: Kamola va Ozoda yolg\'on — ikki yolg\'on, mos emas', 'Nilufar sindirgan bo\'lsa: faqat Nilufar yolg\'on gapirgan ✔'],
      { rasm: KIDS, izoh: "Har birini navbat bilan «sindirgan» deb faraz qil va tekshir!" }),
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

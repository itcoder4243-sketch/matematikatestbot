# 🧮 PRESIDENT SCHOOL MATHEMATICS

**Muallif:** Nurbek Soliyev · © 2026 · Barcha huquqlar himoyalangan ([LICENSE](LICENSE))

1–4-sinf o'quvchilarini Prezident maktablariga tayyorlash uchun matematika platformasi.
Platforma faqat **Telegram bot + Telegram Mini App** dan iborat (ommaviy veb-sayt yo'q). Admin panel ham Mini App ichida, Telegram orqali kiriladi.

- **Tashqi npm paketlari yo'q** — faqat Node.js standart kutubxonasi (`node:http`, `node:sqlite`, `node:crypto`, `node:zlib`).
- Ma'lumotlar bazasi — SQLite (bitta fayl), kunlik avtomatik zaxira nusxa.
- **Barcha savol va javoblarni faqat admin qo'lda kiritadi.** Platforma o'zicha savol yaratmaydi, internetdan olmaydi, AI ishlatmaydi.

---

## Mundarija
1. [Imkoniyatlar](#imkoniyatlar)
2. [Talablar](#talablar)
3. [Lokal ishga tushirish](#lokal-ishga-tushirish)
4. [.env sozlamalari](#env-sozlamalari)
5. [BotFather va Mini App sozlash](#botfather-va-mini-app-sozlash)
6. [Railway'ga joylash](#railwayga-joylash)
7. [Kirish rejimi: ochiq yoki yopiq guruh](#kirish-rejimi)
8. [Rollar](#rollar)
9. [Savollarni kiritish](#savollarni-kiritish)
10. [Excel/CSV import formati](#excelcsv-import-formati)
11. [Xavfsizlik](#xavfsizlik)
12. [Zaxira nusxa va tiklash](#zaxira-nusxa-va-tiklash)
13. [Testlar](#testlar)
14. [Papkalar tuzilmasi](#papkalar-tuzilmasi)
15. [Muammolar va yechimlar](#muammolar-va-yechimlar)

---

## Imkoniyatlar

**O'quvchi (Mini App)**
- Sinfni bir marta tanlaydi (keyin faqat admin o'zgartiradi). Har bir sinfning mavzulari, testlari va reytingi alohida.
- Test ishlash: taymer, progress, oldingi/keyingi savol, javoblar avtomatik saqlanadi, vaqt tugasa test o'zi yakunlanadi.
- 6 xil savol turi: variantli, sonli javob, ifodani hisoblash, ketma-ketlik, moslashtirish, taqqoslash (`<`, `>`, `=`). Har qaysi turga rasm (geometriya, chizma) va formula (KaTeX, `$\frac{1}{2}$`) qo'shish mumkin.
- Natija: to'g'ri/xato, foiz, vaqt, ball, baho, yulduzlar; «📖 Xatolarimni o'rganish» — bosqichma-bosqich yechim.
- Mavzu bo'yicha mashq, tezkor mashq, «xatolar ustida ishlash», kun savoli.
- Gamifikatsiya: XP, yulduzlar, 6 ta daraja, 12 ta yutuq, faol kunlar ketma-ketligi, mavzuni o'zlashtirish foizi.
- Reyting: sinf, haftalik, umumiy (TOP-3 medallar). Boshqa o'quvchilarning tarixi ko'rinmaydi.

**Admin panel (Mini App, `/admin`)**
- Dashboard: o'quvchilar, bugun faollar, testlar, o'rtacha natija, eng faol sinf, qiyin mavzular, 14 kunlik faollik.
- O'quvchilar: ism yoki Telegram ID bo'yicha qidirish, ism va sinfni o'zgartirish, bloklash, XP tuzatish (sababi bilan), natijalar tarixi.
- Testlar, mavzular, savollar bazasi (CRUD), savollarni tasdiqlash/faolsizlantirish, Excel/CSV import (avval tekshiruv) va eksport.
- Natijalar va har bir urinish tahlili, reyting.
- Hisobotlar: sinf / mavzu / o'quvchi kesimida, kun / hafta / oy / tanlangan davr — jadval, **matnni nusxalash, rasmni nusxalash, PNG yuklab olish**.
- Kun savoli rejasi, Mini App ichidagi e'lonlar.
- Sozlamalar (kirish rejimi, guruh, ruxsat ro'yxati, texnik ishlar), adminlar, audit jurnali, zaxira nusxa.

**Bot**
- Faqat `/start` buyrug'i: xush kelibsiz matni va «🚀 MATEMATIKANI BOSHLASH» tugmasi (adminlarga qo'shimcha «⚙️ ADMIN PANEL»).
- Menyu tugmasi «🧮 Matematika». Bot hech kimga o'zicha xabar yubormaydi.
- Long polling (webhook kerak emas), xatolikda 5 soniyadan keyin qayta urinadi, bitta token uchun bitta polling jarayoni.

---

## Talablar
- **Node.js 22.13 yoki yangiroq** (tavsiya: Node 24). `node --version` bilan tekshiring.
- HTTPS domen (Telegram Mini App faqat HTTPS orqali ochiladi). Railway bu domenni bepul beradi.

## Lokal ishga tushirish

```bash
cp .env.example .env
```

`.env` faylini to'ldiring (pastga qarang), so'ng:

```bash
npm start
```

Server `http://localhost:8080` da ishga tushadi. Telegram'siz brauzerda sinab ko'rish uchun `.env` da `DEV_MODE=1` va `NODE_ENV=development` qiling — shunda kirish oynasida Telegram ID so'raladi (admin panel: `http://localhost:8080/admin`). **Production'da `DEV_MODE` har doim `0` bo'lsin.**

## .env sozlamalari

| O'zgaruvchi | Majburiy | Tavsif |
|---|---|---|
| `BOT_TOKEN` | ✅ | @BotFather bergan token. Faqat `.env` da yoki hosting o'zgaruvchilarida saqlanadi. |
| `APP_URL` | ✅ | Mini App manzili, `https://` bilan, oxirida `/` siz. Masalan `https://math-production.up.railway.app` |
| `SUPERADMIN_TG_IDS` | ✅ | Superadmin(lar) Telegram ID si, vergul bilan. ID ni @userinfobot ko'rsatadi. |
| `PORT` | | Standart `8080` (Railway o'zi beradi). |
| `DATA_DIR` | | SQLite va zaxiralar papkasi. Railway'da `/data` (Volume). |
| `SESSION_TTL_HOURS` | | Sessiya muddati, standart 168 (7 kun). |
| `BACKUP_KEEP` | | Saqlanadigan kunlik zaxiralar soni, standart 14. |
| `SEED_ON_START` | | `1` — bo'sh bazada har bir sinf uchun boshlang'ich **mavzular** ro'yxati yaratiladi. Savollar hech qachon avtomatik yaratilmaydi. |
| `DEV_MODE` | | Faqat lokal sinov. `NODE_ENV=production` bo'lsa baribir o'chiq. |

## BotFather va Mini App sozlash

1. Telegram'da **@BotFather** → `/newbot` → nom va username bering → **token**ni `.env` dagi `BOT_TOKEN` ga yozing.
2. Serverni ishga tushiring (lokal yoki Railway). Bot ishga tushganda o'zi:
   - webhookni o'chiradi va long polling'ni boshlaydi;
   - menyu tugmasini «🧮 Matematika» qilib `APP_URL` ga bog'laydi;
   - buyruqlar ro'yxatiga faqat `/start` ni qo'yadi.
3. Ixtiyoriy: @BotFather → `/mybots` → botingiz → *Bot Settings* → *Configure Mini App* → *Enable Mini App* va URL sifatida `APP_URL` ni kiriting (shunda bot profilida «Open App» tugmasi chiqadi).
4. Botga `/start` yozing. Superadmin sifatida «⚙️ ADMIN PANEL» tugmasini ko'rasiz.

## Railway'ga joylash

1. Loyihani GitHub'ga yuklang (`.env` **yuklanmaydi** — `.gitignore` da bor).
2. [railway.com](https://railway.com) → *New Project* → *Deploy from GitHub repo*. Railway `Dockerfile` va `railway.json` ni o'zi topadi.
3. **Volume qo'shing:** servis → *Settings* (yoki sichqoncha o'ng tugmasi) → *Attach Volume* → mount path: **`/data`**. Busiz har bir deploy'da ma'lumotlar o'chib ketadi!
4. *Variables* bo'limida qo'shing: `BOT_TOKEN`, `SUPERADMIN_TG_IDS`, `DATA_DIR=/data`.
5. *Settings → Networking → Generate Domain* — berilgan `https://…up.railway.app` manzilini `APP_URL` o'zgaruvchisiga yozing va qayta deploy qiling.
6. Tekshirish: `https://<domen>/healthz` → `{"ok":true,"bot":true}`.

> Servis **bitta nusxada** ishlashi kerak (`numReplicas: 1`) — SQLite fayli va bot polling'i bitta jarayonga mo'ljallangan.
> Server qayta ishga tushganda Mini App o'zi qayta ulanadi (0,8 / 1,5 / 3 / 5 / 8 / 10 s oraliqda, «Aloqa tiklanmoqda...» yozuvi bilan), sessiyalar bazada saqlangani uchun foydalanuvchi qaytadan kirmaydi.

Boshqa hosting (VPS, Docker):

```bash
docker build -t president-math .
```

```bash
docker run -d --name president-math -p 8080:8080 -v president-math-data:/data --env-file .env president-math
```

VPS'da HTTPS uchun oldiga Nginx/Caddy qo'ying (ular `X-Forwarded-For` sarlavhasini qo'shadi — IP bo'yicha cheklovlar to'g'ri ishlashi uchun kerak).

## Kirish rejimi

Admin panel → **Sozlamalar → Kirish rejimi** (faqat SUPERADMIN):

- **Hamma uchun ochiq** — botni ochgan har kim foydalanadi.
- **Faqat yopiq guruh a'zolari** — botni yopiq guruhga qo'shing va **admin** qiling. Guruh avtomatik ravishda sozlamalardagi ro'yxatda paydo bo'ladi — uni tanlang. A'zolik `getChatMember` orqali tekshiriladi.
  - Adminlar va **ruxsat ro'yxati**dagi ustozlar guruhsiz ham kiradi.
  - Telegram vaqtincha javob bermasa, yaqinda a'zoligi tasdiqlangan foydalanuvchi bloklanmaydi.
- **Texnik ishlar rejimi** — o'quvchilar vaqtincha kira olmaydi, adminlar ishlayveradi.

Platforma yangi o'rnatilganda guruh tanlanmagan bo'ladi: o'quvchilar «Platforma hali sozlanmoqda» xabarini ko'radi. Avval rejimni tanlang.

## Rollar

| Imkoniyat | ADMIN | SUPERADMIN |
|---|:-:|:-:|
| Testlar, mavzular, savollar, import/eksport | ✅ | ✅ |
| O'quvchilar, natijalar, reyting, hisobotlar, kun savoli, e'lonlar | ✅ | ✅ |
| Sozlamalarni ko'rish | ✅ | ✅ |
| Sozlamalarni o'zgartirish | — | ✅ |
| Admin qo'shish / rolini o'zgartirish / o'chirish | — | ✅ |
| Audit jurnali, zaxira nusxa va tiklash | — | ✅ |

- `SUPERADMIN_TG_IDS` dagi foydalanuvchilar har doim SUPERADMIN, ularni paneldan o'zgartirib bo'lmaydi.
- SUPERADMIN o'zini o'chira yoki oddiy adminga tushira olmaydi.
- Admin o'chirilsa, uning sessiyasi keyingi so'rovdayoq bekor bo'ladi.

## Savollarni kiritish

1. **Mavzular** — har bir sinf uchun boshlang'ich ro'yxat bor; qo'shish/tahrirlash mumkin.
2. **Testlar → ＋ Yangi test** — nom, sinf, savollar soni, vaqt. Test qoralama holatida yaratiladi.
3. **Savollar bazasi → ＋ Yangi savol** (yoki test sahifasidan «＋ Yangi savol»):
   - sinf, mavzu va kamida bitta test — majburiy;
   - savol matni, variantlar yoki javob(lar) — **qo'lda**;
   - izoh va bosqichma-bosqich yechim;
   - **«Tasdiqlash — o'quvchilarga ko'rsatish»** belgisi. Belgilanmasa savol qoralama bo'lib qoladi va o'quvchilarga ko'rinmaydi.
   - O'ng tomonda o'quvchi qanday ko'rishi jonli ko'rsatiladi.
4. Test sahifasida **▶ Faollashtirish** — testda kamida bitta tasdiqlangan savol bo'lishi kerak.
   Ochilgan oynada test **qaysi sinflarga ochiq** bo'lishini belgilang (masalan, 3-sinf testini 1–4-sinflarning
   hammasiga ochish mumkin). Testning o'z sinfi doim ochiq. Keyin o'zgartirish uchun faol testda **👥 Sinflar** tugmasi bor.

Savolni istalgan vaqtda tahrirlash, faolsizlantirish yoki o'chirish mumkin. O'chirilgan savol bo'yicha o'quvchilarning eski natijalari tahlili saqlanib qoladi.
Agar testga «savollar soni»dan ko'p savol biriktirilsa, har bir o'quvchiga ulardan tasodifiy tanlanadi.

### Tayyor testlar

Har bir sinfning o'z testlari bor va ular faqat o'sha sinfga ochiladi:

| Sinf | Testlar | Fayl |
|---|---|---|
| 1-sinf | 7 ta mavzu testi (84 savol) | `1-sinf-mavzular.js` |
| 2-sinf | 7 ta mavzu testi (84 savol) | `2-sinf-mavzular.js` |
| 3-sinf | darslik bo'yicha 1–30-testlar (darslikdagi turlardan ~15% qiyinroq) | `3-sinf-*.js` |
| 4-sinf | 8 ta mavzu testi (96 savol) va Prezident maktabiga tayyorgarlik — 3 ta variant (60 savol) | `4-sinf-mavzular.js`, `4-sinf-prezident.js` |

Rasmlar `database/imports/rasmlar/` (PNG — Telegram quizida ham ko'rinadi). Chizmalarning manbasi SVG:
`node database/imports/pic.js <papka>` ularni chiqaradi, so'ng PNG ga aylantiriladi. Barcha savollar ochiq javobli.
Yuklash (qayta ishga tushirilsa ikki marta yuklanmaydi, savollar admin nomidan tasdiqlanadi):

```bash
node database/imports/yukla-3-sinf.js                    # 3-sinf testlari, faqat 3-sinfga
node database/imports/yukla-3-sinf.js --grades 1,2,3,4   # 3-sinf testlari barcha sinflarga
node database/imports/yukla-mavzular.js                  # 1-, 2-, 4-sinf testlari
```

Railway'da: `railway ssh -- node - < skript.js` orqali. `SUPERADMIN_TG_IDS` sozlangan bo'lishi shart.

## Excel/CSV import formati

**Savollar bazasi → 📄 Shablon** — faqat sarlavhali bo'sh shablon (Excel yoki CSV). Import qilingan barcha savollar **qoralama** bo'lib saqlanadi; ko'rib chiqib, bir nechtasini birdan tasdiqlaysiz. Mavzu va test oldindan yaratilgan bo'lishi kerak. Bir martada 2000 tagacha qator.

| Ustun | Nima yoziladi |
|---|---|
| `sinf` | 1, 2, 3 yoki 4 |
| `mavzu` | Mavzu nomi (tizimdagidek) yoki ID |
| `test` | Test nomi yoki ID; bir nechta test — `;` bilan |
| `tur` | `mcq`, `number`, `expression`, `sequence`, `match`, `compare` (o'zbekcha ham: variant, son, ifoda, ketma-ketlik, moslash, taqqoslash) |
| `savol` | Savol matni (formula: `$...$`) |
| `A` … `F` | mcq: variantlar · match: `chap=o'ng` juftliklar |
| `javob` | mcq: `A`–`F` · number / expression / sequence: javob(lar), `;` bilan · compare: `<`, `>` yoki `=` |
| `qoshimcha` | number: o'lchov birligi · expression: ifoda · sequence: `2; 4; ?; 8` · compare: `chap\|o'ng` |
| `murakkablik` | 1 (oson, 10 ball), 2 (o'rta, 20), 3 (qiyin, 30) |
| `izoh` | Qisqa izoh |
| `yechim` | Yechim qadamlari, `\|` bilan ajratilgan |
| `rasm` | `https://` havola (ixtiyoriy) |

Misollar:

| sinf | mavzu | test | tur | savol | A | B | C | javob | qoshimcha |
|---|---|---|---|---|---|---|---|---|---|
| 3 | Kasr tushunchasi | Nazorat 1 | mcq | 120 ning $\frac{1}{5}$ qismi? | 24 | 20 | 25 | A | |
| 3 | Tenglamalar | Nazorat 1 | number | x + 46 = 82, x = ? | | | | 36 | |
| 3 | Ko'p xonali sonlar | Nazorat 1 | sequence | Davom ettiring | | | | 24 | 3; 6; 12; ?; 48 |
| 3 | O'lchov birliklari | Nazorat 1 | match | Moslang | 1 m=100 sm | 1 kg=1000 g | | | |
| 3 | Ko'p xonali sonlar | Nazorat 1 | compare | Taqqoslang | | | | > | 7 × 8\|54 |

Javoblarni tekshirish: `0,5`, `0.5` va `1/2` bir xil; `1 1/2` = `1.5`; o'lchov birligi (`12 sm`) va `x =` e'tiborga olinmaydi; `3×4`, `3x4`, `36:4` kabi ifodalar hisoblanadi.

### Bitta fayl — bitta test

**Testlar → 📥 Fayldan test yuklash.** Fayl tepasida test sozlamalari (har qatorda `kalit | qiymat`), pastida savollar jadvali
(yuqoridagi ustunlar, faqat `sinf` va `test`siz). Yuklashdan oldin har bir qator tekshiriladi; xato bo'lsa, qator raqami bilan ko'rsatiladi
va hech narsa yozilmaydi. Yangi mavzu nomi yozilsa — mavzu yaratiladi. Shu nomli test bo'lsa, «almashtirish» belgisi bilan yangilanadi.
Namuna savollar va «Qo'llanma» varag'i bor shablon: **Testlar → 📄 Shablon**. Har bir testni shu ko'rinishda yuklab olish: test ichida **⬇ Excel**.

| Sozlama | Qiymat |
|---|---|
| `test_nomi` | Test nomi |
| `sinf` | 1–4 |
| `vaqt_daqiqa` | butun test uchun vaqt (standart 40) |
| `ochiq_sinflar` | `1,2,3,4` yoki `hamma` |
| `holat` | `faol` — o'quvchilar ko'radi · `qoralama` — yashirin (masalan, faqat Telegram quizi uchun) |
| `aralashtirish` | `ha` / `yo'q` |
| `mavzu` | savol qatorida mavzu bo'sh bo'lsa — shu mavzu |
| `tavsif` | o'quvchiga ko'rinadigan izoh |

## Kun savoli

Admin **Kun savoli** bo'limida istalgan kunga (bugun ham) istalgan tasdiqlangan savolni bir sinfga yoki barcha sinflarga belgilaydi.
Belgilanmagan kunga tizim o'zi savol tanlaydi: avval shu sinfning savollaridan, bo'lmasa shu sinfga ochiq faol testlardan,
u ham bo'lmasa istalgan tasdiqlangan savoldan (oxirgi 30 kunda takrorlanmagan). O'quvchilar javob bergan kun savoli almashtirilmaydi.

## Telegram guruh va kanalda quiz

1. Botni guruh yoki kanalga **admin** qiling (xabar yuborish huquqi bilan).
2. O'sha chatda platforma admini `/quiz` yozadi → test, savollar soni va vaqt tanlanadi. `/stop` — to'xtatish.
   Yoki admin panel → **📣 Guruhda quiz** → chat → **▶ Quiz boshlash** (chat ro'yxatda bo'lmasa, `@username` yoki ID bilan qo'shiladi).
3. Bot savollarni birma-bir tugmali xabar qilib tashlaydi: bola javob tugmasini bosadi va darhol faqat o'ziga ko'rinadigan «✅ / ❌» xabarini oladi
   (birinchi bosishi hisoblanadi). Vaqt tugagach savol ostida to'g'ri javob, izoh va eng tezlar chiqadi; yarmida peshqadam aytiladi,
   oxirida g'oliblar (🥇🥈🥉) shu chatga e'lon qilinadi. Kanalda ham ism bilan ishlaydi. Natijalar tarixi va Excel admin panelda.
   Telegram so'rovnomasi (poll) ishlatilmaydi: ba'zi guruhlarda unga berilgan ovozlar botga yetib kelmadi.

Variantli savollar o'z variantlari bilan chiqadi; ochiq javobli savollarda admin kiritgan to'g'ri javob yoniga yaqin noto'g'ri variantlar qo'shiladi.
Moslashtirish va SVG rasmli savollar quizga kirmaydi. Server qayta ishga tushsa, quiz to'xtagan joyidan davom etadi.
Bot o'zicha hech qachon quiz boshlamaydi.

## Xavfsizlik

- `BOT_TOKEN` faqat `.env`/hosting o'zgaruvchilarida; frontendga yuborilmaydi, loglarga yozilmaydi (Telegram xato matnlaridan ham tozalanadi).
- Kirish faqat Telegram `initData` orqali: HMAC-SHA256 imzo serverda vaqt bo'yicha xavfsiz taqqoslanadi, `auth_date` 24 soatdan eski bo'lsa rad etiladi. Rol faqat serverda aniqlanadi.
- Sessiya — tasodifiy 256-bit token (`Authorization: Bearer`), bazada faqat uning SHA-256 xeshi saqlanadi; muddati bor, chiqishda bekor qilinadi.
- **To'g'ri javoblar test davomida frontendga yuborilmaydi**; tekshirish faqat serverda. Variantlar tartibi har bir urinish uchun serverda aralashtiriladi. Natija va yechim faqat test yakunlangandan keyin ochiladi.
- So'rovlar soni cheklangan (IP va foydalanuvchi bo'yicha); noto'g'ri kirish urinishlari IP bo'yicha sanaladi (15 daqiqada 20 tadan keyin blok).
- SQL injeksiya: faqat parametrlangan so'rovlar. XSS: barcha matnlar avtomatik ekranlanadi + qat'iy Content-Security-Policy (inline skript yo'q). CSRF: Origin tekshiruvi + faqat JSON.
- CSV eksportda formula injeksiyasidan himoya. Yuklangan rasm va fayllar formati tekshiriladi.
- Bolalardan minimal ma'lumot: Telegram ismi, username va ID. **Telefon raqami so'ralmaydi va yig'ilmaydi.**
- Barcha admin amallari audit jurnaliga yoziladi (kim, nima, qachon, IP).

## Zaxira nusxa va tiklash

- Har kuni avtomatik zaxira (`DATA_DIR/backups/auto-YYYY-MM-DD.db`), oxirgi `BACKUP_KEEP` tasi saqlanadi.
- Admin panel → **Zaxira nusxa** (SUPERADMIN): hozir yaratish, yuklab olish, saqlangan nusxadan yoki fayldan tiklash, o'chirish.
- Tiklashdan oldin fayl tekshiriladi (SQLite formati, `integrity_check`, kerakli jadvallar), joriy baza esa `pre-restore-…` nomi bilan alohida saqlanadi.
- Muhim: zaxiralar ham Volume ichida. Vaqti-vaqti bilan nusxani kompyuteringizga yuklab oling.

## Testlar

```bash
npm test
```

37 ta avtomatik test (`tests/`): haqiqiy server alohida jarayonda va soxta Telegram API bilan ishga tushiriladi. Tekshiriladi:
- Telegram orqali kirish (to'g'ri, soxta, eskirgan imzo) va rollar;
- yopiq guruh rejimi, CSRF, validatsiya, so'rovlarni cheklash;
- 6 turdagi savol, to'g'ri javoblarning maxfiyligi, ball / foiz / baho / yulduz / XP hisobi;
- savol, test va mavzu CRUD, import/eksport, hisobotlar;
- testni bir nechta sinfga ochish; 3-sinf 1–3-testlarining importi va kalit javoblar bilan 100%;
- zaxira va tiklash, server qayta ishga tushgandan keyin ma'lumotlarning saqlanishi;
- bot `/start` va polling sozlamalari, token loglarga tushmasligi.

## Papkalar tuzilmasi

```
president-math/
├── start.js                  # kirish nuqtasi
├── server/
│   ├── app.js                # HTTP server, statik fayllar, rejalashtirilgan ishlar
│   ├── config/               # .env o'qish
│   ├── api/router.js         # marshrutlar, autentifikatsiya, body limit
│   ├── controllers/          # auth, student, admin API
│   ├── services/             # biznes mantiq (testlar, savollar, reyting, zaxira…)
│   ├── auth/                 # initData tekshiruvi, sessiyalar
│   ├── middleware/           # xavfsizlik sarlavhalari, rate limit, rollar
│   ├── bot/                  # Telegram bot (long polling)
│   ├── database/db.js        # SQLite, migratsiyalar
│   ├── utils/                # javob tekshirish, Excel/CSV, vaqt
│   └── validators/
├── database/
│   ├── migrations/           # SQL sxema
│   └── seeds/                # boshlang'ich mavzular (savollar yo'q)
├── miniapp/                  # Telegram Mini App (o'quvchi: index.html, admin: admin.html)
│   ├── css/  js/  assets/
├── tests/                    # avtomatik testlar
├── Dockerfile  railway.json  .env.example
```

## Muammolar va yechimlar

| Muammo | Yechim |
|---|---|
| Bot javob bermayapti | `/healthz` ni oching; admin panel → Sozlamalar → «Bot holati». `BOT_TOKEN` to'g'riligini tekshiring. |
| «409: boshqa joyda polling ishlayapti» | Shu token bilan boshqa server/kompyuterda bot ishlab turibdi — uni to'xtating. |
| Mini App tugmasi chiqmayapti | `APP_URL` `https://` bilan boshlanishi kerak. |
| «Platforma hali sozlanmoqda» | Sozlamalarda kirish rejimini tanlang (ochiq yoki guruh). |
| Guruh ro'yxatda yo'q | Botni guruhga qo'shing va admin qiling, keyin sahifani yangilang. |
| Deploy'dan keyin ma'lumot yo'qoldi | Railway Volume `/data` ga ulanmagan va `DATA_DIR=/data` berilmagan. |
| Admin panelga kira olmayman | ID `SUPERADMIN_TG_IDS` da bormi? Botga `/start` yozib, «⚙️ ADMIN PANEL» orqali oching. |

---

## Muallif

<p align="center"><img src="docs/sertifikat.svg" alt="Mualliflik sertifikati — Nurbek Soliyev" width="720"></p>

Loyiha muallifi va egasi — **Nurbek Soliyev** ([soliyevnurbek4243@gmail.com](mailto:soliyevnurbek4243@gmail.com)).
Manba kodi, dizayn va test materiallaridan muallifning yozma ruxsatisiz foydalanish taqiqlanadi — [LICENSE](LICENSE).

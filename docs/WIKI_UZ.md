# PersData Guard: qisqa qoʻllanma

*English: [WIKI.md](WIKI.md) · Русский: [WIKI_RU.md](WIKI_RU.md)*

PersData Guard shaxsiy va xizmat maʼlumotlarini (FISh, telefonlar, pasportlar, tugʻilgan va hujjat berilgan sanalar, kartalar, IP, serverlar, parollar, tokenlar va h.k.)
matnni qoʻyish yoki yuborishdan oldin yashiradi, masalan ChatGPT, Claude yoki boshqa AI-chatga. Hammasi brauzerda, mahalliy ishlaydi.
Himoya faqat **«Himoyalanadigan saytlar va AI-chatlar»** roʻyxatidagi saytlarda yoqilgan (sukut boʻyicha unda mashhur AI-chatlar bor).

## Oʻrnatish (1 daqiqa)

| Brauzer | Nimani ochish | Nimani tanlash |
|---|---|---|
| Firefox | `about:debugging#/runtime/this-firefox` | «Vaqtinchalik qoʻshimchani yuklash…» → `dist/firefox/manifest.json` |
| Chrome / Chromium | `chrome://extensions` | «Dasturchi rejimi»ni yoqing → «Paketlanmaganni yuklash» → `dist/chromium` papkasi |
| Edge | `edge://extensions` | «Dasturchi rejimi» → «Paketlanmaganni yuklash» → `dist/chromium` papkasi |
| Yandex Browser | `browser://extensions` | «Dasturchi rejimi» → «Paketlanmaganni yuklash» → `dist/chromium` papkasi |

Oʻrnatgandan keyin **ochiq varaqlarni yangilang** (F5).
Firefoxda vaqtinchalik qoʻshimcha brauzer qayta ishga tushganda yoʻqoladi; doimiy oʻrnatish README’da yozilgan.

## Qanday foydalanish

1. **Matn qoʻydingiz** (Ctrl+V) → unda shaxsiy maʼlumot boʻlsa, oyna chiqadi:
   * topilganlar sariq rangda, pastda natija koʻrsatiladi;
   * **soʻzni ikki marta bosish** uni yashiradi; ibora uchun ustidan sichqoncha bilan torting va ikki marta bosing;
   * **sariq ustiga bir marta bosish** (yoki roʻyxatdagi ✕) — bu qiymatni yashirmaslik; ↺ qaytaradi;
   * **Enter** = «Niqoblab qoʻyish», shuningdek «Boricha qoʻyish» va «Bekor qilish» bor.
2. AI-chatda **Enter / «Yuborish»ni bosdingiz** → matn yana tekshiriladi: «Niqoblash», «Boricha yuborish» yoki «Qaytish».
3. Kiritish maydoni yonidagi belgi yozish paytida darhol chiqadi: **yashil 🛡️** — hech narsa topilmadi, **toʻq sariq 🛡️ N** — N ta topilma. Bosilganda oyna ochiladi: unda tanilmagan ism yoki boshqa soʻzni ikki marta bosib, «Maydonda niqoblash»ni bosish mumkin.

## Paneldagi kengaytma tugmasi

* himoyani hamma joyda yoqish/oʻchirish; **«Shu saytda»** belgisi joriy saytni «Himoyalanadigan saytlar va AI-chatlar»ga qoʻshadi yoki undan olib tashlaydi;
* qoʻyish rejimi (soʻrash / darhol niqoblash / bloklash / tekshirmaslik);
* **nima bilan almashtirish:** `[PHONE_1]` belgilari yoki toʻqima qiymatlar (`acme.com` → `kofu.com`);
* **almashtirishlar jadvali** va **«Javobga maʼlumotlarni qaytarish»**: AI javobini qoʻying, belgilar asl qiymatlar bilan almashtiriladi.

## Tez-tez uchraydigan vazifalar

| Kerak | Qanday |
|---|---|
| Loyiha, server yoki kompaniya nomini doim yashirish | Sozlamalar → «Oʻz roʻyxatlarim» → kerakli maydon, har qatorga bittadan; `*` — istalgan belgilar |
| Faqat kalitdan keyingi qiymatni yashirish (`pod_name=loki-logs-6shz4`) | «Boshqa soʻzlar, iboralar va shablonlar» → `pod_name=<mask>` |
| Oʻz regex qoidangiz | «Oʻz regulyar ifodalar» → `pod_name=(\S+)`: faqat qavsdagi qism yashiriladi |
| Muayyan qiymatni ushlamaslik | oynada uni bosing («Istisnolarni eslab qolish» belgisi xeshini saqlaydi) yoki «Istisnolar (yashirilmaydi)»ga yozing |
| Yana bir saytni himoyalash | qalqib chiquvchi oynadagi «Shu saytda» belgisi yoki Sozlamalar → «Himoyalanadigan saytlar va AI-chatlar» |
| Barcha sanalarni yashirish | Sozlamalar → «Umumiy» → «Nimani qidirish» → «Barcha sanalarni niqoblash» |
| Mamlakat qoidalari (Oʻzb, RF, AQSh) | Sozlamalar → Uzbekistan (RU), Uzbekistan (UZ), Russian (RU), USA (EN) varaqlari |
| Interfeys tilini oʻzgartirish | sozlamalarda yuqori oʻngdagi «Interfeys tili» yoki qalqib chiquvchi oynadagi «Til»: RU / EN / UZ |
| Soʻzni matnini saqlamasdan eslab qolish | uni «Eslab qolish» belgisi bilan ikki marta bosib yashiring: faqat xesh saqlanadi |
| Sozlamalarni boshqa kompyuterga koʻchirish | Sozlamalar → «JSON ga eksport» / «JSON dan import», xeshlar → «Faylga saqlash» / «Fayldan yuklash» |

Sozlama maydonlarida **(i)** belgisi bor: misollar bilan maslahatni koʻrish uchun sichqonchani ustiga olib boring.
Batafsil: [README.md](../README.md) (inglizcha), brauzer versiyalari: [COMPATIBILITY_UZ.md](COMPATIBILITY_UZ.md).

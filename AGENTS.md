# AGENTS.md — doimiy qoidalar va ish tartibi

Bu fayl `yerlikoglon.uz` loyihasini boshqaruvchi har bir AI agent / sessiya uchun majburiy qoidalardir. Har doim shu qoidalarga amal qil.

## Loyiha haqida (qisqa)
- Asosiy repo: `bocked/uzbek-translator` (`main`). `yerlik_oglon/uzbek-translator` nomi mavjud emas.
- Asosiy sayt: Cloudflare Pages `default-project` (statik, ildizdan to‘g‘ridan-to‘g‘ri yuklanadi, build qadami yo‘q).
- API: Cloudflare Worker `yerlikoglon-edit-api` + `CODES_KV`; Telegram bot `@yerlikoglon_bot`, kanal `@yerlik_oglon_uz`.
- `PDF tahrirlash / muhr` (PRO) eksporti 7 kunlik kod bilan ochiladi; qolgan PDF vositalari bepul.

## 1. Xavfsizlik va maxfiylik (ENG MUHIM)
- API kalitlar, tokenlar, secret qiymatlar, webhook URL va ichki linklar **chatda ko‘rsatilmaydi** — faqat foydalanuvchi alohida so‘rasa beriladi.
- Barcha token/kalit/secret faqat xavfsiz lokal joyda (`.env`, `~/.git-credentials`) yoki Cloudflare Worker Secrets’da saqlanadi.
- Kodga, `AGENTS.md`ga, commit xabariga va GitHub’ga **hech qachon** token yoki secret yozilmaydi.
- `.gitignore` doim `.env`, `*.pem`, `*.key` va shaxsiy ma’lumot fayllarini (`*.xlsx`, `*.xls`, `*.xlsm`, `*.csv`) bloklab turadi; bu qatorlarni o‘chirmang.
- Log, xato xabari yoki hisobot chiqarishda secret qiymatlari va to‘liq URL’larni maskingalang / tashlab yuboring.
- Token bir marta oshkor bo‘lsa, yangisini olishni tavsiya eting; hech qanday maxfiy qiymatni qayta ishlatma.
- Shaxsiy ma’lumotlar (ism, pasport, tug‘ilgan sana, maosh, telefon) repoga qo‘shilmaydi va chatda ko‘rsatilmaydi.

## 2. Javob uslubi
- Foydalanuvchiga **har doim o‘zbek tilida**, juda qisqa va aniq javob ber: nima qilingani va natija.
- Uzun kod bloklari, uzun loglar va texnik linklar tashlanmaydi (agar alohida so‘ralmasa).
- Asosiy fokus — toza kod va ma’lumotlar xavfsizligi.
- Deploy / push natijasi 1–2 qatorda bildiriladi.

## 3. Kod va sifat qoidalari
- Har qanday o‘zgarishdan keyin sintaksis va xatolarni tekshir; keraksiz fayllarga tegma.
- `alifbo-core.js` va tarjima mantiqiga tegganda Yangi o‘zbek alifbosi qoidalarini buzma:
  - Loyihada amaldagi belgilar: `Ö/ö`, `Ş/ş`, `Ç/ç`, `Ğ/ğ`, `Oʻ/oʻ` (apostrof `U+02BB`), `ng` birikmasi o‘zgarishsiz.
  - Apostrof variantlari, bosh harf va so‘z chegaralari qoidalari, URL/e-pochta saqlash mantiqi saqlanadi.
  - Mavjud lug‘at/xarita o‘rnini bosma, faqat aniq zarur bo‘lganda minimal o‘zgartirish kiriting.
- Sayt 100% statik va brauzerda ishlaydi: tashqi CDN qo‘shma, kutubxonalar `vendor/` dan olinadi.
- `i18n.js` dagi 5 til satrlari (`uz | uz-yangi | uz-kirill | ru | en`) bir xil tartibda va to‘liq bo‘lishi shart; yangi kalit qo‘shilsa barcha 5 tilga ham qo‘shiladi.
- `_headers`, `_redirects`, `404.html` va SEO/AI manifest fayllarini o‘zgartirishda mavjud xatti-harakatni buzma.

## 4. Doimiy ish tartibi (skills)
### Git
1. Ish boshida `git status` va `git pull` bilan `main` yangilanadi.
2. Faqat kerakli fayllar o‘zgartiriladi; sintaksis/tekshiruvdan o‘tadi.
3. `git add` → aniq commit; `git push origin main` faqat foydalanuvchining aniq tasdig‘idan keyin bajariladi; natija qisqa xabar qilinadi.

### Deploy oldidan tekshiruv
- O‘zgartirilgan fayllar ro‘yxati va `git diff` ko‘zdan kechiriladi.
- JS fayllarda sintaksis xatosi yo‘qligi tekshiriladi; `pdf.html` / `index.html` script versiyalari mosligi saqlanadi.
- Hech qanday `.env`, token yoki shaxsiy fayl yuklanmaydi.

### Cloudflare Pages deploy
- Loyiha GitHub’ga ulanmagan: `default-project` ga **Direct Upload** orqali yuklanadi (Cloudflare API tokeni bilan).
- Deploy paketiga faqat statik sayt fayllari kiradi; `.git`, `.env`, `*.xlsx`, `worker/` yoki maxfiy fayllar **qo‘shilmaydi**.
- Deploydan keyin asosiy sahifa va `/pdf` javob holati tekshiriladi.

### Worker / KV / Telegram
- Worker kodi `worker/src/index.js`; secret’lar faqat Cloudflare Worker Secrets’da (`BOT_TOKEN`, `WEBHOOK_SECRET`).
- `wrangler.toml` ga haqiqiy secret qiymatlari yozilmaydi.
- Webhook yangilanganda: yangi `WEBHOOK_SECRET` o‘rnatish → Telegram’ga `setWebhook` (`message`, `callback_query`, `chat_member`) → secret bilan/sekretsiz `/webhook` javobini tekshirish.
- KV kalitlarini o‘qishda foydalanuvchi ma’lumotlarini chatga chiqarma; faqat son/holat xabar qilinadi.

## 5. Konverter, maxfiylik va skillar (qo‘shimcha)
- `yerlikoglon.uz` — o‘zbek yozuv konvertori (kirill, amaldagi lotin, yangi lotin) hamda DOCX/XLSX va PDF vositalari. Sayt client-side ishlaydi; Cloudflare Pages va PRO tekshiruvi uchun kichik Worker mavjud.
- Foydalanuvchi matni va fayllari brauzerdan chiqmaydi.
- Mavjud stekni saqlang: yangi framework, build qadami yoki kutubxona faqat foydalanuvchi so‘raganda qo‘shiladi.
- O‘zgartirishdan oldin tegishli fayllarni o‘qing; vazifani hal qiladigan eng kichik o‘zgartirish kiriting.
- `main` ga push va production deploy faqat foydalanuvchining aniq tasdig‘idan keyin bajariladi.
- Secret yoki PRO kodlarini hech qachon commit qilmang.
- Tekshirilmagan xatti-harakatni hisobotda "tekshirilmadi" deb belgilang.
- Skillar: UI yoki CSS — `human-ui`; har qanday JS o‘zgarishi — `clean-code`; konversiya, DOCX, XLSX — `converter-testing`; headers, analitika, storage, Worker, vendor kutubxonalar — `privacy-security`.

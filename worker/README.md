# yerlikoglon-edit-api (Cloudflare Worker + KV)

Telegram kanaliga obuna orqali `PDF tahrirlash / muhr` eksportini 7 kunlik kod bilan ochish.
Boshqa barcha PDF vositalari bepul qoladi.

## 1) Arxitektura
- `POST /webhook` — Telegram bot webhook (`@yerlikoglon_bot`):
  - `/start`: `@yerlik_oglon_uz` kanalga obuna tugmasi + «Tekshirish va kod olish» tugmasi
    hamda «🐞 Xato haqida ma'lumot berish» / «💡 Taklif berish» tugmalari.
  - `/start feedback` (saytdagi havola): faqat xato/taklif menyusi chiqadi. Foydalanuvchi xabar
    va ixtiyoriy skrinshot yuboradi; xabar admin chatiga `#xato` yoki `#taklif` tegi bilan
    yuboriladi, foydalanuvchiga «Rahmat, xabaringiz qabul qilindi!» javobi qaytadi.
  - Admin chat: `ADMIN_CHAT_ID` secret i bo‘lsa o‘shanga, bo‘lmasa kanal egasiga (adminlar
    ro‘yxatidan avtomatik) yuboriladi. Yetkazilmasa xabar KV da 7 kun saqlanadi.
  - `getChatMember` bilan a’zolik tekshiriladi (`member` / `administrator` / `creator` → OK).
  - Obuna tasdiqlansa `YERK-XXXX-XXXX` ko‘rinishidagi noyob 7 kunlik kod yaratilib KV ga saqlanadi
    (`created_at`, `expires_at = +7 kun`, `telegram_user_id`, `status: active`).
  - Faol kod mavjud bo‘lsa, yangisi yaratilmasdan o‘sha qaytariladi (har safar a’zolik qayta tekshiriladi).
  - Kanalni tark etgan (`left` / `kicked`) foydalanuvchi aniqlansa kod darhol `revoked` qilinadi
    (`chat_member` update + eksport oldi jonli tekshiruv).
- `POST /api/verify-code` (`{"code":"YERK-XXXX-XXXX"}`) — sayt yuklab olishdan oldin chaqiradi:
  - kodni KV dan topadi, 7 kunlik muddatini tekshiradi;
  - `getChatMember` bilan kod egasi hali kanalda ekanini **jonli** tekshiradi;
  - kanaldan chiqqan bo‘lsa kodni bekor qilib `{valid:false, reason:"left_channel"}` qaytaradi;
  - aks holda `{valid:true, expires_at}` qaytaradi.
  - CORS: faqat `https://yerlikoglon.uz`.

## 2) Tayyorlash
1. `@yerlikoglon_bot` ni `@yerlik_oglon_uz` kanaliga **admin** qiling (getChatMember va chat_member uchun shart).
2. Node.js + Wrangler:
   ```bash
   npm i -g wrangler
   wrangler login
   ```

## 3) KV namespace yaratish
```bash
cd worker
npx wrangler kv namespace create CODES_KV
npx wrangler kv namespace create CODES_KV --preview
```
Chiqqan `id` va `preview_id` ni `wrangler.toml` ga yozing.

## 4) Secretlar (tokenni GitHub’ga yozmang!)
```bash
cd worker
npx wrangler secret put BOT_TOKEN
# @yerlikoglon_bot tokeni so‘ralganda kiritiladi

npx wrangler secret put WEBHOOK_SECRET
# o‘zingiz o‘ylab topgan uzun tasodifiy satr (tavsiya etiladi)
```

## 5) Worker deploy
```bash
cd worker
npx wrangler deploy
```

## 6) Telegram webhook o‘rnatish
`WEBHOOK_SECRET` bilan:
```bash
curl -X POST "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://<WORKER_URL>/webhook","secret_token":"<WEBHOOK_SECRET>","allowed_updates":["message","callback_query","chat_member"]}'
```
`WEBHOOK_SECRET` ishlatmasangiz `secret_token` maydonini olib tashlang.

Tekshirish:
```bash
curl "https://api.telegram.org/bot<BOT_TOKEN>/getWebhookInfo"
curl "https://<WORKER_URL>/health"
```

## 7) Custom domain (sayt tomoni)
`pdf-tools.js` default ravishda quyidagi API’ga murojaat qiladi:
`https://edit-api.yerlikoglon.uz/api/verify-code`

Cloudflare Dashboard → Workers & Pages → `yerlikoglon-edit-api` → Settings → Domains & Routes → Add:
`edit-api.yerlikoglon.uz`

Boshqa subdomain ishlatsangiz, `pdf.html` dagi scriptlardan oldin qo‘shing:
```html
<script>window.PDF_EDIT_API='https://SIZNING-SUBDOMAIN.yerlikoglon.uz/api/verify-code';</script>
```

## 8) Xavfsizlik
- Bot tokeni faqat Worker secret (`BOT_TOKEN`) sifatida saqlansin; `index.html`, `pdf.html`,
  `pdf-tools.js`, `i18n.js` yoki GitHub repoga hech qachon yozilmasin.
- Token bir marta chatda oshkor bo‘lgan bo‘lsa, BotFather orqali yangisini olish tavsiya etiladi.
- CORS faqat `https://yerlikoglon.uz` ga ochiq.

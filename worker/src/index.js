// yerlikoglon-edit-api — Telegram obuna + 7 kunlik kod (Cloudflare Worker + KV)
import { DOC_LIMIT, normalizeRecord, quotaInfo, planConsume } from './quota.mjs';

const ALLOWED_ORIGIN = 'https://yerlikoglon.uz';
const CODE_TTL_DAYS = 7;
const KV_TTL_SEC = 60 * 60 * 24 * 30; // kod muddati tugagandan keyin ham 30 kun saqlanadi
const FB_STATE_TTL_SEC = 60 * 60; // foydalanuvchi javob kutayotgan holat 1 soat
const FB_FALLBACK_TTL_SEC = 60 * 60 * 24 * 7; // admin yetkazilmasa KV da 7 kun
const FB_BUTTONS = {
  bug: "🐞 Xato haqida ma'lumot berish",
  idea: '💡 Taklif berish',
};

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
}
function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...corsHeaders() },
  });
}
function bad(msg, status = 400) { return json({ ok: false, error: msg }, status); }

function now() { return Date.now(); }
function plusDays(ms, days) { return ms + days * 24 * 60 * 60 * 1000; }

function randCode() {
  // 32 ta belgi -> 256 / 32 = 8, shuning uchun bias yo'q
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const part = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)))
    .map(b => chars[b % chars.length]).join('');
  return `YERK-${part(4)}-${part(4)}`;
}

async function tg(env, method, body) {
  const res = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body || {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) console.log('TG error', method, res.status, JSON.stringify(data));
  return data;
}

async function getMemberStatus(env, userId) {
  const data = await tg(env, 'getChatMember', { chat_id: env.CHANNEL_ID, user_id: userId });
  if (!data || !data.ok) return 'unknown';
  return (data.result && data.result.status) || 'unknown';
}
function isMember(status) { return ['member', 'administrator', 'creator'].includes(status); }
function hasLeft(status) { return ['left', 'kicked'].includes(status); }

async function getCodeRecord(env, code) {
  const raw = await env.CODES_KV.get(`code:${code}`);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}
async function putCodeRecord(env, rec) {
  await env.CODES_KV.put(`code:${rec.code}`, JSON.stringify(rec), { expirationTtl: KV_TTL_SEC });
  await env.CODES_KV.put(`user:${rec.telegram_user_id}`, rec.code, { expirationTtl: KV_TTL_SEC });
}
async function revokeCode(env, rec, reason) {
  rec.status = 'revoked';
  rec.revoked_at = new Date().toISOString();
  rec.revoke_reason = reason || 'revoked';
  await env.CODES_KV.put(`code:${rec.code}`, JSON.stringify(rec), { expirationTtl: KV_TTL_SEC });
  const cur = await env.CODES_KV.get(`user:${rec.telegram_user_id}`);
  if (cur === rec.code) await env.CODES_KV.delete(`user:${rec.telegram_user_id}`);
  return rec;
}

async function getOrCreateCodeForUser(env, userId) {
  const existingCode = await env.CODES_KV.get(`user:${userId}`);
  if (existingCode) {
    const rec = await getCodeRecord(env, existingCode);
    if (rec && rec.status === 'active' && rec.expires_at_ms > now()) {
      const st = await getMemberStatus(env, userId);
      if (hasLeft(st)) {
        await revokeCode(env, rec, 'left_channel');
        return { revoked: true, reason: 'left_channel' };
      }
      if (!isMember(st)) return { record: rec, memberStatus: st };
      // Eski (limitisiz) kodlar muddati tugaguncha ishlaydi; yangi kodlarda 5 ta limit.
      const q = quotaInfo(rec);
      if (q.unlimited || q.remaining > 0) return { record: rec };
    }
  }
  let code = randCode();
  for (let i = 0; i < 3; i++) {
    if (!(await getCodeRecord(env, code))) break;
    code = randCode();
  }
  const ts = now();
  const rec = {
    code,
    telegram_user_id: String(userId),
    created_at: new Date(ts).toISOString(),
    created_at_ms: ts,
    expires_at: new Date(plusDays(ts, CODE_TTL_DAYS)).toISOString(),
    expires_at_ms: plusDays(ts, CODE_TTL_DAYS),
    status: 'active',
    doc_limit: DOC_LIMIT,
    doc_used: 0,
  };
  await putCodeRecord(env, rec);
  return { record: rec, created: true };
}

function userName(from) {
  if (!from) return 'do‘st';
  return from.first_name || from.username || 'do‘st';
}

function feedbackKeyboard() {
  return {
    inline_keyboard: [
      [{ text: FB_BUTTONS.bug, callback_data: 'fb_bug' }],
      [{ text: FB_BUTTONS.idea, callback_data: 'fb_idea' }],
    ],
  };
}

async function handleStart(env, chatId, from, payload) {
  if (payload === 'feedback') {
    await tg(env, 'sendMessage', {
      chat_id: chatId,
      text: `Assalomu alaykum, ${userName(from)}!\n\nXato yoki taklifingizni yuborish uchun quyidagi tugmalardan birini tanlang:`,
      reply_markup: feedbackKeyboard(),
    });
    return;
  }
  const channel = env.CHANNEL_PUBLIC || (String(env.CHANNEL_ID || '').startsWith('@') ? String(env.CHANNEL_ID) : '');
  const channelUrl = channel ? `https://t.me/${channel.replace(/^@/, '')}` : null;
  const text =
`Assalomu alaykum, ${userName(from)}!

PDF tahrirlash (Edit Text) funksiyasidan foydalanish uchun:
1) Kanalga obuna bo‘ling
2) «Tekshirish va kod olish» tugmasini bosing
3) Olingan 7 kunlik kodni yerlikoglon.uz/pdf sahifasida kiriting

Har bir kod bilan 5 tagacha hujjat tahrirlanadi (ZIP ichidagi har bir muvaffaqiyatli fayl = 1 hujjat).
Xato yoki taklifingiz bormi? Quyidagi tugmalar orqali yuboring.

Eslatma: kanaldan chiqib ketsangiz, kod bekor qilinadi.`;
  const keyboard = {
    inline_keyboard: [
      ...(channelUrl ? [[{ text: '📢 Kanalga obuna bo‘lish', url: channelUrl }]] : []),
      [{ text: '✅ Tekshirish va kod olish', callback_data: 'check_sub' }],
      [{ text: FB_BUTTONS.bug, callback_data: 'fb_bug' }],
      [{ text: FB_BUTTONS.idea, callback_data: 'fb_idea' }],
    ],
  };
  await tg(env, 'sendMessage', { chat_id: chatId, text, reply_markup: keyboard });
}

async function handleCheckSub(env, chatId, userId, callbackQueryId) {
  const status = await getMemberStatus(env, userId);
  if (!isMember(status)) {
    if (callbackQueryId) {
      await tg(env, 'answerCallbackQuery', {
        callback_query_id: callbackQueryId,
        text: 'Avval kanalga obuna bo‘ling.',
        show_alert: true,
      });
    }
    await tg(env, 'sendMessage', {
      chat_id: chatId,
      text: '❌ Siz hali kanalga obuna emassiz. Avval obuna bo‘ling, so‘ng «Tekshirish va kod olish» tugmasini bosing.',
    });
    return;
  }
  const out = await getOrCreateCodeForUser(env, userId);
  if (out.revoked || !out.record) {
    if (callbackQueryId) {
      await tg(env, 'answerCallbackQuery', {
        callback_query_id: callbackQueryId,
        text: 'Obuna topilmadi.',
        show_alert: true,
      });
    }
    await tg(env, 'sendMessage', {
      chat_id: chatId,
      text: '❌ Obuna tasdiqlanmadi. Iltimos, kanalga qayta obuna bo‘ling.',
    });
    return;
  }
  const rec = out.record;
  const expStr = new Date(rec.expires_at_ms).toISOString().slice(0, 10);
  const q = quotaInfo(rec);
  const quotaLine = q.unlimited ? '' : `\n📄 Qolgan hujjat limiti: ${q.remaining} / ${q.limit} ta`;
  const limitHint = q.unlimited ? '' : '\nHar bir kod bilan 5 tagacha hujjat tahrirlanadi. Limit tugasa, shu tugma orqali yangi kod oling.';
  const text =
`${out.created ? '✅ Obuna tasdiqlandi!' : '✅ Sizning faol kodingiz:'}

🔑 Kod: <code>${rec.code}</code>
⏳ Amal qiladi: ${expStr} gacha (7 kun)${quotaLine}

Bu kodni yerlikoglon.uz/pdf sahifasidagi «Tahrirlash / muhr» bo‘limida yuklab olishda kiriting.${limitHint}
Eslatma: kanaldan chiqib ketsangiz, kod bekor qilinadi.`;
  if (callbackQueryId) await tg(env, 'answerCallbackQuery', { callback_query_id: callbackQueryId, text: 'Kod tayyor!' });
  await tg(env, 'sendMessage', { chat_id: chatId, text, parse_mode: 'HTML' });
}

function fbStateKey(chatId) { return `fbstate:${chatId}`; }
async function clearFeedbackState(env, chatId) {
  try { await env.CODES_KV.delete(fbStateKey(chatId)); } catch { /* ignore */ }
}

async function handleFeedbackChoice(env, chatId, type, callbackQueryId) {
  await env.CODES_KV.put(fbStateKey(chatId), type, { expirationTtl: FB_STATE_TTL_SEC });
  if (callbackQueryId) {
    await tg(env, 'answerCallbackQuery', {
      callback_query_id: callbackQueryId,
      text: type === 'bug' ? '🐞 Xato haqida ma’lumot yuboring' : '💡 Taklifingizni yozib yuboring',
    });
  }
  const text = type === 'bug'
    ? '🐞 Xato haqida ma’lumot yuboring.\n\nIltimos, qisqa yozing: qaysi sahifada va nima noto‘g‘ri ishladi. Skrinshot ham yuborishingiz mumkin.'
    : '💡 Taklifingizni qisqa yozib yuboring.\n\nSkrinshot ham yuborishingiz mumkin.';
  await tg(env, 'sendMessage', {
    chat_id: chatId,
    text,
    reply_markup: { inline_keyboard: [[{ text: '❌ Bekor qilish', callback_data: 'fb_cancel' }]] },
  });
}

async function resolveAdminChat(env) {
  if (env.ADMIN_CHAT_ID) return String(env.ADMIN_CHAT_ID);
  try {
    const cached = await env.CODES_KV.get('config:admin_chat_id');
    if (cached) return cached;
    const channelId = env.CHANNEL_ID || (env.CHANNEL_PUBLIC ? '@' + env.CHANNEL_PUBLIC : '');
    if (!channelId) return '';
    const data = await tg(env, 'getChatAdministrators', { chat_id: channelId });
    if (!data || !data.ok || !Array.isArray(data.result)) return '';
    const human = data.result.find(a => a.user && !a.user.is_bot && a.status === 'creator')
      || data.result.find(a => a.user && !a.user.is_bot);
    if (!human) return '';
    const id = String(human.user.id);
    await env.CODES_KV.put('config:admin_chat_id', id, { expirationTtl: 60 * 60 * 24 });
    return id;
  } catch {
    return '';
  }
}

function feedbackHeader(type, from) {
  const tag = type === 'bug' ? '#xato' : '#taklif';
  const name = [from.first_name, from.last_name].filter(Boolean).join(' ') || '—';
  const user = from.username ? ` (@${from.username})` : '';
  return { tag, text: `${tag}\n👤 ${name}${user}\n🆔 ${from.id}` };
}

async function deliverFeedback(env, chatId, from, msg, type) {
  const header = feedbackHeader(type, from);
  const adminChat = await resolveAdminChat(env);
  let delivered = false;

  if (adminChat) {
    if (msg.text) {
      const body = msg.text.length > 3500 ? msg.text.slice(0, 3500) + '…' : msg.text;
      const res = await tg(env, 'sendMessage', {
        chat_id: adminChat,
        text: `${header.text}\n\n${body}`,
        disable_web_page_preview: true,
      });
      delivered = !!(res && res.ok);
    } else if (msg.photo || msg.document || msg.video || msg.animation || msg.voice || msg.audio) {
      const base = header.text;
      const full = msg.caption ? `${base}\n\n${msg.caption}` : base;
      const caption = full.length > 1024 ? full.slice(0, 1023) + '…' : full;
      const res = await tg(env, 'copyMessage', {
        chat_id: adminChat,
        from_chat_id: chatId,
        message_id: msg.message_id,
        caption,
      });
      delivered = !!(res && res.ok);
    }
  }

  if (!delivered) {
    // Admin vaqtincha mavjud bo‘lmasa, xabarni KV da saqlab qo‘yamiz (matn logga chiqarilmaydi).
    try {
      const rec = {
        type,
        tag: header.tag,
        user_id: from.id,
        username: from.username || '',
        name: [from.first_name, from.last_name].filter(Boolean).join(' '),
        chat_id: chatId,
        message_id: msg.message_id,
        text: msg.text || '',
        caption: msg.caption || '',
        has_photo: !!msg.photo,
        has_document: !!msg.document,
        created_at: new Date().toISOString(),
      };
      await env.CODES_KV.put(`feedback:${now()}:${from.id}`, JSON.stringify(rec), { expirationTtl: FB_FALLBACK_TTL_SEC });
    } catch { /* ignore */ }
    console.log('feedback delivery failed');
  }
  return delivered;
}

async function handleTelegramUpdate(env, update) {
  if (update.message) {
    const msg = update.message;
    const chatId = msg.chat && msg.chat.id;
    const from = msg.from;
    const text = (msg.text || '').trim();
    if (!chatId || !from || from.is_bot) return;
    if (text === '/start' || text.startsWith('/start ')) {
      await clearFeedbackState(env, chatId);
      await handleStart(env, chatId, from, text.slice(6).trim());
      return;
    }
    if (text === '/code' || text === '/mycode') {
      await clearFeedbackState(env, chatId);
      await handleCheckSub(env, chatId, from.id, null);
      return;
    }
    const pending = await env.CODES_KV.get(fbStateKey(chatId));
    if (pending === 'bug' || pending === 'idea') {
      if (text.startsWith('/')) {
        await clearFeedbackState(env, chatId);
        await tg(env, 'sendMessage', { chat_id: chatId, text: 'Xabar yuborilmadi. Menyu uchun /start buyrug‘ini yuboring.' });
        return;
      }
      const hasContent = !!text || !!(msg.photo || msg.document || msg.video || msg.animation || msg.voice || msg.audio || msg.sticker);
      if (!hasContent) {
        await tg(env, 'sendMessage', { chat_id: chatId, text: 'Iltimos, qisqa matn yozing yoki skrinshot yuboring.' });
        return;
      }
      if (msg.sticker || msg.animation) {
        await tg(env, 'sendMessage', { chat_id: chatId, text: 'Iltimos, matn yoki skrinshot (rasm/hujjat) yuboring.' });
        return;
      }
      await deliverFeedback(env, chatId, from, msg, pending);
      await clearFeedbackState(env, chatId);
      await tg(env, 'sendMessage', { chat_id: chatId, text: '✅ Rahmat, xabaringiz qabul qilindi!' });
      return;
    }
    await tg(env, 'sendMessage', { chat_id: chatId, text: 'Menyu uchun /start buyrug‘ini yuboring.' });
    return;
  }

  if (update.callback_query) {
    const cq = update.callback_query;
    const chatId = cq.message && cq.message.chat && cq.message.chat.id;
    if (cq.data === 'check_sub' && chatId && cq.from) {
      await clearFeedbackState(env, chatId);
      await handleCheckSub(env, chatId, cq.from.id, cq.id);
      return;
    }
    if ((cq.data === 'fb_bug' || cq.data === 'fb_idea') && chatId && cq.from) {
      await handleFeedbackChoice(env, chatId, cq.data === 'fb_bug' ? 'bug' : 'idea', cq.id);
      return;
    }
    if (cq.data === 'fb_cancel' && chatId && cq.from) {
      await clearFeedbackState(env, chatId);
      if (cq.id) await tg(env, 'answerCallbackQuery', { callback_query_id: cq.id, text: 'Bekor qilindi.' });
      await tg(env, 'sendMessage', { chat_id: chatId, text: 'Bekor qilindi. Yangi xabar uchun /start buyrug‘ini yuboring.' });
      return;
    }
    if (cq.id) await tg(env, 'answerCallbackQuery', { callback_query_id: cq.id, text: 'Noma’lum amal.' });
    return;
  }

  // chat_member: kanaldan chiqqan zahoti kodni bekor qilish
  const cm = update.chat_member || update.my_chat_member;
  if (cm && cm.new_chat_member && cm.new_chat_member.user && hasLeft(cm.new_chat_member.status)) {
    const userId = cm.new_chat_member.user.id;
    const existingCode = await env.CODES_KV.get(`user:${userId}`);
    if (existingCode) {
      const rec = await getCodeRecord(env, existingCode);
      if (rec && rec.status === 'active') await revokeCode(env, rec, 'left_channel');
    }
  }
}

async function checkCode(env, code) {
  if (!code) return { valid: false, reason: 'missing_code' };
  const raw = await getCodeRecord(env, code);
  if (!raw) return { valid: false, reason: 'not_found' };
  if (raw.status === 'revoked') return { valid: false, reason: 'revoked' };
  if (raw.status !== 'active') return { valid: false, reason: 'invalid' };
  if (!raw.expires_at_ms || raw.expires_at_ms <= now()) {
    await revokeCode(env, raw, 'expired');
    return { valid: false, reason: 'expired' };
  }

  // jonli obuna tekshiruvi
  const status = await getMemberStatus(env, Number(raw.telegram_user_id));
  if (hasLeft(status)) {
    await revokeCode(env, raw, 'left_channel');
    return { valid: false, reason: 'left_channel' };
  }
  if (!isMember(status)) {
    if (status === 'unknown') return { valid: false, reason: 'check_failed' };
    await revokeCode(env, raw, 'not_member');
    return { valid: false, reason: 'not_member' };
  }
  return { valid: true, rec: normalizeRecord(raw) };
}

async function handleVerifyCode(env, request) {
  const origin = request.headers.get('Origin') || '';
  if (origin && origin !== ALLOWED_ORIGIN) return bad('Forbidden origin', 403);
  let body;
  try { body = await request.json(); } catch { return bad('Invalid JSON', 400); }
  const code = String((body && body.code) || '').trim().toUpperCase();
  const check = await checkCode(env, code);
  if (!check.valid) return json({ valid: false, reason: check.reason });
  const q = quotaInfo(check.rec);
  return json({
    valid: true,
    expires_at: check.rec.expires_at,
    code: check.rec.code,
    unlimited: q.unlimited,
    limit: q.limit,
    used: q.used,
    remaining: q.remaining,
  });
}

// Faqat muvaffaqiyatli yakunlangan hujjatlar uchun chaqiriladi: count = ZIP ichidagi
// muvaffaqiyatli fayllar soni (bitta PDF = 1). Limit yetmasa hech narsa kamaymaydi.
async function handleConsumeDocuments(env, request) {
  const origin = request.headers.get('Origin') || '';
  if (origin && origin !== ALLOWED_ORIGIN) return bad('Forbidden origin', 403);
  let body;
  try { body = await request.json(); } catch { return bad('Invalid JSON', 400); }
  const code = String((body && body.code) || '').trim().toUpperCase();
  const count = Number(body && body.count);
  if (!Number.isInteger(count) || count < 1 || count > DOC_LIMIT) {
    return bad('Invalid count', 400);
  }

  const check = await checkCode(env, code);
  if (!check.valid) return json({ ok: false, valid: false, reason: check.reason });

  const plan = planConsume(check.rec, count);
  if (!plan.ok) {
    return json({
      ok: false,
      valid: true,
      reason: plan.reason,
      limit: plan.limit,
      used: plan.used,
      remaining: plan.remaining,
    });
  }
  // Eski kodning KV yozuvi o'zgarmaydi: faqat yangi kodlarda doc_used saqlanadi.
  if (!plan.unlimited) await putCodeRecord(env, plan.record);
  const out = {
    ok: true,
    valid: true,
    unlimited: plan.unlimited,
    limit: plan.limit,
    used: plan.used,
    remaining: plan.remaining,
  };
  if (!plan.unlimited) out.code = plan.record.code;
  return json(out);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';

    if (request.method === 'OPTIONS') {
      if (url.pathname === '/api/verify-code' || url.pathname === '/api/consume-documents') {
        if (origin && origin !== ALLOWED_ORIGIN) return new Response('Forbidden', { status: 403 });
        return new Response(null, { status: 204, headers: corsHeaders() });
      }
      return new Response(null, { status: 204 });
    }

    if (url.pathname === '/webhook' && request.method === 'POST') {
      if (env.WEBHOOK_SECRET) {
        if (request.headers.get('x-telegram-bot-api-secret-token') !== env.WEBHOOK_SECRET) {
          return new Response('Unauthorized', { status: 401 });
        }
      }
      let update;
      try { update = await request.json(); } catch { return new Response('bad json', { status: 400 }); }
      await handleTelegramUpdate(env, update);
      return new Response('ok');
    }

    if (url.pathname === '/api/verify-code' && request.method === 'POST') {
      return handleVerifyCode(env, request);
    }

    if (url.pathname === '/api/consume-documents' && request.method === 'POST') {
      return handleConsumeDocuments(env, request);
    }

    if (url.pathname === '/health') return json({ ok: true, ts: new Date().toISOString() });

    return new Response('Not found', { status: 404 });
  },
};

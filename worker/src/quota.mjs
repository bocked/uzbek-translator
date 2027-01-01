// PRO kvota qoidalari: yangi kodlar uchun 5 ta hujjat;
// deploy'dan oldingi (doc_limit yo'q) kodlar muddati tugaguncha limitisiz.
export const DOC_LIMIT = 5;

export function isUnlimited(rec) {
    return !Number.isInteger(rec && rec.doc_limit) || rec.doc_limit <= 0;
}

export function normalizeRecord(rec) {
    const out = { ...(rec || {}) };
    if (isUnlimited(out)) {
        out.doc_limit = null; // null = eski kod, hujjat limiti yo'q
        out.doc_used = 0;
    } else {
        out.doc_used = Number.isInteger(out.doc_used) && out.doc_used >= 0 ? out.doc_used : 0;
    }
    return out;
}

export function quotaInfo(rec) {
    const r = normalizeRecord(rec);
    const unlimited = r.doc_limit === null;
    return {
        limit: r.doc_limit,
        used: r.doc_used,
        remaining: unlimited ? null : Math.max(0, r.doc_limit - r.doc_used),
        unlimited: unlimited,
    };
}

export function successfulDocCount(items) {
    if (!Array.isArray(items)) return 0;
    let n = 0;
    for (const it of items) {
        if (it && (it.ok === true || it.success === true)) n++;
    }
    return n;
}

// Yangi kod: 5 ta limit; eski kod: o'zgarmaydi va KV ga yozilmaydi.
export function planConsume(rec, count) {
    const base = normalizeRecord(rec);
    const info = quotaInfo(base);
    if (!Number.isInteger(count) || count < 1) {
        return { ok: false, reason: 'invalid_count', ...info };
    }
    if (info.unlimited) {
        return { ok: true, unchanged: true, record: base, ...info };
    }
    if (info.remaining < count) {
        return { ok: false, reason: 'quota_exceeded', ...info };
    }
    const used = info.used + count;
    return {
        ok: true,
        record: { ...base, doc_limit: info.limit, doc_used: used },
        limit: info.limit,
        used,
        remaining: info.limit - used,
    };
}

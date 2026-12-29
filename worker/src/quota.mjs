// PRO kvota qoidalari: har bir kod bilan 5 ta hujjat.
// ZIP ichidagi har bir muvaffaqiyatli fayl = 1 hujjat; xato urinishlar sanalmaydi.
export const DOC_LIMIT = 5;

export function normalizeRecord(rec) {
  const out = { ...(rec || {}) };
  out.doc_limit = Number.isInteger(out.doc_limit) && out.doc_limit > 0 ? out.doc_limit : DOC_LIMIT;
  out.doc_used = Number.isInteger(out.doc_used) && out.doc_used >= 0 ? out.doc_used : 0;
  return out;
}

export function quotaInfo(rec) {
  const r = normalizeRecord(rec);
  return {
    limit: r.doc_limit,
    used: r.doc_used,
    remaining: Math.max(0, r.doc_limit - r.doc_used),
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

export function planConsume(rec, count) {
  const base = normalizeRecord(rec);
  const info = quotaInfo(base);
  if (!Number.isInteger(count) || count < 1) {
    return { ok: false, reason: 'invalid_count', ...info };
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

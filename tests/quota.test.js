'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root = path.resolve(__dirname, '..');
const quotaUrl = pathToFileURL(path.join(root, 'worker', 'src', 'quota.mjs')).href;
const workerUrl = pathToFileURL(path.join(root, 'worker', 'src', 'index.js')).href;

function fakeKV(initial) {
    const map = new Map(Object.entries(initial || {}));
    return {
        map: map,
        async get(key) { return map.has(key) ? map.get(key) : null; },
        async put(key, value) { map.set(key, value); },
        async delete(key) { map.delete(key); },
    };
}

function activeRecord(overrides) {
    const ts = Date.now();
    return Object.assign({
        code: 'YERK-AAAA-BBBB',
        telegram_user_id: '42',
        created_at: new Date(ts).toISOString(),
        created_at_ms: ts,
        expires_at: new Date(ts + 7 * 86400000).toISOString(),
        expires_at_ms: ts + 7 * 86400000,
        status: 'active',
        doc_limit: 5,
        doc_used: 0,
    }, overrides || {});
}

async function loadWorker() {
    const mod = await import(workerUrl);
    return mod.default;
}

function apiRequest(pathname, body, origin) {
    return new Request('https://edit-api.yerlikoglon.uz' + pathname, {
        method: 'POST',
        headers: {
            'Origin': origin === undefined ? 'https://yerlikoglon.uz' : origin,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(body || {}),
    });
}

test('quota.mjs: yangi kod limit 5, eski kod (doc_limit yo\'q) limitisiz', async function () {
    const Q = await import(quotaUrl);
    assert.equal(Q.DOC_LIMIT, 5);
    const rec = Q.normalizeRecord({ code: 'X', doc_limit: 5 });
    assert.equal(rec.doc_limit, 5);
    assert.equal(rec.doc_used, 0);
    assert.deepEqual(Q.quotaInfo({ doc_limit: 5 }), { limit: 5, used: 0, remaining: 5, unlimited: false });
    assert.deepEqual(Q.quotaInfo({ doc_limit: 5, doc_used: 7 }), { limit: 5, used: 7, remaining: 0, unlimited: false });
    assert.deepEqual(Q.quotaInfo({}), { limit: null, used: 0, remaining: null, unlimited: true });
    const legacy = Q.planConsume({}, 5);
    assert.equal(legacy.ok, true);
    assert.equal(legacy.unchanged, true);
    assert.equal(legacy.unlimited, true);
});

test('quota.mjs: ZIP ichida faqat muvaffaqiyatli fayllar sanaladi', async function () {
    const Q = await import(quotaUrl);
    assert.equal(Q.successfulDocCount([{ ok: true }, { ok: false }, { ok: true }, null, { success: true }]), 3);
    assert.equal(Q.successfulDocCount([]), 0);
    assert.equal(Q.successfulDocCount(null), 0);

    const zipEntries = [{ ok: true }, { ok: true }, { ok: false }, { ok: true }];
    const count = Q.successfulDocCount(zipEntries);
    assert.equal(count, 3);
    const first = Q.planConsume({ doc_limit: 5, doc_used: 0 }, count);
    assert.equal(first.ok, true);
    assert.equal(first.used, 3);
    assert.equal(first.remaining, 2);
    const second = Q.planConsume(first.record, 3);
    assert.equal(second.ok, false);
    assert.equal(second.reason, 'quota_exceeded');
    assert.equal(second.remaining, 2);
});

test('quota.mjs: noto\'g\'ri count va limit yetmasligi kvotani kamaytirmaydi', async function () {
    const Q = await import(quotaUrl);
    for (const bad of [0, -1, 1.5, '2', null, undefined, NaN]) {
        const res = Q.planConsume({ doc_limit: 5, doc_used: 0 }, bad);
        assert.equal(res.ok, false, String(bad));
        assert.equal(res.reason, 'invalid_count');
    }
    const need = Q.planConsume({ doc_limit: 5, doc_used: 4 }, 2);
    assert.equal(need.ok, false);
    assert.equal(need.reason, 'quota_exceeded');
    assert.equal(need.used, 4);
    assert.equal(need.remaining, 1);
});

test('Worker: verify-code kvotani qaytaradi, consume-documents uni kamaytiradi', async function () {
    const worker = await loadWorker();
    const rec = activeRecord();
    const kv = fakeKV({ 'code:YERK-AAAA-BBBB': JSON.stringify(rec) });
    const env = { CODES_KV: kv };

    const realFetch = globalThis.fetch;
    globalThis.fetch = async function (url) {
        if (String(url).includes('api.telegram.org')) {
            return new Response(JSON.stringify({ ok: true, result: { status: 'member' } }), {
                status: 200, headers: { 'content-type': 'application/json' },
            });
        }
        throw new Error('Kutilmagan tashqi so\'rov: ' + url);
    };
    try {
        let res = await worker.fetch(apiRequest('/api/verify-code', { code: rec.code }), env);
        let data = await res.json();
        assert.equal(res.status, 200);
        assert.equal(data.valid, true);
        assert.equal(data.limit, 5);
        assert.equal(data.used, 0);
        assert.equal(data.remaining, 5);

        res = await worker.fetch(apiRequest('/api/consume-documents', { code: rec.code, count: 1 }), env);
        data = await res.json();
        assert.equal(data.ok, true);
        assert.equal(data.used, 1);
        assert.equal(data.remaining, 4);
        assert.equal(JSON.parse(kv.map.get('code:' + rec.code)).doc_used, 1);

        // 3 hujjatli ZIP (2 tasi muvaffaqiyatli, 1 tasi xato) -> faqat 2 tasi kamayadi
        res = await worker.fetch(apiRequest('/api/consume-documents', { code: rec.code, count: 2 }), env);
        data = await res.json();
        assert.equal(data.ok, true);
        assert.equal(data.used, 3);
        assert.equal(data.remaining, 2);

        // Qolgan 2 tadan 3 tasi so'ralsa: rad etiladi va kvota o'zgarmaydi
        res = await worker.fetch(apiRequest('/api/consume-documents', { code: rec.code, count: 3 }), env);
        data = await res.json();
        assert.equal(data.ok, false);
        assert.equal(data.valid, true);
        assert.equal(data.reason, 'quota_exceeded');
        assert.equal(data.used, 3);
        assert.equal(data.remaining, 2);
        assert.equal(JSON.parse(kv.map.get('code:' + rec.code)).doc_used, 3);

        // Noto'g'ri count -> 400, kvota o'zgarmaydi
        res = await worker.fetch(apiRequest('/api/consume-documents', { code: rec.code, count: 0 }), env);
        assert.equal(res.status, 400);
        res = await worker.fetch(apiRequest('/api/consume-documents', { code: rec.code, count: 6 }), env);
        assert.equal(res.status, 400);
        assert.equal(JSON.parse(kv.map.get('code:' + rec.code)).doc_used, 3);

        // Qolgan 2 tasi ishlatiladi, keyin limit tugaydi
        res = await worker.fetch(apiRequest('/api/consume-documents', { code: rec.code, count: 2 }), env);
        data = await res.json();
        assert.equal(data.ok, true);
        assert.equal(data.used, 5);
        assert.equal(data.remaining, 0);

        res = await worker.fetch(apiRequest('/api/consume-documents', { code: rec.code, count: 1 }), env);
        data = await res.json();
        assert.equal(data.ok, false);
        assert.equal(data.reason, 'quota_exceeded');
        assert.equal(data.used, 5);
        assert.equal(JSON.parse(kv.map.get('code:' + rec.code)).doc_used, 5);
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('Worker bot: 5 ta hujjat limiti tugagan kod o\'rniga yangi kod beradi', async function () {
    const worker = await loadWorker();
    const exhausted = activeRecord({ code: 'YERK-OLD-CODE', doc_limit: 5, doc_used: 5 });
    const kv = fakeKV({
        'code:YERK-OLD-CODE': JSON.stringify(exhausted),
        'user:42': 'YERK-OLD-CODE',
    });
    const env = { CODES_KV: kv, BOT_TOKEN: 'test-token', CHANNEL_ID: '@test_channel' };
    const sent = [];
    const realFetch = globalThis.fetch;
    globalThis.fetch = async function (url, opts) {
        const s = String(url);
        if (s.includes('api.telegram.org') && s.includes('/getChatMember')) {
            return new Response(JSON.stringify({ ok: true, result: { status: 'member' } }), {
                status: 200, headers: { 'content-type': 'application/json' },
            });
        }
        if (s.includes('api.telegram.org') && s.includes('/sendMessage')) {
            sent.push(JSON.parse(opts.body));
            return new Response(JSON.stringify({ ok: true, result: {} }), {
                status: 200, headers: { 'content-type': 'application/json' },
            });
        }
        throw new Error('Kutilmagan tashqi so\'rov: ' + url);
    };
    try {
        const res = await worker.fetch(new Request('https://edit-api.yerlikoglon.uz/webhook', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                message: { chat: { id: 42 }, from: { id: 42, first_name: 'Test', is_bot: false }, text: '/code' },
            }),
        }), env);
        assert.equal(res.status, 200);

        const newCode = kv.map.get('user:42');
        assert.ok(newCode && newCode !== 'YERK-OLD-CODE', 'yangi kod berilishi kerak');
        const newRec = JSON.parse(kv.map.get('code:' + newCode));
        assert.equal(newRec.status, 'active');
        assert.equal(newRec.doc_limit, 5);
        assert.equal(newRec.doc_used, 0);
        assert.equal(JSON.parse(kv.map.get('code:YERK-OLD-CODE')).doc_used, 5);

        assert.equal(sent.length, 1);
        assert.match(sent[0].text, new RegExp(newCode));
        assert.match(sent[0].text, /Qolgan hujjat limiti: 5 \/ 5 ta/);
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('Worker: noto\'g\'ri kod, begona origin va obunadan chiqqan foydalanuvchi', async function () {
    const worker = await loadWorker();
    const rec = activeRecord();
    const kv = fakeKV({ 'code:YERK-AAAA-BBBB': JSON.stringify(rec) });
    const env = { CODES_KV: kv };
    let memberStatus = 'member';
    const realFetch = globalThis.fetch;
    globalThis.fetch = async function (url) {
        if (String(url).includes('api.telegram.org')) {
            return new Response(JSON.stringify({ ok: true, result: { status: memberStatus } }), {
                status: 200, headers: { 'content-type': 'application/json' },
            });
        }
        throw new Error('Kutilmagan tashqi so\'rov: ' + url);
    };
    try {
        let res = await worker.fetch(apiRequest('/api/consume-documents', { code: rec.code, count: 1 }, 'https://evil.example'), env);
        assert.equal(res.status, 403);

        res = await worker.fetch(apiRequest('/api/consume-documents', { code: 'YERK-NOPE-NOPE', count: 1 }), env);
        let data = await res.json();
        assert.equal(data.ok, false);
        assert.equal(data.reason, 'not_found');

        memberStatus = 'left';
        res = await worker.fetch(apiRequest('/api/consume-documents', { code: rec.code, count: 1 }), env);
        data = await res.json();
        assert.equal(data.ok, false);
        assert.equal(data.reason, 'left_channel');
        assert.equal(JSON.parse(kv.map.get('code:' + rec.code)).status, 'revoked');
        assert.equal(JSON.parse(kv.map.get('code:' + rec.code)).doc_used, 0);
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('Worker: eski kod (doc_limit yo\'q) muddati tugaguncha limitisiz, KV o\'zgarmaydi', async function () {
    const worker = await loadWorker();
    const old = activeRecord({
        code: 'YERK-LEG-ACY',
        doc_limit: undefined,
        doc_used: undefined,
    });
    delete old.doc_limit;
    delete old.doc_used;
    const before = JSON.stringify(old);
    const kv = fakeKV({ 'code:YERK-LEG-ACY': before });
    const env = { CODES_KV: kv };
    const realFetch = globalThis.fetch;
    globalThis.fetch = async function (url) {
        if (String(url).includes('api.telegram.org')) {
            return new Response(JSON.stringify({ ok: true, result: { status: 'member' } }), {
                status: 200, headers: { 'content-type': 'application/json' },
            });
        }
        throw new Error('Kutilmagan tashqi so\'rov: ' + url);
    };
    try {
        let res = await worker.fetch(apiRequest('/api/verify-code', { code: old.code }), env);
        let data = await res.json();
        assert.equal(data.valid, true);
        assert.equal(data.unlimited, true);
        assert.equal(data.limit, null);
        assert.equal(data.remaining, null);

        for (let i = 0; i < 10; i++) {
            res = await worker.fetch(apiRequest('/api/consume-documents', { code: old.code, count: 1 }), env);
            data = await res.json();
            assert.equal(data.ok, true);
            assert.equal(data.unlimited, true);
        }
        assert.equal(kv.map.get('code:' + old.code), before, 'eski KV yozuvi o\'zgarmasligi kerak');
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('Worker: muddati o\'tgan eski kod rad etiladi', async function () {
    const worker = await loadWorker();
    const old = activeRecord({ code: 'YERK-LEG-EXP', expires_at_ms: Date.now() - 1000 });
    delete old.doc_limit;
    delete old.doc_used;
    const kv = fakeKV({ 'code:YERK-LEG-EXP': JSON.stringify(old) });
    const env = { CODES_KV: kv };
    const realFetch = globalThis.fetch;
    globalThis.fetch = async function (url) {
        if (String(url).includes('api.telegram.org')) {
            return new Response(JSON.stringify({ ok: true, result: { status: 'member' } }), {
                status: 200, headers: { 'content-type': 'application/json' },
            });
        }
        throw new Error('Kutilmagan tashqi so\'rov: ' + url);
    };
    try {
        const res = await worker.fetch(apiRequest('/api/verify-code', { code: old.code }), env);
        const data = await res.json();
        assert.equal(data.valid, false);
        assert.equal(data.reason, 'expired');
        assert.equal(JSON.parse(kv.map.get('code:' + old.code)).status, 'revoked');
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('Worker bot: eski limitisiz kod saqlanadi, yangi kod yaratilmaydi', async function () {
    const worker = await loadWorker();
    const old = activeRecord({ code: 'YERK-LEG-BOT' });
    delete old.doc_limit;
    delete old.doc_used;
    const before = JSON.stringify(old);
    const kv = fakeKV({ 'code:YERK-LEG-BOT': before, 'user:42': 'YERK-LEG-BOT' });
    const env = { CODES_KV: kv, BOT_TOKEN: 'test-token', CHANNEL_ID: '@test_channel' };
    const sent = [];
    const realFetch = globalThis.fetch;
    globalThis.fetch = async function (url, opts) {
        const s = String(url);
        if (s.includes('api.telegram.org') && s.includes('/getChatMember')) {
            return new Response(JSON.stringify({ ok: true, result: { status: 'member' } }), {
                status: 200, headers: { 'content-type': 'application/json' },
            });
        }
        if (s.includes('api.telegram.org') && s.includes('/sendMessage')) {
            sent.push(JSON.parse(opts.body));
            return new Response(JSON.stringify({ ok: true, result: {} }), {
                status: 200, headers: { 'content-type': 'application/json' },
            });
        }
        throw new Error('Kutilmagan tashqi so\'rov: ' + url);
    };
    try {
        const res = await worker.fetch(new Request('https://edit-api.yerlikoglon.uz/webhook', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                message: { chat: { id: 42 }, from: { id: 42, first_name: 'Test', is_bot: false }, text: '/code' },
            }),
        }), env);
        assert.equal(res.status, 200);
        assert.equal(kv.map.get('user:42'), 'YERK-LEG-BOT');
        assert.equal(kv.map.get('code:YERK-LEG-BOT'), before);
        assert.equal(sent.length, 1);
        assert.match(sent[0].text, /YERK-LEG-BOT/);
        assert.doesNotMatch(sent[0].text, /Qolgan hujjat limiti/);
    } finally {
        globalThis.fetch = realFetch;
    }
});

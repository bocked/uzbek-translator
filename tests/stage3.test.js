'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(ROOT, name), 'utf8');

const CODES = ['uz', 'uz-yangi', 'uz-kirill', 'ru', 'en', 'qq', 'tr', 'kk', 'ky', 'tg', 'tk', 'zh', 'ja', 'ko'];
const LANDINGS = ['yangi-alifbo', 'kirill-lotin', 'docx-ogirish'];
const HREFLANGS = ['uz-latn', 'uz-cyrl', 'ru', 'en'];
const QQ_COLORS = ['#0099B5', '#E8B931', '#1EB53A', '#CE1126'];

/* --------------------------------------------------------------- i18n VM */

function loadI18n(opts) {
    opts = opts || {};
    const clock = { now: opts.now === undefined ? Date.UTC(2026, 11, 29, 12, 0, 0) : opts.now };
    function FakeDate() { return new Date(...arguments); }
    FakeDate.UTC = Date.UTC;
    FakeDate.parse = Date.parse;
    FakeDate.now = function () { return clock.now; };
    FakeDate.prototype = Date.prototype;

    const attrs = opts.attrs || {};
    const elements = opts.elements || [];
    const makeEl = (a) => ({
        _a: Object.assign({}, a),
        textContent: '',
        innerHTML: '',
        hidden: false,
        getAttribute(k) { return Object.prototype.hasOwnProperty.call(this._a, k) ? this._a[k] : null; },
        setAttribute(k, v) { this._a[k] = String(v); },
        removeAttribute(k) { delete this._a[k]; },
        querySelector() { return null; }
    });

    const documentElement = {
        lang: 'uz',
        getAttribute(k) { return attrs[k] || null; }
    };
    const document = {
        readyState: 'complete',
        documentElement,
        title: 'ORIGINAL TITLE',
        body: { getAttribute(k) { return attrs['body:' + k] || null; } },
        getElementById() { return null; },
        querySelectorAll(sel) {
            return elements.filter((el) => el._sel === sel);
        },
        addEventListener() {},
        dispatchEvent() {}
    };
    const store = {};
    const window = {
        localStorage: {
            getItem: (k) => Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null,
            setItem: (k, v) => { store[k] = String(v); }
        },
        location: { search: opts.search || '' }
    };
    const sandbox = {
        window,
        document,
        Date: FakeDate,
        URLSearchParams,
        CustomEvent: function (name, o) { this.type = name; this.detail = o && o.detail; }
    };
    sandbox.window.document = document;
    vm.runInNewContext(read('i18n.js'), sandbox, { filename: 'i18n.js' });
    return { I18N: sandbox.window.I18N, document, documentElement, elements, clock, store, FakeDate };
}

function rowsFromSource() {
    const src = read('i18n.js');
    const m = src.match(/var ROWS = (\{[\s\S]*?\n    \});/);
    assert.ok(m, 'ROWS topilmadi');
    return vm.runInNewContext('(' + m[1] + ')');
}

function placeholders(text) {
    return Array.from(String(text).matchAll(/\{(\w+)\}/g)).map((m) => m[1]).sort().join(',');
}

/* ------------------------------------------------------------- i18n test */

test('i18n: CODES tartibi va 14 tilli kalitlar', function () {
    const rows = rowsFromSource();
    const tmp = loadI18n();
    assert.deepEqual(Array.from(tmp.I18N.codes), CODES);
    const optional = /^lang\.note\.(uz|ru|en|qq|tr|kk|ky|tg|tk|zh|ja|ko)$/;
    for (const key of Object.keys(rows)) {
        const arr = rows[key];
        assert.equal(arr.length, 14, key + ' 14 ta satrdan iborat emas');
        if (optional.test(key)) continue;
        arr.forEach((value, i) => {
            assert.equal(typeof value, 'string', key + '[' + i + '] matn emas');
            assert.ok(value.trim().length > 0, key + '[' + i + '] bo\'sh');
        });
        const sets = new Set(arr.map(placeholders));
        assert.equal(sets.size, 1, key + ' placeholderlar to\'plami farq qiladi');
    }
    const newKeys = [
        'alpha.note', 'alpha.eski.prev', 'alphaOption.eski.prev', 'dir.eski.prev',
        'out.eski.prev', 'rules.h1.prev', 'mode.eski', 'mode.eski.prev', 'mode.kirillga', 'dx.bad'
    ];
    for (const key of newKeys) {
        assert.ok(rows[key], key + ' yo\'q');
        assert.equal(rows[key].length, 14, key);
        rows[key].forEach((v, i) => assert.ok(typeof v === 'string' && v.trim(), key + '[' + i + ']'));
    }
});

test('i18n: 2027-04-22 dan oldin "Amaldagi lotin" va keyin "Avvalgi lotin"', function () {
    const before = loadI18n({ now: Date.UTC(2027, 3, 21, 18, 59, 59) });
    const after = loadI18n({ now: Date.UTC(2027, 3, 21, 19, 0, 0) });

    assert.equal(before.I18N.isPreviousLatin(), false);
    assert.equal(before.I18N.isPreviousLatin(Date.UTC(2027, 3, 21, 18, 59, 59)), false);
    assert.equal(before.I18N.isPreviousLatin(Date.UTC(2027, 3, 21, 19, 0, 0)), true);

    assert.equal(before.I18N.t('dir.eski'), 'Amaldagi lotin');
    assert.equal(before.I18N.t('alpha.eski'), 'Amaldagi lotin alifbosi');
    assert.equal(before.I18N.t('alphaOption.eski'), 'Amaldagi lotin alifbosiga');
    assert.equal(before.I18N.t('out.eski'), 'amaldagi lotin');
    assert.equal(before.I18N.t('rules.h1'), 'Amaldagi yozuv');
    assert.equal(before.I18N.t('mode.eski'), 'Kirill → Amaldagi lotin');

    assert.equal(after.I18N.isPreviousLatin(), true);
    assert.equal(after.I18N.t('dir.eski'), 'Avvalgi lotin');
    assert.equal(after.I18N.t('alpha.eski'), 'Avvalgi lotin alifbosi');
    assert.equal(after.I18N.t('alphaOption.eski'), 'Avvalgi lotin alifbosiga');
    assert.equal(after.I18N.t('out.eski'), 'avvalgi lotin');
    assert.equal(after.I18N.t('rules.h1'), 'Avvalgi yozuv');
    assert.equal(after.I18N.t('mode.eski'), 'Kirill → Avvalgi lotin');

    assert.equal(before.I18N.t('dir.yangi'), after.I18N.t('dir.yangi'));
    assert.equal(before.I18N.t('dir.kirill'), after.I18N.t('dir.kirill'));
    assert.equal(before.I18N.t('mode.kirillga'), after.I18N.t('mode.kirillga'));
});

test('i18n: har bir tilda sana eslatmasi va "Avvalgi lotin" mavjud', function () {
    const rows = rowsFromSource();
    const after = loadI18n({ now: Date.UTC(2027, 4, 1, 0, 0, 0) });
    const before = loadI18n({ now: Date.UTC(2027, 3, 1, 0, 0, 0) });
    CODES.forEach(function (code, i) {
        after.I18N.set(code);
        assert.equal(after.I18N.current, code);
        assert.ok(after.I18N.t('alpha.note').includes('2027'), code + ' alpha.note');
        assert.equal(after.I18N.t('dir.eski'), rows['dir.eski.prev'][i], code + ' Avvalgi lotin');
        assert.notEqual(rows['dir.eski'][i], rows['dir.eski.prev'][i], code + ' ikki shakl bir xil');
        before.I18N.set(code);
        assert.equal(before.I18N.t('dir.eski'), rows['dir.eski'][i], code + ' Amaldagi lotin');
    });
});

test('i18n: landing sahifasida title va meta tavsif o\'zgarmaydi', function () {
    const i18nEl = { _sel: '[data-i18n]', _a: { 'data-i18n': 'dir.eski' }, textContent: '', getAttribute(k) { return this._a[k]; } };
    const metaEl = { _sel: '[data-i18n-content]', _a: { 'data-i18n-content': 'meta.desc' }, content: 'ORIGINAL', setAttribute(k, v) { this[k] = v; }, getAttribute(k) { return this._a[k]; } };
    const land = loadI18n({
        attrs: { 'body:data-page': 'landing', 'data-default-lang': null },
        elements: [i18nEl, metaEl]
    });
    assert.equal(land.document.title, 'ORIGINAL TITLE');
    assert.equal(metaEl.content, 'ORIGINAL');
    assert.equal(i18nEl.textContent, 'Amaldagi lotin');
    land.I18N.set('ru');
    assert.equal(land.document.title, 'ORIGINAL TITLE');
    assert.equal(metaEl.content, 'ORIGINAL');
    assert.equal(i18nEl.textContent, 'Действующая латиница');
});

test('i18n: ?lang= parametri va hreflang taxalluslari', function () {
    assert.equal(loadI18n({ search: '?lang=ru' }).I18N.current, 'ru');
    assert.equal(loadI18n({ search: '?lang=uz-cyrl' }).I18N.current, 'uz-kirill');
    assert.equal(loadI18n({ search: '?lang=uz-latn' }).I18N.current, 'uz');
    assert.equal(loadI18n({ search: '?lang=en' }).I18N.current, 'en');
    assert.equal(loadI18n({ search: '?lang=nope' }).I18N.current, 'uz');
});

/* ---------------------------------------------------------- landing test */

function stripVisible(html) {
    return html
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<!--[\s\S]*?-->/g, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&[a-z]+;/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function copyWords(html) {
    const m = html.match(/<section class="landing-copy">([\s\S]*?)<\/section>/);
    assert.ok(m, 'landing-copy topilmadi');
    const text = stripVisible(m[1]);
    return text ? text.split(' ').length : 0;
}

function jsonLd(html) {
    const m = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(m, 'FAQ JSON-LD topilmadi');
    return JSON.parse(m[1]);
}

function extractSymbol(html, id) {
    const re = new RegExp('<symbol id="' + id + '"[\\s\\S]*?<\\/symbol>');
    const m = html.match(re);
    assert.ok(m, id + ' symbol topilmadi');
    return m[0];
}

test('landinglar: SEO, H1/H2, 300+ so\'z, FAQ JSON-LD va hreflang', function () {
    for (const slug of LANDINGS) {
        const html = read(slug + '.html');
        const url = 'https://yerlikoglon.uz/' + slug;

        assert.ok(html.includes('<body data-page="landing">'), slug + ' data-page');
        assert.ok(html.includes('<link rel="canonical" href="' + url + '">'), slug + ' canonical');
        for (const lang of HREFLANGS) {
            assert.ok(new RegExp('<link rel="alternate" hreflang="' + lang + '" href="' + url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\\?lang=[a-z-]+)?">').test(html), slug + ' hreflang ' + lang);
        }
        assert.ok(html.includes('hreflang="x-default"'), slug + ' x-default');

        const h1 = (html.match(/<h1[\s>]/g) || []).length;
        const h2 = (html.match(/<h2[\s>]/g) || []).length;
        assert.equal(h1, 1, slug + ' H1 soni');
        assert.ok(h2 >= 2 && h2 <= 3, slug + ' H2 soni: ' + h2);

        const words = copyWords(html);
        assert.ok(words >= 300, slug + ' matn so\'zlari: ' + words);

        const ld = jsonLd(html);
        assert.equal(ld['@type'], 'FAQPage');
        assert.equal(ld.mainEntity.length, 3, slug + ' FAQ savollari');
        for (const item of ld.mainEntity) {
            assert.equal(item['@type'], 'Question');
            assert.ok(item.name && item.acceptedAnswer && item.acceptedAnswer['@type'] === 'Answer');
            assert.ok(item.acceptedAnswer.text);
        }
        assert.equal((html.match(/<details>/g) || []).length, 3, slug + ' ko\'rinadigan FAQ');
        assert.equal((html.match(/<summary>/g) || []).length, 3, slug + ' FAQ summary');

        assert.ok(html.includes('<meta property="og:title"'), slug + ' og:title');
        assert.ok(html.includes('<meta property="og:description"'), slug + ' og:description');
        assert.ok(html.includes('<meta property="og:url" content="' + url + '">'), slug + ' og:url');
        assert.ok(html.includes('<meta name="description" content="'), slug + ' description');
        assert.ok(html.includes('<title>') && html.includes('</title>'), slug + ' title');
        assert.ok(html.includes('<script src="alifbo-core.js"></script>'), slug + ' alifbo-core');
        assert.ok(html.includes('<script src="landing.js'), slug + ' landing.js');
        assert.ok(html.includes('<script src="i18n.js'), slug + ' i18n.js');
        const langButtons = (html.match(/data-lang="/g) || []).length;
        assert.equal(langButtons, 14, slug + ' til tugmalari');
        assert.equal((html.match(/<script src="https?:\/\//g) || []).length, 0, slug + ' tashqi skript');
        assert.equal((html.match(/<link[^>]+rel="stylesheet"[^>]+href="https?:\/\//g) || []).length, 0, slug + ' tashqi CSS');
    }
    assert.ok(read('docx-ogirish.html').includes('<script src="convert.js?v=3"></script>'));
    assert.ok(read('docx-ogirish.html').includes('<script src="zip-lite.js"></script>'));
    assert.ok(read('yangi-alifbo.html').includes('data-i18n="mode.lotin"'));
    assert.ok(read('kirill-lotin.html').includes('data-i18n="mode.eski"'));
});

test('landing sahifa ichidagi matnlar FAQ va havolalar bilan mos', function () {
    for (const slug of LANDINGS) {
        const html = read(slug + '.html');
        const ld = jsonLd(html);
        for (const item of ld.mainEntity) {
            assert.ok(html.includes('<summary>' + item.name + '</summary>'), slug + ' summary mos emas');
            assert.ok(html.includes('<p>' + item.acceptedAnswer.text + '</p>'), slug + ' javob mos emas');
        }
        assert.ok(html.includes('href="/"'), slug + ' asosiy havola');
        assert.ok(html.includes('href="/pdf"'), slug + ' pdf havola');
        for (const other of LANDINGS) {
            assert.ok(html.includes('href="/' + other + '"'), slug + ' -> ' + other + ' havola');
        }
    }
});

/* --------------------------------------------------------------- QQ flag */

test('Qaraqalpaq bayrog\'i ranglari va boshqa sahifalar', function () {
    const files = ['index.html', 'pdf.html'].concat(LANDINGS.map((s) => s + '.html'));
    for (const file of files) {
        const html = read(file);
        const sym = extractSymbol(html, 'flag-qq');
        for (const color of QQ_COLORS) {
            assert.ok(sym.toUpperCase().includes(color.toUpperCase()), file + ' QQ rangi yo\'q: ' + color);
        }
        assert.ok(!/#fcd116/i.test(sym), file + ' eski sariq rang qoldi');
        assert.equal((sym.match(/<path /g) || []).length, 5, file + ' 5 ta yulduz');
        assert.ok(sym.includes('<circle'), file + ' yarim oy');
        assert.ok(html.includes('<button type="button" data-lang="qq">'), file + ' menyuda QQ');
        assert.ok(html.includes('<use href="#flag-qq">'), file + ' menyuda QQ bayrog\'i');
        assert.ok(html.includes('id="langFlagUse"'), file + ' trigger bayrog\'i');
        assert.ok(html.includes('#0099b5') && html.includes('#1eb53a'), file + ' O\'zbekiston bayrog\'i saqlangan');
    }
});

/* -------------------------------------------------------- asosiy sahifa */

test('index.html: canonical, OG, H1/H2 izoh, FAQ va sana eslatmasi', function () {
    const html = read('index.html');
    assert.ok(html.includes('<link rel="canonical" href="https://yerlikoglon.uz/">'));
    assert.ok(html.includes('<meta property="og:title"'));
    assert.ok(html.includes('<meta property="og:description"'));
    assert.ok(html.includes('<meta property="og:url" content="https://yerlikoglon.uz/">'));
    assert.ok(html.includes('<meta name="description"'));
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
    assert.ok(html.includes('<h2 id="seoTitle">'));
    assert.ok(html.includes('<h2 id="faqTitle">'));
    assert.ok(html.includes('class="seo-block"'));
    assert.equal((html.match(/<details>/g) || []).length >= 3, true);
    const ld = jsonLd(html);
    assert.equal(ld['@type'], 'FAQPage');
    assert.equal(ld.mainEntity.length, 3);
    for (const slug of LANDINGS) {
        assert.ok(html.includes('href="/' + slug + '"'), 'index -> ' + slug);
    }
    assert.ok(html.includes('href="/pdf"'));
    assert.ok(html.includes('data-i18n="alpha.note"'));
    assert.ok(html.includes('data-i18n="dir.eski">Amaldagi lotin</option>'));
    assert.ok(html.includes('data-i18n="alphaOption.eski">Amaldagi lotin alifbosiga</button>'));
    assert.ok(html.includes('data-i18n="rules.h1">Amaldagi yozuv</th>'));
    assert.ok(!/>Eski lotin</.test(html), 'ko\'rinadigan "Eski lotin" qoldi');
    assert.ok(!html.includes('&lt;/summary'), 'summary entity xatosi');
});

test('pdf.html: canonical, OG va versiyalar', function () {
    const html = read('pdf.html');
    assert.ok(html.includes('<link rel="canonical" href="https://yerlikoglon.uz/pdf">'));
    assert.ok(html.includes('<meta property="og:title" content="PDF vositalari — hammasi brauzerda">'));
    assert.ok(html.includes('<meta property="og:description"'));
    assert.ok(html.includes('<meta property="og:url" content="https://yerlikoglon.uz/pdf">'));
    assert.ok(html.includes('i18n.js?v=17'));
    assert.ok(html.includes('site.css?v=10'));
    assert.ok(read('index.html').includes('i18n.js?v=17'));
    assert.ok(read('index.html').includes('site.css?v=10'));
});

test('custom dropdown, qoidalar sanasi va info-tooltip tugmalari', function () {
    const dd = read('dropdown.js');
    assert.ok(dd.includes('aria-expanded') && dd.includes('Escape') && dd.includes('ArrowUp'));
    assert.ok(dd.includes("setAttribute('role', 'listbox')") && dd.includes('i18n:change'));
    for (const f of ['index.html', 'pdf.html', 'yangi-alifbo.html', 'kirill-lotin.html', 'docx-ogirish.html']) {
        assert.ok(read(f).includes('<script src="dropdown.js?v=1"></script>'), f);
    }
    const index = read('index.html');
    assert.ok(!index.includes('data-insert='), 'letter tugmalari matnga belgi qo\'shmaydi');
    assert.ok(/id="view-qoida"[\s\S]{0,260}data-i18n="alpha\.note"/.test(index), 'qoidalar bo\'limida 2027 eslatmasi');
    assert.ok(read('app.js').includes('faqat info-tooltip'));
});

test('robots.txt va sitemap.xml yangi sahifalarni qamraydi', function () {
    const robots = read('robots.txt');
    for (const p of ['/', '/pdf', '/yangi-alifbo', '/kirill-lotin', '/docx-ogirish']) {
        assert.ok(robots.includes('Allow: ' + p), 'robots ' + p);
    }
    assert.ok(robots.includes('Sitemap: https://yerlikoglon.uz/sitemap.xml'));
    const map = read('sitemap.xml');
    for (const p of ['/', '/pdf', '/yangi-alifbo', '/kirill-lotin', '/docx-ogirish']) {
        assert.ok(map.includes('<loc>https://yerlikoglon.uz' + p + '</loc>'), 'sitemap ' + p);
    }
    assert.ok(!map.includes('/pdf.html'), 'sitemap eski /pdf.html');
});

/* -------------------------------------------- landing konvertor mantiqi */

test('landing rejimlari mavjud konvertor yadrosi bilan ishlaydi', function () {
    const C = require('../alifbo-core.js');
    assert.equal(C.convertTextSafe("O'zbekiston, shahar, choy, g'alaba", 'lotin', { keepLinks: true }), 'Özbekiston, şahar, çoy, ğalaba');
    assert.equal(C.convertTextSafe('Ўзбекистон, шаҳар, чой, ғалаба', 'kirill', { keepLinks: true }), 'Özbekiston, şahar, çoy, ğalaba');
    assert.equal(C.convertTextSafe('Ўзбекистон, шаҳар, чой, ғалаба', 'eski', { keepLinks: true }), 'Oʻzbekiston, shahar, choy, gʻalaba');
    assert.equal(C.convertTextSafe("O'zbekiston, shahar, choy, g'alaba", 'kirillga', { keepLinks: true }), 'Ўзбекистон, шаҳар, чой, ғалаба');
    assert.equal(C.convertTextSafe('Özbekiston, şahar, çoy, ğalaba', 'orqaga', { keepLinks: true }), 'Oʻzbekiston, shahar, choy, gʻalaba');
    const link = "O'zbekiston https://example.com/shahar";
    assert.ok(C.convertTextSafe(link, 'lotin', { keepLinks: true }).includes('https://example.com/shahar'));

    const Z = require('../zip-lite.js');
    globalThis.AlifboCore = C;
    globalThis.ZipLite = Z;
    const Convert = require('../convert.js');
    assert.equal(Convert.outputName('hisobot.docx', { to: 'yangi' }), 'hisobot_yangi.docx');
});

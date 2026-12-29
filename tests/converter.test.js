'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const C = require('../alifbo-core.js');
const Z = require('../zip-lite.js');
globalThis.AlifboCore = C;
globalThis.ZipLite = Z;
const Convert = require('../convert.js');

function plain(text, mode) {
    return C.convertPlain(text, mode);
}

async function makeZip(files) {
    const encoder = new TextEncoder();
    const entries = Object.keys(files).map(function (name) {
        return { name: name, _data: encoder.encode(files[name]), extAttr: 0 };
    });
    const bytes = await Z.zipWrite(entries);
    return Buffer.from(bytes);
}

async function readZip(buffer) {
    const ab = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
    const entries = await Z.unzip(ab);
    const out = {};
    for (const e of entries) out[e.name] = await Z.getText(e);
    return out;
}

function blobOf(buffer, type) {
    return new Blob([buffer], { type: type || '' });
}

/* ------------------------------------------------------------------ matn */

test('lotin -> yangi lotin asosiy qoidalar va apostrof variantlari', function () {
    for (const apostrophe of ["'", '\u2018', '\u2019', '\u02BB']) {
        assert.equal(plain('O' + apostrophe + 'zbekiston shahri', 'lotin'), 'Özbekiston şahri');
        assert.equal(plain('o' + apostrophe + "g'il", 'lotin'), 'öğil');
        assert.equal(plain('g' + apostrophe + 'alaba', 'lotin'), 'ğalaba');
    }
    assert.equal(plain("O'G'IL", 'lotin'), 'ÖĞIL');
    assert.equal(plain("O'g'il", 'lotin'), 'Öğil');
    assert.equal(plain('ng', 'lotin'), 'ng');
    assert.equal(plain('tong', 'lotin'), 'tong');
});

test('bosh harf va izchil bo\'lmagan tutuq belgisi', function () {
    assert.equal(plain('SH', 'lotin'), 'Ş');
    assert.equal(plain('Sh', 'lotin'), 'Ş');
    assert.equal(plain('sh', 'lotin'), 'ş');
    assert.equal(plain('CH', 'lotin'), 'Ç');
    assert.equal(plain('Ch', 'lotin'), 'Ç');
    assert.equal(plain('ch', 'lotin'), 'ç');
    for (const apostrophe of ["'", '\u2018', '\u2019', '\u02BB']) {
        assert.equal(plain('Is' + apostrophe + 'hoq', 'lotin'), 'Is' + apostrophe + 'hoq');
    }
    assert.equal(plain('ma\u02BClumot', 'kirillga'), 'маълумот');
    assert.equal(plain('ma\u02BClumot', 'lotin'), 'ma\u02BClumot');
    assert.equal(plain('маълумот', 'eski'), 'ma\u02BClumot');
});

test('yangi lotin -> eski lotin va kirill yo\'nalishlari', function () {
    assert.equal(plain('Özbekiston şahri', 'orqaga'), 'O\u02BBzbekiston shahri');
    assert.equal(plain('Ğalaba, çoy, öz', 'orqaga'), 'G\u02BBalaba, choy, o\u02BBz');
    assert.equal(plain('Ўзбекистон шаҳри', 'eski'), 'O\u02BBzbekiston shahri');
    assert.equal(plain('Ёзги', 'kirill'), 'Yozgi');
    assert.equal(plain('ёзги', 'kirill'), 'yozgi');
    assert.equal(plain('Юлдуз', 'kirill'), 'Yulduz');
    assert.equal(plain('Европа', 'kirill'), 'Yevropa');
    assert.equal(plain('Ғалаба', 'kirill'), 'Ğalaba');
    assert.equal(plain('Чой', 'kirill'), 'Çoy');
    assert.equal(plain('Шаҳар', 'kirill'), 'Şahar');
    assert.equal(plain('Ўзбекистон', 'kirill'), 'Özbekiston');
    assert.equal(plain('Қўрғон', 'kirill'), 'Qörğon');
    assert.equal(plain('Қўрғон', 'eski'), 'Qo\u02BBrg\u02BBon');
    assert.equal(plain("O'zbekiston shahri", 'kirillga'), 'Ўзбекистон шаҳри');
});

test('alifbo aniqlash', function () {
    assert.equal(C.detectAlphabet("O'zbekiston shahri").code, 'eski');
    assert.equal(C.detectAlphabet('Özbekiston şahri').code, 'yangi');
    assert.equal(C.detectAlphabet('Ўзбекистон шаҳри').code, 'kirill');
    assert.equal(C.detectAlphabet('12345').code, 'unknown');
});

/* --------------------------------------------------------- Smart Bypass */

test('Smart Bypass: URL, email, telefon va kod o\'zgarmaydi', function () {
    const cases = [
        ['https://example.com/shahar', 'url'],
        ['info@yerlikoglon.uz', 'email'],
        ['+998 90 123 45 67', 'phone'],
        ['<code>shahar</code>', 'code']
    ];
    for (const [input, type] of cases) {
        const res = C.convertTextWithMap(input, 'lotin', {});
        assert.equal(res.out, input);
        assert.equal(res.exceptions, 1);
        assert.equal(res.ranges[0].type, type);
    }
    assert.equal(C.convertTextSafe("O'zbekiston shahri", 'lotin', {}), 'Özbekiston şahri');
});

test('Smart Bypass: qo\'shimcha formatlar va istisnolar soni', function () {
    const text = 'Sayt: https://example.com/shahar, pochta info@yerlikoglon.uz, ' +
        'tel +998 90 123 45 67, kod <code>shahar</code>, matn shahar';
    const res = C.convertTextWithMap(text, 'lotin', { exceptions: ['shahar'] });
    assert.equal(res.out, 'Sayt: https://example.com/shahar, poçta info@yerlikoglon.uz, ' +
        'tel +998 90 123 45 67, kod <code>shahar</code>, matn shahar');
    assert.equal(res.exceptions, 5);

    const extras = [
        'www.example.com/shahar',
        '<code class="x">shahar</code>',
        '`shahar`',
        '<pre>shahar</pre>',
        '+998 (90) 123-45-67'
    ];
    for (const s of extras) {
        assert.equal(C.convertTextSafe(s, 'lotin', {}), s, s);
    }
    assert.equal(C.convertTextSafe('```\nshahar\nchoy\n```', 'lotin', {}), '```\nshahar\nchoy\n```');
    assert.equal(C.convertTextSafe('shahar va choy', 'lotin', { exceptions: 'shahar' }), 'shahar va çoy');
    assert.equal(C.convertTextSafe('shahar choy', 'lotin', { exceptions: 'shahar, choy' }), 'shahar choy');
    assert.equal(C.convertTextSafe('https://example.com/shahar', 'lotin', { keepLinks: false }), 'https://example.com/şahar');
    assert.equal(C.convertTextSafe('shahar', 'lotin', { keepLinks: false }), 'şahar');
});

/* ----------------------------------------------------------- DOCX / XLSX */

const W_NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ' +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';

function docxFiles() {
    return {
        '[Content_Types].xml': '<?xml version="1.0"?><Types/>',
        'word/document.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
            '<w:document ' + W_NS + '><w:body>' +
            '<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr>' +
            '<w:r><w:rPr><w:b/></w:rPr><w:t>S</w:t></w:r>' +
            '<w:r><w:rPr><w:i/></w:rPr><w:t>h</w:t></w:r>' +
            '<w:r><w:t xml:space="preserve">ahar </w:t></w:r>' +
            '<w:r><w:rPr><w:color w:val="FF0000"/></w:rPr><w:t>ch</w:t></w:r>' +
            '<w:r><w:t>oy</w:t></w:r>' +
            '<w:r><w:t xml:space="preserve"> O\'</w:t></w:r>' +
            '<w:r><w:t>zbekiston g\'</w:t></w:r>' +
            '<w:r><w:t>alaba</w:t></w:r></w:p>' +
            '<w:p><w:r><w:t>o</w:t></w:r><w:r><w:t>\'</w:t></w:r><w:r><w:t>z</w:t></w:r></w:p>' +
            '<w:p><w:hyperlink r:id="rId1"><w:r><w:t>shahar</w:t></w:r></w:hyperlink></w:p>' +
            '<w:tbl><w:tr><w:tc><w:p><w:r><w:t>C</w:t></w:r><w:r><w:t>h</w:t></w:r>' +
            '<w:r><w:t>oy</w:t></w:r></w:p></w:tc></w:tr></w:tbl>' +
            '</w:body></w:document>',
        'word/styles.xml': '<w:styles ' + W_NS + '><w:style w:type="paragraph" w:styleId="Heading1"/></w:styles>',
        'word/_rels/document.xml.rels': '<?xml version="1.0"?><Relationships/>',
        'word/header1.xml': '<w:hdr ' + W_NS + '><w:p><w:r><w:t>S</w:t></w:r><w:r><w:t>h</w:t></w:r>' +
            '<w:r><w:t>ahar sarlavha</w:t></w:r></w:p></w:hdr>',
        'word/footer1.xml': '<w:ftr ' + W_NS + '><w:p><w:r><w:t>choy</w:t></w:r></w:p></w:ftr>',
        'word/footnotes.xml': '<w:footnotes ' + W_NS + '><w:footnote w:id="1"><w:p><w:r><w:t>g\'alaba</w:t></w:r></w:p></w:footnote></w:footnotes>',
        'word/comments.xml': '<w:comments ' + W_NS + '><w:comment w:id="1"><w:p><w:r><w:t>O\'zbekiston</w:t></w:r></w:p></w:comment></w:comments>',
        'docProps/core.xml': '<?xml version="1.0"?><cp:coreProperties xmlns:cp="x"><dc:creator>User</dc:creator></cp:coreProperties>'
    };
}

test('DOCX: w:r chegarasida bo\'lingan juftliklar va formatlash saqlanadi', async function () {
    const files = docxFiles();
    const zipBuf = await makeZip(files);
    const res = await Convert.convertBlob(blobOf(zipBuf), { to: 'yangi' });

    assert.equal(res.kind, 'docx');
    assert.equal(res.from, 'eski');
    assert.equal(res.mode, 'lotin');
    assert.equal(res.changedParts, 5);

    const out = await readZip(Buffer.from(await res.blob.arrayBuffer()));
    const doc = out['word/document.xml'];

    assert.match(doc, /<w:r><w:rPr><w:b\/><\/w:rPr><w:t>Ş<\/w:t><\/w:r>/);
    assert.match(doc, /<w:r><w:rPr><w:i\/><\/w:rPr><w:t><\/w:t><\/w:r>/);
    assert.match(doc, /<w:t xml:space="preserve">ahar <\/w:t>/);
    assert.match(doc, /<w:rPr><w:color w:val="FF0000"\/><\/w:rPr><w:t>ç<\/w:t>/);
    assert.match(doc, /<w:t>oy<\/w:t><\/w:r>/);
    assert.match(doc, /<w:t xml:space="preserve"> Ö<\/w:t>/);
    assert.match(doc, /<w:t>zbekiston ğ<\/w:t>/);
    assert.match(doc, /<w:t>alaba<\/w:t>/);
    assert.match(doc, /<w:p><w:r><w:t>ö<\/w:t><\/w:r><w:r><w:t><\/w:t><\/w:r><w:r><w:t>z<\/w:t><\/w:r><\/w:p>/);
    assert.match(doc, /<w:hyperlink r:id="rId1"><w:r><w:t>şahar<\/w:t><\/w:r><\/w:hyperlink>/);
    assert.match(doc, /<w:tbl><w:tr><w:tc><w:p><w:r><w:t>Ç<\/w:t><\/w:r><w:r><w:t><\/w:t><\/w:r><w:r><w:t>oy<\/w:t><\/w:r><\/w:p><\/w:tc><\/w:tr><\/w:tbl>/);
    assert.match(doc, /<w:pPr><w:pStyle w:val="Heading1"\/><\/w:pPr>/);

    assert.match(out['word/header1.xml'], /<w:t>Ş<\/w:t><\/w:r><w:r><w:t><\/w:t><\/w:r><w:r><w:t>ahar sarlavha<\/w:t>/);
    assert.match(out['word/footer1.xml'], /<w:t>çoy<\/w:t>/);
    assert.match(out['word/footnotes.xml'], /<w:t>ğalaba<\/w:t>/);
    assert.match(out['word/comments.xml'], /<w:t>Özbekiston<\/w:t>/);

    for (const name of ['word/styles.xml', 'word/_rels/document.xml.rels', '[Content_Types].xml', 'docProps/core.xml']) {
        assert.equal(out[name], files[name], name + ' o\'zgarmasligi kerak');
    }
});

test('DOCX: lotin -> kirill bo\'lingan juftliklar (Sh, Ch, o\', g\')', async function () {
    const xml = '<w:document ' + W_NS + '><w:body>' +
        '<w:p><w:r><w:rPr><w:b/></w:rPr><w:t>S</w:t></w:r><w:r><w:t>h</w:t></w:r><w:r><w:t>ahar</w:t></w:r></w:p>' +
        '<w:p><w:r><w:t>C</w:t></w:r><w:r><w:t>h</w:t></w:r><w:r><w:t>oy</w:t></w:r></w:p>' +
        '<w:p><w:r><w:t>O</w:t></w:r><w:r><w:t>\'</w:t></w:r><w:r><w:t>zbek</w:t></w:r></w:p>' +
        '<w:p><w:r><w:t>G</w:t></w:r><w:r><w:t>\'</w:t></w:r><w:r><w:t>alaba</w:t></w:r></w:p>' +
        '</w:body></w:document>';
    const out = C.convertDocxXml(xml, function (s) { return C.convertWithMap(s, 'kirillga'); });
    assert.match(out, /<w:rPr><w:b\/><\/w:rPr><w:t>Ш<\/w:t><\/w:r><w:r><w:t><\/w:t><\/w:r><w:r><w:t>аҳар<\/w:t>/);
    assert.match(out, /<w:t>Ч<\/w:t><\/w:r><w:r><w:t><\/w:t><\/w:r><w:r><w:t>ой<\/w:t>/);
    assert.match(out, /<w:t>Ў<\/w:t><\/w:r><w:r><w:t><\/w:t><\/w:r><w:r><w:t>збек<\/w:t>/);
    assert.match(out, /<w:t>Ғ<\/w:t><\/w:r><w:r><w:t><\/w:t><\/w:r><w:r><w:t>алаба<\/w:t>/);
});

test('DOCX: kirill -> yangi lotin bo\'lingan juftliklar', async function () {
    const files = {
        'word/document.xml': '<w:document ' + W_NS + '><w:body>' +
            '<w:p><w:r><w:t>Ш</w:t></w:r><w:r><w:t>аҳар</w:t></w:r></w:p>' +
            '<w:p><w:r><w:t>Ч</w:t></w:r><w:r><w:t>ой</w:t></w:r></w:p>' +
            '<w:p><w:r><w:t>ў</w:t></w:r><w:r><w:t>з</w:t></w:r></w:p>' +
            '<w:p><w:r><w:t>ғ</w:t></w:r><w:r><w:t>alaba</w:t></w:r></w:p>' +
            '</w:body></w:document>'
    };
    const res = await Convert.convertBlob(blobOf(await makeZip(files)), { to: 'yangi' });
    assert.equal(res.from, 'kirill');
    assert.equal(res.mode, 'kirill');
    const out = await readZip(Buffer.from(await res.blob.arrayBuffer()));
    assert.match(out['word/document.xml'], /<w:t>Ş<\/w:t><\/w:r><w:r><w:t>ahar<\/w:t>/);
    assert.match(out['word/document.xml'], /<w:t>Ç<\/w:t><\/w:r><w:r><w:t>oy<\/w:t>/);
    assert.match(out['word/document.xml'], /<w:t>ö<\/w:t><\/w:r><w:r><w:t>z<\/w:t>/);
    assert.match(out['word/document.xml'], /<w:t>ğ<\/w:t><\/w:r><w:r><w:t>alaba<\/w:t>/);
});

function xlsxFiles() {
    return {
        '[Content_Types].xml': '<?xml version="1.0"?><Types/>',
        'xl/workbook.xml': '<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
            'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
            '<sheet name="shahar" sheetId="1" r:id="rId1"/><sheet name="choy" sheetId="2" r:id="rId2"/></sheets></workbook>',
        'xl/_rels/workbook.xml.rels': '<?xml version="1.0"?><Relationships/>',
        'xl/styles.xml': '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
            '<fonts count="1"><font><b/><sz val="11"/></font></fonts></styleSheet>',
        'xl/sharedStrings.xml': '<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="3" uniqueCount="3">' +
            '<si><t>O\'zbekiston shahri</t></si>' +
            '<si><r><rPr><b/></rPr><t>ch</t></r><r><t>oy</t></r></si>' +
            '<si><t xml:space="preserve">https://example.com/shahar </t></si>' +
            '</sst>',
        'xl/worksheets/sheet1.xml': '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' +
            '<row r="1"><c r="A1" t="s"><v>0</v></c>' +
            '<c r="B1"><f>SUM(A1:A2)+LEN(\'shahar\'!A1)</f><v>42</v></c>' +
            '<c r="C1" t="inlineStr"><is><t>shahar choy</t></is></c></row>' +
            '<row r="2"><c r="A2" t="s"><v>1</v></c>' +
            '<c r="D2" t="str"><f>CONCAT("shahar","choy")</f><v>shaharchoy</v></c></row>' +
            '</sheetData></worksheet>',
        'xl/worksheets/sheet2.xml': '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' +
            '<row r="1"><c r="A1"><f>shahar!A1+\'choy\'!B1</f><v>7</v></c></row>' +
            '</sheetData></worksheet>'
    };
}

test('XLSX: formulalar, varaq nomlari, havolalar va stillar saqlanadi', async function () {
    const files = xlsxFiles();
    const res = await Convert.convertBlob(blobOf(await makeZip(files)), { to: 'yangi' });

    assert.equal(res.kind, 'xlsx');
    assert.equal(res.from, 'eski');
    assert.equal(res.mode, 'lotin');
    assert.equal(res.changedParts, 2);
    assert.equal(res.exceptions, 1);

    const out = await readZip(Buffer.from(await res.blob.arrayBuffer()));
    const sst = out['xl/sharedStrings.xml'];
    const sheet1 = out['xl/worksheets/sheet1.xml'];

    assert.match(sst, /<si><t>Özbekiston şahri<\/t><\/si>/);
    assert.match(sst, /<si><r><rPr><b\/><\/rPr><t>ç<\/t><\/r><r><t>oy<\/t><\/r><\/si>/);
    assert.match(sst, /<si><t xml:space="preserve">https:\/\/example\.com\/shahar <\/t><\/si>/);
    assert.match(sheet1, /<c r="A1" t="s"><v>0<\/v><\/c>/);
    assert.match(sheet1, /<c r="B1"><f>SUM\(A1:A2\)\+LEN\('shahar'!A1\)<\/f><v>42<\/v><\/c>/);
    assert.match(sheet1, /<c r="C1" t="inlineStr"><is><t>şahar çoy<\/t><\/is><\/c>/);
    assert.match(sheet1, /<c r="D2" t="str"><f>CONCAT\("shahar","choy"\)<\/f><v>shaharchoy<\/v><\/c>/);

    for (const name of ['xl/workbook.xml', 'xl/_rels/workbook.xml.rels', 'xl/styles.xml',
        'xl/worksheets/sheet2.xml', '[Content_Types].xml']) {
        assert.equal(out[name], files[name], name + ' o\'zgarmasligi kerak');
    }
});

test('DOCX/XLSX: bo\'sh, buzilgan va begona fayllar aniq xato beradi', async function () {
    await assert.rejects(function () { return Convert.convertBlob(blobOf(Buffer.alloc(0)), { to: 'yangi' }); },
        /Faylni ochib bo\u02BClmadi/);
    await assert.rejects(function () {
        return Convert.convertBlob(blobOf(Buffer.from('not a zip at all')), { to: 'yangi' });
    }, /Faylni ochib bo\u02BClmadi/);

    const zipOnly = await makeZip({ 'hello.txt': 'shahar' });
    await assert.rejects(function () { return Convert.convertBlob(blobOf(zipOnly), { to: 'yangi' }); },
        /\.docx yoki \.xlsx emas/);
});

test('20 MB limiti: katta fayl TOO_BIG bilan rad etiladi', async function () {
    assert.equal(Convert.MAX_FILE_BYTES, 20 * 1024 * 1024);
    const big = new Blob([new Uint8Array(Convert.MAX_FILE_BYTES + 1)]);
    await assert.rejects(function () { return Convert.convertBlob(big, { to: 'yangi' }); },
        function (err) { return err && err.code === 'TOO_BIG'; });
});

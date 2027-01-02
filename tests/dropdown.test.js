'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(ROOT, name), 'utf8');

test('dropdown: app.js tashqi bosishda dd-field ni yopib yubormaydi', function () {
    const app = read('app.js');
    assert.match(app, /e\.target\.closest\('\.dd-field'\)/, 'dd-field tekshiruvi kerak');
    assert.match(app, /closeAllMenus\(\{ keepDd: true \}\)/, 'dd-field bosilganda yo\'nalish menyusi yopilmasligi kerak');
});

test('dropdown: closeAllMenus yo\'nalish menyusini app.js siklida yopmaydi', function () {
    const app = read('app.js');
    assert.match(app, /function closeAllMenus\(opts\)/);
    assert.match(app, /Dropdown\.closeAll/, 'Dropdown.closeAll chaqirilmadi');
    assert.match(
        app,
        /querySelectorAll\('\.dl-menu:not\(\.dd-menu\)'\)/,
        'dd-menu dl-menu siklidan chiqarilishi kerak'
    );
});

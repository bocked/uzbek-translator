'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const Z = require('../zip-lite.js');

function createWorker() {
    let resolvePosted = null;
    const sandbox = {
        Blob: Blob,
        Response: Response,
        TextEncoder: TextEncoder,
        TextDecoder: TextDecoder,
        CompressionStream: CompressionStream,
        DecompressionStream: DecompressionStream,
        Uint8Array: Uint8Array,
        ArrayBuffer: ArrayBuffer,
        DataView: DataView,
        Promise: Promise,
        setTimeout: setTimeout,
        clearTimeout: clearTimeout,
        console: console,
        self: {
            postMessage: function (msg) {
                if (resolvePosted) {
                    const done = resolvePosted;
                    resolvePosted = null;
                    done(msg);
                }
            }
        }
    };
    sandbox.globalThis = sandbox;
    vm.createContext(sandbox);
    sandbox.importScripts = function () {
        for (const name of arguments) {
            vm.runInContext(fs.readFileSync(path.join(root, name), 'utf8'), sandbox, { filename: name });
        }
    };
    vm.runInContext(fs.readFileSync(path.join(root, 'convert-worker.js'), 'utf8'), sandbox, { filename: 'convert-worker.js' });

    return {
        send: function (job) {
            return new Promise(function (resolve) {
                resolvePosted = resolve;
                sandbox.self.onmessage({ data: job });
            });
        }
    };
}

function toArrayBuffer(buf) {
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}

test('convert-worker: DOCX ni alohida oqimda o\'giradi va istisnolarni qaytaradi', { timeout: 10000 }, async function () {
    const encoder = new TextEncoder();
    const entries = [{
        name: 'word/document.xml',
        _data: encoder.encode('<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
            '<w:p><w:r><w:t>S</w:t></w:r><w:r><w:t>h</w:t></w:r>' +
            '<w:r><w:t xml:space="preserve">ahar https://example.com/shahar</w:t></w:r></w:p>' +
            '</w:body></w:document>'),
        extAttr: 0
    }];
    const zipBuf = Buffer.from(await Z.zipWrite(entries));
    const worker = createWorker();
    const msg = await worker.send({
        id: 1,
        buffer: toArrayBuffer(zipBuf),
        mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        to: 'yangi',
        keepLinks: true,
        exceptions: []
    });

    assert.equal(msg.id, 1);
    assert.equal(msg.ok, true, msg.error && msg.error.message);
    assert.equal(msg.result.kind, 'docx');
    assert.equal(msg.result.from, 'eski');
    assert.equal(msg.result.to, 'yangi');
    assert.equal(msg.result.exceptions, 1);

    const outEntries = await Z.unzip(msg.buffer);
    const xml = await Z.getText(outEntries[0]);
    assert.match(xml, /<w:t>Ş<\/w:t><\/w:r><w:r><w:t><\/w:t><\/w:r><w:r><w:t xml:space="preserve">ahar https:\/\/example\.com\/shahar<\/w:t>/);
});

test('convert-worker: xatoni qaytaradi va keyingi vazifalar davom etadi', { timeout: 10000 }, async function () {
    const worker = createWorker();
    const bad = await worker.send({
        id: 2,
        buffer: new TextEncoder().encode('buzilgan').buffer,
        mime: '',
        to: 'yangi'
    });
    assert.equal(bad.id, 2);
    assert.equal(bad.ok, false);
    assert.match(bad.error.message, /Faylni ochib bo\u02BClmadi/);

    const big = await worker.send({
        id: 3,
        buffer: new ArrayBuffer(20 * 1024 * 1024 + 1),
        mime: '',
        to: 'yangi'
    });
    assert.equal(big.id, 3);
    assert.equal(big.ok, false);
    assert.equal(big.error.code, 'TOO_BIG');
});

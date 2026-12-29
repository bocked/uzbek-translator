/* ============================================================================
   convert-worker.js — .docx / .xlsx konvertatsiyasini alohida oqimda bajaradi
   ----------------------------------------------------------------------------
   Brauzer asosiy oqimini qotib qolishdan himoya qiladi. Yuklash tartibi:
   alifbo-core.js -> zip-lite.js -> convert.js. Xatolik bo'lsa app.js asosiy
   oqimdagi zaxira konvertorga qaytadi.
   ========================================================================== */
'use strict';

importScripts('alifbo-core.js', 'zip-lite.js', 'convert.js');

var queue = Promise.resolve();

async function handle(job) {
    var id = job && job.id;
    try {
        var blob = new Blob([job.buffer], { type: job.mime || '' });
        var res = await Convert.convertBlob(blob, {
            to: job.to,
            from: job.from,
            keepLinks: job.keepLinks,
            exceptions: job.exceptions || []
        });
        var buf = await res.blob.arrayBuffer();
        self.postMessage({
            id: id,
            ok: true,
            buffer: buf,
            result: {
                kind: res.kind,
                from: res.from,
                to: res.to,
                mode: res.mode,
                detected: res.detected,
                changedParts: res.changedParts,
                exceptions: res.exceptions,
                textChars: res.textChars,
                textWords: res.textWords
            }
        }, [buf]);
    } catch (err) {
        self.postMessage({
            id: id,
            ok: false,
            error: {
                message: err && err.message ? err.message : String(err),
                code: err && err.code ? err.code : ''
            }
        });
    }
}

self.onmessage = function (e) {
    var job = e.data || {};
    queue = queue.then(function () { return handle(job); });
};

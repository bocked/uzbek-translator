/* ============================================================================
   pdf-tools.js — PDF vositalari (100% client-side)
   Kutubxonalar: pdf-lib@1.17.1, pdfjs-dist@3.11.174, jszip@3.10.1, docx@8.5.0
   Fayllar hech qayerga yuborilmaydi: barcha ish brauzer xotirasida bajariladi.
   ========================================================================== */
(function () {
    'use strict';

    var $ = function (id) { return document.getElementById(id); };
    function t(k, vars) { return window.I18N ? window.I18N.t(k, vars) : k; }
    function storeGet(key, fallback) {
        try {
            var raw = localStorage.getItem(key);
            return raw === null ? fallback : JSON.parse(raw);
        } catch (e) { return fallback; }
    }
    function storeSet(key, val) {
        try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* private */ }
    }

    var MOON = '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z"/></svg>';
    var SUN = '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
    var CARET = '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
    var UPLOAD = '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4"/><path d="m7 9 5-5 5 5"/><path d="M4 16v2.5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V16"/></svg>';
    var TRASH = '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7"/><path d="m6 7 1 12.4A1.5 1.5 0 0 0 8.5 21h7a1.5 1.5 0 0 0 1.5-1.6L18 7"/></svg>';
    var DRAG = '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/></svg>';
    var ARROW = '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';

    var TOOLS = [
        { id: 'merge',    title: 'tool.merge',    desc: 'tool.merge.desc',    i: '<path d="M8 3h6l4 4v6"/><path d="M14 3v4h4"/><path d="M7 21H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h2"/><path d="M17 13h2a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-2"/><path d="M12 12v9"/><path d="m8.5 17.5 3.5 3.5 3.5-3.5"/>' },
        { id: 'split',    title: 'tool.split',    desc: 'tool.split.desc',    i: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"/><path d="M14 3v5h5"/><path d="M12 13v8"/><path d="M8 13h8"/>' },
        { id: 'compress', title: 'tool.compress', desc: 'tool.compress.desc', i: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"/><path d="M14 3v5h5"/><path d="M9 14h6"/><path d="m9 18 3-3 3 3"/>' },
        { id: 'pdf2img',  title: 'tool.pdf2img',  desc: 'tool.pdf2img.desc',  i: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 16-5-5L5 20"/>' },
        { id: 'img2pdf',  title: 'tool.img2pdf',  desc: 'tool.img2pdf.desc',  i: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 16-5-5L5 20"/><path d="M12 8v3"/><path d="m10.5 9.5 1.5-1.5 1.5 1.5"/>' },
        { id: 'rotate',   title: 'tool.rotate',   desc: 'tool.rotate.desc',   i: '<path d="M20 11a8 8 0 1 0-2.3 6.2"/><path d="M20 4v7h-7"/>' },
        { id: 'edit',     title: 'tool.edit',     desc: 'tool.edit.desc',     i: '<path d="M4 20l4.4-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20Z"/><path d="m13.6 6.4 4 4"/>' },
        { id: 'number',   title: 'tool.number',   desc: 'tool.number.desc',   i: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8"/><path d="M8 11h4"/><path d="M8 17h2"/><path d="M14 15h2v4"/>' },
        { id: 'docx',     title: 'tool.docx',     desc: 'tool.docx.desc',     i: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"/><path d="M14 3v5h5"/><path d="M8.5 13h7M8.5 16.5h5"/>' }
    ];

    var state = {
        tool: null,
        runTool: null,
        theme: storeGet('yerlikoglon:theme:v1', 'light') === 'dark' ? 'dark' : 'light',
        busy: false,
        result: null
    };
    var toastTimer = null;
    var DOCX_URL = 'https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js';

    /* ------------------------------------------------------------- umumiy */
    function toast(msg, bad) {
        var el = $('toast');
        el.textContent = msg;
        el.style.background = bad ? 'var(--danger)' : '';
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { el.classList.remove('show'); }, 3200);
    }
    function humanSize(n) {
        if (n < 1024) return n + ' B';
        if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
        return (n / 1048576).toFixed(2) + ' MB';
    }
    function download(blob, name) {
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
    }
    function el(tag, cls, html) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (html !== undefined) e.innerHTML = html;
        return e;
    }
    function btn(label, cls, attrs) {
        var b = el('button', 'btn ' + (cls || ''));
        b.type = 'button';
        b.innerHTML = label;
        Object.keys(attrs || {}).forEach(function (k) { b.setAttribute(k, attrs[k]); });
        return b;
    }
    function warn(text) {
        return el('div', 'warn',
            '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v5"/><path d="M12 16.5h.01"/></svg><span></span>');
    }
    function errText(e) {
        if (typeof e === 'string') return e;
        var name = e && e.name || '';
        var msg = e && e.message || '';
        if (name === 'PasswordException' || /password/i.test(msg)) return t('pdf.err.password');
        if (/empty|invalid pdf|missing pdf|unexpected|corrupt/i.test(msg)) return t('pdf.err.empty');
        return msg || t('pdf.err.empty');
    }
    function guardLibs() {
        if (!window.PDFLib || !window.pdfjsLib || !window.JSZip) {
            throw new Error(t('pdf.err.lib'));
        }
        if (window.pdfjsLib.GlobalWorkerOptions) {
            window.pdfjsLib.GlobalWorkerOptions.workerSrc =
                'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
        }
    }
    function checkFile(file, exts) {
        if (!file || !file.size) throw new Error(t('pdf.err.empty'));
        var name = (file.name || '').toLowerCase();
        var ok = exts.some(function (x) { return name.endsWith(x); });
        if (!ok) throw new Error(t('pdf.err.ext', { ext: exts.join(', ') }));
        return file;
    }
    async function loadPdf(file) {
        checkFile(file, ['.pdf']);
        var data = new Uint8Array(await file.arrayBuffer());
        try {
            return await window.pdfjsLib.getDocument({ data: data }).promise;
        } catch (e) {
            if (e && (e.name === 'PasswordException' || /password/i.test(e.message || ''))) {
                throw new Error(t('pdf.err.password'));
            }
            throw new Error(t('pdf.err.empty'));
        }
    }
    function pdfBytes(file) { return file.arrayBuffer(); }
    function renderPage(doc, pageNo, scale, rotation) {
        return doc.getPage(pageNo).then(function (page) {
            var vp = page.getViewport({ scale: scale, rotation: rotation === undefined ? page.rotate : rotation });
            var c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(vp.width));
            c.height = Math.max(1, Math.round(vp.height));
            var ctx = c.getContext('2d', { alpha: false });
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, c.width, c.height);
            return page.render({ canvasContext: ctx, viewport: vp, enableWebGL: false }).promise.then(function () {
                return { canvas: c, viewport: vp, page: page };
            });
        });
    }
    function canvasBlob(canvas, mime, quality) {
        return new Promise(function (res, rej) {
            canvas.toBlob(function (b) { b ? res(b) : rej(new Error(t('pdf.err.empty'))); }, mime, quality);
        });
    }
    function parseRange(str, max) {
        var set = {};
        var parts = String(str || '').split(/[,\s;]+/);
        for (var i = 0; i < parts.length; i++) {
            var p = parts[i].trim();
            if (!p) continue;
            var m = /^(\d+)\s*-\s*(\d*)$/.exec(p);
            if (m) {
                var a = parseInt(m[1], 10), b = m[2] ? parseInt(m[2], 10) : max;
                if (a < 1 || b > max || a > b) return null;
                for (var k = a; k <= b; k++) set[k] = true;
            } else if (/^\d+$/.test(p)) {
                var n = parseInt(p, 10);
                if (n < 1 || n > max) return null;
                set[n] = true;
            } else return null;
        }
        return Object.keys(set).map(Number).sort(function (x, y) { return x - y; });
    }
    async function run(fn) {
        if (state.busy) return;
        state.busy = true;
        state.runTool = state.tool;
        try { await fn(); }
        catch (e) { toast(errText(e), true); }
        finally {
            var finishedTool = state.runTool;
            state.busy = false;
            if (state.tool === finishedTool) {
                hideProgress();
                setButtons(false);
            }
            state.runTool = null;
        }
    }
    function setButtons(on) {
        Array.prototype.forEach.call(document.querySelectorAll('#workBody .btn'), function (b) {
            if (b.hasAttribute('data-run')) b.disabled = on;
        });
        var back = $('backBtn');
        if (back) back.disabled = on;
    }
    function showProgress(done, total) {
        var box = $('progressBox');
        if (!box) return;
        box.hidden = false;
        var pct = total ? Math.round(done / total * 100) : 0;
        $('progressFill').style.width = pct + '%';
        $('progressText').textContent = t('pdf.progress', { done: done, total: total });
        $('progressPct').textContent = pct + '%';
    }
    function hideProgress() {
        var box = $('progressBox');
        if (box) box.hidden = true;
    }
    function addCommonTail(body) {
        var pb = el('div', 'progress-box');
        pb.id = 'progressBox';
        pb.hidden = true;
        pb.innerHTML = '<div class="progress-line"><span id="progressText"></span><span id="progressPct"></span></div>' +
            '<div class="progress-track"><div class="progress-fill" id="progressFill"></div></div>';
        body.appendChild(pb);
        var rb = el('div', 'result-bar');
        rb.id = 'resultBar';
        rb.hidden = true;
        body.appendChild(rb);
    }
    function showResult(blob, name, note) {
        if (state.tool !== state.runTool) return; /* ishchi oyna yopilgan bo'lsa natija chop etilmaydi */
        state.result = { blob: blob, name: name };
        var rb = $('resultBar');
        if (!rb) return;
        rb.innerHTML = '';
        var meta = el('span', 'result-meta');
        meta.innerHTML = '<b></b>';
        meta.querySelector('b').textContent = name;
        if (note) {
            var extra = el('span');
            extra.style.marginLeft = '10px';
            extra.innerHTML = note;
            meta.appendChild(extra);
        }
        var dl = btn('<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v12"/><path d="m7 11 5 5 5-5"/><path d="M4 18v.5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V18"/></svg> ' + t('pdf.download'), 'primary');
        dl.addEventListener('click', function () { if (state.result) download(state.result.blob, state.result.name); });
        rb.appendChild(meta);
        rb.appendChild(dl);
        rb.hidden = false;
        toast(t('pdf.ready'));
    }

    /* ------------------------------------------------------- fayl qabul qilish */
    function makeDrop(exts, multiple, onFiles) {
        var wrap = el('div');
        var drop = el('label', 'pdf-drop');
        drop.innerHTML = '<span class="drop-ico"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4"/><path d="m7 9 5-5 5 5"/><path d="M4 16v2.5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V16"/></svg></span>' +
            '<h3 data-i18n="pdf.drop.title">Faylni tanlang yoki bu yerga tashlang</h3>' +
            '<p data-i18n="pdf.drop.desc">Bir nechta faylni birga yuklash mumkin</p>' +
            '<span class="formats"></span>';
        var formats = drop.querySelector('.formats');
        exts.forEach(function (x) { formats.appendChild(el('span', 'chip', x)); });
        var input = document.createElement('input');
        input.type = 'file';
        input.accept = exts.join(',') + (exts.indexOf('.png') !== -1 ? ',image/webp' : '');
        if (multiple) input.multiple = true;
        drop.appendChild(input);

        function take(list) {
            var arr = Array.prototype.slice.call(list || []);
            if (!arr.length) return;
            var good = arr.filter(function (f) {
                var nm = (f.name || '').toLowerCase();
                return exts.some(function (x) { return nm.endsWith(x); });
            });
            if (!good.length) { toast(t('pdf.err.ext', { ext: exts.join(', ') }), true); return; }
            if (good.length < arr.length) toast(t('pdf.err.ext', { ext: exts.join(', ') }), true);
            onFiles(multiple ? good : [good[0]]);
        }
        input.addEventListener('change', function () { take(this.files); this.value = ''; });
        drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('over'); });
        drop.addEventListener('dragleave', function () { drop.classList.remove('over'); });
        drop.addEventListener('drop', function (e) {
            e.preventDefault(); drop.classList.remove('over'); take(e.dataTransfer.files);
        });
        wrap.appendChild(drop);
        return wrap;
    }

    function makeFileList(items, opts) {
        var box = el('div', 'files');
        box.id = 'fileList';
        var e_data = null;
        function draw() {
            box.innerHTML = '';
            items.forEach(function (item, idx) {
                var row = el('div', 'file file-row');
                row.draggable = true;
                row.appendChild(el('span', 'drag-handle', DRAG));
                var meta = el('div', 'fmeta');
                meta.appendChild(el('div', 'fname', item.file.name));
                meta.appendChild(el('div', 'fsub', humanSize(item.file.size)));
                row.appendChild(meta);
                var acts = el('div', 'row-btns');
                var up = el('button', 'mini-btn', '↑');
                up.title = t('pdf.up'); up.disabled = idx === 0;
                up.addEventListener('click', function () { move(idx, idx - 1); });
                var dn = el('button', 'mini-btn', '↓');
                dn.title = t('pdf.down'); dn.disabled = idx === items.length - 1;
                dn.addEventListener('click', function () { move(idx, idx + 1); });
                var rm = el('button', 'mini-btn', '✕');
                rm.title = t('pdf.remove');
                rm.addEventListener('click', function () { items.splice(idx, 1); draw(); if (opts.onChange) opts.onChange(); });
                acts.appendChild(up); acts.appendChild(dn); acts.appendChild(rm);
                row.appendChild(acts);

                row.addEventListener('dragstart', function () {
                    row.classList.add('dragging');
                    e_data = idx;
                });
                row.addEventListener('dragend', function () { row.classList.remove('dragging'); });
                row.addEventListener('dragover', function (e) { e.preventDefault(); row.classList.add('drag-over'); });
                row.addEventListener('dragleave', function () { row.classList.remove('drag-over'); });
                row.addEventListener('drop', function (e) {
                    e.preventDefault(); row.classList.remove('drag-over');
                    if (e_data === null || e_data === idx) return;
                    move(e_data, idx);
                });
                box.appendChild(row);
            });
        }
        function move(from, to) {
            var x = items.splice(from, 1)[0];
            items.splice(to, 0, x);
            draw();
            if (opts.onChange) opts.onChange();
        }
        draw();
        return { el: box, draw: draw };
    }

    function field(labelKey, control) {
        var f = el('div', 'field');
        var l = el('label', '', t(labelKey));
        l.setAttribute('data-i18n', labelKey);
        f.appendChild(l);
        f.appendChild(control);
        return f;
    }
    function select(options, value) {
        var s = document.createElement('select');
        options.forEach(function (o) {
            var op = document.createElement('option');
            op.value = o[0];
            if (o[2]) {
                op.setAttribute('data-i18n', o[2]);
                op.textContent = t(o[2]);
            } else {
                op.textContent = o[1];
            }
            s.appendChild(op);
        });
        if (value !== undefined) s.value = value;
        return s;
    }
    function makeSwitch(labelKey, checked) {
        var l = el('label', 'switch');
        var inp = document.createElement('input');
        inp.type = 'checkbox';
        inp.checked = !!checked;
        l.appendChild(inp);
        l.appendChild(el('span', 'track'));
        var tx = el('span', '', t(labelKey));
        tx.setAttribute('data-i18n', labelKey);
        l.appendChild(tx);
        return l;
    }

    /* --------------------------------------------------------- miniatyuralar */
    function renderThumbs(container, doc, pageNos, rotateMap) {
        container.innerHTML = '';
        var jobs = [];
        pageNos.forEach(function (no) {
            var card = el('div', 'thumb');
            card.setAttribute('data-page', no);
            var c = document.createElement('canvas');
            var bar = el('div', 'thumb-bar');
            bar.appendChild(el('span', 'thumb-num', String(no)));
            var acts = el('div', 'thumb-acts');
            bar.appendChild(acts);
            card.appendChild(c);
            card.appendChild(bar);
            container.appendChild(card);
            var rot = rotateMap ? (rotateMap[no] || 0) : 0;
            jobs.push(doc.getPage(no).then(function (pg) {
                return renderPage(doc, no, 0.22, (pg.rotate + rot) % 360);
            }).then(function (r) {
                c.width = r.canvas.width; c.height = r.canvas.height;
                c.getContext('2d').drawImage(r.canvas, 0, 0);
            }));
        });
        return Promise.all(jobs);
    }
    function pageNumbers(count) {
        var arr = [];
        for (var i = 1; i <= count; i++) arr.push(i);
        return arr;
    }

    /* =============================================================== 1. MERGE */
    function toolMerge(body) {
        var items = [];
        body.appendChild(makeDrop(['.pdf'], true, function (files) {
            files.forEach(function (f) { items.push({ file: f }); });
            list.draw();
        }));
        var list = makeFileList(items, {});
        body.appendChild(list.el);
        var opts = el('div', 'opts');
        opts.appendChild(el('span', 'result-meta', t('merge.hint')));
        var go = btn(t('pdf.process'), 'primary', { 'data-run': '1' });
        go.addEventListener('click', function () { return run(async function () {
            guardLibs();
            if (items.length < 2) throw new Error(t('pdf.err.pages', { n: 2 }));
            showProgress(0, items.length);
            var out = await PDFLib.PDFDocument.create();
            for (var i = 0; i < items.length; i++) {
                var src = await PDFLib.PDFDocument.load(await pdfBytes(items[i].file));
                var pages = await out.copyPages(src, src.getPageIndices());
                pages.forEach(function (p) { out.addPage(p); });
                showProgress(i + 1, items.length);
            }
            var data = await out.save();
            showResult(new Blob([data], { type: 'application/pdf' }), 'merged.pdf');
        }); });
        opts.appendChild(go);
        body.appendChild(opts);
    }

    /* =============================================================== 2. SPLIT */
    function toolSplit(body) {
        var doc = null, file = null, selected = {};
        var holder = el('div');
        body.appendChild(holder);
        function render() {
            holder.innerHTML = '';
            holder.appendChild(makeDrop(['.pdf'], false, async function (files) {
                await run(async function () {
                    guardLibs();
                    file = files[0];
                    doc = await loadPdf(file);
                    selected = {};
                    for (var i = 1; i <= doc.numPages; i++) selected[i] = true;
                    drawWork();
                });
            }));
            if (!doc) return;
            drawWork();
        }
        function drawWork() {
            holder.innerHTML = '';
            var info = el('div', 'opts');
            info.style.marginTop = '14px';
            info.appendChild(el('span', 'result-meta', t('pdf.fileInfo', {
                name: file.name, pages: doc.numPages, size: humanSize(file.size)
            })));
            holder.appendChild(info);

            var range = document.createElement('input');
            range.type = 'text';
            range.placeholder = t('split.rangePh');
            range.setAttribute('data-i18n-placeholder', 'split.rangePh');
            var ropt = el('div', 'opts');
            ropt.appendChild(field('split.range', range));
            var all = btn(t('split.all'), 'sm');
            var none = btn(t('split.none'), 'sm');
            ropt.appendChild(all); ropt.appendChild(none);
            holder.appendChild(ropt);
            var countLine = el('div', 'result-meta');
            ropt.appendChild(countLine);

            var thumbs = el('div', 'thumbs');
            holder.appendChild(thumbs);
            renderThumbs(thumbs, doc, pageNumbers(doc.numPages)).then(function () {
                Array.prototype.forEach.call(thumbs.children, function (c) {
                    var n = Number(c.getAttribute('data-page'));
                    c.classList.toggle('sel', !!selected[n]);
                    c.addEventListener('click', function () {
                        selected[n] = !selected[n];
                        c.classList.toggle('sel', !!selected[n]);
                        range.value = '';
                        sync();
                    });
                });
            });
            function sync() {
                var arr = Object.keys(selected).map(Number).filter(function (n) { return selected[n]; }).sort(function (a, b) { return a - b; });
                countLine.textContent = t('split.count', { n: arr.length });
            }
            sync();
            range.addEventListener('input', function () {
                var arr = parseRange(range.value, doc.numPages);
                if (arr === null) return;
                selected = {};
                arr.forEach(function (n) { selected[n] = true; });
                Array.prototype.forEach.call(thumbs.children, function (c) {
                    c.classList.toggle('sel', !!selected[Number(c.getAttribute('data-page'))]);
                });
                sync();
            });
            all.addEventListener('click', function () {
                range.value = '';
                for (var i = 1; i <= doc.numPages; i++) selected[i] = true;
                Array.prototype.forEach.call(thumbs.children, function (c) { c.classList.add('sel'); });
                sync();
            });
            none.addEventListener('click', function () {
                range.value = '';
                selected = {};
                Array.prototype.forEach.call(thumbs.children, function (c) { c.classList.remove('sel'); });
                sync();
            });

            var acts = el('div', 'opts-row');
            var single = btn(t('split.single'), 'primary', { 'data-run': '1' });
            var zip = btn(t('split.separate'), '', { 'data-run': '1' });
            acts.appendChild(single); acts.appendChild(zip);
            holder.appendChild(acts);

            function picked() {
                var arr = Object.keys(selected).map(Number).filter(function (n) { return selected[n]; }).sort(function (a, b) { return a - b; });
                if (!arr.length) throw new Error(t('pdf.err.noSelection'));
                return arr;
            }
            single.addEventListener('click', function () { return run(async function () {
                guardLibs();
                var arr = picked();
                showProgress(0, arr.length);
                var src = await PDFLib.PDFDocument.load(await pdfBytes(file));
                var out = await PDFLib.PDFDocument.create();
                for (var i = 0; i < arr.length; i++) {
                    var cp = await out.copyPages(src, [arr[i] - 1]);
                    out.addPage(cp[0]);
                    showProgress(i + 1, arr.length);
                }
                showResult(new Blob([await out.save()], { type: 'application/pdf' }), 'extracted.pdf');
            }); });
            zip.addEventListener('click', function () { return run(async function () {
                guardLibs();
                var arr = picked();
                showProgress(0, arr.length);
                var src = await PDFLib.PDFDocument.load(await pdfBytes(file));
                var z = new JSZip();
                for (var i = 0; i < arr.length; i++) {
                    var one = await PDFLib.PDFDocument.create();
                    var cp = await one.copyPages(src, [arr[i] - 1]);
                    one.addPage(cp[0]);
                    z.file('page-' + arr[i] + '.pdf', await one.save());
                    showProgress(i + 1, arr.length);
                }
                showResult(await z.generateAsync({ type: 'blob' }), 'extracted-pages.zip');
            }); });
        }
        render();
    }

    /* =========================================================== 3. COMPRESS */
    var COMP_LEVELS = {
        light:  { scale: 1.5, q: 0.85 },
        medium: { scale: 1.25, q: 0.65 },
        strong: { scale: 1.0, q: 0.45 }
    };
    function toolCompress(body) {
        var file = null, doc = null;
        body.appendChild(makeDrop(['.pdf'], false, async function (files) {
            await run(async function () {
                guardLibs();
                file = files[0];
                doc = await loadPdf(file);
                drawWork();
            });
        }));
        function drawWork() {
            if (!doc) return;
            var opts = el('div', 'opts');
            var sel = select([['light', '', 'comp.light'], ['medium', '', 'comp.medium'], ['strong', '', 'comp.strong']], 'medium');
            opts.appendChild(field('comp.level', sel));
            opts.appendChild(el('span', 'result-meta', t('pdf.fileInfo', {
                name: file.name, pages: doc.numPages, size: humanSize(file.size)
            })));
            var go = btn(t('pdf.process'), 'primary', { 'data-run': '1' });
            opts.appendChild(go);
            body.appendChild(opts);
            go.addEventListener('click', function () { return run(async function () {
                guardLibs();
                var cfg = COMP_LEVELS[sel.value] || COMP_LEVELS.medium;
                showProgress(0, doc.numPages);
                var out = await PDFLib.PDFDocument.create();
                for (var n = 1; n <= doc.numPages; n++) {
                    var r = await renderPage(doc, n, cfg.scale);
                    var jpg = await canvasBlob(r.canvas, 'image/jpeg', cfg.q);
                    var img = await out.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
                    var pgObj = await doc.getPage(n);
                    var vp1 = pgObj.getViewport({ scale: 1 });
                    var pg = out.addPage([vp1.width, vp1.height]);
                    pg.drawImage(img, { x: 0, y: 0, width: vp1.width, height: vp1.height });
                    showProgress(n, doc.numPages);
                }
                var data = await out.save();
                var blob = new Blob([data], { type: 'application/pdf' });
                var note = '';
                if (blob.size >= file.size) {
                    blob = file;
                    note = '<span>' + t('comp.bigger') + '</span>';
                } else {
                    var pct = Math.round((1 - blob.size / file.size) * 100);
                    note = '<span class="ok">' + t('comp.saved', { p: pct }) + '</span>';
                }
                showResult(blob, file.name.replace(/\.pdf$/i, '') + '-compressed.pdf',
                    humanSize(file.size) + ' → ' + humanSize(blob.size) + ' · ' + note);
            }); });
        }
    }

    /* ====================================================== 4. PDF → IMAGE */
    function toolPdf2Img(body) {
        var file = null, doc = null;
        body.appendChild(makeDrop(['.pdf'], false, async function (files) {
            await run(async function () {
                guardLibs();
                file = files[0]; doc = await loadPdf(file);
                drawWork();
            });
        }));
        function drawWork() {
            if (!doc) return;
            var fmt = select([['jpeg', 'JPG'], ['png', 'PNG']], 'jpeg');
            var dpi = select([['72', '72'], ['150', '150'], ['300', '300']], '150');
            var q = document.createElement('input');
            q.type = 'range'; q.min = '0.4'; q.max = '1'; q.step = '0.05'; q.value = '0.9';
            var pageSel = document.createElement('select');
            for (var i = 1; i <= doc.numPages; i++) {
                var op = document.createElement('option');
                op.value = String(i); op.textContent = t('img.page') + ' ' + i;
                pageSel.appendChild(op);
            }
            var opts = el('div', 'opts');
            opts.appendChild(field('img.format', fmt));
            opts.appendChild(field('img.dpi', dpi));
            opts.appendChild(field('img.quality', q));
            opts.appendChild(field('edit.page', pageSel));
            body.appendChild(opts);
            var acts = el('div', 'opts-row');
            var one = btn(t('img.one'), 'primary', { 'data-run': '1' });
            var all = btn(t('img.all'), '', { 'data-run': '1' });
            acts.appendChild(one); acts.appendChild(all);
            body.appendChild(acts);

            function renderBlob(no) {
                return renderPage(doc, no, Number(dpi.value) / 72).then(function (r) {
                    var isJpg = fmt.value === 'jpeg';
                    return canvasBlob(r.canvas, isJpg ? 'image/jpeg' : 'image/png', isJpg ? Number(q.value) : undefined)
                        .then(function (blob) { return { blob: blob, ext: isJpg ? 'jpg' : 'png' }; });
                });
            }
            one.addEventListener('click', function () { return run(async function () {
                guardLibs();
                var no = Number(pageSel.value);
                showProgress(0, 1);
                var r = await renderBlob(no);
                showProgress(1, 1);
                showResult(r.blob, 'page-' + no + '.' + r.ext);
            }); });
            all.addEventListener('click', function () { return run(async function () {
                guardLibs();
                showProgress(0, doc.numPages);
                var z = new JSZip();
                for (var n = 1; n <= doc.numPages; n++) {
                    var r = await renderBlob(n);
                    z.file('page-' + n + '.' + r.ext, r.blob);
                    showProgress(n, doc.numPages);
                }
                showResult(await z.generateAsync({ type: 'blob' }), 'pdf-images.zip');
            }); });
        }
    }

    /* ====================================================== 5. IMAGE → PDF */
    function toolImg2Pdf(body) {
        var items = [];
        body.appendChild(makeDrop(['.jpg', '.jpeg', '.png', '.webp'], true, function (files) {
            files.forEach(function (f) { items.push({ file: f }); });
            list.draw();
        }));
        var list = makeFileList(items, {});
        body.appendChild(list.el);
        var sizeSel = select([['a4', 'A4'], ['auto', '', 'img2pdf.auto']], 'a4');
        var orient = select([['portrait', '', 'img2pdf.portrait'], ['landscape', '', 'img2pdf.landscape']], 'portrait');
        var margin = select([['0', '', 'img2pdf.m0'], ['18', '', 'img2pdf.m1'], ['36', '', 'img2pdf.m2']], '18');
        var opts = el('div', 'opts');
        opts.appendChild(field('img2pdf.size', sizeSel));
        opts.appendChild(field('img2pdf.orient', orient));
        opts.appendChild(field('img2pdf.margin', margin));
        body.appendChild(opts);
        var go = btn(t('pdf.process'), 'primary', { 'data-run': '1' });
        var acts = el('div', 'opts-row');
        acts.appendChild(go);
        body.appendChild(acts);

        function imageData(file) {
            return new Promise(function (res, rej) {
                var url = URL.createObjectURL(file);
                var img = new Image();
                img.onload = function () {
                    var c = document.createElement('canvas');
                    c.width = img.naturalWidth; c.height = img.naturalHeight;
                    c.getContext('2d').drawImage(img, 0, 0);
                    URL.revokeObjectURL(url);
                    var isJpg = /\.(jpe?g)$/i.test(file.name);
                    canvasBlob(c, isJpg ? 'image/jpeg' : 'image/png', isJpg ? 0.94 : undefined)
                        .then(function (b) { return b.arrayBuffer(); })
                        .then(function (ab) { res({ bytes: new Uint8Array(ab), isJpg: isJpg, w: c.width, h: c.height }); })
                        .catch(rej);
                };
                img.onerror = function () { URL.revokeObjectURL(url); rej(new Error(t('pdf.err.empty'))); };
                img.src = url;
            });
        }
        go.addEventListener('click', function () { return run(async function () {
            guardLibs();
            if (!items.length) throw new Error(t('pdf.err.empty'));
            showProgress(0, items.length);
            var out = await PDFLib.PDFDocument.create();
            var m = Number(margin.value);
            for (var i = 0; i < items.length; i++) {
                var d = await imageData(items[i].file);
                var w, h;
                if (sizeSel.value === 'a4') { w = 595.28; h = 841.89; }
                else { w = d.w * 0.75; h = d.h * 0.75; }
                if (orient.value === 'landscape' && w < h) { var tmp = w; w = h; h = tmp; }
                if (orient.value === 'portrait' && w > h) { var tmp2 = w; w = h; h = tmp2; }
                var aw = Math.max(10, w - 2 * m), ah = Math.max(10, h - 2 * m);
                var sc = Math.min(aw / d.w, ah / d.h);
                var dw = d.w * sc, dh = d.h * sc;
                var pg = out.addPage([w, h]);
                var img = d.isJpg ? await out.embedJpg(d.bytes) : await out.embedPng(d.bytes);
                pg.drawImage(img, { x: (w - dw) / 2, y: (h - dh) / 2, width: dw, height: dh });
                showProgress(i + 1, items.length);
            }
            showResult(new Blob([await out.save()], { type: 'application/pdf' }), 'images.pdf');
        }); });
    }

    /* ================================================= 6. ROTATE & REORDER */
    function toolRotate(body) {
        var file = null, doc = null, pages = [];
        body.appendChild(makeDrop(['.pdf'], false, async function (files) {
            await run(async function () {
                guardLibs();
                file = files[0]; doc = await loadPdf(file);
                pages = [];
                for (var i = 1; i <= doc.numPages; i++) pages.push({ no: i, rot: 0 });
                drawWork();
            });
        }));
        function drawWork() {
            if (!doc) return;
            var info = el('div', 'opts');
            info.appendChild(el('span', 'result-meta', t('pdf.fileInfo', {
                name: file.name, pages: doc.numPages, size: humanSize(file.size)
            })));
            body.appendChild(info);
            var thumbs = el('div', 'thumbs');
            body.appendChild(thumbs);
            var acts = el('div', 'opts-row');
            var go = btn(t('pdf.process'), 'primary', { 'data-run': '1' });
            acts.appendChild(go);
            body.appendChild(acts);

            function drawThumbs() {
                thumbs.innerHTML = '';
                var rotMap = {};
                pages.forEach(function (p) { rotMap[p.no] = p.rot; });
                renderThumbs(thumbs, doc, pages.map(function (p) { return p.no; }), rotMap).then(function () {
                    var byNo = {};
                    Array.prototype.forEach.call(thumbs.children, function (c) { byNo[c.getAttribute('data-page')] = c; });
                    pages.forEach(function (p, idx) {
                        var c = byNo[p.no];
                        if (!c) return;
                        c.draggable = true;
                        var bar = c.querySelector('.thumb-acts');
                        var l = el('button', '', '↺'); l.title = t('rot.left');
                        var r = el('button', '', '↻'); r.title = t('rot.right');
                        var d = el('button', '', '✕'); d.title = t('rot.delete');
                        l.addEventListener('click', function (e) { e.stopPropagation(); p.rot = (p.rot + 270) % 360; drawThumbs(); });
                        r.addEventListener('click', function (e) { e.stopPropagation(); p.rot = (p.rot + 90) % 360; drawThumbs(); });
                        d.addEventListener('click', function (e) { e.stopPropagation(); pages.splice(idx, 1); drawThumbs(); });
                        bar.appendChild(l); bar.appendChild(r); bar.appendChild(d);
                        c.addEventListener('dragstart', function () { dragIdx = idx; c.classList.add('dragging'); });
                        c.addEventListener('dragend', function () { c.classList.remove('dragging'); });
                        c.addEventListener('dragover', function (e) { e.preventDefault(); c.classList.add('drag-over'); });
                        c.addEventListener('dragleave', function () { c.classList.remove('drag-over'); });
                        c.addEventListener('drop', function (e) {
                            e.preventDefault(); c.classList.remove('drag-over');
                            if (dragIdx === null || dragIdx === idx) return;
                            var x = pages.splice(dragIdx, 1)[0];
                            pages.splice(idx, 0, x);
                            drawThumbs();
                        });
                    });
                });
            }
            var dragIdx = null;
            drawThumbs();
            go.addEventListener('click', function () { return run(async function () {
                guardLibs();
                if (!pages.length) throw new Error(t('pdf.err.noSelection'));
                showProgress(0, pages.length);
                var src = await PDFLib.PDFDocument.load(await pdfBytes(file));
                var out = await PDFLib.PDFDocument.create();
                for (var i = 0; i < pages.length; i++) {
                    var p = pages[i];
                    var cp = await out.copyPages(src, [p.no - 1]);
                    var np = out.addPage(cp[0]);
                    var base = src.getPage(p.no - 1).getRotation().angle;
                    np.setRotation(PDFLib.degrees((base + p.rot) % 360));
                    showProgress(i + 1, pages.length);
                }
                showResult(new Blob([await out.save()], { type: 'application/pdf' }), 'reordered.pdf');
            }); });
        }
    }

    /* ============================================= 7. EDIT / ANNOTATE (2x) */
    function toolEdit(body) {
        var file = null, doc = null, pageNo = 1;
        var items = {}; /* pageNo -> [{type,x,y,w,h,...}] normalized 0..1 */
        var selected = null;
        var stage = null, layer = null, canvas = null;
        var pageSel = document.createElement('select');
        var textInp = document.createElement('input');
        textInp.type = 'text'; textInp.value = 'NUSXA';
        var sizeInp = document.createElement('input');
        sizeInp.type = 'number'; sizeInp.min = '8'; sizeInp.max = '96'; sizeInp.value = '22';
        var colorInp = document.createElement('input');
        colorInp.type = 'color'; colorInp.value = '#c2453a';
        var stampInput = document.createElement('input');
        stampInput.type = 'file'; stampInput.accept = 'image/png'; stampInput.hidden = true;

        body.appendChild(makeDrop(['.pdf'], false, async function (files) {
            await run(async function () {
                guardLibs();
                file = files[0]; doc = await loadPdf(file);
                items = {}; selected = null; pageNo = 1;
                drawWork();
            });
        }));

        function drawWork() {
            if (!doc) return;
            var old = body.querySelector('.edit-work');
            if (old) old.remove();
            var wrap = el('div', 'edit-work');
            var opts = el('div', 'opts');
            pageSel.innerHTML = '';
            for (var i = 1; i <= doc.numPages; i++) {
                var op = document.createElement('option');
                op.value = String(i); op.textContent = t('img.page') + ' ' + i;
                pageSel.appendChild(op);
            }
            pageSel.value = String(pageNo);
            opts.appendChild(field('edit.page', pageSel));
            var addText = btn(t('edit.addText'), 'sm');
            var addWhite = btn(t('edit.whiteout'), 'sm');
            var addStamp = btn(t('edit.addStamp'), 'sm');
            var delSel = btn(t('edit.deleteSel'), 'sm');
            var reset = btn(t('edit.reset'), 'sm');
            opts.appendChild(addText); opts.appendChild(addStamp); opts.appendChild(addWhite);
            opts.appendChild(delSel); opts.appendChild(reset);

            var trow = el('div', 'opts-row');
            var f1 = field('edit.textVal', textInp);
            var f2 = field('edit.textSize', sizeInp);
            var f3 = field('edit.color', colorInp);
            trow.appendChild(f1); trow.appendChild(f2); trow.appendChild(f3);
            wrap.appendChild(opts);
            wrap.appendChild(trow);
            var hint = el('p', 'section-note', t('edit.hint'));
            wrap.appendChild(hint);

            var stageWrap = el('div', 'stage-wrap');
            stage = el('div', 'stage');
            canvas = document.createElement('canvas');
            layer = el('div', 'stage-layer');
            stage.appendChild(canvas);
            stage.appendChild(layer);
            stageWrap.appendChild(stage);
            wrap.appendChild(stageWrap);
            wrap.appendChild(stampInput);

            var acts = el('div', 'opts-row');
            var go = btn(t('pdf.process'), 'primary', { 'data-run': '1' });
            acts.appendChild(go);
            wrap.appendChild(acts);
            body.appendChild(wrap);

            pageSel.addEventListener('change', function () {
                pageNo = Number(pageSel.value); selected = null; drawStage();
            });
            addText.addEventListener('click', function () {
                var txt = textInp.value || ' ';
                var sz = Math.max(8, Math.min(96, Number(sizeInp.value) || 22));
                var w = Math.min(0.8, Math.max(0.12, txt.length * sz * 0.62 / 595));
                var h = Math.max(0.04, sz * 1.6 / 842);
                push({ type: 'text', x: 0.1, y: 0.1, w: w, h: h, text: txt, size: sz, color: colorInp.value });
            });
            addWhite.addEventListener('click', function () {
                push({ type: 'white', x: 0.1, y: 0.1, w: 0.28, h: 0.06 });
            });
            addStamp.addEventListener('click', function () { stampInput.click(); });
            stampInput.addEventListener('change', function () {
                var f = this.files && this.files[0];
                this.value = '';
                if (!f) return;
                var reader = new FileReader();
                reader.onload = function () {
                    push({ type: 'stamp', x: 0.65, y: 0.72, w: 0.22, h: 0.22, src: String(reader.result) });
                };
                reader.readAsDataURL(f);
            });
            delSel.addEventListener('click', function () {
                if (!selected) return;
                var arr = items[pageNo] || [];
                var idx = arr.indexOf(selected);
                if (idx !== -1) arr.splice(idx, 1);
                selected = null; drawStage();
            });
            reset.addEventListener('click', function () {
                items = {}; selected = null; drawStage(); toast(t('edit.reset'));
            });
            stage.addEventListener('pointerdown', function (e) {
                if (e.target === stage || e.target === canvas || e.target === layer) { selected = null; drawStage(); }
            });
            go.addEventListener('click', function () { return run(async function () {
                guardLibs();
                showProgress(0, doc.numPages);
                var src = await PDFLib.PDFDocument.load(await pdfBytes(file));
                var out = await PDFLib.PDFDocument.create();
                for (var n = 1; n <= doc.numPages; n++) {
                    var arr = items[n] || [];
                    if (!arr.length) {
                        var cp = await out.copyPages(src, [n - 1]);
                        out.addPage(cp[0]);
                    } else {
                        var SCALE = 2; /* tiniqlik / hajm muvozanati */
                        var r = await renderPage(doc, n, SCALE);
                        var c = r.canvas, ctx = c.getContext('2d');
                        var pgObj = await doc.getPage(n);
                        var vp1 = pgObj.getViewport({ scale: 1 });
                        var sx = c.width / vp1.width;
                        ctx.save();
                        for (var k = 0; k < arr.length; k++) await drawItem(ctx, arr[k], c.width, c.height, sx);
                        ctx.restore();
                        var jpg = await canvasBlob(c, 'image/jpeg', 0.9);
                        var img = await out.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
                        var pg = out.addPage([vp1.width, vp1.height]);
                        pg.drawImage(img, { x: 0, y: 0, width: vp1.width, height: vp1.height });
                    }
                    showProgress(n, doc.numPages);
                }
                showResult(new Blob([await out.save()], { type: 'application/pdf' }), 'edited.pdf');
            }); });

            drawStage();
        }
        function push(obj) {
            if (!items[pageNo]) items[pageNo] = [];
            items[pageNo].push(obj);
            selected = obj;
            drawStage();
        }
        function drawItem(ctx, it, cw, ch, sx) {
            var x = it.x * cw, y = it.y * ch, w = it.w * cw, h = it.h * ch;
            if (it.type === 'white') {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(x, y, w, h);
            } else if (it.type === 'text') {
                var px = Math.max(8, it.size * sx);
                ctx.fillStyle = it.color || '#161a22';
                ctx.font = '600 ' + px + 'px Inter, Arial, sans-serif';
                ctx.textBaseline = 'middle';
                var lines = String(it.text).split('\n');
                var lh = px * 1.2;
                var sy = y + h / 2 - (lines.length - 1) * lh / 2;
                ctx.save();
                ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
                lines.forEach(function (ln, i) { ctx.fillText(ln, x, sy + i * lh); });
                ctx.restore();
            } else if (it.type === 'stamp' && it.src) {
                return new Promise(function (res) {
                    var im = new Image();
                    im.onload = function () { ctx.drawImage(im, x, y, w, h); res(); };
                    im.onerror = res;
                    im.src = it.src;
                });
            }
            return Promise.resolve();
        }
        function drawStage() {
            if (!stage) return;
            var arr = items[pageNo] || [];
            renderPage(doc, pageNo, 2).then(function (r) {
                canvas.width = r.canvas.width;
                canvas.height = r.canvas.height;
                stage.style.width = canvas.width + 'px';
                stage.style.minWidth = canvas.width + 'px';
                layer.style.width = canvas.width + 'px';
                layer.style.height = canvas.height + 'px';
                var ctx = canvas.getContext('2d');
                ctx.drawImage(r.canvas, 0, 0);
                return Promise.all(arr.map(function (it) { return drawItem(ctx, it, canvas.width, canvas.height, 2); }));
            }).then(function () {
                layer.innerHTML = '';
                arr.forEach(function (it) {
                    var d = el('div', 'stage-el' + (selected === it ? ' sel' : ''));
                    d.style.left = (it.x * 100) + '%';
                    d.style.top = (it.y * 100) + '%';
                    d.style.width = (it.w * 100) + '%';
                    d.style.height = (it.h * 100) + '%';
                    if (it.type === 'text') {
                        var span = el('div', 'txt', it.text);
                        span.style.color = it.color || '#161a22';
                        span.style.font = '600 ' + Math.max(16, it.size * 2) + 'px Inter, Arial, sans-serif';
                        d.appendChild(span);
                    } else if (it.type === 'stamp' && it.src) {
                        d.appendChild(el('img', 'stamp'));
                        d.querySelector('img').src = it.src;
                    }
                    d.appendChild(el('div', 'handle'));
                    layer.appendChild(d);

                    d.addEventListener('pointerdown', function (e) {
                        e.stopPropagation();
                        selected = it;
                        Array.prototype.forEach.call(layer.children, function (x) { x.classList.remove('sel'); });
                        d.classList.add('sel');
                        if (e.target.classList.contains('handle')) {
                            startResize(e, d, it, layer);
                        } else {
                            startDrag(e, d, it, layer);
                        }
                    });
                });
            });
        }
        function startDrag(e, d, it, layer) {
            var box = layer.getBoundingClientRect();
            var ox = e.clientX - box.left - it.x * box.width;
            var oy = e.clientY - box.top - it.y * box.height;
            d.setPointerCapture(e.pointerId);
            function move(ev) {
                it.x = Math.max(0, Math.min(1 - it.w, (ev.clientX - box.left - ox) / box.width));
                it.y = Math.max(0, Math.min(1 - it.h, (ev.clientY - box.top - oy) / box.height));
                d.style.left = (it.x * 100) + '%';
                d.style.top = (it.y * 100) + '%';
            }
            function up() {
                d.removeEventListener('pointermove', move);
                d.removeEventListener('pointerup', up);
            }
            d.addEventListener('pointermove', move);
            d.addEventListener('pointerup', up);
        }
        function startResize(e, d, it, layer) {
            var box = layer.getBoundingClientRect();
            var sx = e.clientX, sy = e.clientY, ow = it.w, oh = it.h;
            d.setPointerCapture(e.pointerId);
            function move(ev) {
                it.w = Math.max(0.03, Math.min(1 - it.x, ow + (ev.clientX - sx) / box.width));
                it.h = Math.max(0.02, Math.min(1 - it.y, oh + (ev.clientY - sy) / box.height));
                d.style.width = (it.w * 100) + '%';
                d.style.height = (it.h * 100) + '%';
            }
            function up() {
                d.removeEventListener('pointermove', move);
                d.removeEventListener('pointerup', up);
                drawStage();
            }
            d.addEventListener('pointermove', move);
            d.addEventListener('pointerup', up);
        }
    }

    /* ======================================== 8. NUMBERS & WATERMARK */
    function toolNumber(body) {
        var file = null, doc = null;
        body.appendChild(makeDrop(['.pdf'], false, async function (files) {
            await run(async function () {
                guardLibs();
                file = files[0]; doc = await loadPdf(file);
                drawWork();
            });
        }));
        function drawWork() {
            if (!doc) return;
            var numOn = makeSwitch('num.enable', true);
            var numFmt = select([['plain', '', 'num.plain'], ['total', '', 'num.total']], 'total');
            var vPos = select([['bottom', '', 'num.bottom'], ['top', '', 'num.top']], 'bottom');
            var hPos = select([['left', '', 'num.left'], ['center', '', 'num.center'], ['right', '', 'num.right']], 'center');
            var wmOn = makeSwitch('wm.enable', false);
            var wmText = document.createElement('input');
            wmText.type = 'text'; wmText.value = 'NUSXA';
            var wmOp = document.createElement('input');
            wmOp.type = 'range'; wmOp.min = '0.05'; wmOp.max = '1'; wmOp.step = '0.05'; wmOp.value = '0.3';
            var wmAng = select([['diag', '', 'wm.diagonal'], ['flat', '', 'wm.flat']], 'diag');
            var wmColor = document.createElement('input');
            wmColor.type = 'color'; wmColor.value = '#c2453a';

            var opts = el('div', 'opts');
            opts.appendChild(numOn);
            opts.appendChild(field('num.format', numFmt));
            opts.appendChild(field('num.pos', vPos));
            opts.appendChild(field('num.pos', hPos));
            opts.appendChild(wmOn);
            opts.appendChild(field('wm.text', wmText));
            opts.appendChild(field('wm.opacity', wmOp));
            opts.appendChild(field('wm.angle', wmAng));
            opts.appendChild(field('edit.color', wmColor));
            body.appendChild(opts);

            var go = btn(t('pdf.process'), 'primary', { 'data-run': '1' });
            var acts = el('div', 'opts-row');
            acts.appendChild(go);
            body.appendChild(acts);

            function wmImage(text, color, diag) {
                var c = document.createElement('canvas');
                c.width = 1200; c.height = 400;
                var ctx = c.getContext('2d');
                ctx.clearRect(0, 0, c.width, c.height);
                ctx.save();
                ctx.translate(c.width / 2, c.height / 2);
                if (diag) ctx.rotate(-28 * Math.PI / 180);
                ctx.fillStyle = color;
                ctx.font = '700 96px Inter, Arial, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(text, 0, 0);
                ctx.restore();
                return canvasBlob(c, 'image/png');
            }
            go.addEventListener('click', function () { return run(async function () {
                guardLibs();
                var wantNum = numOn.querySelector('input').checked;
                var wantWm = wmOn.querySelector('input').checked;
                if (!wantNum && !wantWm) throw new Error(t('pdf.err.noSelection'));
                showProgress(0, doc.numPages);
                var src = await PDFLib.PDFDocument.load(await pdfBytes(file));
                var out = await PDFLib.PDFDocument.create();
                var font = wantNum ? await out.embedFont(PDFLib.StandardFonts.Helvetica) : null;
                var wmBlob = wantWm ? await wmImage(wmText.value || 'NUSXA', wmColor.value, wmAng.value === 'diag') : null;
                var wmImg = wmBlob ? await out.embedPng(new Uint8Array(await wmBlob.arrayBuffer())) : null;

                for (var i = 0; i < src.getPageCount(); i++) {
                    var cp = await out.copyPages(src, [i]);
                    var pg = out.addPage(cp[0]);
                    var pw = pg.getWidth(), ph = pg.getHeight();
                    if (wantNum) {
                        var label = numFmt.value === 'total' ? (i + 1) + ' / ' + src.getPageCount() : String(i + 1);
                        var sz = 10, m = 24;
                        var tw = font.widthOfTextAtSize(label, sz);
                        var x = hPos.value === 'left' ? m : (hPos.value === 'right' ? pw - m - tw : (pw - tw) / 2);
                        var y = vPos.value === 'top' ? ph - m - sz : m;
                        pg.drawText(label, { x: x, y: y, size: sz, font: font, color: PDFLib.rgb(0.2, 0.25, 0.35) });
                    }
                    if (wmImg) {
                        var dw = pw * 0.72, dh = dw * (wmImg.height / wmImg.width);
                        pg.drawImage(wmImg, {
                            x: (pw - dw) / 2, y: (ph - dh) / 2,
                            width: dw, height: dh, opacity: Number(wmOp.value)
                        });
                    }
                    showProgress(i + 1, src.getPageCount());
                }
                showResult(new Blob([await out.save()], { type: 'application/pdf' }), 'numbered.pdf');
            }); });
        }
    }

    /* ==================================================== 9. PDF → DOCX */
    function toolDocx(body) {
        var file = null, doc = null;
        body.appendChild(makeDrop(['.pdf'], false, async function (files) {
            await run(async function () {
                guardLibs();
                file = files[0]; doc = await loadPdf(file);
                drawWork();
            });
        }));
        function drawWork() {
            if (!doc) return;
            var w = warn('');
            w.querySelector('span').textContent = t('docx.warn');
            body.appendChild(w);
            var opts = el('div', 'opts');
            opts.appendChild(el('span', 'result-meta', t('pdf.fileInfo', {
                name: file.name, pages: doc.numPages, size: humanSize(file.size)
            })));
            var go = btn(t('pdf.process'), 'primary', { 'data-run': '1' });
            opts.appendChild(go);
            body.appendChild(opts);

            function loadDocx() {
                if (window.docx) return Promise.resolve();
                return new Promise(function (res, rej) {
                    var s = document.createElement('script');
                    s.src = DOCX_URL;
                    s.onload = function () { window.docx ? res() : rej(new Error(t('pdf.err.lib'))); };
                    s.onerror = function () { rej(new Error(t('pdf.err.lib'))); };
                    document.head.appendChild(s);
                });
            }
            go.addEventListener('click', function () { return run(async function () {
                guardLibs();
                await loadDocx();
                showProgress(0, doc.numPages);
                var paragraphs = [];
                for (var n = 1; n <= doc.numPages; n++) {
                    var tc = await doc.getPage(n).getTextContent();
                    var lines = [];
                    tc.items.forEach(function (it) {
                        if (!it.str || !it.str.trim()) return;
                        var y = Math.round(it.transform[5] / 3) * 3;
                        var x = it.transform[4];
                        var last = lines[lines.length - 1];
                        if (last && Math.abs(last.y - y) <= 4) {
                            last.parts.push({ x: x, s: it.str });
                        } else {
                            lines.push({ y: y, parts: [{ x: x, s: it.str }] });
                        }
                    });
                    lines.sort(function (a, b) { return b.y - a.y; });
                    lines.forEach(function (ln) {
                        ln.parts.sort(function (a, b) { return a.x - b.x; });
                        var str = '';
                        ln.parts.forEach(function (p) {
                            if (str && !/\s$/.test(str) && !/^\s/.test(p.s)) str += ' ';
                            str += p.s;
                        });
                        str = str.replace(/\s+/g, ' ').trim();
                        if (str) paragraphs.push(new window.docx.Paragraph({
                            children: [new window.docx.TextRun(str)]
                        }));
                    });
                    showProgress(n, doc.numPages);
                }
                if (!paragraphs.length) throw new Error(t('pdf.err.empty'));
                var d = new window.docx.Document({ sections: [{ children: paragraphs }] });
                showResult(await window.docx.Packer.toBlob(d), 'converted.docx');
            }); });
        }
    }

    var BUILDERS = {
        merge: toolMerge, split: toolSplit, compress: toolCompress,
        pdf2img: toolPdf2Img, img2pdf: toolImg2Pdf, rotate: toolRotate,
        edit: toolEdit, number: toolNumber, docx: toolDocx
    };

    /* -------------------------------------------------------- navigatsiya */
    function renderGrid() {
        var grid = $('toolsGrid');
        grid.innerHTML = '';
        TOOLS.forEach(function (tool) {
            var b = el('button', 'tool-card');
            b.type = 'button';
            b.setAttribute('data-tool', tool.id);
            b.innerHTML = '<span class="tool-ico"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + tool.i + '</svg></span>' +
                '<span class="tool-copy"><b></b><span></span></span>' +
                '<span class="tool-arrow">' + ARROW + '</span>';
            var title = b.querySelector('b');
            title.setAttribute('data-i18n', tool.title);
            title.textContent = t(tool.title);
            var desc = b.querySelector('.tool-copy > span');
            desc.setAttribute('data-i18n', tool.desc);
            desc.textContent = t(tool.desc);
            b.addEventListener('click', function () { openTool(tool.id); });
            grid.appendChild(b);
        });
    }
    function openTool(id) {
        state.tool = id;
        state.result = null;
        $('intro').hidden = true;
        $('toolsGrid').hidden = true;
        $('workspace').hidden = false;
        var meta = TOOLS.filter(function (x) { return x.id === id; })[0];
        $('workTitle').setAttribute('data-i18n', meta.title);
        $('workTitle').textContent = t(meta.title);
        var body = $('workBody');
        body.innerHTML = '';
        addCommonTail(body);
        BUILDERS[id](body);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    function closeTool() {
        state.tool = null;
        state.result = null;
        $('workspace').hidden = true;
        $('intro').hidden = false;
        $('toolsGrid').hidden = false;
        $('workBody').innerHTML = '';
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    /* ---------------------------------------------------------- header UI */
    function applyTheme() {
        document.documentElement.setAttribute('data-theme', state.theme);
        var key = state.theme === 'dark' ? 'btn.themeLight' : 'btn.themeDark';
        var b = $('themeBtn');
        b.setAttribute('aria-pressed', state.theme === 'dark' ? 'true' : 'false');
        b.setAttribute('aria-label', t(key));
        b.setAttribute('title', t(key));
        $('themeIcon').innerHTML = state.theme === 'dark' ? SUN : MOON;
    }
    function closeMenus() {
        $('langMenu').hidden = true;
        $('langBtn').setAttribute('aria-expanded', 'false');
    }
    function setResultNoteLocale() {
        /* i18n:change — asosiy matnlar data-i18n orqali yangilanadi;
           dinamik yozuvlar (fayl ro'yxati, natija) keyingi amalda yangilanadi. */
    }

    function init() {
        applyTheme();
        renderGrid();
        $('themeBtn').addEventListener('click', function () {
            state.theme = state.theme === 'dark' ? 'light' : 'dark';
            storeSet('yerlikoglon:theme:v1', state.theme);
            applyTheme();
        });
        $('langBtn').addEventListener('click', function (e) {
            e.stopPropagation();
            var on = $('langMenu').hidden;
            $('langMenu').hidden = !on;
            $('langBtn').setAttribute('aria-expanded', on ? 'true' : 'false');
        });
        $('langMenu').addEventListener('click', function (e) {
            var b = e.target.closest('button[data-lang]');
            if (!b) return;
            window.I18N.set(b.getAttribute('data-lang'));
            closeMenus();
        });
        $('backBtn').addEventListener('click', closeTool);
        document.addEventListener('click', function (e) {
            if (!e.target.closest('.lang')) closeMenus();
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') closeMenus();
        });
        document.addEventListener('i18n:change', function () {
            applyTheme();
            setResultNoteLocale();
        });
        window.addEventListener('dragover', function (e) { e.preventDefault(); });
        window.addEventListener('drop', function (e) { e.preventDefault(); });
        if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions) {
            window.pdfjsLib.GlobalWorkerOptions.workerSrc =
                'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();

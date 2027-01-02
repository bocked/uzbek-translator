/* ============================================================================
   app.js — interfeys mantig'i
   ========================================================================== */
(function () {
    'use strict';

    var $ = function (id) { return document.getElementById(id); };
    var t = function (key, vars) {
        return window.I18N ? window.I18N.t(key, vars) : key;
    };
    var alpha = function (to) { return t('alpha.' + to); };
    var ZIP_NAME = {
        yangi: 'yangi-alifbo-fayllar.zip',
        eski: 'eski-lotin-fayllar.zip',
        kirill: 'kirill-alifbo-fayllar.zip'
    };
    var TARGETS = ['kirill', 'eski', 'yangi'];

    var KEY = {
        theme: 'yerlikoglon:theme:v1',
        mode: 'yerlikoglon:mode:v1',
        text: 'yerlikoglon:textopts:v1',
        hist: 'yerlikoglon:history:v1',
        histOff: 'yerlikoglon:histoff:v1'
    };
    var FROM_DIRS = ['auto', 'eski', 'kirill', 'yangi'];
    var TO_DIRS = ['yangi', 'eski', 'kirill'];
    var CORE_MODES = {
        'eski>yangi': 'lotin',
        'kirill>yangi': 'kirill',
        'yangi>eski': 'orqaga',
        'yangi>kirill': 'orqaga+kirillga',
        'eski>kirill': 'kirillga',
        'kirill>eski': 'eski'
    };

    function storeGet(key, fallback) {
        try {
            var raw = window.localStorage.getItem(key);
            return raw === null ? fallback : JSON.parse(raw);
        } catch (e) { return fallback; }
    }
    function storeSet(key, value) {
        try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode */ }
    }

    var DEFAULT_TEXT_OPTS = { links: true, apos: false, spaces: false, exceptions: '' };
    var textOpts = storeGet(KEY.text, DEFAULT_TEXT_OPTS) || {};
    var savedMode = storeGet(KEY.mode, null);
    var savedDir = { from: 'auto', to: 'yangi' };
    if (savedMode && typeof savedMode === 'object') {
        savedDir.from = FROM_DIRS.indexOf(savedMode.from) >= 0 ? savedMode.from : 'auto';
        savedDir.to = TO_DIRS.indexOf(savedMode.to) >= 0 ? savedMode.to : 'yangi';
    } else if (savedMode === 'kirill') savedDir = { from: 'kirill', to: 'yangi' };
    else if (savedMode === 'orqaga') savedDir = { from: 'yangi', to: 'eski' };
    else if (savedMode === 'lotin') savedDir = { from: 'eski', to: 'yangi' };

    var state = {
        from: savedDir.from,
        to: savedDir.to,
        keepLinks: textOpts.links !== false,
        aposFix: !!textOpts.apos,
        spacesFix: !!textOpts.spaces,
        exceptions: typeof textOpts.exceptions === 'string' ? textOpts.exceptions : '',
        theme: storeGet(KEY.theme, 'light') === 'dark' ? 'dark' : 'light',
        diff: false,
        noHistory: storeGet(KEY.histOff, false) === true
    };
    var MAX_FILE_BYTES = Convert.MAX_FILE_BYTES || 20 * 1024 * 1024;
    var MAX_FILE_MB = Math.round(MAX_FILE_BYTES / 1024 / 1024);
    var fileItems = [];
    var pending = 0;
    var worker = null;
    var workerBroken = false;
    var workerSeq = 0;
    var workerPending = {};
    var lastTextMeta = null;
    var zipTarget = 'yangi';
    var menuSeq = 0;
    var toastTimer = null;
    var histTimer = null;
    var pulseTimer = null;
    var syncLock = false;
    var justPasted = false;

    /* ------------------------------------------------------- matn tozalash */
    var APOS_ALL = /['\u2018\u2019\u02BB\u02BC\u0060\u00B4\u2032]/g;
    var APOS_STD = '\u02BC';

    function exceptionList() {
        return String(state.exceptions || '')
            .split(/[,\n;]+/)
            .map(function (s) { return s.trim(); })
            .filter(Boolean);
    }

    function protectOpts() {
        return { keepLinks: state.keepLinks, exceptions: exceptionList() };
    }

    function storeTextOpts() {
        storeSet(KEY.text, {
            links: state.keepLinks,
            apos: state.aposFix,
            spaces: state.spacesFix,
            exceptions: state.exceptions
        });
    }

    function cleanSegment(s) {
        if (state.aposFix) s = s.replace(APOS_ALL, APOS_STD);
        if (state.spacesFix) {
            s = s.replace(/\r\n?/g, '\n')
                .replace(/[ \t\u00A0]+/g, ' ')
                .replace(/ *\n */g, '\n')
                .replace(/\n{3,}/g, '\n\n')
                .replace(/^\n+|\n+$/g, '');
        }
        return s;
    }

    /* Tozalash faqat himoyalanmagan bo'laklarga qo'llanadi: URL, kod va
       istisnolar ichidagi apostrof/bo'shliqlar o'zgartirilmaydi. */
    function cleanText(s) {
        if (!state.aposFix && !state.spacesFix) return s;
        var ranges = AlifboCore.findProtectedRanges(s, protectOpts());
        if (!ranges.length) return cleanSegment(s);

        var out = '';
        var last = 0;
        for (var i = 0; i < ranges.length; i++) {
            var r = ranges[i];
            if (r.start > last) out += cleanSegment(s.slice(last, r.start));
            out += s.slice(r.start, r.end);
            last = r.end;
        }
        if (last < s.length) out += cleanSegment(s.slice(last));
        return out;
    }

    /* ---------------------------------------------------------- diff (farq) */
    var NEW_LETTER_RE = /[öşçğÖŞÇĞ]/;
    function escHtml(s) {
        return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    /* --- 6 ta yo'nalish: faqat alifbo-core qoidalaridan foydalanadi -------- */
    function convertSpan(text, core) {
        if (!core) {
            var identity = new Array(text.length);
            for (var i = 0; i < text.length; i++) identity[i] = i;
            return { out: text, map: identity };
        }
        if (core === 'orqaga+kirillga') {
            var a = AlifboCore.convertWithMap(text, 'orqaga');
            var b = AlifboCore.convertWithMap(a.out, 'kirillga');
            return AlifboCore.compose(a, b);
        }
        return AlifboCore.convertWithMap(text, core);
    }

    function convertTextMeta(text, core, opts) {
        if (!core) {
            var map = new Array(text.length);
            for (var i = 0; i < text.length; i++) map[i] = i;
            return { out: text, map: map, exceptions: 0, ranges: [] };
        }
        return AlifboCore.protectAndMap(text, function (seg) {
            return convertSpan(seg, core);
        }, opts);
    }

    function effectiveDir(source) {
        var from = state.from;
        if (from === 'auto') {
            var det = AlifboCore.detectAlphabet(source);
            from = (det.code === 'yangi' || det.code === 'kirill' || det.code === 'eski')
                ? det.code : 'eski';
        }
        return {
            from: from,
            to: state.to,
            core: (from === state.to) ? null : (CORE_MODES[from + '>' + state.to] || null)
        };
    }

    function buildDiff(source, out, meta) {
        if (!meta || !meta.map || meta.map.length !== out.length) return escHtml(out);
        var changed = new Array(out.length).fill(false);
        for (var k = 0; k < out.length; k++) {
            var si = meta.map[k];
            if (si === undefined || si < 0 || si >= source.length ||
                source.charAt(si) !== out.charAt(k)) {
                changed[k] = true;
            }
        }

        var html = '';
        var i = 0;
        while (i < out.length) {
            if (changed[i]) {
                var j = i;
                while (j < out.length && changed[j]) j++;
                var chunk = out.slice(i, j);
                html += '<mark class="' + (NEW_LETTER_RE.test(chunk) ? 'diff-hl' : 'diff-hl alt') + '">' +
                    escHtml(chunk) + '</mark>';
                i = j;
            } else {
                var k2 = i;
                while (k2 < out.length && !changed[k2]) k2++;
                html += escHtml(out.slice(i, k2));
                i = k2;
            }
        }
        return html + (out.slice(-1) === '\n' ? ' ' : '');
    }

    function countChanges(source, out, meta) {
        if (!meta || !meta.map || meta.map.length !== out.length) return 0;
        var n = 0;
        for (var k = 0; k < out.length; k++) {
            var si = meta.map[k];
            if (si === undefined || si < 0 || si >= source.length ||
                source.charAt(si) !== out.charAt(k)) {
                n++;
            }
        }
        return n;
    }

    /* ---------------------------------------------------------------- matn */
    function refresh() {
        var src = $('src');
        var dst = $('dst');
        var source = cleanText(src.value);
        var dir = effectiveDir(source);
        var meta = convertTextMeta(source, dir.core, protectOpts());
        var out = meta.out;
        lastTextMeta = meta;

        dst.value = out;
        if (state.diff) {
            $('diffView').innerHTML = buildDiff(source, out, meta);
        }

        var words = source.trim() ? source.trim().split(/\s+/).length : 0;
        var changed = out !== source;

        $('stats').innerHTML =
            '<b>' + out.length + '</b> ' + t('unit.char') + ' · <b>' + words + '</b> ' + t('unit.word') + ' · ' +
            (changed
                ? '<span class="ok">' + t('status.changed') + '</span>'
                : t('status.same'));

        $('srcCount').textContent = src.value.length + ' ' + t('unit.char');
        $('stats').hidden = !src.value.trim();
        $('sampleBtn').hidden = !!src.value.trim();

        var textSummary = $('textSummary');
        if (src.value.trim()) {
            textSummary.textContent = t('summary.line', {
                n: countChanges(source, out, meta),
                m: meta.exceptions || 0
            });
            textSummary.hidden = false;
        } else {
            textSummary.hidden = true;
        }

        $('outHint').textContent = t('out.' + dir.to);

        if (justPasted) {
            justPasted = false;
            if (out) pulseCopy();
        }
    }

    var debounce = null;
    function scheduleRefresh() {
        if (debounce) clearTimeout(debounce);
        /* katta hujjatlarda brauzer qotib qolmasligi uchun */
        var delay = $('src').value.length > 20000 ? 220 : 50;
        debounce = setTimeout(function () { debounce = null; refresh(); scheduleTextHistory(); }, delay);
    }

    /* --------------------------------------------------------------- toast */
    function toast(msg) {
        var t = $('toast');
        t.textContent = msg;
        t.classList.add('show');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2400);
    }

    function pulseCopy() {
        var b = $('copyBtn');
        b.classList.remove('pulse');
        void b.offsetWidth;
        b.classList.add('pulse');
        if (pulseTimer) clearTimeout(pulseTimer);
        pulseTimer = setTimeout(function () { b.classList.remove('pulse'); }, 1600);
    }

    /* ------------------------------------------------------------ yuklash */
    function download(blob, name) {
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        setTimeout(function () {
            URL.revokeObjectURL(url);
            if (a.parentNode) a.parentNode.removeChild(a);
        }, 2000);
    }

    function humanSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB';
        return (bytes / 1024 / 1024).toFixed(1) + ' MB';
    }

    function extLabel(name) {
        var m = /\.([a-z0-9]+)$/i.exec(name);
        return m ? m[1].toUpperCase() : 'FILE';
    }

    var DOWN_ICON = '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v12"/><path d="m7 11 5 5 5-5"/><path d="M4 18v.5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V18"/></svg>';
    var CARET_ICON = '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
    var MOON_ICON = '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z"/></svg>';
    var SUN_ICON = '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';

    /* ------------------------------------------------------------- tarix */
    function historyList() {
        if (state.noHistory) return [];
        var raw = storeGet(KEY.hist, []);
        return Array.isArray(raw) ? raw.slice(0, 10) : [];
    }

    function recordHistory(entry) {
        if (state.noHistory) return;
        var list = historyList();
        list.unshift({
            kind: entry.kind,
            label: entry.label,
            to: entry.to || '',
            chars: entry.chars || 0,
            text: entry.text || '',
            ts: Date.now()
        });
        storeSet(KEY.hist, list.slice(0, 10));
        renderHistory();
    }

    /* Matn o'girilishi faqat lokal tarixga yoziladi (serverga yuborilmaydi). */
    function recordTextHistory() {
        var text = $('src').value;
        var out = $('dst').value;
        if (!text.trim() || !out) return;
        var list = historyList();
        if (list[0] && list[0].text === text && list[0].to === state.to) return;
        recordHistory({
            kind: 'copy',
            label: text.slice(0, 90).replace(/\s+/g, ' '),
            to: state.to,
            chars: out.length,
            text: text
        });
    }

    function scheduleTextHistory() {
        if (histTimer) clearTimeout(histTimer);
        histTimer = setTimeout(function () { histTimer = null; recordTextHistory(); }, 900);
    }

    function syncHistoryToggle() {
        var b = $('histDisable');
        if (!b) return;
        b.setAttribute('aria-pressed', state.noHistory ? 'true' : 'false');
        b.textContent = t(state.noHistory ? 'hist.enable' : 'hist.disable');
    }

    function renderHistory() {
        syncHistoryToggle();
        var box = $('histList');
        box.innerHTML = '';
        var list = historyList();
        if (!list.length) {
            var empty = document.createElement('div');
            empty.className = 'hist-empty';
            empty.textContent = state.noHistory ? t('hist.offEmpty') : t('hist.empty');
            box.appendChild(empty);
            return;
        }
        var locale = (window.I18N && window.I18N.meta && window.I18N.meta[window.I18N.current].lang) || 'uz';
        var today = new Date().toDateString();

        list.forEach(function (e) {
            var item = document.createElement('div');
            item.className = 'hist-item';

            var body = document.createElement('div');
            body.className = 'hist-body';

            var top = document.createElement('div');
            top.className = 'hist-top';
            var kind = document.createElement('span');
            kind.className = 'hist-kind';
            kind.textContent = t('hist.kind.' + e.kind);
            var time = document.createElement('span');
            time.className = 'hist-time';
            var d = new Date(e.ts);
            time.textContent = d.toDateString() === today
                ? d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
                : d.toLocaleDateString(locale, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
            top.appendChild(kind);
            top.appendChild(time);

            var label = document.createElement('div');
            label.className = 'hist-label';
            label.textContent = e.label;
            label.title = e.label;

            var meta = document.createElement('div');
            meta.className = 'hist-meta';
            meta.textContent = (e.to ? alpha(e.to) : '') + (e.chars ? ' · ' + e.chars + ' ' + t('unit.char') : '');

            body.appendChild(top);
            body.appendChild(label);
            body.appendChild(meta);
            item.appendChild(body);

            if (e.text) {
                var restore = document.createElement('button');
                restore.type = 'button';
                restore.className = 'mini-btn';
                restore.textContent = t('hist.restore');
                restore.title = t('hist.restore');
                restore.addEventListener('click', function () {
                    $('src').value = e.text;
                    closeAllMenus();
                    $('histModal').close();
                    switchView('matn');
                    refresh();
                    $('src').focus();
                    toast(t('toast.restored'));
                });
                item.appendChild(restore);
            }
            box.appendChild(item);
        });
    }

    /* --------------------------------------------------- menyu (disclosure) */
    function menuTriggers(menu) {
        return Array.prototype.slice.call(
            document.querySelectorAll('[aria-controls="' + menu.id + '"]')
        );
    }

    function setMenu(menu, trigger, open) {
        menu.hidden = !open;
        menuTriggers(menu).forEach(function (t) {
            t.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
        if (open) {
            menu._opener = trigger;
            var first = menu.querySelector('button');
            if (first) first.focus();
        }
    }

    function toggleMenu(menu, trigger, e) {
        if (e) e.stopPropagation();
        var open = menu.hidden;
        closeAllMenus();
        setMenu(menu, trigger, open);
    }

    function closeAllMenus(opts) {
        var keepDd = opts && opts.keepDd;
        if (!keepDd && window.Dropdown && typeof window.Dropdown.closeAll === 'function') {
            window.Dropdown.closeAll();
        }
        Array.prototype.forEach.call(document.querySelectorAll('.dl-menu:not(.dd-menu)'), function (menu) {
            if (menu.hidden) return;
            var triggers = menuTriggers(menu);
            var opener = menu._opener && triggers.indexOf(menu._opener) !== -1
                ? menu._opener
                : triggers[0];
            var hadFocus = menu.contains(document.activeElement);
            menu.hidden = true;
            triggers.forEach(function (t) { t.setAttribute('aria-expanded', 'false'); });
            if (hadFocus && opener) opener.focus();
        });
    }

    function markCurrent(menu, to) {
        Array.prototype.forEach.call(menu.querySelectorAll('button[data-to]'), function (b) {
            if (b.getAttribute('data-to') === to) b.setAttribute('aria-current', 'true');
            else b.removeAttribute('aria-current');
        });
    }

    /* ---------------------------------------------------------- fayl qatori */
    function createRow(name, size) {
        var row = document.createElement('div');
        row.className = 'file';

        var ico = document.createElement('div');
        ico.className = 'fico';
        ico.textContent = extLabel(name);

        var meta = document.createElement('div');
        meta.className = 'fmeta';

        var fname = document.createElement('div');
        fname.className = 'fname';
        fname.textContent = name;

        var fsub = document.createElement('div');
        fsub.className = 'fsub';
        fsub.textContent = humanSize(size) + ' · ' + t('file.converting');

        var fdet = document.createElement('div');
        fdet.className = 'fdet';
        fdet.textContent = t('file.detecting');

        var fsum = document.createElement('div');
        fsum.className = 'fsum';
        fsum.hidden = true;

        meta.appendChild(fname);
        meta.appendChild(fsub);
        meta.appendChild(fsum);
        meta.appendChild(fdet);

        var spin = document.createElement('div');
        spin.className = 'spin';

        row.appendChild(ico);
        row.appendChild(meta);
        row.appendChild(spin);

        $('fileList').appendChild(row);
        return { row: row, fsub: fsub, fsum: fsum, fdet: fdet, spin: spin, fname: fname };
    }

    function detectionText(item) {
        var text = t('file.detected', { alpha: alpha(item.from) });
        if (item.guess) text += t('file.guess');
        if (item.chars !== undefined && item.chars !== null) {
            text += ' · ' + (item.words || 0) + ' ' + t('unit.word') +
                ' · ' + item.chars + ' ' + t('unit.char');
        }
        return text;
    }

    function renderRow(item, variant) {
        if (item.ref.spin.parentNode) item.ref.spin.parentNode.removeChild(item.ref.spin);
        item.ref.row.classList.remove('err');
        item.ref.fsub.className = 'fsub ok';
        var info = variant.parts ? t('file.parts', { n: variant.parts }) : t('file.noChange');
        item.ref.fsub.textContent =
            variant.outName + ' · ' + humanSize(variant.blob.size) + ' · ' + info;
        item.ref.fsum.textContent = t('summary.line', {
            n: variant.parts || 0,
            m: variant.exceptions || 0
        });
        item.ref.fsum.hidden = false;
        item.ref.fdet.textContent = detectionText(item);
        item.shownVariant = variant;
    }

    function markError(ref, message) {
        if (ref.spin.parentNode) ref.spin.parentNode.removeChild(ref.spin);
        ref.row.classList.add('err');
        ref.fsub.className = 'fsub bad';
        ref.fsub.textContent = message;
        if (ref.fsum) ref.fsum.hidden = true;
        ref.fdet.textContent = t('file.notDetected');
    }

    /* ------------------------------------------------ Web Worker konvertor */
    var WORKER_PATH = 'convert-worker.js';

    function failWorkerQueue(err) {
        var pendingJobs = workerPending;
        workerPending = {};
        Object.keys(pendingJobs).forEach(function (id) {
            try { pendingJobs[id].reject(err); } catch (e) { /* ignore */ }
        });
        if (worker) {
            try { worker.terminate(); } catch (e) { /* ignore */ }
            worker = null;
        }
    }

    function getWorker() {
        if (workerBroken || typeof Worker === 'undefined') return null;
        if (worker) return worker;
        try {
            worker = new Worker(WORKER_PATH);
        } catch (e) {
            workerBroken = true;
            worker = null;
            return null;
        }
        worker.onmessage = function (e) {
            var d = e.data || {};
            var job = workerPending[d.id];
            if (!job) return;
            delete workerPending[d.id];
            if (d.ok) {
                var res = d.result || {};
                var mime = res.kind === 'docx'
                    ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
                    : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
                job.resolve({
                    blob: new Blob([d.buffer], { type: mime }),
                    kind: res.kind,
                    from: res.from,
                    to: res.to,
                    mode: res.mode,
                    detected: res.detected,
                    changedParts: res.changedParts,
                    exceptions: res.exceptions || 0,
                    textChars: res.textChars || 0,
                    textWords: res.textWords || 0
                });
            } else {
                var err = new Error((d.error && d.error.message) || 'Konvertatsiya xatosi');
                if (d.error && d.error.code) err.code = d.error.code;
                job.reject(err);
            }
        };
        worker.onerror = function () {
            workerBroken = true;
            var err = new Error('Worker ishlamadi');
            err.workerFailure = true;
            failWorkerQueue(err);
        };
        return worker;
    }

    function convertInWorker(file, opts) {
        return file.arrayBuffer().then(function (buffer) {
            return new Promise(function (resolve, reject) {
                var w = getWorker();
                if (!w) {
                    var unavailable = new Error('Worker mavjud emas');
                    unavailable.workerFailure = true;
                    reject(unavailable);
                    return;
                }
                var id = ++workerSeq;
                workerPending[id] = { resolve: resolve, reject: reject };
                try {
                    w.postMessage({
                        id: id,
                        buffer: buffer,
                        mime: file.type || '',
                        to: opts.to,
                        keepLinks: opts.keepLinks,
                        exceptions: opts.exceptions || []
                    }, [buffer]);
                } catch (e) {
                    delete workerPending[id];
                    workerBroken = true;
                    var postErr = new Error('Worker ga yuborib bo\u02BBlmadi');
                    postErr.workerFailure = true;
                    reject(postErr);
                }
            });
        });
    }

    /* Og'ir konvertatsiya Web Worker'da; Worker ishlamasa asosiy oqimga
       qaytamiz (funksional zaxira). */
    function convertFile(file, opts) {
        if (workerBroken || typeof Worker === 'undefined') return Convert.convertBlob(file, opts);
        return convertInWorker(file, opts).catch(function (e) {
            if (!e || !e.workerFailure) throw e;
            return Convert.convertBlob(file, opts);
        });
    }

    function friendlyError(e) {
        if (e && e.code === 'TOO_BIG') return t('file.tooBig', { n: 1, max: MAX_FILE_MB });
        return e && e.message ? e.message : t('file.unknown');
    }

    /* ------------------------------------------- variantlar (kerak paytda) */
    function prepareVariant(item, to) {
        if (item.variants[to]) return Promise.resolve(item.variants[to]);
        if (item.pending[to]) return item.pending[to];

        var p = convertFile(item.file, {
            to: to,
            keepLinks: state.keepLinks,
            exceptions: exceptionList()
        })
            .then(function (res) {
                if (!item.from && res.detected) {
                    item.from = res.from;
                    item.guess = !res.detected.confident;
                    item.detected = res.detected;
                }
                item.words = res.textWords || 0;
                item.chars = res.textChars || 0;
                var variant = {
                    blob: res.blob,
                    outName: Convert.outputName(item.name, { to: res.to }),
                    parts: res.changedParts,
                    exceptions: res.exceptions || 0,
                    from: res.from,
                    detected: res.detected,
                    mode: res.mode
                };
                item.variants[to] = variant;
                delete item.pending[to];
                return variant;
            })
            .catch(function (e) {
                delete item.pending[to];
                throw e;
            });

        item.pending[to] = p;
        return p;
    }

    /* -------------------------------------------- har fayl uchun tugmalar */
    function addDownloadButtons(item) {
        if (item.dl) return;

        var group = document.createElement('div');
        group.className = 'dl-group';
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', t('dl.group'));

        var menuId = 'fileMenu' + (++menuSeq);

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn sm';
        btn.innerHTML = DOWN_ICON + ' ' + t('dl.btn');
        btn.title = t('tip.download');
        btn.setAttribute('aria-haspopup', 'true');
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-controls', menuId);
        btn.addEventListener('click', function (e) { toggleMenu(menu, btn, e); });

        var caret = document.createElement('button');
        caret.type = 'button';
        caret.className = 'btn sm caret';
        caret.setAttribute('aria-haspopup', 'true');
        caret.setAttribute('aria-expanded', 'false');
        caret.setAttribute('aria-controls', menuId);
        caret.setAttribute('aria-label', t('dl.caret'));
        caret.title = t('dl.caret');
        caret.innerHTML = CARET_ICON;

        var menu = document.createElement('div');
        menu.className = 'dl-menu';
        menu.id = menuId;
        menu.setAttribute('role', 'group');
        menu.setAttribute('aria-label', t('dl.menu'));
        menu.hidden = true;

        var options = {};
        TARGETS.forEach(function (to) {
            var b = document.createElement('button');
            b.type = 'button';
            b.textContent = t('alphaOption.' + to);
            b.setAttribute('data-to', to);
            b.addEventListener('click', function () {
                closeAllMenus();
                item.chosen = to;
                markCurrent(menu, to);
                downloadChosen(item);
            });
            options[to] = b;
            menu.appendChild(b);
        });

        caret.addEventListener('click', function (e) { toggleMenu(menu, caret, e); });

        group.appendChild(btn);
        group.appendChild(caret);
        group.appendChild(menu);
        item.ref.row.appendChild(group);

        item.dl = { group: group, btn: btn, caret: caret, menu: menu, options: options };
        markCurrent(menu, item.chosen);
    }

    function downloadChosen(item) {
        if (!item.dl) return;
        var btn = item.dl.btn;
        btn.disabled = true;

        prepareVariant(item, item.chosen)
            .then(function (v) {
                renderRow(item, v);
                download(v.blob, v.outName);
                toast(t('toast.download', { name: v.outName }));
                recordHistory({ kind: 'file', label: v.outName, to: item.chosen });
            })
            .catch(function (e) {
                toast(t('toast.fail', { msg: friendlyError(e) }));
            })
            .then(function () { btn.disabled = false; });
    }

    /* --------------------------------------------------------- fayl qo'shish */
    function goodItems() {
        return fileItems.filter(function (item) { return !item.error; });
    }

    function setBusy() {
        var busy = pending > 0;
        $('zipBtn').disabled = busy;
        $('zipMenuBtn').disabled = busy;
    }

    function updateFileFoot() {
        var n = goodItems().length;
        $('fileActions').hidden = n === 0;
        $('zipLabel').textContent = n
            ? t('zip.count', { n: n })
            : t('zip.default');
    }

    /* Til o'zgarganda allaqachon yaratilgan matnlar ham yangilanadi. */
    function applyLanguage() {
        applyTheme();
        refresh();
        renderHistory();
        updateFileFoot();

        fileItems.forEach(function (item) {
            if (item.shownVariant) {
                renderRow(item, item.shownVariant);
            } else if (item.error) {
                item.ref.fdet.textContent = t('file.notDetected');
            } else {
                item.ref.fsub.textContent = humanSize(item.size) + ' · ' + t('file.converting');
                if (item.ref.fsum) item.ref.fsum.hidden = true;
                item.ref.fdet.textContent = t('file.detecting');
            }
            if (!item.dl) return;
            item.dl.group.setAttribute('aria-label', t('dl.group'));
            item.dl.btn.innerHTML = DOWN_ICON + ' ' + t('dl.btn');
            item.dl.btn.title = t('tip.download');
            item.dl.caret.setAttribute('aria-label', t('dl.caret'));
            item.dl.caret.title = t('dl.caret');
            item.dl.menu.setAttribute('aria-label', t('dl.menu'));
            TARGETS.forEach(function (to) {
                item.dl.options[to].textContent = t('alphaOption.' + to);
            });
        });

        $('zipGroup').setAttribute('aria-label', t('zip.group'));
        $('zipMenuBtn').setAttribute('aria-label', t('zip.aria'));
        $('zipMenu').setAttribute('aria-label', t('zip.menuAria'));
        Array.prototype.forEach.call($('zipMenu').querySelectorAll('button[data-to]'), function (b) {
            b.textContent = t('alphaOption.' + b.getAttribute('data-to'));
        });
    }

    function switchView(view) {
        var tabs = document.querySelectorAll('.tabs button');
        Array.prototype.forEach.call(tabs, function (x) {
            var active = x.getAttribute('data-view') === view;
            x.classList.toggle('active', active);
            x.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        Array.prototype.forEach.call(document.querySelectorAll('.view'), function (v) {
            v.classList.toggle('active', v.id === 'view-' + view);
        });
        syncSetupState();
        closeAllMenus();
    }

    /* ------------------------------------------------------- tema / shrift */
    function applyTheme() {
        document.documentElement.setAttribute('data-theme', state.theme);
        var key = state.theme === 'dark' ? 'btn.themeLight' : 'btn.themeDark';
        var btn = $('themeBtn');
        btn.setAttribute('aria-pressed', state.theme === 'dark' ? 'true' : 'false');
        btn.setAttribute('aria-label', t(key));
        btn.setAttribute('title', t(key));
        $('themeIcon').innerHTML = state.theme === 'dark' ? SUN_ICON : MOON_ICON;
    }

    function setDiff(on, focus) {
        state.diff = on;
        var btn = $('diffBtn');
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.classList.toggle('active', on);
        document.querySelector('.diff-wrap').classList.toggle('diff-on', on);
        $('diffView').hidden = !on;
        $('diffView').setAttribute('aria-hidden', on ? 'false' : 'true');
        if (on) refresh();
        else if (focus) $('dst').focus();
    }

    /* Yo'nalish faqat matn uchun: Fayl ko'rinishida yoki fayl yuklanganida
       uni ko'rinishdan faolsizlantiramiz (aria + disabled + CSS). */
    function syncSetupState() {
        var active = document.querySelector('.tabs button.active');
        var view = active ? active.getAttribute('data-view') : 'matn';
        var muted = view === 'fayl' || fileItems.length > 0;
        var setup = document.querySelector('.setup');

        setup.classList.toggle('is-muted', muted);
        Array.prototype.forEach.call(setup.querySelectorAll('button, input'), function (el) {
            el.disabled = muted;
            if (muted) el.setAttribute('aria-disabled', 'true');
            else el.removeAttribute('aria-disabled');
        });
    }

    function addFile(file) {
        var item = {
            file: file,
            name: file.name,
            size: file.size,
            ref: createRow(file.name, file.size),
            variants: {},
            pending: {},
            chosen: 'yangi',
            from: null,
            guess: false,
            detected: null,
            error: null,
            dl: null
        };
        fileItems.push(item);
        syncSetupState();

        pending++;
        setBusy();

        return prepareVariant(item, 'yangi')
            .then(function (v) {
                item.from = v.from;
                item.guess = !v.detected.confident;
                item.detected = v.detected;
                renderRow(item, v);
                addDownloadButtons(item);
            })
            .catch(function (e) {
                item.error = friendlyError(e);
                markError(item.ref, item.error);
            })
            .then(function () {
                pending--;
                setBusy();
                updateFileFoot();
            });
    }

    function addFiles(list) {
        var all = Array.prototype.slice.call(list || []);
        if (!all.length) return;

        var files = [];
        var skipped = 0;
        var tooBig = 0;
        all.forEach(function (f) {
            if (!/\.(docx|xlsx)$/i.test(f.name)) skipped++;
            else if (f.size > MAX_FILE_BYTES) tooBig++;
            else files.push(f);
        });
        var warnings = [];
        if (skipped) warnings.push(t('file.skipped', { n: skipped }));
        if (tooBig) warnings.push(t('file.tooBig', { n: tooBig, max: MAX_FILE_MB }));
        if (warnings.length) toast(warnings.join(' · '));
        if (!files.length) return;

        var done = 0;
        files.forEach(function (f) {
            addFile(f).then(function () {
                done++;
                if (done === files.length && goodItems().length) {
                    toast(t('file.ready', { n: goodItems().length }));
                }
            });
        });
    }

    /* -------------------------------------------------------------- ZIP */
    function zipNow(to) {
        var items = goodItems();
        if (!items.length) return;

        closeAllMenus();
        zipTarget = to;
        markCurrent($('zipMenu'), to);

        var btn = $('zipBtn');
        var caret = $('zipMenuBtn');
        var label = $('zipLabel');
        btn.disabled = true;
        caret.disabled = true;
        label.textContent = t('zip.packing');

        var chain = Promise.resolve();
        var variants = [];
        items.forEach(function (item) {
            chain = chain.then(function () {
                return prepareVariant(item, to).then(function (v) { variants.push(v); });
            });
        });

        chain
            .then(async function () {
                var used = {};
                var entries = [];
                for (var i = 0; i < variants.length; i++) {
                    var nm = variants[i].outName;
                    if (used[nm]) {
                        var dot = nm.lastIndexOf('.');
                        nm = (dot > 0 ? nm.slice(0, dot) : nm) + '_' + (i + 1) + (dot > 0 ? nm.slice(dot) : '');
                    }
                    used[nm] = true;

                    var ab = await variants[i].blob.arrayBuffer();
                    entries.push({ name: nm, _data: new Uint8Array(ab), extAttr: 0 });
                }
                var buf = await ZipLite.zipWrite(entries);
                download(new Blob([buf], { type: 'application/zip' }), ZIP_NAME[to]);
                toast(t('toast.zipReady', { name: alpha(to) }));
                recordHistory({ kind: 'zip', label: ZIP_NAME[to], to: to });
            })
            .catch(function (e) {
                toast(t('toast.zipFail', { msg: friendlyError(e) }));
            })
            .then(function () {
                btn.disabled = false;
                caret.disabled = false;
                updateFileFoot();
            });
    }

    /* ------------------------------------------ matn asboblari / tezkorlar */
    function copyResult() {
        var text = $('dst').value;
        if (!text) { toast(t('toast.copyEmpty')); return; }

        function done() {
            toast(t('toast.copied'));
            recordHistory({ kind: 'copy', label: text.slice(0, 90).replace(/\s+/g, ' '),
                to: state.to, chars: text.length, text: text });
        }
        function fallback() {
            var tmp = document.createElement('textarea');
            tmp.value = text;
            tmp.setAttribute('readonly', '');
            tmp.style.cssText = 'position:fixed;left:-9999px;top:0';
            document.body.appendChild(tmp);
            tmp.select();
            try { document.execCommand('copy'); done(); }
            catch (e) { toast(t('toast.copyFail')); }
            document.body.removeChild(tmp);
        }

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done).catch(fallback);
        } else {
            fallback();
        }
    }

    function clearText() {
        $('src').value = '';
        refresh();
        $('src').focus();
    }

    function doPaste() {
        if (!navigator.clipboard || !navigator.clipboard.readText) {
            $('src').focus();
            toast(t('toast.pasteHint'));
            return;
        }
        navigator.clipboard.readText().then(function (text) {
            if (!text) { toast(t('toast.copyEmpty')); return; }
            var ta = $('src');
            ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end');
            ta.focus();
            justPasted = true;
            refresh();
            recordTextHistory();
            toast(t('toast.pasted'));
        }).catch(function () {
            $('src').focus();
            toast(t('toast.pasteHint'));
        });
    }

    function downloadTxt() {
        var text = $('dst').value;
        if (!text) { toast(t('toast.copyEmpty')); return; }
        var to = state.to;
        var name = ({ yangi: 'yangi-alifbo', eski: 'eski-lotin', kirill: 'kirill' }[to] || 'yangi-alifbo') + '-matn.txt';
        download(new Blob(['\uFEFF' + text], { type: 'text/plain;charset=utf-8' }), name);
        toast(t('toast.download', { name: name }));
        recordHistory({ kind: 'txt', label: name, to: to, chars: text.length, text: text });
    }

    /* --------------------------------------------------------------- init */
    function init() {
        /* --- matn --- */
        $('src').addEventListener('input', function (e) {
            if (e && /^insertFromPaste/.test(e.inputType || '')) justPasted = true;
            scheduleRefresh();
        });

        $('fromSel').value = state.from;
        $('toSel').value = state.to;

        function saveDir() {
            state.from = $('fromSel').value;
            state.to = $('toSel').value;
            storeSet(KEY.mode, { from: state.from, to: state.to });
            refresh();
            recordTextHistory();
        }
        $('fromSel').addEventListener('change', saveDir);
        $('toSel').addEventListener('change', saveDir);

        $('swapDirBtn').addEventListener('click', function () {
            var from = $('fromSel').value;
            var to = $('toSel').value;
            var src = $('src');
            var out = $('dst').value;

            if (from === 'auto') {
                var det = AlifboCore.detectAlphabet(cleanText(src.value)).code;
                var prev = (det === 'eski' || det === 'kirill' || det === 'yangi') ? det : 'eski';
                $('toSel').value = (prev === to) ? (to === 'eski' ? 'kirill' : 'eski') : prev;
            } else {
                $('fromSel').value = to;
                $('toSel').value = from;
            }
            if (out) src.value = out;
            saveDir();
        });

        $('settingsBtn').addEventListener('click', function (e) {
            toggleMenu($('settingsMenu'), this, e);
        });

        $('optLinks').checked = state.keepLinks;
        $('optApos').checked = state.aposFix;
        $('optSpaces').checked = state.spacesFix;
        $('optExceptions').value = state.exceptions;
        $('optLinks').addEventListener('change', function () {
            state.keepLinks = this.checked;
            storeTextOpts();
            refresh();
        });
        $('optApos').addEventListener('change', function () {
            state.aposFix = this.checked;
            storeTextOpts();
            refresh();
        });
        $('optSpaces').addEventListener('change', function () {
            state.spacesFix = this.checked;
            storeTextOpts();
            refresh();
        });
        $('optExceptions').addEventListener('input', function () {
            state.exceptions = this.value;
            storeTextOpts();
            scheduleRefresh();
        });

        $('pasteBtn').addEventListener('click', doPaste);
        $('copyBtn').addEventListener('click', copyResult);
        $('txtBtn').addEventListener('click', downloadTxt);

        /* Ö Ş Ç Ğ tugmalari: bir bosishda belgi qo'shiladi, popover .open orqali
           (hover ga bog'liq emas), aria-expanded holati yangilanadi. */
        var letterWrap = null;
        function closeLetterPop() {
            if (letterWrap) {
                letterWrap.classList.remove('open');
                var key = letterWrap.querySelector('.letter-key');
                if (key) {
                    key.classList.remove('open');
                    key.setAttribute('aria-expanded', 'false');
                }
                letterWrap = null;
            }
        }
        Array.prototype.forEach.call(document.querySelectorAll('.letter-key'), function (key) {
            key.addEventListener('click', function () {
                var wrap = key.closest('.key-wrap');
                var alreadyOpen = (wrap === letterWrap);
                closeLetterPop();
                /* tugmalar matnga hech narsa qo'shmaydi: faqat info-tooltip */
                if (alreadyOpen) return;
                letterWrap = wrap;
                wrap.classList.add('open');
                key.classList.add('open');
                key.setAttribute('aria-expanded', 'true');
            });
        });
        document.addEventListener('click', function (e) {
            if (!e.target.closest('.key-wrap')) closeLetterPop();
        });

        $('sampleBtn').addEventListener('click', function () {
            var ta = $('src');
            if (ta.value.trim()) return;
            ta.value = "O'zbekiston, shahar, choy, g'alaba";
            ta.focus();
            ta.setSelectionRange(ta.value.length, ta.value.length);
            refresh();
            scheduleTextHistory();
        });

        $('diffBtn').addEventListener('click', function () { setDiff(!state.diff, true); });

        $('dst').addEventListener('scroll', function () {
            if (syncLock) return;
            syncLock = true;
            $('diffView').scrollTop = this.scrollTop;
            $('diffView').scrollLeft = this.scrollLeft;
            syncLock = false;
        });
        $('diffView').addEventListener('scroll', function () {
            if (syncLock) return;
            syncLock = true;
            $('dst').scrollTop = this.scrollTop;
            $('dst').scrollLeft = this.scrollLeft;
            syncLock = false;
        });

        $('themeBtn').addEventListener('click', function () {
            state.theme = state.theme === 'dark' ? 'light' : 'dark';
            storeSet(KEY.theme, state.theme);
            applyTheme();
        });

        $('historyBtn').addEventListener('click', function () {
            renderHistory();
            $('histModal').showModal();
        });
        $('histClose').addEventListener('click', function () { $('histModal').close(); });
        $('histDisable').addEventListener('click', function () {
            state.noHistory = !state.noHistory;
            storeSet(KEY.histOff, state.noHistory);
            if (state.noHistory) storeSet(KEY.hist, []);
            renderHistory();
        });
        $('histClear').addEventListener('click', function () {
            storeSet(KEY.hist, []);
            renderHistory();
            toast(t('toast.histCleared'));
        });
        $('histModal').addEventListener('click', function (e) {
            if (e.target === this) this.close();
        });

        $('swapBtn').addEventListener('click', function () {
            var out = $('dst').value;
            if (!out) return;
            $('src').value = out;
            refresh();
            recordTextHistory();
            toast(t('toast.swapped'));
        });

        $('clearBtn').addEventListener('click', clearText);

        /* --- tablar --- */
        Array.prototype.forEach.call(document.querySelectorAll('.tabs button'), function (b) {
            b.addEventListener('click', function () { switchView(b.getAttribute('data-view')); });
        });

        /* --- fayllar --- */
        var drop = $('drop');
        var input = $('fileInput');

        ['dragenter', 'dragover'].forEach(function (ev) {
            drop.addEventListener(ev, function (e) {
                e.preventDefault();
                e.stopPropagation();
                drop.classList.add('over');
            });
        });

        ['dragleave', 'dragend'].forEach(function (ev) {
            drop.addEventListener(ev, function () {
                drop.classList.remove('over');
            });
        });

        drop.addEventListener('drop', function (e) {
            e.preventDefault();
            e.stopPropagation();
            drop.classList.remove('over');
            addFiles(e.dataTransfer.files);
        });

        input.addEventListener('change', function () {
            addFiles(input.files);
            input.value = '';
        });

        $('clearFiles').addEventListener('click', function () {
            closeAllMenus();
            fileItems = [];
            $('fileList').innerHTML = '';
            updateFileFoot();
            syncSetupState();
        });

        $('zipBtn').addEventListener('click', function (e) {
            toggleMenu($('zipMenu'), this, e);
        });

        $('zipMenuBtn').addEventListener('click', function (e) {
            toggleMenu($('zipMenu'), this, e);
        });

        $('zipMenu').addEventListener('click', function (e) {
            var b = e.target.closest('button[data-to]');
            if (!b) return;
            zipNow(b.getAttribute('data-to'));
        });

        /* --- til tanlash (header) --- */
        $('langBtn').addEventListener('click', function (e) {
            toggleMenu($('langMenu'), this, e);
        });
        $('langMenu').addEventListener('click', function (e) {
            var b = e.target.closest('button[data-lang]');
            if (!b) return;
            window.I18N.set(b.getAttribute('data-lang'));
            closeAllMenus();
        });
        document.addEventListener('i18n:change', applyLanguage);

        document.addEventListener('click', function (e) {
            if (e.target.closest('.dd-field')) {
                closeAllMenus({ keepDd: true });
                return;
            }
            if (!e.target.closest('.dl-group, .lang, .settings')) closeAllMenus();
        });
        document.addEventListener('keydown', function (e) {
            var k = (e.key || '').toLowerCase();

            if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key === 'Enter') {
                e.preventDefault();
                if (debounce) { clearTimeout(debounce); debounce = null; refresh(); }
                copyResult();
                return;
            }

            if (e.key === 'Escape') {
                closeLetterPop();
                if ($('histModal').open) return;
                var hadMenu = !!document.querySelector('.dl-menu:not([hidden])');
                closeAllMenus();
                if (hadMenu) return;
                var active = document.querySelector('.tabs button.active');
                if ((!active || active.getAttribute('data-view') === 'matn') && $('src').value) {
                    clearText();
                }
                return;
            }

            if ((e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey) {
                if (k === 'c') { e.preventDefault(); copyResult(); }
                else if (k === 'v') { e.preventDefault(); doPaste(); }
            }
        });

        /* butun ekran bo'ylab drag & drop (.docx / .xlsx) */
        var dragDepth = 0;
        function hasFiles(e) {
            var dt = e.dataTransfer;
            return !!(dt && dt.types && Array.prototype.indexOf.call(dt.types, 'Files') !== -1);
        }
        window.addEventListener('dragenter', function (e) {
            if (!hasFiles(e)) return;
            e.preventDefault();
            dragDepth++;
            document.body.classList.add('drag-over');
        });
        window.addEventListener('dragover', function (e) {
            e.preventDefault();
            if (hasFiles(e)) document.body.classList.add('drag-over');
        });
        window.addEventListener('dragleave', function (e) {
            if (!hasFiles(e)) return;
            dragDepth = Math.max(0, dragDepth - 1);
            if (!dragDepth) document.body.classList.remove('drag-over');
        });
        window.addEventListener('drop', function (e) {
            e.preventDefault();
            dragDepth = 0;
            document.body.classList.remove('drag-over');
            if (!e.dataTransfer || !e.dataTransfer.files || !e.dataTransfer.files.length) return;
            switchView('fayl');
            addFiles(e.dataTransfer.files);
        });

        applyTheme();
        syncHistoryToggle();
        setDiff(false);
        markCurrent($('zipMenu'), zipTarget);
        updateFileFoot();
        syncSetupState();
        refresh();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();

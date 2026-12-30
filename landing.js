/* ============================================================================
   landing.js — SEO landing sahifalaridagi qisqa konvertor va umumiy boshqaruv
   ----------------------------------------------------------------------------
   Matn o'girish AlifboCore orqali, .docx o'girish Convert orqali bajariladi.
   Sahifada faqat kerakli qismlar bo'lsa, o'sha qism ishga tushadi.
   ========================================================================== */
(function () {
    'use strict';

    var $ = function (id) { return document.getElementById(id); };
    var t = function (key, vars) {
        return window.I18N ? window.I18N.t(key, vars) : key;
    };

    var THEME_KEY = 'yerlikoglon:theme:v1';
    var MOON_ICON = '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z"/></svg>';
    var SUN_ICON = '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';

    var refreshers = [];

    /* --------------------------------------------------------------- tema */
    function currentTheme() {
        return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    }

    function saveTheme(theme) {
        try { window.localStorage.setItem(THEME_KEY, JSON.stringify(theme)); } catch (e) { /* private mode */ }
    }

    function syncThemeBtn() {
        var btn = $('themeBtn');
        var icon = $('themeIcon');
        if (!btn || !icon) return;
        var dark = currentTheme() === 'dark';
        var label = t(dark ? 'btn.themeLight' : 'btn.themeDark');
        btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
        btn.setAttribute('aria-label', label);
        btn.setAttribute('title', label);
        icon.innerHTML = dark ? SUN_ICON : MOON_ICON;
    }

    function initTheme() {
        var btn = $('themeBtn');
        if (!btn) return;
        btn.addEventListener('click', function () {
            var next = currentTheme() === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', next);
            saveTheme(next);
            syncThemeBtn();
        });
    }

    /* ------------------------------------------------------------ til menyusi */
    function closeLangMenu() {
        var btn = $('langBtn');
        var menu = $('langMenu');
        if (!btn || !menu) return;
        menu.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
    }

    function initLangMenu() {
        var btn = $('langBtn');
        var menu = $('langMenu');
        if (!btn || !menu) return;
        btn.addEventListener('click', function (e) {
            e.stopPropagation();
            var open = menu.hidden;
            closeLangMenu();
            if (open) {
                menu.hidden = false;
                btn.setAttribute('aria-expanded', 'true');
            }
        });
        menu.addEventListener('click', function (e) {
            var b = e.target.closest('button[data-lang]');
            if (!b) return;
            if (window.I18N) window.I18N.set(b.getAttribute('data-lang'));
            closeLangMenu();
            btn.focus();
        });
        document.addEventListener('click', function (e) {
            if (!menu.hidden && !e.target.closest('.lang')) closeLangMenu();
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && !menu.hidden) {
                closeLangMenu();
                btn.focus();
            }
        });
    }

    /* ----------------------------------------------------------- matn vositasi */
    function initTextTool() {
        var src = $('landingSrc');
        var dst = $('landingDst');
        var modeSel = $('landingMode');
        var status = $('landingStatus');
        var srcCount = $('landingSrcCount');
        var outHint = $('landingOutHint');
        if (!src || !dst || !modeSel || !window.AlifboCore) return;

        var copyBtn = $('landingCopy');
        var clearBtn = $('landingClear');
        var swapBtn = $('landingSwap');
        var sampleBtn = $('landingSample');

        function setStatus(msg, tone) {
            if (!status) return;
            status.textContent = msg || '';
            status.className = 'lt-status' + (tone ? ' ' + tone : '');
        }

        function selectedOption() {
            return modeSel.options[modeSel.selectedIndex] || modeSel.options[0];
        }

        function syncOutHint() {
            var opt = selectedOption();
            var key = opt && opt.getAttribute('data-out-key');
            if (outHint && key) outHint.textContent = t(key);
        }

        function syncCount() {
            if (srcCount) srcCount.textContent = src.value.length + ' ' + t('unit.char');
        }

        function run() {
            var text = src.value;
            dst.value = text ? window.AlifboCore.convertTextSafe(text, modeSel.value, { keepLinks: true }) : '';
            syncCount();
            syncOutHint();
            if (sampleBtn) sampleBtn.hidden = !!text.trim();
        }

        function copyResult() {
            var text = dst.value;
            if (!text) {
                setStatus(t('toast.copyEmpty'), 'bad');
                return;
            }
            function done(ok) {
                setStatus(t(ok ? 'toast.copied' : 'toast.copyFail'), ok ? 'ok' : 'bad');
            }
            function fallback() {
                try {
                    dst.focus();
                    dst.select();
                    done(document.execCommand('copy'));
                } catch (e) {
                    done(false);
                }
            }
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
            } else {
                fallback();
            }
        }

        src.addEventListener('input', function () {
            setStatus('');
            run();
        });
        modeSel.addEventListener('change', function () {
            setStatus('');
            run();
        });

        if (sampleBtn) {
            sampleBtn.addEventListener('click', function () {
                if (src.value.trim()) { src.focus(); return; }
                src.value = sampleBtn.getAttribute('data-sample') || "O'zbekiston, shahar, choy, g'alaba";
                setStatus('');
                run();
                src.focus();
            });
        }
        if (copyBtn) copyBtn.addEventListener('click', copyResult);
        if (swapBtn) {
            swapBtn.addEventListener('click', function () {
                if (!dst.value) return;
                var opt = selectedOption();
                var rev = opt && opt.getAttribute('data-reverse');
                var next = rev ? modeSel.querySelector('option[value="' + rev + '"]') : null;
                if (next) modeSel.value = rev;
                src.value = dst.value;
                setStatus(t('toast.swapped'), 'ok');
                run();
                src.focus();
            });
        }
        if (clearBtn) {
            clearBtn.addEventListener('click', function () {
                src.value = '';
                dst.value = '';
                setStatus('');
                run();
                src.focus();
            });
        }

        run();
        refreshers.push(function () {
            syncCount();
            syncOutHint();
        });
    }

    /* ----------------------------------------------------------- docx vositasi */
    function initDocxTool() {
        var tool = $('landingDocx');
        var input = $('landingFile');
        var drop = $('landingDrop');
        var status = $('landingStatus');
        var result = $('landingResult');
        var nameEl = $('landingResultName');
        var infoEl = $('landingResultInfo');
        var link = $('landingDownload');
        if (!tool || !input || !drop || !window.Convert) return;

        var MAX = window.Convert.MAX_FILE_BYTES || 20 * 1024 * 1024;
        var MAX_MB = Math.round(MAX / 1024 / 1024);
        var blobUrl = null;
        var lastParts = null;

        function setStatus(msg, tone) {
            if (!status) return;
            status.textContent = msg || '';
            status.className = 'lt-status' + (tone ? ' ' + tone : '');
        }

        function clearResult() {
            if (result) result.hidden = true;
            if (link) link.removeAttribute('href');
            if (blobUrl) {
                URL.revokeObjectURL(blobUrl);
                blobUrl = null;
            }
            lastParts = null;
        }

        function tooBigMessage() {
            return t('file.tooBig', { n: 1, max: MAX_MB });
        }

        function showResult(out, fileName) {
            if (!result || !link || !nameEl) return;
            clearResult();
            blobUrl = URL.createObjectURL(out.blob);
            link.href = blobUrl;
            link.setAttribute('download', fileName);
            nameEl.textContent = fileName;
            lastParts = out.changedParts || 0;
            if (infoEl) infoEl.textContent = t('file.parts', { n: lastParts });
            result.hidden = false;
        }

        function handleFile(file) {
            if (!file) return;
            clearResult();
            if (!/\.docx$/i.test(file.name)) {
                setStatus(t('dx.bad'), 'bad');
                return;
            }
            if (file.size > MAX) {
                setStatus(tooBigMessage(), 'bad');
                return;
            }
            setStatus(t('file.converting'), '');
            input.disabled = true;
            window.Convert.convertBlob(file, { to: 'yangi' })
                .then(function (out) {
                    var outName = window.Convert.outputName(file.name, { to: 'yangi' });
                    showResult(out, outName);
                    setStatus(t('file.ready', { n: 1 }), 'ok');
                })
                .catch(function (err) {
                    if (err && (err.code === 'TOO_BIG' || err.message === 'TOO_BIG')) {
                        setStatus(tooBigMessage(), 'bad');
                        return;
                    }
                    var text = String((err && err.message) || '');
                    if (/docx|Faylni ochib|qabul qilinadi/i.test(text)) {
                        setStatus(t('dx.bad'), 'bad');
                        return;
                    }
                    setStatus(t('toast.fail', { msg: t('file.unknown') }), 'bad');
                })
                .then(function () {
                    input.disabled = false;
                });
        }

        input.addEventListener('change', function () {
            var file = input.files && input.files[0];
            input.value = '';
            handleFile(file);
        });

        ['dragenter', 'dragover'].forEach(function (ev) {
            drop.addEventListener(ev, function (e) {
                e.preventDefault();
                drop.classList.add('over');
            });
        });
        ['dragleave', 'dragend'].forEach(function (ev) {
            drop.addEventListener(ev, function () { drop.classList.remove('over'); });
        });
        drop.addEventListener('drop', function (e) {
            e.preventDefault();
            drop.classList.remove('over');
            handleFile(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]);
        });

        refreshers.push(function () {
            if (lastParts !== null && infoEl) infoEl.textContent = t('file.parts', { n: lastParts });
        });
    }

    function init() {
        initTheme();
        initLangMenu();
        initTextTool();
        initDocxTool();
        syncThemeBtn();
        document.addEventListener('i18n:change', function () {
            syncThemeBtn();
            refreshers.forEach(function (fn) { fn(); });
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();

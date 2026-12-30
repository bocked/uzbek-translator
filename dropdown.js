/* Standart <select> o'rniga sayt dizaynidagi custom dropdown.
   Asl <select> elementi saqlanadi: mavjud JS (.value, change) va i18n ishlayveradi. */
(function () {
    'use strict';

    var instances = [];
    var opened = null;

    function closeAll(except) {
        instances.forEach(function (dd) {
            if (dd !== except && dd.isOpen()) dd.close(false);
        });
        opened = null;
    }

    function initOne(sel) {
        if (!sel || sel.getAttribute('data-dd') === '1') return;
        var field = sel.closest('.dir-field') || sel.parentElement;
        if (!field) return;
        sel.setAttribute('data-dd', '1');
        field.classList.add('dd-field');

        var id = sel.id || ('dd-' + instances.length);
        var trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'dd-btn';
        trigger.id = id + '-btn';
        trigger.setAttribute('aria-haspopup', 'listbox');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.setAttribute('aria-controls', id + '-menu');
        if (sel.getAttribute('aria-label')) trigger.setAttribute('aria-label', sel.getAttribute('aria-label'));

        var valueEl = document.createElement('span');
        valueEl.className = 'dd-value';
        trigger.appendChild(valueEl);

        var menu = document.createElement('div');
        menu.className = 'dl-menu dd-menu';
        menu.id = id + '-menu';
        menu.setAttribute('role', 'listbox');
        menu.setAttribute('aria-labelledby', trigger.id);
        menu.hidden = true;

        var items = [];
        Array.prototype.forEach.call(sel.options, function (opt, i) {
            var item = document.createElement('button');
            item.type = 'button';
            item.className = 'dd-opt';
            item.setAttribute('role', 'option');
            item.id = id + '-opt-' + i;
            item.setAttribute('tabindex', '-1');
            item.setAttribute('data-value', opt.value);
            item.textContent = opt.textContent;
            item.addEventListener('click', function () { choose(i); });
            menu.appendChild(item);
            items.push(item);
        });

        sel.hidden = true;
        sel.setAttribute('tabindex', '-1');
        field.insertBefore(trigger, sel);
        field.appendChild(menu);

        var active = -1;

        function sync() {
            var idx = sel.selectedIndex;
            var opt = sel.options[idx];
            valueEl.textContent = opt ? opt.textContent : '';
            items.forEach(function (item, i) {
                if (i === idx) item.setAttribute('aria-selected', 'true');
                else item.removeAttribute('aria-selected');
            });
        }

        function setActive(i) {
            if (!items.length) return;
            active = (i + items.length) % items.length;
            items.forEach(function (item, k) {
                item.tabIndex = k === active ? 0 : -1;
            });
            items[active].focus();
        }

        function choose(i) {
            var opt = sel.options[i];
            if (!opt) return;
            sel.value = opt.value;
            close(false);
            trigger.focus();
            sel.dispatchEvent(new Event('change', { bubbles: true }));
        }

        var dd = {
            isOpen: function () { return !menu.hidden; },
            open: function (focusIndex) {
                closeAll(dd);
                sync();
                menu.hidden = false;
                trigger.setAttribute('aria-expanded', 'true');
                opened = dd;
                var start = focusIndex === undefined ? sel.selectedIndex : focusIndex;
                setActive(start < 0 ? 0 : start);
            },
            close: function (focusTrigger) {
                if (menu.hidden) return;
                menu.hidden = true;
                trigger.setAttribute('aria-expanded', 'false');
                if (opened === dd) opened = null;
                if (focusTrigger) trigger.focus();
            },
            sync: sync
        };

        trigger.addEventListener('click', function () {
            if (dd.isOpen()) dd.close(false);
            else dd.open();
        });

        trigger.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                dd.open(e.key === 'ArrowUp' ? items.length - 1 : sel.selectedIndex);
            } else if (e.key === 'Escape' && dd.isOpen()) {
                e.preventDefault();
                dd.close(false);
            }
        });

        menu.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActive(active + 1);
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActive(active - 1);
            } else if (e.key === 'Home') {
                e.preventDefault();
                setActive(0);
            } else if (e.key === 'End') {
                e.preventDefault();
                setActive(items.length - 1);
            } else if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                choose(active);
            } else if (e.key === 'Escape') {
                e.preventDefault();
                dd.close(true);
            } else if (e.key === 'Tab') {
                dd.close(false);
            }
        });

        /* Dasturiy .value = ... o'zgarishlarida ham ko'rinish yangilanadi. */
        var nativeDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
        if (nativeDesc && nativeDesc.get && nativeDesc.set) {
            Object.defineProperty(sel, 'value', {
                get: function () { return nativeDesc.get.call(this); },
                set: function (v) { nativeDesc.set.call(this, v); sync(); }
            });
        }

        document.addEventListener('i18n:change', sync);
        instances.push(dd);
        sync();
    }

    function init() {
        Array.prototype.forEach.call(document.querySelectorAll('select.dir-select'), initOne);
    }

    document.addEventListener('click', function (e) {
        if (opened && !e.target.closest('.dd-field')) closeAll(null);
    });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && opened) closeAll(null);
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    window.Dropdown = { init: init, closeAll: function () { closeAll(null); } };
})();

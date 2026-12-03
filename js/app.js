/* Page controller: reads the forms, calls decimal.js, prints the results. */
(function () {
    'use strict';
    const m = globalThis.Decimal32Machine;

    function add(out, tag, text) {
        const e = document.createElement(tag);
        e.textContent = text;
        out.append(e);
        return e;
    }
    function list(out, title, items) {
        add(out, 'h4', title);
        const ol = document.createElement('ol');
        items.forEach(s => add(ol, 'li', s));
        out.append(ol);
    }
    function show(out, raw) {
        const d = m.describe(raw);
        add(out, 'p', 'Binary (sign | combination | exponent | declets): ' + d.binary);
        add(out, 'p', 'Hexadecimal: ' + d.hex);
        add(out, 'p', 'Decimal: ' + d.decimal + '   (' + d.type + ')');
    }
    function table(out, head, rows) {
        const t = document.createElement('table');
        t.border = 1;
        [head, ...rows].forEach((row, i) => {
            const tr = document.createElement('tr');
            row.forEach(v => add(tr, i ? 'td' : 'th', v));
            t.append(tr);
        });
        out.append(t);
    }
    function bind(id, handler) {
        const form = document.getElementById(id), out = document.getElementById(id + '-result');
        form.addEventListener('submit', e => {
            e.preventDefault();
            out.replaceChildren();
            try { handler(Object.fromEntries(new FormData(form)), out); }
            catch (err) { add(out, 'p', 'Error: ' + err.message); }
        });
    }

    bind('convert', (v, out) => {
        const r = m.encode(m.parse(v.value));
        show(out, r.raw);
        list(out, 'Steps', r.steps);
    });

    bind('round', (v, out) => {
        const r = m.roundPlaces(v.value, Number(v.base), v.count, v.kind);
        add(out, 'p', r.explanation);
        const bin = v.base === '2';
        table(out, bin ? ['Method', 'Result (binary)', 'Decimal value'] : ['Method', 'Result'],
            r.results.map(x => bin ? [x.mode, x.value, x.decimal] : [x.mode, x.value]));
    });

    bind('arith', (v, out) => {
        const a = m.input(v.a, v.formatA), b = m.input(v.b, v.formatB);
        // Show how each operand was converted (decimal text) or unpacked (hex).
        [['A', v.a, v.formatA, a], ['B', v.b, v.formatB, b]].forEach(([n, text, f, x]) => {
            if (f === 'decimal') list(out, 'Operand ' + n + ' conversion', m.encode(m.parse(text)).steps);
            else add(out, 'p', 'Operand ' + n + ' read from hex ' + text + ' as ' + m.describe(x.raw).decimal);
        });
        const r = m.arithmetic(a, b, v.op, v.mode);
        list(out, 'Operation steps (' + m.MODES[v.mode] + ')', r.steps);
        add(out, 'h4', 'Final result');
        show(out, r.raw);
    });
})();

/* Machine 4 UI controller. Calculations are delegated to decimal.js. */
(function () {
    'use strict';

    const machine = globalThis.Decimal32Machine;
    const el = (tag, text, className) => {
        const node = document.createElement(tag);
        if (text !== undefined)
            node.textContent = String(text);
        if (className)
            node.className = className;
        return node;
    };
    const line = (out, label, value, mono = false) => {
        const p = el('p');
        p.append(el('strong', label + ': '), el('span', value, mono ? 'mono' : ''));
        out.append(p);
    };
    const heading = (out, text) => out.append(el('h4', text));

    function table(out, headers, rows) {
        const wrap = el('div', undefined, 'table-wrap'), t = el('table');
        wrap.tabIndex = 0;
        wrap.setAttribute('aria-label', 'Scrollable results table');
        const head = el('thead'), tr = el('tr');
        headers.forEach(h => {
            const th = el('th', h);
            th.scope = 'col';
            tr.append(th);
        });
        head.append(tr);
        t.append(head);
        const body = el('tbody');
        rows.forEach(row => {
            const r = el('tr');
            row.forEach(v => r.append(el('td', v)));
            body.append(r);
        });
        t.append(body);
        wrap.append(t);
        out.append(wrap);
    }

    function steps(out, items) {
        heading(out, 'Step-by-step solution');
        const list = el('ol');
        items.forEach(s => list.append(el('li', s, 'mono')));
        out.append(list);
    }

    function floatResult(out, raw) {
        const d = machine.describe(raw);
        const fields = 'sign | combination | exponent continuation | DPD declets';
        line(out, `Binary (${fields})`, d.binary, true);
        line(out, 'Hexadecimal', d.hex, true);
        line(out, 'Decimal', d.decimal, true);
        line(out, 'Classification', d.type);
    }
    // Use textContent rather than HTML interpolation to safely display user input.
    function bind(id, handler) {
        const form = document.getElementById(id), out = document.getElementById(id + '-result');
        form.addEventListener('submit', event => {
            event.preventDefault();
            out.replaceChildren();
            try {
                handler(Object.fromEntries(new FormData(form)), out);
            } catch (error) {
                out.replaceChildren(el('p', error.message, 'error'));
            }
        });
    }

    bind('decimal32-convert', (values, out) => {
        const result = machine.encode(machine.parse(values.value));
        heading(out, 'Final representation');
        floatResult(out, result.raw);
        steps(out, result.steps);
    });

    bind('decimal32-round', (values, out) => {
        const result = machine.roundPlaces(values.value, Number(values.base), values.places);
        out.append(el('p', result.explanation));
        const rows = result.results.map(item => [item.mode, item.value, item.increment ? 'Yes' : 'No']);
        table(out, ['Rounding method', 'Rounded result', 'Magnitude incremented?'], rows);
    });

    bind('decimal32-arithmetic', (values, out) => {
        const a = machine.input(values.a, values.formatA);
        const b = machine.input(values.b, values.formatB);
        const result = machine.arithmetic(a, b, values.op, values.mode);
        heading(out, 'Operands after decimal32 (DPD) conversion');
        const rows = [a, b].map((operand, index) => {
            const data = machine.describe(operand.raw);
            return [index === 0 ? 'A' : 'B', data.binary, data.hex, data.decimal];
        });
        table(out, ['Operand', 'Binary fields', 'Hexadecimal', 'Decimal'], rows);
        line(out, 'Rounding method', machine.MODES[values.mode]);
        steps(out, result.steps);
        heading(out, 'Final result');
        floatResult(out, result.raw);
    });
})();

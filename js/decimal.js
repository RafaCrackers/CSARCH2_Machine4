/* Decimal32 machine (IEEE 754 decimal32, DPD encoding).
   All math uses BigInt fractions so JavaScript Number rounding never interferes. */
(function (root) {
    'use strict';

    const MODES = {
        chop: 'Chopping (toward zero)', up: 'Round-up (toward +Infinity)',
        down: 'Round-down (toward -Infinity)', nearest: 'Round-to-nearest, ties-to-even'
    };
    const pow10 = n => 10n ** BigInt(n);
    const bits = (n, w) => n.toString(2).padStart(w, '0');
    const special = (kind, sign = 0) => ({ kind, sign });

    // Multiply (exponent >= 0) or divide (exponent < 0) the fraction num/den by 10^|exponent|.
    function scale(num, den, exponent) {
        return exponent >= 0 ? [num * pow10(exponent), den] : [num, den * pow10(-exponent)];
    }

    // Parse decimal (base 10) or binary (base 2) text into an exact fraction num/den.
    function parseFraction(text, base = 10) {
        text = String(text).trim();
        if (base === 10 && /^[+-]?(nan|inf(?:inity)?)$/i.test(text))
            return special(/nan/i.test(text) ? 'nan' : 'infinity', text.startsWith('-') ? 1 : 0);
        if (text.length > 1000) throw new Error('Input is too long (maximum 1000 characters).');
        const re = base === 10 ? /^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:e([+-]?\d+))?$/i
            : /^([+-]?)(?:0b)?(?:([01]+)(?:\.([01]*))?|\.([01]+))$/i;
        const m = text.match(re);
        if (!m) throw new Error(`Enter a valid ${base === 10 ? 'decimal' : 'binary'} number.`);
        const frac = m[3] ?? m[4] ?? '', whole = m[2] || '0';
        const exp = Number(m[5] || 0) - frac.length;
        if (!Number.isSafeInteger(exp) || Math.abs(exp) > 2000)
            throw new Error('Exponent magnitude is too large (limit 2000).');
        let num = BigInt((base === 2 ? '0b' : '') + whole + frac), den = 1n;
        if (exp >= 0) num *= BigInt(base) ** BigInt(exp);
        else den = BigInt(base) ** BigInt(-exp);
        return { kind: 'finite', sign: m[1] === '-' ? 1 : 0, num, den };
    }

    // Decimal parse that also remembers the typed quantum (7.50 keeps exponent -2).
    function parse(text) {
        const value = parseFraction(text);
        if (value.kind !== 'finite') return value;
        const [mantissa, exponent = '0'] = String(text).trim().toLowerCase().split('e');
        value.preferred = Number(exponent) - (mantissa.split('.')[1] || '').length;
        return value;
    }

    // floor(log_base(num/den)) for a positive fraction.
    function floorLog(num, den, base = 10n) {
        const b = Number(base);
        let e = num.toString(b).length - den.toString(b).length;
        const [x, y] = e >= 0 ? [num, den * base ** BigInt(e)] : [num * base ** BigInt(-e), den];
        return x < y ? e - 1 : e;
    }

    // Round num/den to an integer. Also reports guard, round and sticky (GRS) for the explanation.
    function roundCoefficient(num, den, sign, mode, base = 10n) {
        const retained = num / den, remainder = num % den;
        const guard = base * remainder / den, after = base * remainder % den;
        const round = base * after / den, sticky = base * after % den !== 0n;
        let increment = false;
        if (mode === 'nearest')
            increment = 2n * remainder > den || (2n * remainder === den && retained % 2n === 1n);
        else if (remainder !== 0n)
            increment = (mode === 'up' && sign === 0) || (mode === 'down' && sign === 1);
        return { retained, remainder, guard, round, sticky, increment, coefficient: retained + (increment ? 1n : 0n) };
    }

    // decimal32 field sizes and limits.
    const width = 32, precision = 7, exponentBits = 6, bias = 101;
    const minNormal = -95, maxNormal = 96;
    const minExponent = -bias, maxExponent = maxNormal - precision + 1;
    const maxCoefficient = pow10(precision) - 1n;

    function packSpecial(kind, sign) {
        return BigInt('0b' + sign + bits(kind === 'nan' ? 31 : 30, 5) + '0'.repeat(width - 6));
    }

    // Build the 32 bits: sign | combination (leading digit + 2 exponent bits) | exponent | declets.
    function pack(sign, coefficient, exponent) {
        const digits = coefficient.toString().padStart(precision, '0');
        const biased = exponent + bias, high = biased >> exponentBits;
        const low = biased & ((1 << exponentBits) - 1), leading = Number(digits[0]);
        const combination = leading < 8 ? (high << 3) | leading : 24 | (high << 1) | (leading - 8);
        let continuation = '';
        for (let i = 1; i < digits.length; i += 3) continuation += root.DPD.encode(digits.slice(i, i + 3));
        return BigInt('0b' + sign + bits(combination, 5) + bits(low, exponentBits) + continuation);
    }

    function decode(raw) {
        const binary = bits(raw, width), sign = Number(binary[0]);
        const combination = parseInt(binary.slice(1, 6), 2);
        if (combination >= 30) return { ...special(combination === 31 ? 'nan' : 'infinity', sign), raw };
        const large = combination >= 24;
        const high = large ? (combination >> 1) & 3 : combination >> 3;
        const leading = large ? 8 + (combination & 1) : combination & 7;
        const exponent = (high << exponentBits) + parseInt(binary.slice(6, 6 + exponentBits), 2) - bias;
        let digits = String(leading);
        for (let i = 6 + exponentBits; i < width; i += 10) digits += root.DPD.decode(binary.slice(i, i + 10));
        return { kind: 'finite', sign, coefficient: BigInt(digits), exponent, raw };
    }

    function overflow(sign, mode) {
        const toInfinity = mode === 'nearest' || (mode === 'up' && !sign) || (mode === 'down' && sign);
        return toInfinity ? packSpecial('infinity', sign) : pack(sign, maxCoefficient, maxExponent);
    }

    // Convert an exact value to decimal32 using the chosen rounding mode, listing each step.
    function encode(value, mode = 'nearest') {
        const steps = [], finish = raw => ({ raw, steps });
        if (value.kind !== 'finite') {
            steps.push(`${value.kind}: use the reserved combination field ${value.kind === 'nan' ? '11111' : '11110'}.`);
            return finish(packSpecial(value.kind, value.kind === 'nan' ? 0 : value.sign));
        }
        const { num, den, sign } = value, preferred = value.preferred ?? 0;
        if (num === 0n) {
            const exponent = Math.max(minExponent, Math.min(maxExponent, preferred));
            steps.push(`Zero coefficient; keep sign ${sign} and clamp exponent to ${exponent}.`);
            return finish(pack(sign, 0n, exponent));
        }
        const adjusted = decimalExponent(num, den);
        steps.push(`Exact magnitude = ${num}/${den}; adjusted decimal exponent = ${adjusted}.`);
        if (adjusted > maxNormal) {
            steps.push('Overflow: infinity or the largest finite value, depending on the rounding mode.');
            return finish(overflow(sign, mode));
        }
        let exponent = Math.max(minExponent, adjusted - precision + 1);
        if (adjusted - precision + 1 < minExponent)
            steps.push(`Subnormal range: exponent is limited to ${minExponent}, so fewer than 7 digits are kept.`);
        const [sn, sd] = scale(num, den, -exponent);
        const r = roundCoefficient(sn, sd, sign, mode);
        let coefficient = r.coefficient;
        steps.push(`Quantum 10^(${exponent}); scaled magnitude = ${sn}/${sd}.`);
        steps.push(`Kept coefficient = ${r.retained}; discarded part = ${r.remainder}/${sd}.`);
        steps.push(`Guard = ${r.guard}, round = ${r.round}, sticky = ${Number(r.sticky)}.`);
        steps.push(`${MODES[mode]}: ${r.increment ? 'increment' : 'keep'} coefficient -> ${coefficient}.`);
        if (coefficient === 0n && r.remainder !== 0n) steps.push('Underflow: the value rounds to zero (inexact).');
        if (coefficient > maxCoefficient) {
            coefficient /= 10n; exponent++;
            steps.push('Carry out of the coefficient: divide by 10 and add 1 to the exponent.');
        }
        if (exponent > maxExponent) {
            steps.push('Rounded result overflows.');
            return finish(overflow(sign, mode));
        }
        if (r.remainder === 0n) { // exact: move toward the preferred exponent
            const target = Math.min(maxExponent, preferred);
            while (exponent < target && coefficient % 10n === 0n) { coefficient /= 10n; exponent++; }
        }
        const raw = pack(sign, coefficient, exponent), b = bits(raw, width);
        steps.push(`Coefficient = ${coefficient}, exponent = ${exponent}, biased exponent = ${exponent + bias}.`);
        steps.push(`Combination = ${b.slice(1, 6)}, exponent continuation = ${b.slice(6, 6 + exponentBits)}.`);
        const digits = coefficient.toString().padStart(precision, '0');
        for (let i = 1; i < digits.length; i += 3)
            steps.push(`DPD declet: ${digits.slice(i, i + 3)} -> ${root.DPD.encode(digits.slice(i, i + 3))}.`);
        return finish(raw);
    }

    function decimalExponent(num, den) { return floorLog(num, den, 10n); }

    // Binary string, hex string, decimal text and type for a 32-bit pattern.
    function describe(raw) {
        const value = decode(raw), b = bits(raw, width);
        const tail = b.slice(6 + exponentBits).match(/.{10}/g).join(' ');
        let decimal, type;
        if (value.kind === 'nan') { decimal = 'NaN'; type = 'NaN'; }
        else if (value.kind === 'infinity') { decimal = value.sign ? '-Infinity' : 'Infinity'; type = 'Infinity'; }
        else {
            const digits = value.coefficient.toString(), point = digits.length + value.exponent;
            if ((value.exponent > 0 && point > 24) || point < -6)
                decimal = `${digits}E${value.exponent >= 0 ? '+' : ''}${value.exponent}`;
            else if (value.exponent >= 0) decimal = digits + '0'.repeat(value.exponent);
            else if (point > 0) decimal = digits.slice(0, point) + '.' + digits.slice(point);
            else decimal = '0.' + '0'.repeat(-point) + digits;
            if (value.sign) decimal = '-' + decimal;
            type = value.coefficient === 0n ? 'Zero' :
                digits.length - 1 + value.exponent < minNormal ? 'Subnormal' : 'Normal';
        }
        return {
            binary: `${b[0]} ${b.slice(1, 6)} ${b.slice(6, 6 + exponentBits)} ${tail}`,
            hex: '0x' + raw.toString(16).toUpperCase().padStart(width / 4, '0'), decimal, type
        };
    }

    function input(text, format) {
        if (format === 'hex') {
            const hex = String(text).trim().replace(/^0x/i, '');
            if (hex.length !== 8 || !/^[0-9a-f]+$/i.test(hex)) throw new Error('Enter exactly 8 hexadecimal digits.');
            return decode(BigInt('0x' + hex));
        }
        return decode(encode(parse(text)).raw);
    }

    function arithmetic(a, b, op, mode = 'nearest') {
        const steps = [], isZero = x => x.kind === 'finite' && x.coefficient === 0n;
        let result;
        const unpack = (n, x) => steps.push(`Unpack ${n} = (-1)^${x.sign} x ${x.coefficient} x 10^(${x.exponent}).`);
        if (a.kind === 'nan' || b.kind === 'nan') {
            result = special('nan');
            steps.push('A NaN operand gives a quiet NaN.');
        } else if (op === 'subtract') {
            if (a.kind === 'infinity' || b.kind === 'infinity') {
                result = a.kind === 'infinity' && b.kind === 'infinity' && a.sign === b.sign ? special('nan') :
                    a.kind === 'infinity' ? a : special('infinity', b.sign ^ 1);
                steps.push(result.kind === 'nan' ? 'Infinity - Infinity (same sign) is invalid: NaN.' : 'Infinity operand: the result is a signed infinity.');
            } else {
                const e = Math.min(a.exponent, b.exponent);
                const left = (a.sign ? -1n : 1n) * a.coefficient * pow10(a.exponent - e);
                const right = (b.sign ? -1n : 1n) * b.coefficient * pow10(b.exponent - e);
                const diff = left - right;
                const sign = diff < 0n ? 1 : diff > 0n ? 0 : a.sign !== b.sign ? a.sign : mode === 'down' ? 1 : 0;
                const [num, den] = scale(diff < 0n ? -diff : diff, 1n, e);
                unpack('A', a); unpack('B', b);
                steps.push(`Align to the smaller exponent 10^(${e}): A = ${left}, B = ${right} (signed coefficients).`);
                steps.push(`Subtract: ${left} - (${right}) = ${diff}.`);
                if (diff === 0n) steps.push('Exact zero: sign is + (or - when rounding down, or when both operands share that sign).');
                else if (diff.toString().replace('-', '').length > precision) steps.push('The difference has more than 7 digits, so it must be rounded.');
                result = { kind: 'finite', sign, num, den, preferred: e };
            }
        } else if (op === 'divide') {
            const sign = a.sign ^ b.sign;
            steps.push(`Result sign = ${a.sign} XOR ${b.sign} = ${sign}.`);
            if ((isZero(a) && isZero(b)) || (a.kind === 'infinity' && b.kind === 'infinity')) {
                result = special('nan'); steps.push('0/0 and Infinity/Infinity are invalid: NaN.');
            } else if (a.kind === 'infinity' || isZero(b)) {
                result = special('infinity', sign); steps.push('Infinity/x or x/0 (x nonzero) gives a signed infinity.');
            } else if (b.kind === 'infinity') {
                result = { kind: 'finite', sign, num: 0n, den: 1n, preferred: minExponent };
                steps.push('Finite/Infinity gives a signed zero.');
            } else {
                const e = a.exponent - b.exponent;
                const [num, den] = scale(a.coefficient, b.coefficient, e);
                unpack('A', a); unpack('B', b);
                steps.push(`Exponent of the result: ${a.exponent} - (${b.exponent}) = ${e}.`);
                if (a.coefficient !== 0n) { // long division: 7 kept digits + guard + round digit
                    const k = decimalExponent(a.coefficient, b.coefficient);
                    let [r, d] = scale(a.coefficient, b.coefficient, -k), q = String(r / d);
                    r %= d;
                    for (let i = 1; i < 9; i++) { r *= 10n; q += r / d; r %= d; }
                    steps.push(`Long division ${a.coefficient} / ${b.coefficient}: digits ${q.slice(0, 7)} | guard ${q[7]} | round ${q[8]} | sticky ${r !== 0n ? 1 : 0} (scale 10^(${k})).`);
                }
                steps.push(`Exact quotient = ${num}/${den}; the remainder is kept until rounding.`);
                result = { kind: 'finite', sign, num, den, preferred: e };
            }
        } else throw new Error('Select subtraction or division.');
        const encoded = encode(result, mode);
        return { raw: encoded.raw, steps: steps.concat(encoded.steps) };
    }

    const fmt = (c, p, base) => { // integer c scaled by base^-p, printed in that base
        let s = c.toString(base);
        if (p > 0) { s = s.padStart(p + 1, '0'); return s.slice(0, -p) + '.' + s.slice(-p); }
        return c === 0n ? s : s + '0'.repeat(-p);
    };

    // Compare the four methods. kind = 'places' (digits after the point) or 'sig' (significant digits).
    // Binary input is rounded in base 2; decimal input in base 10.
    function roundPlaces(text, base, count, kind = 'places') {
        const v = parseFraction(text, base);
        if (v.kind !== 'finite') throw new Error('Rounding demonstration requires a finite number.');
        count = Number(count);
        const lowest = kind === 'sig' ? 1 : 0;
        if (!Number.isInteger(count) || count < lowest || count > 128)
            throw new Error(`Target digits must be a whole number from ${lowest} to 128.`);
        const B = BigInt(base);
        let places = count;
        if (kind === 'sig') places = v.num === 0n ? count - 1 : count - 1 - floorLog(v.num, v.den, B);
        const [n, d] = places >= 0 ? [v.num * B ** BigInt(places), v.den] : [v.num, v.den * B ** BigInt(-places)];
        const results = Object.keys(MODES).map(mode => {
            const r = roundCoefficient(n, d, v.sign, mode, B);
            let c = r.coefficient, p = places;
            if (kind === 'sig' && c >= B ** BigInt(count)) { c /= B; p--; } // carry, e.g. 9.99 -> 10
            const sg = v.sign ? '-' : '';
            const dec = base === 2 ? sg + (p > 0 ? fmt(c * 5n ** BigInt(p), p, 10) : fmt(c << BigInt(-p), 0, 10)) : '';
            return { mode: MODES[mode], value: sg + fmt(c, p, base), decimal: dec, increment: r.increment };
        });
        const r0 = roundCoefficient(n, d, v.sign, 'nearest', B);
        let explanation = `Base ${base}, keeping ${places} digit(s) after the point. Kept integer = ${r0.retained.toString(base)}, ` +
            `discarded part = ${r0.remainder}/${d}, guard = ${r0.guard}, round = ${r0.round}, sticky = ${Number(r0.sticky)}.`;
        if (2n * r0.remainder === d) explanation += ' Exact tie: ties-to-even picks the even kept integer.';
        return { results, explanation };
    }

    root.Decimal32Machine = { MODES, parse, encode, decode, describe, input, arithmetic, roundPlaces };
})(globalThis);

/* Machine 4: IEEE 754 decimal32 (DPD encoding).
   Exact integer fractions avoid JavaScript Number rounding errors. */
(function (root) {
    'use strict';

    const MODES = {
        chop: 'Chopping (toward zero)', up: 'Round-up (toward +∞)',
        down: 'Round-down (toward −∞)', nearest: 'Round-to-nearest, ties-to-even'
    };
    const pow10 = n => 10n ** BigInt(n);
    const bits = (n, width) => n.toString(2).padStart(width, '0');
    const special = (kind, sign = 0) => ({ kind, sign });

    // Multiply or divide an exact fraction by a power of ten.
    function scale(num, den, exponent) {
        if (exponent >= 0)
            return [num * pow10(exponent), den];
        return [num, den * pow10(-exponent)];
    }

    // Parse decimal or binary strings into an exact fraction, preserving negative zero.
    function parseFraction(text, base = 10) {
        text = String(text).trim();
        if (base === 10 && /^[+-]?(nan|inf(?:inity)?)$/i.test(text))
            return special(/nan/i.test(text) ? 'nan' : 'infinity', text.startsWith('-') ? 1 : 0);
        if (text.length > 1000)
            throw new Error('Input is too long (maximum 1000 characters).');
        const re = base === 10 ? /^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:e([+-]?\d+))?$/i
            : /^([+-]?)(?:0b)?(?:([01]+)(?:\.([01]*))?|\.([01]+))$/i;
        const m = text.match(re);
        if (!m)
            throw new Error(`Enter a valid ${base === 10 ? 'decimal' : 'binary'} number.`);
        const frac = m[3] ?? m[4] ?? '', whole = m[2] || '0';
        const exp = Number(m[5] || 0) - frac.length;
        if (!Number.isSafeInteger(exp) || Math.abs(exp) > 2000)
            throw new Error('Exponent magnitude is too large (limit 2000).');
        let num = BigInt((base === 2 ? '0b' : '') + whole + frac), den = 1n;
        if (exp >= 0)
            num *= BigInt(base) ** BigInt(exp);
        else
            den = BigInt(base) ** BigInt(-exp);
        return { kind: 'finite', sign: m[1] === '-' ? 1 : 0, num, den };
    }

    function parse(text) {
        const value = parseFraction(text);
        if (value.kind !== 'finite')
            return value;
        const [mantissa, exponent = '0'] = String(text).trim().toLowerCase().split('e');
        const fraction = mantissa.split('.')[1] || '';
        // Remember the input's quantum, so 7.50 and 7.5 keep their own encodings.
        value.preferred = Number(exponent) - fraction.length;
        return value;
    }

    function decimalExponent(num, den) {
        let exponent = num.toString().length - den.toString().length;
        const [a, b] = scale(num, den, -exponent);
        if (a < b)
            exponent--;
        return exponent;
    }

    // Radix-10 GRS: guard and round are decimal digits, sticky is a flag.
    function roundCoefficient(num, den, sign, mode) {
        const retained = num / den;
        const remainder = num % den;
        const guard = 10n * remainder / den;
        const afterGuard = 10n * remainder % den;
        const round = 10n * afterGuard / den;
        const sticky = 10n * afterGuard % den !== 0n;
        let increment = false;

        if (mode === 'nearest') {
            increment = guard > 5n || (guard === 5n &&
                (round !== 0n || sticky || retained % 2n !== 0n));
        } else if (remainder !== 0n) {
            increment = (mode === 'up' && sign === 0) || (mode === 'down' && sign === 1);
        }
        return {
            retained, remainder, guard, round, sticky, increment,
            coefficient: retained + (increment ? 1n : 0n)
        };
    }

    // IEEE 754 decimal32 field sizes and exponent limits.
    const width = 32;
    const precision = 7;
    const exponentBits = 6;
    const bias = 101;
    const minNormal = -95;
    const maxNormal = 96;
    const minExponent = -bias;
    const maxExponent = maxNormal - precision + 1;
    const maxCoefficient = pow10(precision) - 1n;

    function packSpecial(kind, sign) {
        const combination = kind === 'nan' ? 31 : 30;
        return BigInt('0b' + sign + bits(combination, 5) + '0'.repeat(width - 6));
    }

    // Combine the leading coefficient digit and the two high exponent bits.
    function pack(sign, coefficient, exponent) {
        const digits = coefficient.toString().padStart(precision, '0');
        const biased = exponent + bias;
        const high = biased >> exponentBits;
        const low = biased & ((1 << exponentBits) - 1);
        const leading = Number(digits[0]);
        const combination = leading < 8 ? (high << 3) | leading : 24 | (high << 1) | (leading - 8);
        let continuation = '';
        for (let i = 1; i < digits.length; i += 3) {
            continuation += root.DPD.encode(digits.slice(i, i + 3));
        }
        const binary = sign + bits(combination, 5) + bits(low, exponentBits) + continuation;
        return BigInt('0b' + binary);
    }

    function decode(raw) {
        const binary = bits(raw, width);
        const sign = Number(binary[0]);
        const combination = parseInt(binary.slice(1, 6), 2);
        if (combination >= 30) {
            return { ...special(combination === 31 ? 'nan' : 'infinity', sign), raw };
        }
        const large = combination >= 24;
        const high = large ? (combination >> 1) & 3 : combination >> 3;
        const leading = large ? 8 + (combination & 1) : combination & 7;
        const low = parseInt(binary.slice(6, 6 + exponentBits), 2);
        const exponent = (high << exponentBits) + low - bias;
        let digits = String(leading);
        for (let i = 6 + exponentBits; i < width; i += 10) {
            digits += root.DPD.decode(binary.slice(i, i + 10));
        }
        const coefficient = BigInt(digits);
        return { kind: 'finite', sign, coefficient, exponent, raw };
    }

    function overflow(sign, mode) {
        const toInfinity = mode === 'nearest' || (mode === 'up' && !sign) || (mode === 'down' && sign);
        return toInfinity ? packSpecial('infinity', sign) : pack(sign, maxCoefficient, maxExponent);
    }

    function encode(value, mode = 'nearest') {
        const steps = [];
        const finish = raw => ({ raw, steps });
        if (value.kind !== 'finite') {
            steps.push(`${value.kind}: use the reserved combination field ${value.kind === 'nan' ? '11111' : '11110'}.`);
            return finish(packSpecial(value.kind, value.kind === 'nan' ? 0 : value.sign));
        }
        const { num, den, sign } = value;
        const preferred = value.preferred ?? 0;
        if (num === 0n) {
            const exponent = Math.max(minExponent, Math.min(maxExponent, preferred));
            steps.push(`Zero coefficient; preserve sign ${sign} and clamp exponent to ${exponent}.`);
            return finish(pack(sign, 0n, exponent));
        }
        const adjusted = decimalExponent(num, den);
        steps.push(`Exact magnitude = ${num}/${den}; adjusted decimal exponent = ${adjusted}.`);
        if (adjusted > maxNormal) {
            steps.push('Overflow: select infinity or largest finite value according to rounding direction.');
            return finish(overflow(sign, mode));
        }
        // Choose the finest quantum that fits the coefficient and exponent limits.
        let exponent = Math.max(minExponent, adjusted - precision + 1);
        const [scaledNum, scaledDen] = scale(num, den, -exponent);
        const rounded = roundCoefficient(scaledNum, scaledDen, sign, mode);
        let coefficient = rounded.coefficient;
        steps.push(`Use quantum 10^(${exponent}); scaled magnitude = ${scaledNum}/${scaledDen}.`);
        steps.push(`Retained coefficient = ${rounded.retained}; discarded fraction = ${rounded.remainder}/${scaledDen}.`);
        steps.push(`GRS (decimal): guard = ${rounded.guard}, round = ${rounded.round}, sticky = ${Number(rounded.sticky)}; last retained digit = ${rounded.retained % 10n}.`);
        steps.push(`${MODES[mode]}: ${rounded.increment ? 'increment' : 'keep'} coefficient → ${coefficient}.`);
        if (coefficient > maxCoefficient) {
            coefficient /= 10n;
            exponent++;
            steps.push('Carry out of coefficient: divide by 10 and increase exponent.');
        }
        if (exponent > maxExponent) {
            steps.push('Rounded result overflows.');
            return finish(overflow(sign, mode));
        }
        // For exact results, retain the preferred quantum when possible.
        if (rounded.remainder === 0n) {
            const target = Math.min(maxExponent, preferred);
            while (exponent < target && coefficient % 10n === 0n) {
                coefficient /= 10n;
                exponent++;
            }
        }
        const raw = pack(sign, coefficient, exponent);
        const binary = bits(raw, width);
        steps.push(`Final coefficient = ${coefficient}; quantum exponent = ${exponent}; biased exponent = ${exponent + bias}.`);
        steps.push(`Combination field = ${binary.slice(1, 6)}; exponent continuation = ${binary.slice(6, 6 + exponentBits)}.`);
        const digits = coefficient.toString().padStart(precision, '0');
        for (let i = 1; i < digits.length; i += 3) {
            const group = digits.slice(i, i + 3);
            steps.push(`DPD declet: ${group} → ${root.DPD.encode(group)}.`);
        }
        return finish(raw);
    }

    function describe(raw) {
        const value = decode(raw);
        const binary = bits(raw, width);
        const tail = binary.slice(6 + exponentBits).match(/.{10}/g).join(' ');
        let decimal, type;
        if (value.kind === 'nan') {
            decimal = 'NaN';
            type = 'NaN';
        }
        else if (value.kind === 'infinity') {
            decimal = value.sign ? '-Infinity' : 'Infinity';
            type = 'Infinity';
        }
        else {
            // Print the coefficient directly; do not convert through binary64.
            const digits = value.coefficient.toString();
            const point = digits.length + value.exponent;
            if ((value.exponent > 0 && point > 24) || point < -6) {
                decimal = `${digits}E${value.exponent >= 0 ? '+' : ''}${value.exponent}`;
            } else if (value.exponent >= 0) {
                decimal = digits + '0'.repeat(value.exponent);
            } else if (point > 0) {
                decimal = digits.slice(0, point) + '.' + digits.slice(point);
            } else {
                decimal = '0.' + '0'.repeat(-point) + digits;
            }
            if (value.sign)
                decimal = '-' + decimal;
            type = value.coefficient === 0n ? 'Zero' :
                digits.length - 1 + value.exponent < minNormal ? 'Subnormal' : 'Normal';
        }
        return {
            binary: `${binary[0]} ${binary.slice(1, 6)} ${binary.slice(6, 6 + exponentBits)} ${tail}`,
            hex: '0x' + raw.toString(16).toUpperCase().padStart(width / 4, '0'), decimal, type
        };
    }

    function input(text, format) {
        if (format === 'hex') {
            const hex = String(text).trim().replace(/^0x/i, '');
            if (hex.length !== width / 4 || !/^[0-9a-f]+$/i.test(hex)) {
                throw new Error(`Enter exactly ${width / 4} hexadecimal digits (DPD encoding).`);
            }
            return decode(BigInt('0x' + hex));
        }
        return decode(encode(parse(text)).raw);
    }

    function arithmetic(a, b, op, mode = 'nearest') {
        const steps = [];
        const isZero = x => x.kind === 'finite' && x.coefficient === 0n;
        let result;
        if (a.kind === 'nan' || b.kind === 'nan') {
            result = special('nan');
            steps.push('NaN operand: return a quiet NaN.');
        } else if (op === 'subtract') {
            if (a.kind === 'infinity' || b.kind === 'infinity') {
                result = a.kind === 'infinity' && b.kind === 'infinity' && a.sign === b.sign ? special('nan') :
                    a.kind === 'infinity' ? a : special('infinity', b.sign ^ 1);
                steps.push(result.kind === 'nan' ? 'Same-sign infinity minus infinity is invalid.' : 'Apply subtraction sign to infinity.');
            } else {
                const exponent = Math.min(a.exponent, b.exponent);
                const left = (a.sign ? -1n : 1n) * a.coefficient * pow10(a.exponent - exponent);
                const right = (b.sign ? -1n : 1n) * b.coefficient * pow10(b.exponent - exponent);
                const difference = left - right;
                const sign = difference < 0n ? 1 : difference > 0n ? 0 :
                    a.sign !== b.sign ? a.sign : mode === 'down' ? 1 : 0;
                const [num, den] = scale(difference < 0n ? -difference : difference, 1n, exponent);
                steps.push(`Unpack A = (-1)^${a.sign} × ${a.coefficient} × 10^(${a.exponent}).`);
                steps.push(`Unpack B = (-1)^${b.sign} × ${b.coefficient} × 10^(${b.exponent}).`);
                steps.push(`Align both coefficients to quantum 10^(${exponent}).`);
                steps.push(`Subtract aligned coefficients: ${left} - (${right}) = ${difference}.`);
                result = { kind: 'finite', sign, num, den, preferred: exponent };
            }
        } else if (op === 'divide') {
            const sign = a.sign ^ b.sign;
            steps.push(`Result sign = ${a.sign} XOR ${b.sign} = ${sign}.`);
            if ((isZero(a) && isZero(b)) || (a.kind === 'infinity' && b.kind === 'infinity')) {
                result = special('nan');
                steps.push('0/0 or infinity/infinity is invalid.');
            } else if (a.kind === 'infinity' || isZero(b)) {
                result = special('infinity', sign);
                steps.push('Infinity numerator or nonzero numerator divided by zero gives infinity.');
            } else if (b.kind === 'infinity') {
                result = { kind: 'finite', sign, num: 0n, den: 1n, preferred: minExponent };
                steps.push('Finite number divided by infinity gives signed zero.');
            } else {
                const exponent = a.exponent - b.exponent;
                const [num, den] = scale(a.coefficient, b.coefficient, exponent);
                steps.push(`Divide coefficients: ${a.coefficient}/${b.coefficient}.`);
                steps.push(`Subtract quantum exponents: ${a.exponent} - (${b.exponent}) = ${exponent}.`);
                steps.push(`Exact quotient magnitude = ${num}/${den}; retain remainder until rounding.`);
                result = { kind: 'finite', sign, num, den, preferred: exponent };
            }
        } else {
            throw new Error('Select subtraction or division.');
        }
        const encoded = encode(result, mode);
        return { raw: encoded.raw, steps: steps.concat(encoded.steps) };
    }

    // Compare the four methods at a fixed number of decimal places.
    function roundPlaces(text, base, places) {
        const value = parseFraction(text, base);
        if (value.kind !== 'finite')
            throw new Error('Rounding demonstration requires a finite number.');

        places = Number(places);
        if (!Number.isInteger(places) || places < 0 || places > 128)
            throw new Error('Target fractional digits must be from 0 to 128.');

        const numerator = value.num * pow10(places);
        const results = [];

        for (const mode of Object.keys(MODES)) {
            const rounded = roundCoefficient(numerator, value.den, value.sign, mode);
            let digits = rounded.coefficient.toString().padStart(places + 1, '0');
            if (places > 0)
                digits = digits.slice(0, -places) + '.' + digits.slice(-places);

            results.push({
                mode: MODES[mode],
                value: (value.sign ? '-' : '') + digits,
                increment: rounded.increment
            });
        }

        const retained = numerator / value.den;
        const remainder = numerator % value.den;
        let explanation = `Scale magnitude by 10^${places}; retained integer = ${retained} (base 10); discarded fraction = ${remainder}/${value.den}.`;
        if (2n * remainder === value.den)
            explanation += ' Exact halfway case; ties-to-even chooses an even retained integer.';

        return { results, explanation };
    }

    root.Decimal32Machine = {
        MODES, parse, encode, decode, describe, input, arithmetic, roundPlaces
    };
})(globalThis);

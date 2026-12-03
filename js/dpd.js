/* Densely Packed Decimal: three decimal digits fit in ten bits.
   Reference: https://speleotrove.com/decimal/DPDecimal.html */
(function (root) {
    'use strict';

    // Encode a 3-digit string such as "750" into a 10-bit string.
    function encode(digits) {
        const bcd = digits.split('').map(d => Number(d).toString(2).padStart(4, '0')).join('');
        const [a, b, c, d, e, f, g, h, i, j, k, m] = bcd;
        // The first bit of each BCD digit says whether that digit is 8 or 9.
        switch (a + e + i) {
            case '000': return b + c + d + f + g + h + '0' + j + k + m;
            case '001': return b + c + d + f + g + h + '100' + m;
            case '010': return b + c + d + j + k + h + '101' + m;
            case '100': return j + k + d + f + g + h + '110' + m;
            case '110': return j + k + d + '00' + h + '111' + m;
            case '101': return f + g + d + '01' + h + '111' + m;
            case '011': return b + c + d + '10' + h + '111' + m;
            default:    return '00' + d + '11' + h + '111' + m;
        }
    }

    // Reverse lookup table. The 24 redundant patterns (all digits 8 or 9)
    // differ from the canonical one only in their first two bits.
    const table = new Map();
    for (let n = 0; n < 1000; n++) {
        const digits = String(n).padStart(3, '0'), bits = encode(digits);
        table.set(bits, digits);
        if (/^[89]{3}$/.test(digits))
            for (const p of ['01', '10', '11']) table.set(p + bits.slice(2), digits);
    }

    root.DPD = { encode, decode: bits => table.get(bits) };
})(globalThis);

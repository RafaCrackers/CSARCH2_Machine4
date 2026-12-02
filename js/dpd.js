/* Densely Packed Decimal: three decimal digits occupy ten bits.
   Reference: https://speleotrove.com/decimal/DPDecimal.html */
(function (root) {
    'use strict';


    function encode(digits) {
        const bcd = digits.split('').map(d => Number(d).toString(2).padStart(4, '0')).join('');
        const [a, b, c, d, e, f, g, h, i, j, k, m] = bcd;
        let bits;

        // The leading bit of each BCD digit tells us whether it is 8 or 9.
        switch (a + e + i) {
            case '000':
                bits = b + c + d + f + g + h + '0' + j + k + m;
                break;
            case '001':
                bits = b + c + d + f + g + h + '100' + m;
                break;
            case '010':
                bits = b + c + d + j + k + h + '101' + m;
                break;
            case '100':
                bits = j + k + d + f + g + h + '110' + m;
                break;
            case '110':
                bits = j + k + d + '00' + h + '111' + m;
                break;
            case '101':
                bits = f + g + d + '01' + h + '111' + m;
                break;
            case '011':
                bits = b + c + d + '10' + h + '111' + m;
                break;
            case '111':
                bits = '00' + d + '11' + h + '111' + m;
                break;
        }
        return bits;
    }

    // Build the reverse lookup once. The 24 redundant encodings differ only
    // in their first two bits when all three digits are either 8 or 9.
    const decoded = new Map();
    for (let n = 0; n < 1000; n++) {
        const digits = String(n).padStart(3, '0');
        const bits = encode(digits);
        decoded.set(bits, digits);
        if (/^[89]{3}$/.test(digits)) {
            for (const prefix of ['01', '10', '11']) {
                decoded.set(prefix + bits.slice(2), digits);
            }
        }
    }

    function decode(bits) {
        return decoded.get(bits);
    }

    root.DPD = { encode, decode };
})(globalThis);

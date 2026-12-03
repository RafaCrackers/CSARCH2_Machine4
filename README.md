# Decimal 32-bit Floating-Point Machine

Web app for IEEE 754 decimal32 (DPD): conversion, rounding methods, subtraction and division.

- Live site: ADD LINK (also put it in the repo's About / Website field)
- Video walkthrough: ADD YOUTUBE LINK
- Run: open `index.html` in a browser.
- Files: `index.html`, `css/style.css`, `js/dpd.js`, `js/decimal.js`, `js/app.js`, `ANALYSIS.md`, `screenshots/`

## Test cases (type the input, compare with the expected output)

### 1. Convert
| Input | Hex | Decimal shown |
|---|---|---|
| -13.25 | 0xA23005A5 | -13.25 |
| 7.50 | 0x223003D0 | 7.50 |
| 0 | 0x22500000 | 0 |
| -0 | 0xA2500000 | -0 |
| 9.999999e96 | 0x77F3FCFF | 9999999E+90 |
| 1e97 | 0x78000000 | Infinity (overflow) |
| 1e-101 | 0x00000001 | 1E-101 (smallest subnormal) |
| 1e-102 | 0x00000000 | 0E-101 (underflow) |
| 1234567.89 | 0x2654D2E8 | 1234568 (rounded) |
| Infinity / -Infinity / NaN | 0x78000000 / 0xF8000000 / 0x7C000000 | |

### 2. Rounding (chop / up / down / nearest-even)
| Format, number, digits | Results |
|---|---|
| Decimal 2.125, 2 places | 2.12 / 2.13 / 2.12 / 2.12 |
| Decimal 2.135, 2 places | 2.13 / 2.14 / 2.13 / 2.14 |
| Decimal -2.125, 2 places | -2.12 / -2.12 / -2.13 / -2.12 |
| Decimal 2.5, 0 places | 2 / 3 / 2 / 2 |
| Decimal 3.14159, 3 significant | 3.14 / 3.15 / 3.14 / 3.14 |
| Decimal 9.99, 2 significant | 9.9 / 10 / 9.9 / 10 |
| Binary 10.101, 2 places | 10.10 / 10.11 / 10.10 / 10.10 (decimal 2.50 / 2.75 / 2.50 / 2.50) |
| Binary 1011.1, 0 places | 1011 / 1100 / 1011 / 1100 |

### 3. Arithmetic
| A, B, operation, mode | Result (hex, decimal) |
|---|---|
| 7.50 - 2.25, nearest | 0x223002A5, 5.25 |
| 0xA23003D0 (hex) - 2.25, nearest | 0xA23002FD, -9.75 |
| 1 - 1, round-down | 0xA2500000, -0 |
| Infinity - Infinity | 0x7C000000, NaN |
| 10000000 - 0.0000001, nearest | 0x26600000, 10000000 |
| 1 / 3, nearest | 0x2DE6CDB3, 0.3333333 |
| 1 / 3, chop | 0x2DE6CDB3, 0.3333333 |
| 1 / 3, round-up | 0x2DE6CDB4, 0.3333334 |
| 1 / 3, round-down | 0x2DE6CDB3, 0.3333333 |
| 1 / 0 | 0x78000000, Infinity |
| -1 / 0 | 0xF8000000, -Infinity |
| 0 / 0 | 0x7C000000, NaN |
| 1 / Infinity | 0x00000000, 0E-101 (zero) |
| 1e-100 / 3, nearest | 0x00000003, 3E-101 |
| 9e96 / 1e-5, chop | 0x77F3FCFF, 9999999E+90 |
| 9e96 / 1e-5, nearest | 0x78000000, Infinity |

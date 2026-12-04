# Screenshot test cases

These are the original program captures, renamed and grouped by feature. One repeat capture of `123` was omitted. Each row links to the original image. Rounding results are ordered chopping / round-up / round-down / nearest-even. `nearest` means round-to-nearest, ties-to-even.

The expected results are also checked by the local test script. Screenshots demonstrate representative cases, not every possible input.

## 1. Decimal to Decimal32 conversion

### Normal Cases

| Test case | Input | Expected output |
| --- | --- | --- |
| [TC01](conversion/normal-cases/TC01-positive-integer.png) | `123` | `123`; `0x225000A3` |
| [TC02](conversion/normal-cases/TC02-negative-integer.png) | `-123` | `-123`; `0xA25000A3` |
| [TC03](conversion/normal-cases/TC03-positive-fraction.png) | `13.25` | `13.25`; `0x223005A5` |
| [TC04](conversion/normal-cases/TC04-negative-fraction.png) | `-13.25` | `-13.25`; `0xA23005A5` |

### Special Cases

| Test case | Input | Expected output |
| --- | --- | --- |
| [TC05](conversion/special-cases/TC05-positive-zero.png) | `0` | `0`; `0x22500000` |
| [TC06](conversion/special-cases/TC06-negative-zero.png) | `-0` | `-0`; `0xA2500000` |
| [TC07](conversion/special-cases/TC07-nan.png) | `NaN` | `NaN`; `0x7C000000` |
| [TC08](conversion/special-cases/TC08-infinity.png) | `infinity` | `Infinity`; `0x78000000` |

### Edge Cases

| Test case | Input | Expected output |
| --- | --- | --- |
| [TC09](conversion/edge-cases/TC09-overflow.png) | `1e97` | `Infinity`; `0x78000000` |
| [TC10](conversion/edge-cases/TC10-minimum-subnormal.png) | `1e-101` | `1E-101`; `0x00000001` |

### Invalid Inputs

| Test case | Input | Expected output |
| --- | --- | --- |
| [TC11](conversion/invalid-inputs/TC11-invalid-decimal.png) | `abc` | Invalid decimal number |

## 2. Rounding methods

### Special Cases

| Test case | Input | Expected output |
| --- | --- | --- |
| [TC12](rounding/special-cases/TC12-decimal-even-tie.png) | Decimal `2.125`, 2 fractional places | `2.12` / `2.13` / `2.12` / `2.12` |
| [TC13](rounding/special-cases/TC13-negative-decimal-odd-tie.png) | Decimal `-2.135`, 2 fractional places | `-2.13` / `-2.13` / `-2.14` / `-2.14` |

### Different Inputs

| Test case | Input | Expected output |
| --- | --- | --- |
| [TC14](rounding/different-inputs/TC14-binary-odd-tie.png) | Binary `1.011`, 2 fractional places | `1.01` / `1.10` / `1.01` / `1.10` |

### Edge Cases

| Test case | Input | Expected output |
| --- | --- | --- |
| [TC15](rounding/edge-cases/TC15-binary-carry.png) | Binary `1.111`, 2 fractional places | `1.11` / `10.00` / `1.11` / `10.00` |

### Invalid Inputs

| Test case | Input | Expected output |
| --- | --- | --- |
| [TC16](rounding/invalid-inputs/TC16-invalid-binary.png) | Binary `-2.135`, 2 fractional places | Invalid binary number |

## 3. Arithmetic operations

### Subtraction — Normal Cases

| Test case | Input | Expected output |
| --- | --- | --- |
| [TC17](arithmetic/subtraction/normal-cases/TC17-quantum-alignment.png) | `7.50` − `2.3` (decimal, nearest) | `5.20`; `0x223002A0` |

### Subtraction — Special Cases

| Test case | Input | Expected output |
| --- | --- | --- |
| [TC18](arithmetic/subtraction/special-cases/TC18-infinity-minus-finite.png) | `infinity` − `2.3` (decimal, nearest) | `Infinity`; `0x78000000` |
| [TC19](arithmetic/subtraction/special-cases/TC19-infinity-minus-infinity.png) | `infinity` − `infinity` (decimal, nearest) | `NaN`; `0x7C000000` |

### Subtraction — Different Inputs

| Test case | Input | Expected output |
| --- | --- | --- |
| [TC20](arithmetic/subtraction/different-inputs/TC20-hex-with-prefix.png) | `0x22300300` − `0x22300125` (hex, nearest) | `3.75`; `0x223001F5` |
| [TC21](arithmetic/subtraction/different-inputs/TC21-hex-without-prefix.png) | `22300300` − `22300125` (hex, nearest) | `3.75`; `0x223001F5` |

### Division — Rounding Methods

| Test case | Input | Expected output |
| --- | --- | --- |
| [TC22](arithmetic/division/rounding-methods/TC22-division-chop.png) | `2` ÷ `3` (decimal, chop) | `0.6666666`; `0x39ED9B66` |
| [TC23](arithmetic/division/rounding-methods/TC23-division-up.png) | `2` ÷ `3` (decimal, up) | `0.6666667`; `0x39ED9B67` |
| [TC24](arithmetic/division/rounding-methods/TC24-division-down.png) | `2` ÷ `3` (decimal, down) | `0.6666666`; `0x39ED9B66` |
| [TC25](arithmetic/division/rounding-methods/TC25-division-nearest.png) | `2` ÷ `3` (decimal, nearest) | `0.6666667`; `0x39ED9B67` |

### Division — Special Cases

| Test case | Input | Expected output |
| --- | --- | --- |
| [TC26](arithmetic/division/special-cases/TC26-zero-divided-by-zero.png) | `0` ÷ `0` (decimal, nearest) | `NaN`; `0x7C000000` |

### Division — Edge Cases

| Test case | Input | Expected output |
| --- | --- | --- |
| [TC27](arithmetic/division/edge-cases/TC27-division-underflow.png) | `1e-101` ÷ `10` (decimal, nearest) | `0E-101`; `0x00000000` |

## Additional suggested screenshot coverage

The existing captures do not cover every useful variation. If comprehensive screenshots are required, add these cases manually:

| Feature | Input / settings | Expected output |
| --- | --- | --- |
| Conversion | `-Infinity` | `0xF8000000` |
| Conversion | `7.50` | `0x223003D0`, retains trailing zero |
| Conversion | `9.999999e96` | `0x77F3FCFF`, maximum finite |
| Conversion | `1e-95` | Minimum positive normal |
| Conversion | `1e-102` | `0E-101`, underflow |
| Conversion | `1234567.89` | `1234568`, precision rounding |
| Rounding | Decimal `2.124`, 2 places | `2.12 / 2.13 / 2.12 / 2.12` |
| Rounding | Binary `1.01`, 2 places | `1.01` in all modes |
| Rounding | Decimal `3.5`, 0 places | `3 / 4 / 3 / 4` |
| Rounding | Decimal `3.14159`, 3 significant digits | `3.14 / 3.15 / 3.14 / 3.14` |
| Subtraction | `1 − 0.00000045`, all four modes | `0.9999995 / 0.9999996 / 0.9999995 / 0.9999996` |
| Subtraction | `9.999999e96 − (-9.999999e96)`, nearest | Infinity |
| Division | `10 ÷ 4`, nearest | 2.5 |
| Division | `5 ÷ 0`, nearest | Infinity |
| Division | Hex `22500010 ÷ 22500004`, nearest | 2.5 |
| Arithmetic | Invalid hex `GGGGGGGG` | Error message |

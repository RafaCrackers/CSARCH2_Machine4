# Machine 4 — Technical Analysis

## Scope

Machine 4 simulates IEEE 754 decimal32 conversion, rounding, subtraction and division. The user interface is separate from the calculation logic. Exact fractions using JavaScript BigInt avoid loss of precision from native floating-point arithmetic.

## Decimal32 representation

| Parameter | Value |
|---|---:|
| Total bits | 32 |
| Sign bits | 1 |
| Combination field | 5 bits |
| Exponent continuation | 6 bits |
| Coefficient continuation | 20 bits |
| Coefficient precision | 7 decimal digits |
| Exponent bias | 101 |
| Quantum exponent range | -101 to 90 |
| Adjusted normal exponent range | -95 to 96 |

A finite value is (-1)^sign × coefficient × 10^quantum. This implementation uses Densely Packed Decimal (DPD), not Binary Integer Decimal (BID). The leading coefficient digit and two high exponent bits form the combination field. The remaining six digits are encoded as two ten-bit declets. The decoder accepts all 1024 declet patterns, including 24 redundant patterns; the encoder emits canonical patterns.

## Conversion and arithmetic

Decimal text is parsed into an exact numerator and denominator, preserving sign and preferred quantum. The encoder selects a quantum that fits the available coefficient precision and exponent range, rounds the coefficient, and packs the fields. Exact results preserve their preferred quantum when possible.

Subtraction aligns the coefficients to a common power of ten, then subtracts the signed coefficients. Division forms an exact fraction of coefficients and subtracts the quantum exponents. Both operations round the result to decimal32 and show the calculation steps.

## Rounding

Chopping discards extra digits toward zero. Round-up moves toward positive infinity, and round-down toward negative infinity. Nearest-even increments the magnitude if the discarded portion is more than half, or exactly half with an odd last retained digit.

The rounding demonstration uses decimal fractional places, even for binary input. The decimal coefficient rounding routine also computes guard and round digits and a sticky flag from the exact remainder to explain the rounding decision. Decimal arithmetic operands are converted using nearest-even before the selected result rounding mode is applied.

## Special cases and limitations

Signed zero, normal/subnormal values, infinities, canonical quiet NaN, overflow, underflow and division by zero are handled. This educational simulator does not expose IEEE exception flags, signaling-NaN traps or NaN payload propagation. Hex input must use DPD. Numeric input is limited to 1000 characters and exponent scale magnitude 2000; rounding demonstrations allow 0–128 fractional places.

## Verification

Run `node tests/test.js` to check the DPD mapping, known decimal32 encodings, arithmetic, special values and rounding.

## References

- Mike Cowlishaw, Densely Packed Decimal encoding: https://speleotrove.com/decimal/DPDecimal.html
- IBM Decimal Encoding Specification: https://speleotrove.com/decimal/dbspec.html

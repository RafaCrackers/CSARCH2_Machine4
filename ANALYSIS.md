# Analysis: Decimal 32-bit Floating-Point Machine

**Format.** IEEE 754 decimal32 with DPD encoding: 1 sign bit | 5-bit combination field | 6-bit exponent continuation | 20-bit coefficient continuation (two 10-bit declets). Precision is 7 digits, bias 101, adjusted exponent range -95 to 96, quantum range -101 to 90. Value = (-1)^sign x coefficient x 10^exponent. Hex input must be DPD.

**Exact math.** Inputs become BigInt fractions (numerator/denominator), so no JavaScript floating-point error occurs.

**Conversion.** Pick the finest quantum that fits 7 digits, round the coefficient (nearest-even), handle carry, overflow, subnormals and underflow, then pack the fields. Exact results move toward the typed exponent (7.50 keeps exponent -2).

**Rounding demo.** Works in the input's own base: decimal input is rounded in base 10, binary input in base 2 (a decimal equivalent is also shown). The target can be digits after the point or significant digits. Each method uses guard, round and sticky values from the exact remainder. Chop = toward zero, round-up = toward +Infinity, round-down = toward -Infinity, nearest = ties-to-even.

**Arithmetic.** Subtraction aligns the coefficients to the smaller exponent and subtracts. Division shows a long division (7 digits + guard + round + sticky). Both are rounded with the chosen mode. Decimal operands are first converted with nearest-even.

**Special cases.** Signed zero, Infinity, NaN (quiet), x/0, 0/0, Inf-Inf, x/Inf, overflow, underflow. Not modelled: exception flags, signaling NaN, NaN payloads.

**Verification.** Results were compared with Python's `decimal` module (prec 7, Emax 96, Emin -95) on 2,924 random subtractions and divisions; all matched except 3 chop-mode cases whose 9-digit operands Python chops but this machine rounds to nearest first (documented policy).

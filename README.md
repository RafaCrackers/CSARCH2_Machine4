# CSARCH2 — Machine 4: Decimal 32-bit Floating-Point Machine

Case Project #2: Computing Machine

A web-based simulator for IEEE 754 decimal single-precision (Decimal32) using Densely Packed Decimal (DPD). The application is written in HTML, CSS and JavaScript and runs entirely in the browser.

## Project links

- **Live simulator:** [Deployment Link](https://rafacrackers.github.io/CSARCH2_Machine4/)
- **YouTube demonstration:** [Demo Video Link](https://youtu.be/z0fRwFB9jjs)
- **Source repository:** [CSARCH2_Machine4](https://github.com/RafaCrackers/CSARCH2_Machine4)
- **Analysis write-up:** [ANALYSIS.md](ANALYSIS.md)
- **Test case screenshots:** [Screenshot index](screenshots/README.md)

## Features

| Feature | Description |
| --- | --- |
| Decimal32 conversion | Converts decimal inputs, including special values, to spaced binary and hexadecimal representations. |
| Rounding methods | Demonstrates chopping, round-up, round-down and nearest ties-to-even. Accepts decimal and binary inputs, with fractional or significant-digit precision. |
| Arithmetic operations | Performs subtraction and division with a selectable rounding method; accepts decimal or DPD hexadecimal operands and displays step-by-step solutions plus decimal, binary and hexadecimal results. |

No build process, server or external JavaScript library is required. For GitHub Pages, publish the `main` branch from `/ (root)` if using branch-based deployment. Keep the existing custom domain or hosting settings if already configured.

## Repository structure

```text
CSARCH2_Machine4/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── app.js
│   ├── decimal.js
│   └── dpd.js
├── screenshots/
│   ├── conversion/
│   │   ├── normal-cases/
│   │   ├── special-cases/
│   │   ├── edge-cases/
│   │   └── invalid-inputs/
│   ├── rounding/
│   │   ├── special-cases/
│   │   ├── different-inputs/
│   │   ├── edge-cases/
│   │   └── invalid-inputs/
│   ├── arithmetic/
│   │   ├── subtraction/
│   │   │   ├── normal-cases/
│   │   │   ├── special-cases/
│   │   │   └── different-inputs/
│   │   └── division/
│   │       ├── rounding-methods/
│   │       ├── special-cases/
│   │       └── edge-cases/
│   └── README.md
├── ANALYSIS.md
└── README.md
```

## Test evidence

The [screenshot index](screenshots/README.md) contains 27 distinct captures grouped by feature and case category, with the inputs, expected results and image links. It also lists suggested additional coverage.

| Feature | Screenshot cases |
| --- | ---: |
| Conversion | 11 |
| Rounding methods | 5 |
| Subtraction | 5 |
| Division | 6 |
| Total | 27 |

## Implementation notes

- Decimal32 uses seven significant decimal digits and DPD encoding (not BID).
- Decimal operands are converted using nearest-even before arithmetic; the selected rounding mode is applied to the operation result.
- The exact intermediate calculations use BigInt fractions. The implementation handles signed zero, Infinity, NaN, overflow and subnormals.
- IEEE exception flags, signaling NaNs and NaN payload propagation are outside the simulator's scope.

See [ANALYSIS.md](ANALYSIS.md) for the representation and algorithms.

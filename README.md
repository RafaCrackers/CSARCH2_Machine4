# Computing Machine — Machine 4 (Decimal32)

A simple offline web simulator for IEEE 754 decimal single-precision operations. Built with plain HTML, CSS and JavaScript, with no framework, server or external dependencies.

## Run the website

1. Extract the ZIP file.
2. Open `index.html` in a modern browser (Chrome, Edge or Firefox).
3. Choose one of the three forms: conversion, rounding or arithmetic.

Alternatively, serve the project folder with `python -m http.server 8000` and visit `http://localhost:8000`.

## Project structure

```text
computing-machine/
├── index.html      # Forms and result containers
├── css/
│   └── style.css   # Minimal styling
├── js/
│   ├── dpd.js      # Densely Packed Decimal encoding and decoding
│   ├── decimal.js  # Decimal32 calculations, parsing and rounding
│   └── app.js      # Form handling and result display
├── tests/
│   └── test.js     # Machine 4 regression tests
├── ANALYSIS.md     # Technical analysis
├── README.md       # Setup and usage
└── .nojekyll       # GitHub Pages configuration
```

## Features

- Decimal to IEEE 754 decimal32 conversion using DPD encoding, with spaced binary fields, hexadecimal, decimal and classification.
- Four rounding methods: chopping (toward zero), round-up (toward positive infinity), round-down (toward negative infinity), and nearest with ties-to-even.
- Rounding demonstration accepts decimal and binary input; the target is the number of decimal fractional places.
- Subtraction and division accept decimal or 8-digit IEEE DPD hexadecimal operands independently. Decimal operands are converted using nearest-even before the selected rounding method is applied to the operation result.
- Step-by-step solutions, signed zero, NaN, infinity, subnormals, overflow and underflow.

## Sample tests

| Feature | Input | Expected output |
|---|---|---|
| Conversion | -7.50 | `0xA23003D0` |
| Conversion | 1e-101 | `0x00000001` |
| Rounding | 2.125, 2 places | chop 2.12; up 2.13; down 2.12; nearest 2.12 |
| Subtraction | 7.50 - 2.25 | 5.25 |
| Division | 1 / 3, nearest | 0.3333333 |
| Division | 1 / 3, round-up | 0.3333334 |
| Invalid operation | 0 / 0 | NaN |

Run the regression suite with Node.js (not required to use the website):

```sh
node tests/test.js
```

## Publish to GitHub

Upload the contents of the project folder to a repository (public, or grant the instructor access). To deploy with GitHub Pages, choose **Settings → Pages → Deploy from a branch**, then choose `main` and `/ (root)`. The project does not automatically upload or deploy itself.

See `ANALYSIS.md` for implementation details and limitations.

# Product registration checker

A phone-first web app for checking product and business registrations in **Nigeria** and **South Africa**.

| What | Nigeria | South Africa |
|---|---|---|
| Medicines, food, cosmetics, health products | NAFDAC | SAHPRA |
| Electrical goods, building materials, compulsory standards | SON | NRCS |
| Phones and radio equipment | NCC | ICASA |
| Pharmacies | PCN | SAPC |
| Companies | CAC | CIPC |

## How it works

Regulators don't offer public APIs, and several use robot checks, so the app doesn't query them directly. Instead:

1. You enter or scan the number on the pack.
2. The app checks its format where possible. That covers NAFDAC numbers, IMEI check digits, and CIPC numbers, which encode the company type and year.
3. The app links you to the official register to search.
4. You share a screenshot or the text of the result. The app reads it and compares it with the label: number, name, holder, status, expiry and address.

The comparison rules are plain JavaScript in `logic.js` and covered by tests.

## Running

It's a static site, so open `index.html` or serve the folder.

Label scanning, reading result screenshots, the alert search and saved history use Claude features. These only work when the page runs as a Claude artifact. On a plain web host, those buttons are hidden, and format checks, official links and the rule-based verdicts still work.

## Tests

```
node tests/logic.test.js
```

## Disclaimer

Independent tool, not run by or affiliated with any regulator. A matching registration shows that a registration is real, not that a particular pack is genuine.

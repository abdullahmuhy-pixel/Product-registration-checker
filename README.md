# Product registration checker

A phone-first web app for checking product and business registrations in **Nigeria**, **South Africa** and **Ghana**.

| What | Nigeria | South Africa | Ghana |
|---|---|---|---|
| Medicines, food, cosmetics, health products | NAFDAC | SAHPRA | FDA Ghana |
| Electrical goods, building materials, compulsory standards | SON | NRCS | GSA |
| Phones and radio equipment | NCC | ICASA | NCA |
| Pharmacies | PCN | SAPC | Pharmacy Council |
| Companies | CAC | CIPC | ORC |

## How it works

Regulators don't offer public APIs, and several use robot checks, so the app doesn't query them directly. Instead:

1. You enter or scan the number on the pack.
2. The app checks its format where possible. That covers NAFDAC numbers, IMEI check digits, and CIPC numbers, which encode the company type and year.
3. The app links you to the official register to search.
4. You share a screenshot or the text of the result. The app reads it and compares it with the label: number, name, holder, status, expiry and address.

The comparison rules are plain JavaScript in `logic.js` and covered by tests.

## Barcode check

Works in every country. The app reads a barcode from a photo or typed digits, then:

- checks the check digit (GTIN-8, 12, 13 and 14), and
- shows which national GS1 office issued the number, from GS1's prefix list.

The prefix shows where the brand registered the barcode, not where the product was made, so a mismatch is shown as a note only.

## Expiry tracker

Keep a list of products with their expiry dates. Dates are typed as printed (EXP 12/2027, 15 MAR 2027, 03/27) and read day-first. Month-only dates count as the end of that month. In the Claude version, the list is saved privately per person. On a plain web host, it's saved in the browser.

## Adding a country

Nigeria is hand-built in `index.html`. Other countries are entries in `countries.js`. Each entry lists the regulators, the fields to collect, the official register links, and hints for reading results. Add an entry and a button in the country switch.

## Running

It's a static site, so open `index.html` or serve the folder.

Label scanning, reading result screenshots, the alert search and saved history use Claude features. These only work when the page runs as a Claude artifact. On a plain web host, those buttons are hidden, and format checks, official links and the rule-based verdicts still work.

## Tests

```
node tests/logic.test.js
```

## Disclaimer

Independent tool, not run by or affiliated with any regulator. A matching registration shows that a registration is real, not that a particular pack is genuine.

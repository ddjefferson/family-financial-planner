# Family Financial Planner

Educational planning tool for couples planning a family. Not individualized tax, legal, or investment advice; complex situations deserve a licensed planner or CPA.

## Status: M1 (calculation engine) in progress
- `data/federal-2026.json` — sourced 2026 federal tax and FICA figures (each file carries source URLs, retrieval date, and verification status).
- `src/tax.ts` — federal income tax (MFJ), per-spouse FICA, Child Tax Credit (incl. refundable part), tax-free VA income, "gross needed for target take-home."
- `src/state-tax.ts`, `src/va.ts`, `src/occupations.ts` — state income tax (50 states + DC), VA compensation, occupation wage lookup.
- `src/cost-of-living.ts` — national BLS spending for a couple + children, adjusted by BEA price levels per state, comfort setting and savings rate; `incomeNeeded` and `rankStates` give the gross wages a household needs in each state.
- `src/mortgage.ts` — amortization, PITI + PMI, VA loan handling, 28/36 affordability, 1-point rate impact.
- `src/housing.ts` — home affordability by state: property tax and insurance data, VA funding fee fixed-point, rate impact.
- `src/vault.ts` — AES-256-GCM encryption (PBKDF2 key) for saved plans; `docs/storage.js` keeps only the encrypted envelope in IndexedDB.
- `tests/` — 57 tests. Run: `npm test` (Node 22+, no dependencies).

## Web app (M2 quick start)
Live: https://ddjefferson.github.io/family-financial-planner/

`docs/` is a static site (no backend; runs in the browser). Rebuild the engine for the browser with `npm run build`, then serve `docs/` (for example `python3 -m http.server -d docs`). GitHub Pages can publish the `docs/` folder directly.

## Still needed for M1 (see DATA_NEEDED.md)
See DATA_NEEDED.md for the done and still-needed list.

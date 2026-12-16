# Family Financial Planner

Educational planning tool for couples planning a family. Not individualized tax, legal, or investment advice; complex situations deserve a licensed planner or CPA.

## Status: M1 (calculation engine) in progress
- `data/federal-2026.json` — sourced 2026 federal tax and FICA figures (each file carries source URLs, retrieval date, and verification status).
- `src/tax.ts` — federal income tax (MFJ), per-spouse FICA, Child Tax Credit (incl. refundable part), tax-free VA income, "gross needed for target take-home."
- `src/state-tax.ts`, `src/va.ts`, `src/occupations.ts` — state income tax (50 states + DC), VA compensation, occupation wage lookup.
- `src/mortgage.ts` — amortization, PITI + PMI, VA loan handling, 28/36 affordability, 1-point rate impact.
- `tests/` — 25 tests. Run: `npm test` (Node 22+, no dependencies).

## Still needed for M1 (see DATA_NEEDED.md)
State income tax, cost-of-living baselines, property tax and insurance by state, health care, VA compensation rates, BLS wages (CNM, SOC 29-1161), mortgage rate feed.

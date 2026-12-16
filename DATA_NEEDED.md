# Data status (nothing is hard-coded; each file carries sources, retrieval date, and status)

## Done
- Federal 2026 tax, FICA, Child Tax Credit (data/federal-2026.json)
- State income tax, 50 states + DC, MFJ (data/state-income-tax-2026.json) — secondary source (Tax Foundation); see "simplifications" in the file
- VA disability compensation by rating (data/va-compensation.json) — VA.gov, effective date as stated on the page
- Mortgage rates: Freddie Mac PMMS as of 2026-12-10 (data/rates.json); VA funding-fee table and exemptions (data/va-loan.json)
- Nurse-midwife (SOC 29-1161) national wages (data/occupations.json) — May 2024, via O*NET/BLS

## Still needed
1. CNM wages by state and May 2025 national update (BLS OEWS tables; the BLS pages could not be read in this session)
2. Cost-of-living baselines (free federal route): BEA Regional Price Parities by state (2025 data released 2026-12-10; full table only in BEA's interactive tool/download, not readable here) plus BLS Consumer Expenditure Survey composition table for married couples with/without children. MIT Living Wage data is NOT used (site asks not to scrape; license from the Living Wage Institute if wanted).
3. Property tax and homeowners insurance rates by state
4. Health care: premiums, deductibles, out-of-pocket maximums, maternity and pediatric costs
5. State veteran benefits (property-tax exemptions etc.)
6. Live PMMS refresh (currently a dated snapshot)
7. Verify against primary sources: each state's rules at its revenue agency; federal CTC phase-out, refundable floor, Additional Medicare threshold (flagged in the JSON)

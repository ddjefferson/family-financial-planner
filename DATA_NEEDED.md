# Data status (nothing is hard-coded; each file carries sources, retrieval date, and status)

## Done
- Federal 2026 tax, FICA, Child Tax Credit (data/federal-2026.json)
- State income tax, 50 states + DC, MFJ (data/state-income-tax-2026.json) — secondary source (Tax Foundation); see "simplifications" in the file
- VA disability compensation by rating (data/va-compensation.json) — VA.gov, effective date as stated on the page
- Nurse-midwife (SOC 29-1161) national wages (data/occupations.json) — May 2024, via O*NET/BLS

## Still needed
1. CNM wages by state and May 2025 national update (BLS OEWS tables; the BLS pages could not be read in this session)
2. Cost-of-living baselines by state and family size (MIT Living Wage Calculator, BEA Regional Price Parities)
3. Property tax and homeowners insurance rates by state
4. Health care: premiums, deductibles, out-of-pocket maximums, maternity and pediatric costs
5. VA loan funding-fee table and state veteran benefits (property-tax exemptions etc.)
6. Mortgage rates (Freddie Mac PMMS) with manual override
7. Verify against primary sources: each state's rules at its revenue agency; federal CTC phase-out, refundable floor, Additional Medicare threshold (flagged in the JSON)

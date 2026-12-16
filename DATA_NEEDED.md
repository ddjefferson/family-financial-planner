# Data status (nothing is hard-coded; each file carries sources, retrieval date, and status)

## Done
- Federal 2026 tax, FICA, Child Tax Credit (data/federal-2026.json)
- State income tax, 50 states + DC, MFJ (data/state-income-tax-2026.json) — secondary source (Tax Foundation); see "simplifications" in the file
- VA disability compensation by rating (data/va-compensation.json) — VA.gov, effective date as stated on the page
- Cost of living: BEA regional price parities 2025 by state (data/rpp-2025.json) and BLS Consumer Expenditure 2025 spending by household type (data/spending-baseline-2025.json), rebuilt by scripts/import_cost_data.py from data/raw/
- Mortgage rates: Freddie Mac PMMS as of 2026-12-10 (data/rates.json); VA funding-fee table and exemptions (data/va-loan.json)
- Nurse-midwife (SOC 29-1161) national wages (data/occupations.json) — May 2024, via O*NET/BLS

## Still needed
1. CNM wages by state and May 2025 national update (BLS OEWS tables; the BLS pages could not be read in this session)
2. Child care by state (current model uses the national average embedded in 'household operations'); a state-level source such as the DOL National Database of Childcare Prices would sharpen it
3. Property tax and homeowners insurance rates by state
4. Health care: premiums, deductibles, out-of-pocket maximums, maternity and pediatric costs
5. State veteran benefits (property-tax exemptions etc.)
6. Live PMMS refresh (currently a dated snapshot)
7. Verify against primary sources: each state's rules at its revenue agency; federal CTC phase-out, refundable floor, Additional Medicare threshold (flagged in the JSON)

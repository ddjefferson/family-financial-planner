# Data status (nothing is hard-coded; each file carries sources, retrieval date, and status)

## Done
- Federal 2026 tax, FICA, Child Tax Credit (data/federal-2026.json)
- State income tax, 50 states + DC, MFJ (data/state-income-tax-2026.json) — secondary source (Tax Foundation); see "simplifications" in the file
- VA disability compensation by rating (data/va-compensation.json) — VA.gov, effective date as stated on the page
- Cost of living: BEA regional price parities 2025 by state (data/rpp-2025.json) and BLS Consumer Expenditure 2025 spending by household type (data/spending-baseline-2025.json), rebuilt by scripts/import_cost_data.py from data/raw/
- Child care by state: DOL Women's Bureau NDCP 2022 state medians (data/childcare-2022.json; scripts/import_childcare.py). Health premiums: KFF 2025 (data/health-premiums-2025.json)
- Mortgage rates: Freddie Mac PMMS as of 2026-12-10 (data/rates.json); VA funding-fee table and exemptions (data/va-loan.json)
- Nurse-midwife (SOC 29-1161) national wages (data/occupations.json) — May 2024, via O*NET/BLS
- Property tax by state: Census ACS 2020-2024 5-year, via PropertyShark (data/property-tax-2024.json; scripts/build-home-data.py). Alaska's printed rate (1.11%) disagrees with its own median tax / median value (0.21%); flagged in the file. Homeowners insurance: Insurance.com/Quadrant 2026 averages (data/home-insurance-2026.json), a commercial source on a $300,000 dwelling; other publishers differ

## Still needed
1. CNM wages by state and May 2025 national update (BLS OEWS tables; the BLS pages could not be read in this session)
2. Inflate child care prices from 2022 dollars to today (needs a documented index such as CPI child care); county-level prices for metro-specific results
3. Primary-source property tax (Census ACS tables B25103/B25077 directly), county-level rates, and a second insurance source to cross-check; resolve the Alaska discrepancy
4. Out-of-pocket health costs, marketplace plan premiums, and maternity/pediatric costs by state
5. State veteran benefits (property-tax exemptions etc.)
6. Live PMMS refresh (currently a dated snapshot)
7. Verify against primary sources: each state's rules at its revenue agency; federal CTC phase-out, refundable floor, Additional Medicare threshold (flagged in the JSON)

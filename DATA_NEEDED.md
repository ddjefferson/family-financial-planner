# Data still to source (nothing below is hard-coded; each needs a cited, dated JSON file)
1. State income tax rules for 50 states + DC (Tax Foundation / state revenue agencies). Engine currently takes an optional effective-rate placeholder.
2. Cost-of-living baselines by state and family size (MIT Living Wage Calculator, BEA Regional Price Parities).
3. Property tax and homeowners insurance rates by state.
4. Health care: premiums, deductibles, out-of-pocket maximums, maternity and pediatric costs.
5. VA: disability compensation rates by rating with dependents (VA.gov), VA loan funding-fee table, state veteran benefits.
6. BLS OEWS wages: Certified Nurse-Midwife (SOC 29-1161) national and by state, median and 10th/90th percentile.
7. Mortgage rates (Freddie Mac PMMS) with manual override.
8. Re-verify against IRS Rev. Proc. 2025-32: CTC phase-out and refundable floor, Additional Medicare threshold (flagged in the JSON).

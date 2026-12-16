import { federalData } from "./data.ts";
import { stateIncomeTax as stateTaxFor } from "./state-tax.ts";
import type { Bracket, FederalData, TaxInput, TaxResult } from "./types.ts";

const round2 = (n: number) => Math.round(n * 100) / 100;

export function bracketTax(taxable: number, brackets: Bracket[]): number {
  let tax = 0;
  for (let i = 0; i < brackets.length; i++) {
    const lo = brackets[i].from;
    const hi = i + 1 < brackets.length ? brackets[i + 1].from : Infinity;
    if (taxable > lo) tax += (Math.min(taxable, hi) - lo) * brackets[i].rate;
  }
  return tax;
}

/** FICA is computed per worker: the Social Security cap applies to each spouse separately. */
export function ficaFor(wages: [number, number], d: FederalData = federalData) {
  const f = d.fica;
  const ss = wages.reduce((s, w) => s + Math.min(Math.max(w, 0), f.socialSecurityWageBase) * f.socialSecurityRate, 0);
  const combined = Math.max(wages[0], 0) + Math.max(wages[1], 0);
  const medicare = combined * f.medicareRate + Math.max(combined - f.additionalMedicareThresholdMFJ, 0) * f.additionalMedicareRate;
  return { socialSecurity: ss, medicare };
}

export function childTaxCredit(agi: number, earned: number, taxBeforeCredit: number, kids: number, d: FederalData = federalData) {
  const c = d.childTaxCredit;
  if (kids <= 0) return { total: 0, refundable: 0 };
  const excess = Math.max(agi - c.phaseOutThresholdMFJ, 0);
  const reduction = Math.ceil(excess / 1000) * c.phaseOutRatePer1000;
  const credit = Math.max(kids * c.perChild - reduction, 0);
  const nonRefundable = Math.min(credit, taxBeforeCredit);
  const unused = credit - nonRefundable;
  const refundable = Math.min(unused, kids * c.maxRefundablePerChild, Math.max(earned - c.refundableEarnedIncomeFloor, 0) * c.refundableRate);
  return { total: nonRefundable + refundable, refundable };
}

export function computeTax(input: TaxInput, d: FederalData = federalData): TaxResult {
  const grossWages = Math.max(input.wages[0], 0) + Math.max(input.wages[1], 0);
  const preTax = input.preTaxDeductions ?? 0;
  const adjustedIncome = Math.max(grossWages - preTax, 0);
  const taxableIncome = Math.max(adjustedIncome - d.marriedFilingJointly.standardDeduction, 0);
  const before = bracketTax(taxableIncome, d.marriedFilingJointly.brackets);
  const ctc = childTaxCredit(adjustedIncome, grossWages, before, input.qualifyingChildren, d);
  const nonRefundablePart = ctc.total - ctc.refundable;
  const federalIncomeTax = before - nonRefundablePart - ctc.refundable; // may be negative (refund)
  const { socialSecurity, medicare } = ficaFor(input.wages, d);
  const stateIncomeTax = input.state
    ? stateTaxFor(input.state, adjustedIncome)
    : Math.max(adjustedIncome - d.marriedFilingJointly.standardDeduction, 0) * (input.stateEffectiveRate ?? 0);
  const totalTax = federalIncomeTax + socialSecurity + medicare + stateIncomeTax;
  const netAnnualCash = grossWages - preTax - totalTax + (input.nonTaxableIncome ?? 0);
  return {
    grossWages: round2(grossWages), adjustedIncome: round2(adjustedIncome), taxableIncome: round2(taxableIncome),
    federalIncomeTaxBeforeCredits: round2(before), childTaxCredit: round2(ctc.total), refundableChildCredit: round2(ctc.refundable),
    federalIncomeTax: round2(federalIncomeTax), socialSecurity: round2(socialSecurity), medicare: round2(medicare),
    stateIncomeTax: round2(stateIncomeTax), totalTax: round2(totalTax), netAnnualCash: round2(netAnnualCash),
    effectiveRate: grossWages > 0 ? round2((totalTax / grossWages) * 10000) / 10000 : 0,
  };
}

/**
 * Smallest combined wage income whose after-tax cash covers `targetNetCash`.
 * Wages are split by `spouse1Share` (0..1). Monotonic, so bisection is safe.
 */
export function grossNeededForNet(
  targetNetCash: number,
  opts: { qualifyingChildren: number; nonTaxableIncome?: number; state?: string; stateEffectiveRate?: number; preTaxDeductions?: number; spouse1Share?: number },
  d: FederalData = federalData,
): number {
  const share = opts.spouse1Share ?? 0.5;
  const net = (g: number) => computeTax({ wages: [g * share, g * (1 - share)], ...opts }, d).netAnnualCash;
  let lo = 0, hi = 5_000_000;
  if (net(hi) < targetNetCash) return Infinity;
  for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (net(mid) >= targetNetCash) hi = mid; else lo = mid; }
  return Math.ceil(hi);
}

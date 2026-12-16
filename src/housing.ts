import propertyTaxJson from "../data/property-tax-2024.json" with { type: "json" };
import insuranceJson from "../data/home-insurance-2026.json" with { type: "json" };
import { maxAffordablePrice, monthlyPITI, ratePointImpact, type AffordInput } from "./mortgage.ts";
import { vaFundingFeeRate, vaFeeExemptFromRating } from "./rates.ts";

export const propertyTaxData = propertyTaxJson as unknown as {
  referencePeriod: string; retrievedOn: string; source: { name: string; url: string }; note: string; flags: string[];
  states: Record<string, { effectiveRate: number; medianHomeValue: number; medianTaxPaid: number }>;
};
export const insuranceData = insuranceJson as unknown as {
  referencePeriod: string; retrievedOn: string; source: { name: string; url: string }; note: string;
  assumptions: { dwellingCoverage: number }; nationalAverage: number; annualPremium: Record<string, number>;
};

/** Assumed private mortgage insurance rate on conventional loans under 20% down (a planning figure, not a quote). */
export const PMI_RATE = 0.006;

export function propertyTaxRate(state: string): number {
  const s = propertyTaxData.states[state.toUpperCase()];
  if (!s) throw new Error(`No property tax data for ${state}`);
  return s.effectiveRate;
}
export function insuranceRate(state: string): number {
  const p = insuranceData.annualPremium[state.toUpperCase()];
  if (p === undefined) throw new Error(`No insurance data for ${state}`);
  return p / insuranceData.assumptions.dwellingCoverage;
}
export const medianHomeValue = (state: string) => propertyTaxData.states[state.toUpperCase()].medianHomeValue;

export interface HomeAffordabilityInput {
  state: string;
  /** Income lenders would count, per year (wages plus VA compensation, which lenders accept). */
  qualifyingIncome: number;
  monthlyDebts: number;
  downPayment: number;
  annualRate: number;
  years?: number;
  loanType: "conventional" | "va";
  vaRating?: number;
  monthlyHoa?: number;
  frontEndRatio?: number; backEndRatio?: number;
}

export function homeAffordability(i: HomeAffordabilityInput) {
  const years = i.years ?? 30;
  const exempt = i.loanType === "va" && vaFeeExemptFromRating(i.vaRating ?? 0);
  const base: AffordInput = {
    grossAnnualIncome: i.qualifyingIncome, monthlyDebts: i.monthlyDebts, downPayment: i.downPayment,
    annualRate: i.annualRate, years, propertyTaxRate: propertyTaxRate(i.state), insuranceRate: insuranceRate(i.state),
    pmiRate: PMI_RATE, monthlyHoa: i.monthlyHoa, loanType: i.loanType,
    frontEndRatio: i.frontEndRatio, backEndRatio: i.backEndRatio,
  };
  // The VA funding fee depends on the down payment share, which depends on the price: iterate to a fixed point.
  let fee = 0, res = maxAffordablePrice(base);
  if (i.loanType === "va") {
    for (let k = 0; k < 6; k++) {
      fee = vaFundingFeeRate({ downPaymentPct: res.maxPrice > 0 ? i.downPayment / res.maxPrice : 0, exempt });
      const next = maxAffordablePrice({ ...base, fundingFeeRate: fee });
      if (next.maxPrice === res.maxPrice) { res = next; break; }
      res = next;
    }
  }
  const price = res.maxPrice;
  const full = { ...base, price, fundingFeeRate: fee };
  const piti = monthlyPITI(full);
  const impact = price > 0 ? ratePointImpact(piti.loan, i.annualRate, years) : { monthlyDelta: 0, lifetimeInterestDelta: 0 };
  return {
    maxPrice: price, monthlyBudget: res.monthlyBudget, bindingRule: res.bindingRule, piti,
    downPaymentPct: price > 0 ? i.downPayment / price : 0,
    fundingFeeRate: fee, fundingFeeExempt: exempt,
    propertyTaxRate: base.propertyTaxRate, insuranceRate: base.insuranceRate,
    stateMedianHomeValue: medianHomeValue(i.state),
    vsStateMedian: price > 0 ? price / medianHomeValue(i.state) : 0,
    onePointHigherRate: impact,
  };
}

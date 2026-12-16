import ratesJson from "../data/rates.json" with { type: "json" };
import vaLoanJson from "../data/va-loan.json" with { type: "json" };

export const mortgageRates = ratesJson as unknown as { pmms: { asOf: string; fixed30: number; fixed15: number; source: { name: string; url: string } } };
const vaLoan = vaLoanJson as unknown as { effectiveDate: string; purchaseFundingFee: Record<"firstUse" | "afterFirstUse", { under5pct: number; from5to10pct: number; tenPctOrMore: number }> };

/** VA purchase-loan funding fee rate. `exempt` is true for veterans receiving VA disability compensation (rating > 0). */
export function vaFundingFeeRate(opts: { downPaymentPct: number; firstUse?: boolean; exempt?: boolean }): number {
  if (opts.exempt) return 0;
  const t = vaLoan.purchaseFundingFee[opts.firstUse === false ? "afterFirstUse" : "firstUse"];
  if (opts.downPaymentPct >= 0.10) return t.tenPctOrMore;
  if (opts.downPaymentPct >= 0.05) return t.from5to10pct;
  return t.under5pct;
}
/** Disability-rated veterans (rating above 0%) are exempt, which is why the rating matters for housing. */
export const vaFeeExemptFromRating = (rating: number) => rating > 0;

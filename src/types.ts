export interface Bracket { rate: number; from: number }
export interface FederalData {
  taxYear: number;
  retrievedOn: string;
  sources: { name: string; url: string }[];
  marriedFilingJointly: { standardDeduction: number; brackets: Bracket[] };
  childTaxCredit: {
    perChild: number; maxRefundablePerChild: number; refundableEarnedIncomeFloor: number;
    refundableRate: number; phaseOutThresholdMFJ: number; phaseOutRatePer1000: number; sourceStatus: string;
  };
  fica: {
    socialSecurityRate: number; socialSecurityWageBase: number; medicareRate: number;
    additionalMedicareRate: number; additionalMedicareThresholdMFJ: number; sourceStatus: string;
  };
}
export interface TaxInput {
  /** Taxable W-2 style wages for each spouse (annual). */
  wages: [number, number];
  /** Tax-free income (e.g. VA disability compensation). Never taxed; shown for cash-flow only. */
  nonTaxableIncome?: number;
  qualifyingChildren: number;
  /** Pre-tax deductions from wages (401k, HSA, health premiums), combined. */
  preTaxDeductions?: number;
  /** Two-letter state code (or DC). Uses data/state-income-tax-2026.json. */
  state?: string;
  /** Fallback: flat effective state rate, used only when `state` is not given. */
  stateEffectiveRate?: number;
}
export interface TaxResult {
  grossWages: number; adjustedIncome: number; taxableIncome: number;
  federalIncomeTaxBeforeCredits: number; childTaxCredit: number; refundableChildCredit: number;
  federalIncomeTax: number; socialSecurity: number; medicare: number; stateIncomeTax: number;
  totalTax: number; netAnnualCash: number; effectiveRate: number;
}

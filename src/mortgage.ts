const round2 = (n: number) => Math.round(n * 100) / 100;

/** Standard fixed-rate amortization payment (principal + interest), monthly. */
export function monthlyPI(loan: number, annualRate: number, years: number): number {
  const n = years * 12;
  if (loan <= 0) return 0;
  if (annualRate === 0) return loan / n;
  const r = annualRate / 12;
  return (loan * r) / (1 - Math.pow(1 + r, -n));
}

export interface HomeInput {
  price: number; downPayment: number; annualRate: number; years: number;
  propertyTaxRate: number; insuranceRate: number; pmiRate?: number; monthlyHoa?: number;
  /** VA loans: no PMI, no minimum down payment. Funding fee is financed (see fundingFeeRate). */
  loanType?: "conventional" | "va"; fundingFeeRate?: number;
}
export function monthlyPITI(h: HomeInput) {
  const va = h.loanType === "va";
  const baseLoan = Math.max(h.price - h.downPayment, 0);
  const loan = baseLoan * (1 + (va ? h.fundingFeeRate ?? 0 : 0));
  const ltv = h.price > 0 ? baseLoan / h.price : 0;
  const pi = monthlyPI(loan, h.annualRate, h.years);
  const tax = (h.price * h.propertyTaxRate) / 12;
  const ins = (h.price * h.insuranceRate) / 12;
  const pmi = !va && ltv > 0.8 ? (loan * (h.pmiRate ?? 0)) / 12 : 0;
  const hoa = h.monthlyHoa ?? 0;
  return { loan: round2(loan), pi: round2(pi), tax: round2(tax), insurance: round2(ins), pmi: round2(pmi), hoa, total: round2(pi + tax + ins + pmi + hoa) };
}

export interface AffordInput extends Omit<HomeInput, "price"> {
  grossAnnualIncome: number; monthlyDebts: number;
  /** Rule-of-thumb ratios. Defaults are the common 28/36 guideline; lenders vary. */
  frontEndRatio?: number; backEndRatio?: number;
}
export function maxAffordablePrice(a: AffordInput) {
  const m = a.grossAnnualIncome / 12;
  const front = m * (a.frontEndRatio ?? 0.28);
  const back = m * (a.backEndRatio ?? 0.36) - a.monthlyDebts;
  const budget = Math.max(Math.min(front, back), 0);
  const cost = (price: number) => monthlyPITI({ ...a, price }).total;
  let lo = a.downPayment, hi = 10_000_000;
  if (cost(lo) > budget) return { maxPrice: 0, monthlyBudget: round2(budget), bindingRule: front <= back ? "front-end" : "back-end" } as const;
  for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (cost(mid) <= budget) lo = mid; else hi = mid; }
  return { maxPrice: Math.floor(lo), monthlyBudget: round2(budget), bindingRule: front <= back ? "front-end" : "back-end" } as const;
}

/** Lifetime interest difference for a one-point rate change (the "1-point rate" slider readout). */
export function ratePointImpact(loan: number, annualRate: number, years: number, deltaPoints = 0.01) {
  const life = (r: number) => monthlyPI(loan, r, years) * years * 12 - loan;
  const base = life(annualRate), alt = life(annualRate + deltaPoints);
  return { monthlyDelta: round2(monthlyPI(loan, annualRate + deltaPoints, years) - monthlyPI(loan, annualRate, years)), lifetimeInterestDelta: round2(alt - base) };
}

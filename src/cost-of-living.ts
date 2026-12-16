import rppJson from "../data/rpp-2025.json" with { type: "json" };
import baselineJson from "../data/spending-baseline-2025.json" with { type: "json" };
import premiumJson from "../data/health-premiums-2025.json" with { type: "json" };
import { computeTax, grossNeededForNet } from "./tax.ts";
import { stateCodes } from "./state-tax.ts";

type Cols = { coupleOnly: number; withChildrenTotal: number; oldestUnder6: number; oldest6to17: number };
type RppLine = "allItems" | "goods" | "housing" | "utilities" | "otherServices";
export const rppData = rppJson as unknown as { referencePeriod: string; us: Record<RppLine, number>; states: Record<string, Record<RppLine, number>> };
export const baselineData = baselineJson as unknown as {
  referencePeriod: string; averageChildrenUnder18: { oldestUnder6: number; oldest6to17: number };
  annualSpendingByCategory: Record<string, Cols>; caveats: string[];
};

export const premiumData = premiumJson as unknown as { tableYear: string; retrievedOn: string; source: { name: string; url: string }; us: { employee: number }; states: Record<string, { employee: number; employer: number; total: number }> };

export type Category = keyof typeof baselineJson.annualSpendingByCategory;

/**
 * MODEL ASSUMPTION (not data): which BEA price line adjusts each spending category.
 * Shelter follows the housing-rent index, utilities follow the utilities index, goods-heavy categories follow goods,
 * service-heavy categories follow other-services, the rest follow all-items. Editable.
 */
export const RPP_LINE_FOR: Record<string, RppLine | null> = {
  shelter: "housing", utilities: "utilities",
  food: "goods", apparel: "goods", personalCare: "goods", householdOther: "goods",
  householdOperations: "otherServices", healthcareOther: "otherServices", healthInsurance: null, entertainment: "otherServices", education: "otherServices",
  transportation: "allItems", other: "allItems", cashContributions: null,
};

export type Comfort = "frugal" | "comfortable" | "generous";
/**
 * MODEL SETTING (not data): "comfortable" is the national average spending of married couples in the BLS survey.
 * Frugal/generous scale only the discretionary categories listed below. Users can change these.
 */
export const COMFORT_MULTIPLIER: Record<Comfort, number> = { frugal: 0.75, comfortable: 1, generous: 1.25 };
export const DISCRETIONARY: string[] = ["entertainment", "apparel", "personalCare", "other", "cashContributions"];

export interface Kids { under6: number; school: number }
export interface SpendingOpts { state: string; kids: Kids; comfort?: Comfort; rppLineFor?: Record<string, RppLine | null> }

/** State employee share of family health premiums relative to the U.S. (applies to the health-insurance category). */
export function premiumLevel(state: string): number {
  const s = premiumData.states[state.toUpperCase()];
  if (!s) throw new Error(`Unknown state code: ${state}`);
  return s.employee / premiumData.us.employee;
}

/** Price level of a state relative to the U.S. for one BEA line (1.00 = national average). */
export function priceLevel(state: string, line: RppLine): number {
  const s = rppData.states[state.toUpperCase()];
  if (!s) throw new Error(`Unknown state code: ${state}`);
  return s[line] / rppData.us[line];
}

/**
 * National baseline for a couple plus children, built only from data: couples without children, plus each child's
 * share of the gap between couples-with-children and couples-without, scaled to the survey's average child count.
 */
export function nationalSpending(kids: Kids): Record<string, number> {
  const out: Record<string, number> = {};
  const { oldestUnder6: k6, oldest6to17: k17 } = baselineData.averageChildrenUnder18;
  for (const [cat, c] of Object.entries(baselineData.annualSpendingByCategory)) {
    out[cat] = c.coupleOnly + kids.under6 * ((c.oldestUnder6 - c.coupleOnly) / k6) + kids.school * ((c.oldest6to17 - c.coupleOnly) / k17);
  }
  return out;
}

export function annualSpending(o: SpendingOpts) {
  const base = nationalSpending(o.kids);
  const map = o.rppLineFor ?? RPP_LINE_FOR;
  const mult = COMFORT_MULTIPLIER[o.comfort ?? "comfortable"];
  const byCategory: Record<string, number> = {};
  let total = 0;
  for (const [cat, v] of Object.entries(base)) {
    const line = map[cat];
    let x = Math.max(v, 0) * (cat === "healthInsurance" ? premiumLevel(o.state) : line ? priceLevel(o.state, line) : 1);
    if (DISCRETIONARY.includes(cat)) x *= mult;
    byCategory[cat] = Math.round(x);
    total += byCategory[cat];
  }
  return { byCategory, total };
}

export interface NeedOpts extends SpendingOpts {
  /** Share of take-home put into savings/retirement (user setting; the CE baseline excludes retirement contributions). */
  savingsRate?: number;
  /** Tax-free income such as VA disability compensation, per year. */
  nonTaxableIncome?: number;
  /** Share of wages earned by spouse 1 (0..1). */
  spouse1Share?: number;
}
export function incomeNeeded(o: NeedOpts) {
  const { byCategory, total } = annualSpending(o);
  const savings = o.savingsRate ?? 0.10;
  const netNeeded = Math.round(total / (1 - savings));
  const children = o.kids.under6 + o.kids.school;
  const grossWages = grossNeededForNet(netNeeded, { qualifyingChildren: children, state: o.state, nonTaxableIncome: o.nonTaxableIncome, spouse1Share: o.spouse1Share });
  const tax = computeTax({ wages: [grossWages * (o.spouse1Share ?? 0.5), grossWages * (1 - (o.spouse1Share ?? 0.5))], qualifyingChildren: children, state: o.state, nonTaxableIncome: o.nonTaxableIncome });
  return { state: o.state.toUpperCase(), spending: total, byCategory, savings: netNeeded - total, netNeeded, grossWagesNeeded: grossWages, totalTax: tax.totalTax, effectiveTaxRate: tax.effectiveRate };
}

/** Every state and DC, cheapest to costliest by required gross wages. */
export function rankStates(o: Omit<NeedOpts, "state">) {
  return stateCodes.map((s) => incomeNeeded({ ...o, state: s })).sort((a, b) => a.grossWagesNeeded - b.grossWagesNeeded);
}

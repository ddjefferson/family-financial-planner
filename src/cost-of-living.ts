import rppJson from "../data/rpp-2025.json" with { type: "json" };
import baselineJson from "../data/spending-baseline-2025.json" with { type: "json" };
import premiumJson from "../data/health-premiums-2025.json" with { type: "json" };
import childcareJson from "../data/childcare-2022.json" with { type: "json" };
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

type Ages = { infant: number | null; toddler: number | null; preschool: number | null; schoolage: number | null };
export const childcareData = childcareJson as unknown as {
  studyYear: number; retrievedOn: string; source: { name: string; url: string };
  states: Record<string, { center?: Ages; family?: Ages }>; population: Record<string, { infant: number; toddler: number; preschool: number; schoolage: number }>;
};
const mean = (xs: (number | null | undefined)[]) => { const v = xs.filter((x): x is number => typeof x === "number" && x > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
/** Median weekly price for a stage: center care, else family care. Under 6 averages infant, toddler and preschool. */
function stagePrice(state: string, stage: "under6" | "school"): number | null {
  const s = childcareData.states[state];
  if (!s) return null;
  for (const t of [s.center, s.family]) {
    if (!t) continue;
    const p = stage === "under6" ? mean([t.infant, t.toddler, t.preschool]) : mean([t.schoolage]);
    if (p) return p;
  }
  return null;
}
const US_PRICE = (() => {
  const out: Record<"under6" | "school", number> = { under6: 0, school: 0 };
  for (const stage of ["under6", "school"] as const) {
    let w = 0, sum = 0;
    for (const code of Object.keys(childcareData.states)) {
      const p = stagePrice(code, stage), pop = childcareData.population[code];
      if (p && pop) { const wt = stage === "under6" ? pop.infant + pop.toddler + pop.preschool : pop.schoolage; w += wt; sum += wt * p; }
    }
    out[stage] = sum / w;
  }
  return out;
})();
/**
 * Child care price level vs. the U.S. (population-weighted state medians, 2022).
 * If a state lacks a school-age price, its under-6 level is used instead; with no data at all the level is 1.
 */
export function childcareLevel(state: string, stage: "under6" | "school"): number {
  const code = state.toUpperCase();
  if (!childcareData.states[code]) throw new Error(`Unknown state code: ${state}`);
  const p = stagePrice(code, stage);
  if (p) return p / US_PRICE[stage];
  if (stage === "school") return childcareLevel(code, "under6");
  return 1;
}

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

function spendingParts(kids: Kids) {
  const { oldestUnder6: k6, oldest6to17: k17 } = baselineData.averageChildrenUnder18;
  const base: Record<string, number> = {}, inc6: Record<string, number> = {}, incS: Record<string, number> = {};
  for (const [cat, c] of Object.entries(baselineData.annualSpendingByCategory)) {
    base[cat] = c.coupleOnly;
    inc6[cat] = kids.under6 * ((c.oldestUnder6 - c.coupleOnly) / k6);
    incS[cat] = kids.school * ((c.oldest6to17 - c.coupleOnly) / k17);
  }
  return { base, inc6, incS };
}

/**
 * National baseline for a couple plus children, built only from data: couples without children, plus each child's
 * share of the gap between couples-with-children and couples-without, scaled to the survey's average child count.
 */
export function nationalSpending(kids: Kids): Record<string, number> {
  const { base, inc6, incS } = spendingParts(kids);
  return Object.fromEntries(Object.keys(base).map((c) => [c, base[c] + inc6[c] + incS[c]]));
}

export function annualSpending(o: SpendingOpts) {
  const { base, inc6, incS } = spendingParts(o.kids);
  const map = o.rppLineFor ?? RPP_LINE_FOR;
  const mult = COMFORT_MULTIPLIER[o.comfort ?? "comfortable"];
  const byCategory: Record<string, number> = {};
  let total = 0;
  for (const cat of Object.keys(base)) {
    const line = map[cat];
    const lvl = line ? priceLevel(o.state, line) : 1;
    let x: number;
    if (cat === "healthInsurance") x = Math.max(base[cat] + inc6[cat] + incS[cat], 0) * premiumLevel(o.state);
    else if (cat === "householdOperations") {
      // Per-child growth in this category is mostly paid child care, so it follows state child care prices.
      x = Math.max(base[cat], 0) * lvl + Math.max(inc6[cat], 0) * childcareLevel(o.state, "under6") + Math.max(incS[cat], 0) * childcareLevel(o.state, "school");
    } else x = Math.max(base[cat] + inc6[cat] + incS[cat], 0) * lvl;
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

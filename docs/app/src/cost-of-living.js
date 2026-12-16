import rppJson from "../data/rpp-2025.json" with { type: "json" };
import baselineJson from "../data/spending-baseline-2025.json" with { type: "json" };
import premiumJson from "../data/health-premiums-2025.json" with { type: "json" };
import childcareJson from "../data/childcare-2022.json" with { type: "json" };
import { computeTax, grossNeededForNet } from "./tax.js";
import { stateCodes } from "./state-tax.js";
export const rppData = rppJson;
export const baselineData = baselineJson;
export const premiumData = premiumJson;
export const childcareData = childcareJson;
const mean = (xs) => { const v = xs.filter((x) => typeof x === "number" && x > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
/** Median weekly price for a stage: center care, else family care. Under 6 averages infant, toddler and preschool. */
function stagePrice(state, stage) {
    const s = childcareData.states[state];
    if (!s)
        return null;
    for (const t of [s.center, s.family]) {
        if (!t)
            continue;
        const p = stage === "under6" ? mean([t.infant, t.toddler, t.preschool]) : mean([t.schoolage]);
        if (p)
            return p;
    }
    return null;
}
const US_PRICE = (() => {
    const out = { under6: 0, school: 0 };
    for (const stage of ["under6", "school"]) {
        let w = 0, sum = 0;
        for (const code of Object.keys(childcareData.states)) {
            const p = stagePrice(code, stage), pop = childcareData.population[code];
            if (p && pop) {
                const wt = stage === "under6" ? pop.infant + pop.toddler + pop.preschool : pop.schoolage;
                w += wt;
                sum += wt * p;
            }
        }
        out[stage] = sum / w;
    }
    return out;
})();
/**
 * Child care price level vs. the U.S. (population-weighted state medians, 2022).
 * If a state lacks a school-age price, its under-6 level is used instead; with no data at all the level is 1.
 */
export function childcareLevel(state, stage) {
    const code = state.toUpperCase();
    if (!childcareData.states[code])
        throw new Error(`Unknown state code: ${state}`);
    const p = stagePrice(code, stage);
    if (p)
        return p / US_PRICE[stage];
    if (stage === "school")
        return childcareLevel(code, "under6");
    return 1;
}
/**
 * MODEL ASSUMPTION (not data): which BEA price line adjusts each spending category.
 * Shelter follows the housing-rent index, utilities follow the utilities index, goods-heavy categories follow goods,
 * service-heavy categories follow other-services, the rest follow all-items. Editable.
 */
export const RPP_LINE_FOR = {
    shelter: "housing", utilities: "utilities",
    food: "goods", apparel: "goods", personalCare: "goods", householdOther: "goods",
    householdOperations: "otherServices", healthcareOther: "otherServices", healthInsurance: null, entertainment: "otherServices", education: "otherServices",
    transportation: "allItems", other: "allItems", cashContributions: null,
};
/**
 * MODEL SETTING (not data): "comfortable" is the national average spending of married couples in the BLS survey.
 * Frugal/generous scale only the discretionary categories listed below. Users can change these.
 */
export const COMFORT_MULTIPLIER = { frugal: 0.75, comfortable: 1, generous: 1.25 };
export const DISCRETIONARY = ["entertainment", "apparel", "personalCare", "other", "cashContributions"];
/** State employee share of family health premiums relative to the U.S. (applies to the health-insurance category). */
export function premiumLevel(state) {
    const s = premiumData.states[state.toUpperCase()];
    if (!s)
        throw new Error(`Unknown state code: ${state}`);
    return s.employee / premiumData.us.employee;
}
/** Price level of a state relative to the U.S. for one BEA line (1.00 = national average). */
export function priceLevel(state, line) {
    const s = rppData.states[state.toUpperCase()];
    if (!s)
        throw new Error(`Unknown state code: ${state}`);
    return s[line] / rppData.us[line];
}
function spendingParts(kids) {
    const { oldestUnder6: k6, oldest6to17: k17 } = baselineData.averageChildrenUnder18;
    const base = {}, inc6 = {}, incS = {};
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
export function nationalSpending(kids) {
    const { base, inc6, incS } = spendingParts(kids);
    return Object.fromEntries(Object.keys(base).map((c) => [c, base[c] + inc6[c] + incS[c]]));
}
export function annualSpending(o) {
    const { base, inc6, incS } = spendingParts(o.kids);
    const map = o.rppLineFor ?? RPP_LINE_FOR;
    const mult = COMFORT_MULTIPLIER[o.comfort ?? "comfortable"];
    const byCategory = {};
    let total = 0;
    for (const cat of Object.keys(base)) {
        const line = map[cat];
        const lvl = line ? priceLevel(o.state, line) : 1;
        let x;
        if (cat === "healthInsurance")
            x = Math.max(base[cat] + inc6[cat] + incS[cat], 0) * premiumLevel(o.state);
        else if (cat === "householdOperations") {
            // Per-child growth in this category is mostly paid child care, so it follows state child care prices.
            x = Math.max(base[cat], 0) * lvl + Math.max(inc6[cat], 0) * childcareLevel(o.state, "under6") + Math.max(incS[cat], 0) * childcareLevel(o.state, "school");
        }
        else
            x = Math.max(base[cat] + inc6[cat] + incS[cat], 0) * lvl;
        if (DISCRETIONARY.includes(cat))
            x *= mult;
        byCategory[cat] = Math.round(x);
        total += byCategory[cat];
    }
    return { byCategory, total };
}
export function incomeNeeded(o) {
    const { byCategory, total } = annualSpending(o);
    const savings = o.savingsRate ?? 0.10;
    const netNeeded = Math.round(total / (1 - savings));
    const children = o.kids.under6 + o.kids.school;
    const grossWages = grossNeededForNet(netNeeded, { qualifyingChildren: children, state: o.state, nonTaxableIncome: o.nonTaxableIncome, spouse1Share: o.spouse1Share });
    const tax = computeTax({ wages: [grossWages * (o.spouse1Share ?? 0.5), grossWages * (1 - (o.spouse1Share ?? 0.5))], qualifyingChildren: children, state: o.state, nonTaxableIncome: o.nonTaxableIncome });
    return { state: o.state.toUpperCase(), spending: total, byCategory, savings: netNeeded - total, netNeeded, grossWagesNeeded: grossWages, totalTax: tax.totalTax, effectiveTaxRate: tax.effectiveRate };
}
/** Every state and DC, cheapest to costliest by required gross wages. */
export function rankStates(o) {
    return stateCodes.map((s) => incomeNeeded({ ...o, state: s })).sort((a, b) => a.grossWagesNeeded - b.grossWagesNeeded);
}

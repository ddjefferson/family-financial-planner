import stateJson from "../data/state-income-tax-2026.json" with { type: "json" };
import { bracketTax } from "./tax.js";
export const stateTaxData = stateJson;
export const stateCodes = Object.keys(stateTaxData.states);
/** Married-filing-jointly state income tax on wage income. See `simplifications` in the data file. */
export function stateIncomeTax(code, income) {
    const s = stateTaxData.states[code.toUpperCase()];
    if (!s)
        throw new Error(`Unknown state code: ${code}`);
    if (s.brackets.length === 0)
        return 0;
    const taxable = Math.max(income - s.standardDeduction - s.personalExemption, 0);
    return Math.max(bracketTax(taxable, s.brackets) - s.credit, 0);
}

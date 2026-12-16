import propertyTaxJson from "../data/property-tax-2024.json" with { type: "json" };
import insuranceJson from "../data/home-insurance-2026.json" with { type: "json" };
import { maxAffordablePrice, monthlyPITI, ratePointImpact } from "./mortgage.js";
import { vaFundingFeeRate, vaFeeExemptFromRating } from "./rates.js";
export const propertyTaxData = propertyTaxJson;
export const insuranceData = insuranceJson;
/** Assumed private mortgage insurance rate on conventional loans under 20% down (a planning figure, not a quote). */
export const PMI_RATE = 0.006;
export function propertyTaxRate(state) {
    const s = propertyTaxData.states[state.toUpperCase()];
    if (!s)
        throw new Error(`No property tax data for ${state}`);
    return s.effectiveRate;
}
export function insuranceRate(state) {
    const p = insuranceData.annualPremium[state.toUpperCase()];
    if (p === undefined)
        throw new Error(`No insurance data for ${state}`);
    return p / insuranceData.assumptions.dwellingCoverage;
}
export const medianHomeValue = (state) => propertyTaxData.states[state.toUpperCase()].medianHomeValue;
export function homeAffordability(i) {
    const years = i.years ?? 30;
    const exempt = i.loanType === "va" && vaFeeExemptFromRating(i.vaRating ?? 0);
    const base = {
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
            if (next.maxPrice === res.maxPrice) {
                res = next;
                break;
            }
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

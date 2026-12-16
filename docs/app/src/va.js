import vaJson from "../data/va-compensation.json" with { type: "json" };
export const vaData = vaJson;
export const VA_RATINGS = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
/** Monthly tax-free VA disability compensation. Children are under 18. Ratings of 0 pay nothing. */
export function vaMonthlyCompensation(rating, opts) {
    if (rating === 0)
        return 0;
    const row = vaData.monthly[String(rating)];
    if (!row)
        throw new Error(`Unsupported VA rating: ${rating} (use 0, 10, 20, ... 100)`);
    // 10% and 20% rates do not vary with dependents.
    if (rating <= 20)
        return row.alone;
    const { hasSpouse, children } = opts;
    let base;
    if (children <= 0)
        base = hasSpouse ? row.spouse : row.alone;
    else
        base = hasSpouse ? row.oneChildSpouse : row.oneChild;
    const extra = Math.max(children - 1, 0) * (row.addChildUnder18 ?? 0);
    return Math.round((base + extra) * 100) / 100;
}
export const vaAnnualCompensation = (rating, opts) => Math.round(vaMonthlyCompensation(rating, opts) * 12 * 100) / 100;

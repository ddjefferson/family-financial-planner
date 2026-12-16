import vaJson from "../data/va-compensation.json" with { type: "json" };

type Row = { alone: number; spouse?: number; oneChild?: number; oneChildSpouse?: number; addChildUnder18?: number; spouseAidAttendance?: number };
export const vaData = vaJson as unknown as { effectiveDate: string; retrievedOn: string; source: { name: string; url: string }; monthly: Record<string, Row> };
export const VA_RATINGS = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100] as const;

/** Monthly tax-free VA disability compensation. Children are under 18. Ratings of 0 pay nothing. */
export function vaMonthlyCompensation(rating: number, opts: { hasSpouse: boolean; children: number }): number {
  if (rating === 0) return 0;
  const row = vaData.monthly[String(rating)];
  if (!row) throw new Error(`Unsupported VA rating: ${rating} (use 0, 10, 20, ... 100)`);
  // 10% and 20% rates do not vary with dependents.
  if (rating <= 20) return row.alone;
  const { hasSpouse, children } = opts;
  let base: number;
  if (children <= 0) base = hasSpouse ? row.spouse! : row.alone;
  else base = hasSpouse ? row.oneChildSpouse! : row.oneChild!;
  const extra = Math.max(children - 1, 0) * (row.addChildUnder18 ?? 0);
  return Math.round((base + extra) * 100) / 100;
}
export const vaAnnualCompensation = (rating: number, opts: { hasSpouse: boolean; children: number }) =>
  Math.round(vaMonthlyCompensation(rating, opts) * 12 * 100) / 100;

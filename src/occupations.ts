import occ from "../data/occupations.json" with { type: "json" };

interface Wages { p10: number; p25: number; median: number; p75: number; p90: number }
interface Occupation { title: string; national: { referencePeriod: string; annual: Wages; source: { name: string; url: string } }; byState: Record<string, { annual: Wages; referencePeriod: string }>; status: string }
export const occupationData = occ as unknown as { occupations: Record<string, Occupation> };

/** State wages when sourced, otherwise national wages. `scope` tells the UI which one it got. */
export function occupationWages(soc: string, state?: string) {
  const o = occupationData.occupations[soc];
  if (!o) throw new Error(`Occupation not loaded: ${soc}`);
  const st = state ? o.byState[state.toUpperCase()] : undefined;
  return st
    ? { title: o.title, scope: "state" as const, referencePeriod: st.referencePeriod, annual: st.annual }
    : { title: o.title, scope: "national" as const, referencePeriod: o.national.referencePeriod, annual: o.national.annual };
}
export const CERTIFIED_NURSE_MIDWIFE = "29-1161";

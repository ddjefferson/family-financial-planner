import occ from "../data/occupations.json" with { type: "json" };
export const occupationData = occ;
/** State wages when sourced, otherwise national wages. `scope` tells the UI which one it got. */
export function occupationWages(soc, state) {
    const o = occupationData.occupations[soc];
    if (!o)
        throw new Error(`Occupation not loaded: ${soc}`);
    const st = state ? o.byState[state.toUpperCase()] : undefined;
    return st
        ? { title: o.title, scope: "state", referencePeriod: st.referencePeriod, annual: st.annual }
        : { title: o.title, scope: "national", referencePeriod: o.national.referencePeriod, annual: o.national.annual };
}
export const CERTIFIED_NURSE_MIDWIFE = "29-1161";

import { incomeNeeded, rankStates, annualSpending, type Comfort, type Kids } from "./cost-of-living.ts";
import { computeTax } from "./tax.ts";
import { vaAnnualCompensation } from "./va.ts";
import { occupationWages, CERTIFIED_NURSE_MIDWIFE } from "./occupations.ts";
import { stateTaxData } from "./state-tax.ts";
import { federalData } from "./data.ts";
import { baselineData, rppData, premiumData, childcareData } from "./cost-of-living.ts";
import { vaData } from "./va.ts";
import { propertyTaxData, insuranceData } from "./housing.ts";
import { mortgageRates } from "./rates.ts";

export interface DashboardInputs {
  state: string; kids: Kids; comfort: Comfort; savingsRate: number;
  vaRating: number;               // husband's VA disability rating, 0 for none
  wages1: number;                 // spouse 1 annual wages
  spouse2IsCNM: boolean;          // use national median certified nurse-midwife pay for spouse 2
  wages2: number;                 // used when spouse2IsCNM is false
}

const stateName = (c: string) => stateTaxData.states[c].name;

export function buildDashboard(i: DashboardInputs) {
  const children = i.kids.under6 + i.kids.school;
  const va = vaAnnualCompensation(i.vaRating, { hasSpouse: true, children });
  const cnm = occupationWages(CERTIFIED_NURSE_MIDWIFE, i.state);
  const wages2 = i.spouse2IsCNM ? cnm.annual.median : i.wages2;
  const need = incomeNeeded({ state: i.state, kids: i.kids, comfort: i.comfort, savingsRate: i.savingsRate, nonTaxableIncome: va });
  const have = computeTax({ wages: [i.wages1, wages2], qualifyingChildren: children, state: i.state, nonTaxableIncome: va });
  const haveWages = i.wages1 + wages2;
  const ranking = rankStates({ kids: i.kids, comfort: i.comfort, savingsRate: i.savingsRate, nonTaxableIncome: va });
  const rank = ranking.findIndex((r) => r.state === i.state.toUpperCase()) + 1;
  const plusOne = incomeNeeded({ state: i.state, kids: { ...i.kids, under6: i.kids.under6 + 1 }, comfort: i.comfort, savingsRate: i.savingsRate, nonTaxableIncome: vaAnnualCompensation(i.vaRating, { hasSpouse: true, children: children + 1 }) });
  const netAvailableForSpendingAndSaving = have.netAnnualCash;
  const spendingNeeded = need.netNeeded;
  return {
    stateName: stateName(i.state), va, wages2, haveWages,
    spouse2Wage: { scope: cnm.scope, period: cnm.referencePeriod, title: cnm.title },
    needWages: need.grossWagesNeeded, needNet: need.netNeeded, spending: need.spending, savings: need.savings,
    byCategory: need.byCategory, taxAtNeed: need.totalTax,
    haveNet: netAvailableForSpendingAndSaving, haveTax: have.totalTax,
    gapWages: haveWages - need.grossWagesNeeded,
    gapNet: netAvailableForSpendingAndSaving - spendingNeeded,
    addChildDelta: plusOne.grossWagesNeeded - need.grossWagesNeeded,
    rank, of: ranking.length,
    cheapest: ranking.slice(0, 5).map((r) => ({ state: r.state, name: stateName(r.state), wages: r.grossWagesNeeded })),
    costliest: ranking.slice(-5).reverse().map((r) => ({ state: r.state, name: stateName(r.state), wages: r.grossWagesNeeded })),
    hasEnough: haveWages >= need.grossWagesNeeded,
  };
}

export function sourcesAndAssumptions() {
  return {
    sources: [
      { name: "Federal tax and payroll tax, 2026 (IRS, SSA)", asOf: federalData.retrievedOn, url: federalData.sources[0].url },
      { name: "State income tax, 2026 (Tax Foundation; verify with state agency)", asOf: stateTaxData.retrievedOn, url: stateTaxData.sources[0].url },
      { name: "Regional price parities, " + rppData.referencePeriod + " (BEA)", asOf: "2026-12-10 release", url: "https://apps.bea.gov/regional/downloadzip.htm" },
      { name: "Consumer spending by household type, " + baselineData.referencePeriod + " (BLS)", asOf: "2026-12-16", url: "https://www.bls.gov/cex/tables.htm" },
      { name: "Employee share of family health premiums by state, " + premiumData.tableYear + " (KFF)", asOf: premiumData.retrievedOn, url: premiumData.source.url },
      { name: "Child care prices by state, " + childcareData.studyYear + " dollars (US Dept. of Labor Women's Bureau)", asOf: childcareData.retrievedOn, url: childcareData.source.url },
      { name: "VA disability compensation rates (VA.gov), effective " + vaData.effectiveDate, asOf: vaData.retrievedOn, url: vaData.source.url },
      { name: "Mortgage rates, national average (Freddie Mac)", asOf: mortgageRates.pmms.asOf, url: mortgageRates.pmms.source.url },
      { name: "Property tax rates, " + propertyTaxData.referencePeriod + " (Census ACS, via PropertyShark)", asOf: propertyTaxData.retrievedOn, url: propertyTaxData.source.url },
      { name: "Homeowners insurance averages, " + insuranceData.referencePeriod + " (Insurance.com / Quadrant; commercial source)", asOf: insuranceData.retrievedOn, url: insuranceData.source.url },
      { name: "Certified nurse-midwife wages, national, May 2024 (BLS via O*NET)", asOf: "2026-12-16", url: "https://www.onetonline.org/link/localwages/29-1161.00" },
    ],
    assumptions: [
      "\"Comfortable\" = average spending of U.S. married couples in the BLS survey, adjusted for each state's prices.",
      "Frugal and generous change only discretionary categories (entertainment, apparel, personal care, other, giving) to 75% and 125%.",
      "Taxes assume married filing jointly with the standard deduction. State rules omit dependent credits and local taxes.",
      "Spouse 2 nurse-midwife pay is the national median; state-level pay is not yet sourced.",
      "Health insurance uses the state employee share of employer family premiums (employer-sponsored coverage assumed); child care follows 2022 state median market prices for center-based care (family care where a state lacks center data); other health costs and housing use national averages scaled by state price levels, not local quotes.",
      "Home affordability uses the 28% housing and 36% total-debt guideline on pay plus VA compensation, a 30-year fixed loan, state median property tax rates and average insurance premiums. Your county, city and the specific home can differ a lot. Alaska's tax rate is flagged because its source figures disagree.",
      ...baselineData.caveats,
    ],
    disclaimer: "Educational planning estimate only. It is not individualized tax, legal, investment or financial advice. A licensed planner or CPA can account for details this tool does not.",
  };
}
export { annualSpending };

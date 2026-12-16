import { test } from "node:test";
import assert from "node:assert/strict";
import { premiumLevel, premiumData, nationalSpending, annualSpending, incomeNeeded, rankStates, priceLevel, baselineData, rppData, stateCodes } from "../src/index.ts";

const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);

test("no children reproduces the BLS couple-only total (excluding insurance and pensions)", () => {
  assert.ok(Math.abs(sum(nationalSpending({ under6: 0, school: 0 })) - 82937) < 2);
});

test("one child under 6 adds the per-child share of the BLS gap", () => {
  const gap = (94138 - 82937) / baselineData.averageChildrenUnder18.oldestUnder6;
  const d = sum(nationalSpending({ under6: 1, school: 0 })) - sum(nationalSpending({ under6: 0, school: 0 }));
  assert.ok(Math.abs(d - gap) < 2, String(d));
});

test("spending rises with each added child, in both age stages", () => {
  let prev = sum(nationalSpending({ under6: 0, school: 0 }));
  for (const k of [{ under6: 1, school: 0 }, { under6: 2, school: 0 }, { under6: 2, school: 1 }, { under6: 2, school: 2 }]) {
    const t = sum(nationalSpending(k)); assert.ok(t > prev); prev = t;
  }
});

test("every state has all five BEA lines and a positive price level", () => {
  assert.equal(Object.keys(rppData.states).length, 51);
  for (const s of stateCodes) for (const l of ["allItems", "goods", "housing", "utilities", "otherServices"] as const) assert.ok(priceLevel(s, l) > 0.3, `${s} ${l}`);
});

test("BEA anchors: California all-items and housing, Arkansas housing", () => {
  assert.ok(Math.abs(rppData.states.CA.allItems - 111.341) < 0.001);
  assert.ok(Math.abs(rppData.states.CA.housing - 153.761) < 0.001);
  assert.ok(Math.abs(rppData.states.AR.housing - 58.213) < 0.001);
});

test("California costs more than Arkansas for the same family", () => {
  const k = { under6: 1, school: 1 };
  assert.ok(annualSpending({ state: "CA", kids: k }).total > annualSpending({ state: "AR", kids: k }).total);
  assert.ok(incomeNeeded({ state: "CA", kids: k }).grossWagesNeeded > incomeNeeded({ state: "AR", kids: k }).grossWagesNeeded);
});

test("frugal < comfortable < generous", () => {
  const k = { under6: 1, school: 0 };
  const f = incomeNeeded({ state: "TX", kids: k, comfort: "frugal" }).grossWagesNeeded;
  const c = incomeNeeded({ state: "TX", kids: k, comfort: "comfortable" }).grossWagesNeeded;
  const g = incomeNeeded({ state: "TX", kids: k, comfort: "generous" }).grossWagesNeeded;
  assert.ok(f < c && c < g);
});

test("higher savings rate and more children raise the income needed; VA pay lowers it", () => {
  const base = incomeNeeded({ state: "TX", kids: { under6: 1, school: 0 } }).grossWagesNeeded;
  assert.ok(incomeNeeded({ state: "TX", kids: { under6: 1, school: 0 }, savingsRate: 0.2 }).grossWagesNeeded > base);
  assert.ok(incomeNeeded({ state: "TX", kids: { under6: 2, school: 0 } }).grossWagesNeeded > base);
  assert.ok(incomeNeeded({ state: "TX", kids: { under6: 1, school: 0 }, nonTaxableIncome: 20000 }).grossWagesNeeded < base - 15000);
});

test("result is self-consistent: wages needed produce the net cash needed", () => {
  const r = incomeNeeded({ state: "TX", kids: { under6: 1, school: 0 } });
  assert.ok(r.netNeeded - r.spending > 0);
  assert.ok(r.grossWagesNeeded > r.netNeeded);
});

test("ranking covers 51 jurisdictions, ascending", () => {
  const r = rankStates({ kids: { under6: 1, school: 1 } });
  assert.equal(r.length, 51);
  for (let i = 1; i < r.length; i++) assert.ok(r[i].grossWagesNeeded >= r[i - 1].grossWagesNeeded);
});


test("health insurance follows the state premium share; other health costs follow prices", () => {
  assert.ok(premiumLevel("OR") > 1.2 && premiumLevel("CT") < 0.7);
  assert.equal(Object.keys(premiumData.states).length, 51);
  const k = { under6: 1, school: 0 };
  const or = annualSpending({ state: "OR", kids: k }).byCategory.healthInsurance;
  const ct = annualSpending({ state: "CT", kids: k }).byCategory.healthInsurance;
  assert.ok(or > ct * 1.8);
});
test("splitting health care preserved the national total", () => {
  const cats = baselineData.annualSpendingByCategory as Record<string, { coupleOnly: number }>;
  assert.ok("healthInsurance" in cats && "healthcareOther" in cats && !("healthcare" in cats));
  assert.ok(Math.abs(cats.healthInsurance.coupleOnly + cats.healthcareOther.coupleOnly - 9464) < 1);
});

import { childcareLevel, childcareData } from "../src/index.ts";
test("child care levels cover all 51 jurisdictions with sane values", () => {
  assert.equal(Object.keys(childcareData.states).length, 51);
  for (const s of stateCodes) for (const st of ["under6", "school"] as const) { const v = childcareLevel(s, st); assert.ok(v > 0.3 && v < 3, `${s} ${st} ${v}`); }
});
test("Massachusetts child care costs more than Mississippi, and DC's missing school-age falls back", () => {
  assert.ok(childcareLevel("MA", "under6") > 1.5 * childcareLevel("MS", "under6"));
  assert.equal(childcareLevel("DC", "school"), childcareLevel("DC", "under6"));
});
test("child care prices change the cost of a young child, not the childless baseline", () => {
  const none = { under6: 0, school: 0 }, one = { under6: 1, school: 0 };
  const hoDiffMA = annualSpending({ state: "MA", kids: one }).byCategory.householdOperations - annualSpending({ state: "MA", kids: none }).byCategory.householdOperations;
  const hoDiffMS = annualSpending({ state: "MS", kids: one }).byCategory.householdOperations - annualSpending({ state: "MS", kids: none }).byCategory.householdOperations;
  assert.ok(hoDiffMA > 2 * hoDiffMS);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { stateIncomeTax, stateCodes, stateTaxData, computeTax, vaMonthlyCompensation, vaAnnualCompensation, occupationWages, CERTIFIED_NURSE_MIDWIFE } from "../src/index.ts";

test("all 50 states plus DC are present", () => {
  assert.equal(stateCodes.length, 51);
  assert.ok(stateCodes.includes("DC") && stateCodes.includes("TX") && stateCodes.includes("MS"));
});

test("brackets are ascending and rates sane for every state", () => {
  for (const [code, s] of Object.entries(stateTaxData.states)) {
    for (let i = 0; i < s.brackets.length; i++) {
      assert.ok(s.brackets[i].rate >= 0 && s.brackets[i].rate < 0.15, `${code} rate`);
      if (i) { assert.ok(s.brackets[i].from > s.brackets[i - 1].from, `${code} order`); assert.ok(s.brackets[i].rate >= s.brackets[i - 1].rate, `${code} monotone`); }
    }
  }
});

test("no-income-tax states owe nothing on wages", () => {
  for (const c of ["TX", "FL", "TN", "WA", "NV", "AK", "NH", "SD", "WY"]) assert.equal(stateIncomeTax(c, 250000), 0, c);
});

test("hand-calculated state taxes at $100,000 MFJ", () => {
  assert.equal(stateIncomeTax("PA", 100000), 3070);                // 3.07% flat, no deductions
  assert.ok(Math.abs(stateIncomeTax("CO", 100000) - 2983.2) < 0.005); // (100000-32200)*4.4%
  assert.ok(Math.abs(stateIncomeTax("GA", 100000) - 3944.4) < 0.005); // (100000-24000)*5.19%
  assert.ok(Math.abs(stateIncomeTax("AL", 100000) - 4345) < 0.005);   // taxable 88,500: 20 + 200 + 4,125
});

test("computeTax uses state rules; TX household keeps more than a CO one", () => {
  const tx = computeTax({ wages: [60000, 40000], qualifyingChildren: 1, state: "TX" });
  const co = computeTax({ wages: [60000, 40000], qualifyingChildren: 1, state: "CO" });
  assert.equal(tx.stateIncomeTax, 0);
  assert.ok(co.stateIncomeTax > 2900 && co.netAnnualCash < tx.netAnnualCash);
});

test("unknown state throws", () => assert.throws(() => stateIncomeTax("ZZ", 1)));

test("VA monthly compensation matches the published table", () => {
  assert.equal(vaMonthlyCompensation(10, { hasSpouse: true, children: 3 }), 186.92); // 10% ignores dependents
  assert.equal(vaMonthlyCompensation(40, { hasSpouse: false, children: 0 }), 824.49);
  assert.equal(vaMonthlyCompensation(30, { hasSpouse: true, children: 0 }), 640.36);
  assert.equal(vaMonthlyCompensation(30, { hasSpouse: true, children: 2 }), 723.36); // 690.36 + 33.00
  assert.equal(vaMonthlyCompensation(100, { hasSpouse: true, children: 3 }), 4700.55); // 4,474.47 + 2 x 113.04
  assert.equal(vaMonthlyCompensation(0, { hasSpouse: true, children: 2 }), 0);
});

test("VA annual compensation is 12x monthly and enters take-home untaxed", () => {
  const annual = vaAnnualCompensation(50, { hasSpouse: true, children: 1 });
  assert.equal(annual, 1370.68 * 12);
  const withVa = computeTax({ wages: [90000, 0], qualifyingChildren: 1, state: "TX", nonTaxableIncome: annual });
  const without = computeTax({ wages: [90000, 0], qualifyingChildren: 1, state: "TX" });
  assert.equal(withVa.totalTax, without.totalTax);
});

test("CNM occupation lookup falls back to national and says so", () => {
  const w = occupationWages(CERTIFIED_NURSE_MIDWIFE, "TX");
  assert.equal(w.scope, "national");
  assert.equal(w.annual.median, 128790);
  assert.ok(w.annual.p10 < w.annual.median && w.annual.median < w.annual.p90);
});

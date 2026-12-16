import { test } from "node:test";
import assert from "node:assert/strict";
import { computeTax, bracketTax, grossNeededForNet, federalData } from "../src/index.ts";

// Expected values are hand-calculated from the 2026 MFJ schedule in data/federal-2026.json.
test("MFJ $100k wages, no children (hand-calculated)", () => {
  // taxable = 100,000 - 32,200 = 67,800; tax = 24,800*10% + 43,000*12% = 7,640
  const r = computeTax({ wages: [50000, 50000], qualifyingChildren: 0 });
  assert.equal(r.taxableIncome, 67800);
  assert.equal(r.federalIncomeTax, 7640);
  assert.equal(r.socialSecurity, 6200);
  assert.equal(r.medicare, 1450);
  assert.equal(r.netAnnualCash, 84710);
});

test("Child Tax Credit reduces tax, nonrefundable portion", () => {
  const r = computeTax({ wages: [50000, 50000], qualifyingChildren: 2 });
  assert.equal(r.childTaxCredit, 4400);
  assert.equal(r.federalIncomeTax, 3240);
});

test("Refundable CTC when no tax is owed, capped at $1,700 per child", () => {
  // one earner, $30k: taxable 0; refundable = min(4400, 3400, 15%*(30000-2500)=4125) = 3400
  const r = computeTax({ wages: [30000, 0], qualifyingChildren: 2 });
  assert.equal(r.federalIncomeTax, -3400);
  assert.equal(r.refundableChildCredit, 3400);
});

test("Social Security cap applies per spouse", () => {
  const one = computeTax({ wages: [200000, 0], qualifyingChildren: 0 });
  assert.equal(one.socialSecurity, 11439); // 184,500 * 6.2%
  const two = computeTax({ wages: [100000, 100000], qualifyingChildren: 0 });
  assert.equal(two.socialSecurity, 12400); // neither spouse hits the cap
});

test("Additional Medicare applies above $250k combined", () => {
  const r = computeTax({ wages: [150000, 150000], qualifyingChildren: 0 });
  assert.equal(r.medicare, 300000 * 0.0145 + 50000 * 0.009);
});

test("VA disability income is never taxed but counts as cash", () => {
  const base = computeTax({ wages: [60000, 40000], qualifyingChildren: 1 });
  const va = computeTax({ wages: [60000, 40000], qualifyingChildren: 1, nonTaxableIncome: 20000 });
  assert.equal(va.totalTax, base.totalTax);
  assert.equal(va.netAnnualCash, base.netAnnualCash + 20000);
});

test("bracket boundaries are continuous", () => {
  const b = federalData.marriedFilingJointly.brackets;
  assert.equal(bracketTax(24800, b), 2480);
  assert.ok(Math.abs(bracketTax(24801, b) - 2480.12) < 1e-9);
});

test("grossNeededForNet inverts computeTax", () => {
  const target = 90000;
  const g = grossNeededForNet(target, { qualifyingChildren: 2 });
  const net = computeTax({ wages: [g / 2, g / 2], qualifyingChildren: 2 }).netAnnualCash;
  assert.ok(net >= target && net - target < 5, `net ${net}`);
});

test("more children never raises the income needed for the same take-home", () => {
  const g0 = grossNeededForNet(80000, { qualifyingChildren: 0 });
  const g2 = grossNeededForNet(80000, { qualifyingChildren: 2 });
  assert.ok(g2 <= g0);
});

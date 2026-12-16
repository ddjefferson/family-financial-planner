import { test } from "node:test";
import assert from "node:assert/strict";
import { monthlyPI, monthlyPITI, maxAffordablePrice, ratePointImpact } from "../src/index.ts";

test("30-year $300k at 6% payment (standard amortization)", () => {
  assert.ok(Math.abs(monthlyPI(300000, 0.06, 30) - 1798.65) < 0.01);
});

test("0% rate is straight-line", () => {
  assert.equal(monthlyPI(120000, 0, 10), 1000);
});

const base = { downPayment: 20000, annualRate: 0.065, years: 30, propertyTaxRate: 0.018, insuranceRate: 0.006, pmiRate: 0.007 };

test("PMI applies only above 80% LTV on conventional loans", () => {
  assert.ok(monthlyPITI({ ...base, price: 200000 }).pmi > 0);
  assert.equal(monthlyPITI({ ...base, price: 200000, downPayment: 40000 }).pmi, 0);
});

test("VA loan: no PMI even with no down payment; funding fee is financed", () => {
  const r = monthlyPITI({ ...base, price: 300000, downPayment: 0, loanType: "va", fundingFeeRate: 0.0215 });
  assert.equal(r.pmi, 0);
  assert.ok(Math.abs(r.loan - 300000 * 1.0215) < 0.01);
});

test("max affordable price sits exactly at the budget boundary", () => {
  const a = { ...base, downPayment: 40000, grossAnnualIncome: 120000, monthlyDebts: 0 };
  const r = maxAffordablePrice(a);
  assert.ok(monthlyPITI({ ...a, price: r.maxPrice }).total <= r.monthlyBudget);
  assert.ok(monthlyPITI({ ...a, price: r.maxPrice + 1000 }).total > r.monthlyBudget);
  assert.equal(r.bindingRule, "front-end");
});

test("heavy debt makes the back-end rule bind and lowers the price", () => {
  const a = { ...base, downPayment: 40000, grossAnnualIncome: 120000 };
  const clean = maxAffordablePrice({ ...a, monthlyDebts: 0 });
  const indebted = maxAffordablePrice({ ...a, monthlyDebts: 1500 });
  assert.equal(indebted.bindingRule, "back-end");
  assert.ok(indebted.maxPrice < clean.maxPrice);
});

test("one-point rate increase on $300k/30y", () => {
  const r = ratePointImpact(300000, 0.06, 30);
  assert.ok(Math.abs(r.monthlyDelta - 197.26) < 0.02, String(r.monthlyDelta));
  assert.ok(r.lifetimeInterestDelta > 70000);
});

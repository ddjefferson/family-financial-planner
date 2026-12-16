import { test } from "node:test";
import assert from "node:assert/strict";
import { homeAffordability, propertyTaxRate, insuranceRate, propertyTaxData, insuranceData } from "../src/index.ts";

const base = { state: "TX", qualifyingIncome: 188_790, monthlyDebts: 500, downPayment: 40_000, annualRate: 0.0723, loanType: "conventional" as const };

test("data covers 51 jurisdictions and matches transcribed values", () => {
  assert.equal(Object.keys(propertyTaxData.states).length, 51);
  assert.equal(Object.keys(insuranceData.annualPremium).length, 51);
  assert.equal(propertyTaxRate("TX"), 0.0149);
  assert.equal(propertyTaxRate("nj"), 0.0211);
  assert.ok(Math.abs(insuranceRate("TX") - 4582 / 300000) < 1e-12);
  assert.throws(() => propertyTaxRate("ZZ"));
});

test("payment at the max price stays within the budget", () => {
  const r = homeAffordability(base);
  assert.ok(r.maxPrice > 200_000);
  assert.ok(r.piti.total <= r.monthlyBudget + 1);
  const pricier = homeAffordability({ ...base, qualifyingIncome: 250_000 });
  assert.ok(pricier.maxPrice > r.maxPrice);
});

test("higher rate, more debt or higher taxes lower buying power", () => {
  const r = homeAffordability(base);
  assert.ok(homeAffordability({ ...base, annualRate: 0.0823 }).maxPrice < r.maxPrice);
  assert.ok(homeAffordability({ ...base, monthlyDebts: 2500 }).maxPrice < r.maxPrice);
  assert.ok(homeAffordability({ ...base, state: "NJ" }).maxPrice < homeAffordability({ ...base, state: "HI" }).maxPrice);
  assert.ok(r.onePointHigherRate.monthlyDelta > 0 && r.onePointHigherRate.lifetimeInterestDelta > 0);
});

test("VA loan: no PMI, no down payment needed, fee waived for rated veterans", () => {
  const va = homeAffordability({ ...base, loanType: "va", downPayment: 0, vaRating: 30 });
  assert.equal(va.piti.pmi, 0);
  assert.equal(va.fundingFeeExempt, true);
  assert.equal(va.fundingFeeRate, 0);
  assert.ok(va.maxPrice > 0);
  const unrated = homeAffordability({ ...base, loanType: "va", downPayment: 0, vaRating: 0 });
  assert.equal(unrated.fundingFeeExempt, false);
  assert.ok(unrated.fundingFeeRate > 0 && unrated.maxPrice < va.maxPrice);
  const conv0 = homeAffordability({ ...base, downPayment: 0 });
  assert.ok(conv0.piti.pmi > 0 && conv0.maxPrice < va.maxPrice);
});

test("zero income gives zero price", () => {
  assert.equal(homeAffordability({ ...base, qualifyingIncome: 0 }).maxPrice, 0);
});

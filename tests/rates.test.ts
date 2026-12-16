import { test } from "node:test";
import assert from "node:assert/strict";
import { vaFundingFeeRate, vaFeeExemptFromRating, mortgageRates, monthlyPITI } from "../src/index.ts";

test("VA funding fee table", () => {
  assert.equal(vaFundingFeeRate({ downPaymentPct: 0 }), 0.0215);
  assert.equal(vaFundingFeeRate({ downPaymentPct: 0, firstUse: false }), 0.033);
  assert.equal(vaFundingFeeRate({ downPaymentPct: 0.05 }), 0.015);
  assert.equal(vaFundingFeeRate({ downPaymentPct: 0.0499 }), 0.0215);
  assert.equal(vaFundingFeeRate({ downPaymentPct: 0.10 }), 0.0125);
});

test("disability-rated veterans are exempt; unrated are not", () => {
  assert.equal(vaFundingFeeRate({ downPaymentPct: 0, exempt: vaFeeExemptFromRating(30) }), 0);
  assert.equal(vaFundingFeeRate({ downPaymentPct: 0, exempt: vaFeeExemptFromRating(0) }), 0.0215);
});

test("exemption lowers the monthly payment on a $300k no-down VA purchase", () => {
  const base = { price: 300000, downPayment: 0, annualRate: mortgageRates.pmms.fixed30, years: 30, propertyTaxRate: 0.018, insuranceRate: 0.006, loanType: "va" as const };
  const fee = monthlyPITI({ ...base, fundingFeeRate: 0.0215 });
  const exempt = monthlyPITI({ ...base, fundingFeeRate: 0 });
  assert.ok(fee.total > exempt.total);
});

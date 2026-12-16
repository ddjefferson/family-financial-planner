import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDashboard, sourcesAndAssumptions, type DashboardInputs } from "../src/index.ts";

const base: DashboardInputs = { state: "TX", kids: { under6: 1, school: 0 }, comfort: "comfortable", savingsRate: 0.1, vaRating: 0, wages1: 60000, spouse2IsCNM: true, wages2: 0 };

test("CNM toggle uses the national median and says it is national", () => {
  const d = buildDashboard(base);
  assert.equal(d.wages2, 128790);
  assert.equal(d.spouse2Wage.scope, "national");
  assert.equal(d.haveWages, 60000 + 128790);
});

test("custom spouse 2 wage is used when CNM is off", () => {
  const d = buildDashboard({ ...base, spouse2IsCNM: false, wages2: 40000 });
  assert.equal(d.haveWages, 100000);
  assert.equal(d.hasEnough, false);
});

test("gap math and enough-flag agree", () => {
  const d = buildDashboard(base);
  assert.equal(d.gapWages, d.haveWages - d.needWages);
  assert.equal(d.hasEnough, d.gapWages >= 0);
});

test("adding a child raises the income needed; VA rating lowers it", () => {
  const d = buildDashboard(base);
  assert.ok(d.addChildDelta > 0);
  const v = buildDashboard({ ...base, vaRating: 50 });
  assert.ok(v.va > 16000 && v.needWages < d.needWages);
});

test("ranking summary is consistent", () => {
  const d = buildDashboard(base);
  assert.equal(d.of, 51);
  assert.ok(d.rank >= 1 && d.rank <= 51);
  assert.ok(d.cheapest[0].wages <= d.cheapest[4].wages && d.costliest[0].wages >= d.costliest[4].wages);
  assert.equal(Math.round(Object.values(d.byCategory).reduce((a, b) => a + b, 0)), d.spending);
});

test("sources, assumptions and disclaimer are present", () => {
  const s = sourcesAndAssumptions();
  assert.ok(s.sources.length >= 10 && s.assumptions.length >= 5 && /not individualized/i.test(s.disclaimer));
});

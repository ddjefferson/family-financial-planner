import { test } from "node:test";
import assert from "node:assert/strict";
import { createSession, seal, open } from "../src/index.ts";

const IT = 100_000; // fast for tests; production default is 600,000

test("round trip with the right passphrase", async () => {
  const s = await createSession("correct horse battery", IT);
  const env = await seal(s, { scenarios: [{ name: "Texas plan", kids: 1 }] });
  assert.equal(env.format, "ffp-vault");
  assert.ok(!JSON.stringify(env).includes("Texas"));
  const { value } = await open<{ scenarios: { name: string }[] }>(env, "correct horse battery");
  assert.equal(value.scenarios[0].name, "Texas plan");
});

test("wrong passphrase and tampering are rejected", async () => {
  const s = await createSession("correct horse battery", IT);
  const env = await seal(s, { a: 1 });
  await assert.rejects(open(env, "wrong passphrase!"), /did not unlock/);
  const flipped = { ...env, data: (env.data[0] === "A" ? "B" : "A") + env.data.slice(1) };
  await assert.rejects(open(flipped, "correct horse battery"), /did not unlock/);
});

test("fresh IV each seal, same key reopens, short passphrase refused, foreign file refused", async () => {
  const s = await createSession("correct horse battery", IT);
  const a = await seal(s, { n: 1 }), b = await seal(s, { n: 1 });
  assert.notEqual(a.iv, b.iv); assert.notEqual(a.data, b.data);
  assert.equal(((await open<{ n: number }>(b, "correct horse battery")).value).n, 1);
  await assert.rejects(createSession("short", IT), /at least 8/);
  await assert.rejects(open({ format: "x" } as never, "whatever pass"), /not a Family/);
  await assert.rejects(open({ ...a, iterations: 1 }, "correct horse battery"), /unsupported/);
});

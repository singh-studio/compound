// Run with:  node --test templates/personal-trainer/tests   (needs Node 18 or newer)
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import vm from "node:vm";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const Core = require(path.join(here, "../js/planner-core.js"));

// Read the real config so the tests follow whatever prices are set.
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(here, "../js/config.js"), "utf8"), sandbox);
const sample = sandbox.window.TEMPLATE_CONFIG.planner;

const cfg = {
  items: [
    { id: "a", type: "toggle", billing: "week", price: 38, name: "A", includes: ["b"] },
    { id: "b", type: "toggle", billing: "week", price: 12, name: "B" },
    { id: "q", type: "quantity", billing: "week", price: 65, name: "Q", min: 0, max: 4 },
    { id: "o", type: "toggle", billing: "once", price: 90, name: "O" },
    { id: "f", type: "toggle", billing: "week", price: 0.1, name: "F" },
    { id: "g", type: "toggle", billing: "week", price: 0.2, name: "G" }
  ],
  terms: [{ weeks: 4, discountPercent: 0 }, { weeks: 12, discountPercent: 5 }, { weeks: 24, discountPercent: 10 }]
};
const t = (selected, qty = {}, termIndex = 0, c = cfg) => Core.computeTotals(c, { selected, qty, termIndex });

test("nothing selected totals zero", () => {
  const r = t({});
  assert.equal(r.weeklyCents, 0);
  assert.equal(r.onceCents, 0);
  assert.equal(r.termTotalCents, 0);
  assert.equal(r.lines.length, 0);
});

test("weekly and one-off are kept apart", () => {
  const r = t({ a: true, o: true });
  assert.equal(r.weeklyCents, 3800);
  assert.equal(r.onceCents, 9000);
  assert.equal(r.termTotalCents, 3800 * 4 + 9000);
});

test("quantities multiply and are clamped to min/max", () => {
  assert.equal(t({}, { q: 3 }).weeklyCents, 19500);
  assert.equal(t({}, { q: 99 }).weeklyCents, 65 * 4 * 100);
  assert.equal(t({}, { q: -5 }).weeklyCents, 0);
  assert.equal(t({}, { q: "abc" }).weeklyCents, 0);
  assert.equal(t({}, { q: 2.9 }).weeklyCents, 13000);
});

test("an included item is free when its parent is selected, and charged when it is not", () => {
  const both = t({ a: true, b: true });
  assert.equal(both.weeklyCents, 3800);
  assert.equal(both.lines.find((l) => l.id === "b").included, true);
  assert.equal(t({ b: true }).weeklyCents, 1200);
});

test("term discount applies to weekly only, never to one-off", () => {
  const r = t({ a: true, o: true }, {}, 1);
  assert.equal(r.weeklyCents, 3610); // 38.00 less 5%
  assert.equal(r.onceCents, 9000);
  assert.equal(r.termTotalCents, 3610 * 12 + 9000);
  assert.equal(r.savedCents, 190 * 12);
  assert.equal(t({ a: true }, {}, 2).weeklyCents, 3420);
});

test("changing the term changes the total", () => {
  const sel = { a: true, o: true };
  assert.notEqual(t(sel, {}, 0).termTotalCents, t(sel, {}, 2).termTotalCents);
});

test("no floating point drift: 0.10 + 0.20 is exactly 30 cents", () => {
  assert.equal(t({ f: true, g: true }).weeklyCents, 30);
});

test("bad prices count as zero instead of breaking the total", () => {
  const bad = {
    items: [
      { id: "x", type: "toggle", billing: "week", price: "oops", name: "X" },
      { id: "y", type: "toggle", billing: "week", price: -5, name: "Y" }
    ],
    terms: []
  };
  const r = t({ x: true, y: true }, {}, 0, bad);
  assert.equal(r.weeklyCents, 0);
  assert.equal(r.weeks, 4);
});

test("an out-of-range term index falls back safely", () => {
  assert.equal(t({ a: true }, {}, 99).weeks, 24);
  assert.equal(t({ a: true }, {}, -1).weeks, 4);
});

test("selecting then deselecting returns to the same totals", () => {
  const before = t({ a: true }, { q: 1 }, 1);
  t({ a: true, o: true }, { q: 2 }, 2);
  assert.deepEqual(t({ a: true }, { q: 1 }, 1), before);
});

test("money formatting: whole amounts have no decimals, others have two", () => {
  assert.equal(Core.formatMoney(3800, "en-US", "USD"), "$38");
  assert.equal(Core.formatMoney(3610, "en-US", "USD"), "$36.10");
});

test("the shipped sample config works end to end", () => {
  const r = Core.computeTotals(sample, {
    selected: { programme: true, checkins: true, assessment: true },
    qty: { sessions: 1, classes: 2 },
    termIndex: 1
  });
  // weekly: 38 (check-ins included) + 65 + 32 = 135, less 5% = 128.25
  assert.equal(r.weeklyBeforeDiscountCents, 13500);
  assert.equal(r.weeklyCents, 12825);
  assert.equal(r.onceCents, 9000);
  assert.equal(r.termTotalCents, 12825 * 12 + 9000);
});

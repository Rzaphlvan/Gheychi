import test from "node:test";
import assert from "node:assert/strict";
import { computeCommission, inRange, money, percentOf, periodRange, summarize } from "../src/lib/finance.ts";

test("money keeps whole Toman and rejects bad input", () => {
  assert.equal(money("180000"), 180000);
  assert.equal(money(1800.4), 1800);
  assert.equal(money(-5), 0);
  assert.equal(money("abc"), 0);
  assert.equal(money(Number.MAX_SAFE_INTEGER + 10), 0);
});

test("percentOf rounds to whole Toman", () => {
  assert.equal(percentOf(180000, 50), 90000);
  assert.equal(percentOf(1000, 33), 330);
  assert.equal(percentOf(1000, 150), 1000);
});

test("computeCommission respects source, service and tier", () => {
  const terms = { barberPercent: 50, sourcePercent: { PERSONAL: 70, WALK_IN: 40 }, servicePercent: { s2: 30 }, tiers: [{ threshold: 1000000, percent: 60 }] };
  assert.equal(computeCommission(200000, "PERSONAL", "s1", terms, 0), 140000);
  assert.equal(computeCommission(200000, "PERSONAL", "s2", terms, 0), 60000);
  assert.equal(computeCommission(200000, "WALK_IN", "s1", terms, 0), 80000);
  assert.equal(computeCommission(200000, "REFERRAL", "s1", terms, 2000000), 120000);
  assert.equal(computeCommission(200000, "PERSONAL", "s1", null, 0), 100000);
});

test("summarize removes refunded revenue and subtracts costs", () => {
  const rows = [
    { kind: "SERVICE_REVENUE", amount: 500000, status: "PAID" },
    { kind: "SERVICE_REVENUE", amount: 200000, status: "REFUND_DUE" },
    { kind: "SERVICE_REVENUE", amount: 100000, status: "REFUNDED" },
    { kind: "BARBER_COMMISSION", amount: 250000, status: "DUE" },
    { kind: "FIXED_RENT", amount: 100000, status: "DUE" }
  ];
  const summary = summarize(rows, [{ amount: 50000 }]);
  assert.equal(summary.revenue, 500000);
  assert.equal(summary.refunded, 300000);
  assert.equal(summary.netRevenue, 200000);
  assert.equal(summary.commission, 250000);
  assert.equal(summary.rent, 100000);
  assert.equal(summary.expenses, 50000);
  assert.equal(summary.netProfit, 200000 - 250000 - 100000 - 50000);
  assert.equal(summary.outstandingCommission, 250000);
  assert.equal(summary.outstandingRent, 100000);
});

test("periodRange covers today, week, month and custom", () => {
  assert.deepEqual(periodRange("today", "2026-12-09"), { from: "2026-12-09", to: "2026-12-09" });
  assert.deepEqual(periodRange("month", "2026-12-09"), { from: "2026-12-01", to: "2026-12-09" });
  const week = periodRange("week", "2026-12-09");
  assert.ok(week.from <= "2026-12-09" && week.to === "2026-12-09");
  assert.deepEqual(periodRange("custom", "2026-12-09", "2026-12-05", "2026-12-01"), { from: "2026-12-01", to: "2026-12-05" });
});

test("inRange compares dates only", () => {
  assert.equal(inRange("2026-12-05T10:00:00.000Z", { from: "2026-12-01", to: "2026-12-09" }), true);
  assert.equal(inRange("2026-11-30T10:00:00.000Z", { from: "2026-12-01", to: "2026-12-09" }), false);
});

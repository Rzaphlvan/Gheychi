import test from "node:test";
import assert from "node:assert/strict";
import { rateLimit, resetRateLimit } from "../src/lib/rate-limit.ts";

test("limiter blocks after the limit and frees after the window", () => {
  resetRateLimit("test-key");
  const start = 1_000_000;
  assert.equal(rateLimit("test-key", 2, 1000, start).ok, true);
  assert.equal(rateLimit("test-key", 2, 1000, start + 10).ok, true);
  const blocked = rateLimit("test-key", 2, 1000, start + 20);
  assert.equal(blocked.ok, false);
  assert.ok(blocked.retryAfter > 0);
  assert.equal(rateLimit("test-key", 2, 1000, start + 5000).ok, true);
});

test("keys are independent", () => {
  resetRateLimit("a");
  resetRateLimit("b");
  assert.equal(rateLimit("a", 1, 1000, 5000).ok, true);
  assert.equal(rateLimit("a", 1, 1000, 5001).ok, false);
  assert.equal(rateLimit("b", 1, 1000, 5001).ok, true);
});

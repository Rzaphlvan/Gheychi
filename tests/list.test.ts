import test from "node:test";
import assert from "node:assert/strict";
import { paginate, sortRows, toCsv } from "../src/lib/list.ts";

test("sortRows sorts numbers both ways and keeps the input", () => {
  const rows = [{ price: 300 }, { price: 100 }, { price: 200 }];
  assert.deepEqual(sortRows(rows, (row) => row.price).map((row) => row.price), [100, 200, 300]);
  assert.deepEqual(sortRows(rows, (row) => row.price, "desc").map((row) => row.price), [300, 200, 100]);
  assert.equal(rows[0].price, 300);
});

test("paginate clamps page numbers", () => {
  const rows = Array.from({ length: 23 }, (_, index) => index);
  const first = paginate(rows, 1, 10);
  assert.deepEqual(first.rows, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal(first.pages, 3);
  assert.equal(first.from, 1);
  assert.equal(first.to, 10);
  const last = paginate(rows, 99, 10);
  assert.deepEqual(last.rows, [20, 21, 22]);
  assert.equal(last.page, 3);
  assert.equal(paginate(rows, -4, 10).page, 1);
  assert.equal(paginate([], 1, 10).pages, 1);
});

test("toCsv adds a BOM and escapes commas and quotes", () => {
  const csv = toCsv(["نام", "مبلغ"], [["علی, رضا", 1000], ['گفت "سلام"', 20]]);
  assert.ok(csv.startsWith("\uFEFF"));
  assert.ok(csv.includes('"علی, رضا",1000'));
  assert.ok(csv.includes('"گفت ""سلام""",20'));
});

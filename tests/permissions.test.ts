import test from "node:test";
import assert from "node:assert/strict";
import { can, canOpenPath, normalizeCapabilities, normalizeRole, permissionsFor, ALL_ROLES } from "../src/lib/permissions.ts";

test("legacy role names map to canonical roles", () => {
  assert.equal(normalizeRole("OWNER"), "ORG_OWNER");
  assert.equal(normalizeRole("manager"), "SALON_MANAGER");
  assert.equal(normalizeRole("BRANCH_MANAGER"), "SALON_MANAGER");
  assert.equal(normalizeRole("nobody"), "");
});

test("capabilities are filtered and de-duplicated", () => {
  assert.deepEqual(normalizeCapabilities(["serve_clients", "SERVE_CLIENTS", "HACK"]), ["SERVE_CLIENTS"]);
  assert.deepEqual(normalizeCapabilities('["FINANCE"]'), ["FINANCE"]);
  assert.deepEqual(normalizeCapabilities("not json"), []);
});

test("owner and super admin see every business page", () => {
  for (const role of ["SUPER_ADMIN", "ORG_OWNER"] as const) {
    assert.equal(canOpenPath(role, "/admin/finance"), true);
    assert.equal(canOpenPath(role, "/admin/staff"), true);
    assert.equal(canOpenPath(role, "/admin/settings"), true);
  }
});

test("barber cannot open staff, settings or console", () => {
  assert.equal(canOpenPath("BARBER", "/admin/bookings"), true);
  assert.equal(canOpenPath("BARBER", "/admin/finance"), true);
  assert.equal(canOpenPath("BARBER", "/admin/staff"), false);
  assert.equal(canOpenPath("BARBER", "/admin/settings"), false);
  assert.equal(canOpenPath("BARBER", "/admin/console"), false);
});

test("receptionist has front desk but no employee management", () => {
  assert.equal(can("RECEPTIONIST", [], "customer.view"), true);
  assert.equal(can("RECEPTIONIST", [], "booking.create"), true);
  assert.equal(can("RECEPTIONIST", [], "employee.edit"), false);
  assert.equal(can("RECEPTIONIST", [], "finance.manage"), false);
});

test("responsibilities add permissions to the base role", () => {
  assert.equal(can("RECEPTIONIST", [], "finance.manage"), false);
  assert.equal(can("RECEPTIONIST", ["FINANCE"], "finance.manage"), true);
  assert.equal(can("BARBER", [], "calendar.edit"), true);
  assert.equal(can("BARBER", [], "employee.create"), false);
  assert.equal(can("SALON_MANAGER", ["REPORTS"], "report.view"), true);
});

test("accountant keeps finance and report access", () => {
  assert.equal(can("ACCOUNTANT", [], "finance.manage"), true);
  assert.equal(can("ACCOUNTANT", [], "report.view"), true);
  assert.equal(can("ACCOUNTANT", [], "employee.create"), false);
  assert.equal(canOpenPath("ACCOUNTANT", "/admin/console"), false);
});

test("customer role is limited and every role resolves", () => {
  assert.equal(can("CLIENT", [], "booking.view"), true);
  assert.equal(can("CLIENT", [], "finance.view"), false);
  for (const role of ALL_ROLES) assert.ok(Array.isArray(permissionsFor(role)));
});

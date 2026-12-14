import test from "node:test";
import assert from "node:assert/strict";
import { NAV_GROUPS, groupForPath, quickLinks, searchMenu, visibleGroups, visibleLinks } from "../src/lib/menu.ts";
import { PAGE_PERMISSION } from "../src/lib/permissions.ts";

test("every menu page has a page permission", () => {
  for (const group of NAV_GROUPS) {
    for (const link of group.links) {
      assert.ok(PAGE_PERMISSION[link.href], `missing PAGE_PERMISSION for ${link.href}`);
    }
  }
});

test("menu has no duplicate links or group ids", () => {
  const hrefs = NAV_GROUPS.flatMap((group) => group.links.map((link) => link.href));
  assert.equal(new Set(hrefs).size, hrefs.length);
  const ids = NAV_GROUPS.map((group) => group.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("owner sees the whole business menu but not the platform console", () => {
  const hrefs = visibleLinks("ORG_OWNER", []).map((link) => link.href);
  for (const href of ["/admin", "/admin/bookings", "/admin/staff", "/admin/finance", "/admin/my", "/admin/settings"]) assert.ok(hrefs.includes(href), href);
  assert.equal(hrefs.includes("/admin/console"), false);
});

test("barber gets a small menu without staff, settings or console", () => {
  const groups = visibleGroups("BARBER", []);
  const hrefs = groups.flatMap((group) => group.links.map((link) => link.href));
  assert.ok(hrefs.includes("/admin/bookings"));
  assert.ok(hrefs.includes("/admin/my"));
  assert.equal(hrefs.includes("/admin/staff"), false);
  assert.equal(hrefs.includes("/admin/settings"), false);
  assert.equal(hrefs.includes("/admin/console"), false);
  assert.ok(groups.length <= 5, `barber has ${groups.length} groups`);
});

test("receptionist gets front desk pages only", () => {
  const hrefs = visibleLinks("RECEPTIONIST", []).map((link) => link.href);
  assert.ok(hrefs.includes("/admin/customers"));
  assert.ok(hrefs.includes("/admin/finance"));
  assert.equal(hrefs.includes("/admin/staff"), false);
  assert.ok(hrefs.includes("/admin/reviews"));
  assert.equal(hrefs.includes("/admin/services"), false);
});

test("super admin lands in the management group", () => {
  const hrefs = visibleLinks("SUPER_ADMIN", []).map((link) => link.href);
  assert.ok(hrefs.includes("/admin/console"));
  assert.equal(groupForPath("/admin/console"), "system");
});

test("menu groups have short, clear Persian names and no catch-all group", () => {
  assert.ok(NAV_GROUPS.length <= 6, `${NAV_GROUPS.length} groups`);
  for (const group of NAV_GROUPS) {
    assert.ok(group.label.length <= 18, group.label);
    assert.ok(group.hint.length >= 8, group.hint);
    assert.equal(/سایر|متفرقه|دیگر/.test(group.label), false, group.label);
  }
});

test("quick access follows the role", () => {
  const barber = quickLinks("BARBER", []).map((link) => link.href);
  assert.ok(barber.includes("/admin/bookings"));
  assert.ok(barber.includes("/admin/my"));
  assert.equal(barber.includes("/admin/console"), false);

  const receptionist = quickLinks("RECEPTIONIST", []).map((link) => link.href);
  assert.ok(receptionist.includes("/admin/customers"));
  assert.equal(receptionist.includes("/admin/staff"), false);
});

test("pins come first in quick access and locked pages are dropped", () => {
  const pinned = quickLinks("ORG_OWNER", [], ["/admin/coupons"]);
  assert.equal(pinned[0].href, "/admin/coupons");
  assert.equal(quickLinks("BARBER", [], ["/admin/console"]).some((link) => link.href === "/admin/console"), false);
  assert.ok(quickLinks("ORG_OWNER", [], []).length <= 6);
});

test("menu search is role aware", () => {
  assert.equal(searchMenu("ORG_OWNER", [], "تخفیف").some((link) => link.href === "/admin/coupons"), true);
  assert.equal(searchMenu("BARBER", [], "تخفیف").length, 0);
  assert.equal(searchMenu("SUPER_ADMIN", [], "کنسول").some((link) => link.href === "/admin/console"), true);
  assert.equal(searchMenu("ORG_OWNER", [], "").length > 0, true);
});

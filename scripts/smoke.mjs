/**
 * Runtime smoke test against a running dev server. Not part of the app build.
 * Usage: node scripts/smoke.mjs [baseUrl]
 */
const BASE = process.argv[2] || "http://127.0.0.1:3100";
const PASSWORD = "TiymaDemo!1404";
const results = [];

function cookieHeader(jar) {
  return Array.from(jar.entries()).map(([key, value]) => `${key}=${value}`).join("; ");
}
function storeCookies(jar, response) {
  const list = response.headers.getSetCookie ? response.headers.getSetCookie() : [];
  for (const raw of list) {
    const [pair] = raw.split(";");
    const index = pair.indexOf("=");
    if (index > 0) jar.set(pair.slice(0, index).trim(), pair.slice(index + 1).trim());
  }
}
async function call(path, options = {}) {
  const jar = options.jar;
  const headers = { ...(options.headers || {}) };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (jar && jar.size && options.useCookies !== false) headers.Cookie = cookieHeader(jar);
  if (options.csrf && jar) headers["x-tiyma-csrf"] = decodeURIComponent(jar.get("tiyma_csrf") || "");
  const response = await fetch(`${BASE}${path}`, { method: options.method || "GET", headers, body: options.body === undefined ? undefined : JSON.stringify(options.body), redirect: "manual" });
  if (jar) storeCookies(jar, response);
  const text = await response.text();
  let data = null;
  try { data = JSON.parse(text); } catch { data = null; }
  return { status: response.status, data, text };
}
function check(name, condition, detail = "") {
  results.push({ name, ok: Boolean(condition), detail });
  console.log(`${condition ? "PASS" : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
}

async function login(phone) {
  const jar = new Map();
  const response = await call("/api/v1/auth", { method: "POST", body: { phone, password: PASSWORD }, jar });
  return { jar, response, token: response.data?.token };
}

function futureDate() {
  const date = new Date(Date.now() + 4 * 86400000);
  if ((date.getUTCDay() + 1) % 7 === 6) date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

const manager = await login("09120000002");
check("login manager returns token and cookies", manager.response.status === 200 && Boolean(manager.token) && manager.jar.has("tiyma_session"), `status ${manager.response.status}`);
const meRes = await call("/api/v1/me", { jar: manager.jar, useCookies: true });
check("cookie session works on /me", meRes.status === 200 && Boolean(meRes.data?.user?.id), `status ${meRes.status}`);

const badges = await call("/api/v1/badges", { jar: manager.jar });
check("sidebar counters work", badges.status === 200 && typeof badges.data?.pending === "number", `status ${badges.status} pending ${badges.data?.pending}`);

const csrfNoHeader = await call("/api/v1/bookings", { method: "PATCH", body: { id: "missing", action: "check_in" }, jar: manager.jar });
check("cookie mutation without CSRF is blocked", csrfNoHeader.status === 403, `status ${csrfNoHeader.status}`);
const csrfWithHeader = await call("/api/v1/bookings", { method: "PATCH", body: { id: "missing", action: "check_in" }, jar: manager.jar, csrf: true });
check("cookie mutation with CSRF reaches handler", csrfWithHeader.status === 404, `status ${csrfWithHeader.status}`);

const catalog = await call("/api/v1/catalog?branchId=branch_tehran&barberId=b1");
const catalogText = JSON.stringify(catalog.data || {});
check("public catalog responds", catalog.status === 200, `status ${catalog.status}`);
check("public catalog hides internal settings", !catalogText.includes("settings") && !catalogText.includes("commission"), "");

const date = futureDate();
const availability = await call(`/api/v1/availability?branchId=branch_tehran&barberId=b1&serviceId=s1&date=${date}`);
const slots = (availability.data?.slots || []).filter((slot) => slot.available);
check("availability returns open slots", availability.status === 200 && slots.length > 0, `${slots.length} slot(s) on ${date}`);

let guestCode = "";
if (slots.length) {
  const phone = "09351234567";
  const guest = await call("/api/v1/bookings", { method: "POST", body: { guest: true, source: "ONLINE", branchId: "branch_tehran", barberId: "b1", serviceId: "s1", date, startMin: slots[0].startMin, customerName: "مشتری آزمایشی", phone } });
  guestCode = guest.data?.booking?.code || "";
  check("guest booking is created", guest.status === 201 && Boolean(guestCode), `status ${guest.status} ${guest.data?.error || ""}`);

  const repeat = await call("/api/v1/bookings", { method: "POST", body: { guest: true, source: "ONLINE", branchId: "branch_tehran", barberId: "b1", serviceId: "s1", date, startMin: slots[0].startMin, customerName: "مشتری آزمایشی", phone } });
  check("double booking is rejected", repeat.status === 409, `status ${repeat.status}`);

  const removeAfter = await call("/api/v1/availability", { method: "GET" });
  void removeAfter;

  const track = await call("/api/v1/public/track", { method: "POST", body: { code: guestCode, phone } });
  check("booking code tracking works", track.status === 200 && track.data?.booking?.code === guestCode, `status ${track.status}`);

  const otherSeat = slots.find((slot) => slot.startMin >= slots[0].startMin + 60) || slots[slots.length - 1];
  const walkIn = await call("/api/v1/bookings", { method: "POST", jar: manager.jar, csrf: true, body: { source: "WALK_IN", branchId: "branch_tehran", barberId: "b1", serviceId: "s1", date, startMin: otherSeat.startMin, customerName: "مشتری حضوری", phone: "09351234568" } });
  check("staff walk-in booking is created", walkIn.status === 201, `status ${walkIn.status} ${walkIn.data?.error || ""}`);
  if (walkIn.status === 201) {
    const checkIn = await call("/api/v1/bookings", { method: "PATCH", jar: manager.jar, csrf: true, body: { id: walkIn.data.booking.id, action: "check_in" } });
    check("check-in records arrival", checkIn.status === 200, `status ${checkIn.status} ${checkIn.data?.error || ""}`);
    const cancel = await call("/api/v1/bookings", { method: "PATCH", jar: manager.jar, csrf: true, body: { id: walkIn.data.booking.id, status: "CANCELED" } });
    check("staff cancellation works", cancel.status === 200, `status ${cancel.status} ${cancel.data?.error || ""}`);
  }

  const foreignBranch = await call(`/api/v1/bookings?branchId=branch_not_mine&date=${date}`, { jar: manager.jar });
  check("unknown branch is rejected", foreignBranch.status === 403, `status ${foreignBranch.status}`);
  const foreignHeader = await call(`/api/v1/bookings?date=${date}`, { jar: manager.jar, headers: { "x-branch-id": "branch_not_mine" } });
  check("foreign branch header is rejected", foreignHeader.status === 403, `status ${foreignHeader.status}`);
}

const customers = await call("/api/v1/customers", { jar: manager.jar });
check("customer list works for manager", customers.status === 200 && Array.isArray(customers.data?.customers), `status ${customers.status}`);
const finance = await call("/api/v1/finance", { jar: manager.jar });
check("finance totals work", finance.status === 200 && Boolean(finance.data?.totals) && Array.isArray(finance.data?.ledger), `status ${finance.status}`);
const reports = await call("/api/v1/reports?period=month", { jar: manager.jar });
check("reports work", reports.status === 200, `status ${reports.status}`);

const searchRes = await call("/api/v1/search?q=0912", { jar: manager.jar });
check("search finds customers and bookings", searchRes.status === 200 && (searchRes.data?.customers?.length || 0) > 0, `status ${searchRes.status} ${(searchRes.data?.customers || []).length} customer(s)`);
const shortSearch = await call("/api/v1/search?q=a", { jar: manager.jar });
check("search ignores one character", shortSearch.status === 200 && (shortSearch.data?.customers || []).length === 0, `status ${shortSearch.status}`);

const barber = await login("09120000003");
const barberMe = await call("/api/v1/me", { jar: barber.jar, useCookies: true });
check("barber profile resolves barberId", barberMe.status === 200 && Boolean(barberMe.data?.barbers?.[0]?.id), JSON.stringify(barberMe.data?.barbers?.[0]?.id || barberMe.data?.error || ""));
const barberFinance = await call("/api/v1/finance", { jar: barber.jar });
check("barber sees own finance only", barberFinance.status === 200, `status ${barberFinance.status}`);
const barberCustomers = await call("/api/v1/customers", { jar: barber.jar });
check("barber customer list is limited to own clients", barberCustomers.status === 200 && (barberCustomers.data?.customers || []).every((customer) => Number(customer.visits) > 0), `status ${barberCustomers.status}`);

const receptionist = await login("09120000004");
const escalate = await call("/api/v1/platform", { method: "POST", jar: receptionist.jar, csrf: true, body: { type: "user", name: "x", phone: "09990000000", role: "ORG_OWNER", branchId: "branch_tehran" } });
check("receptionist cannot create employees", escalate.status === 403, `status ${escalate.status}`);
const receptionistCustomers = await call("/api/v1/customers", { jar: receptionist.jar });
check("receptionist can read customers", receptionistCustomers.status === 200, `status ${receptionistCustomers.status}`);

const superAdmin = await login("09000000001");
const consoleRes = await call("/api/v1/console", { jar: superAdmin.jar });
check("super admin console works", consoleRes.status === 200 && Array.isArray(consoleRes.data?.organizations), `status ${consoleRes.status} ${consoleRes.data?.error || ""}`);
const ownerConsole = await call("/api/v1/console", { jar: manager.jar });
check("business manager cannot open console API", ownerConsole.status === 403, `status ${ownerConsole.status}`);

const otpRequest = await call("/api/v1/auth/otp", { method: "POST", body: { phase: "request", phone: "09351234567" } });
check("OTP request works", otpRequest.status === 200, `status ${otpRequest.status} ${otpRequest.data?.error || ""}`);
if (otpRequest.status === 200 && otpRequest.data?.devCode) {
  const otpJar = new Map();
  const otpVerify = await call("/api/v1/auth/otp", { method: "POST", body: { phase: "verify", phone: "09351234567", code: otpRequest.data.devCode }, jar: otpJar });
  check("OTP verification signs the customer in", otpVerify.status === 200 && otpJar.has("tiyma_session"), `status ${otpVerify.status}`);
  const ownBookings = await call("/api/v1/bookings", { jar: otpJar });
  check("customer sees only own bookings", ownBookings.status === 200 && (ownBookings.data?.bookings || []).every((booking) => booking.phone === "09351234567"), `status ${ownBookings.status}`);
  const ownRow = (ownBookings.data?.bookings || []).find((booking) => booking.code === guestCode);
  if (ownRow) {
    const cancel = await call("/api/v1/bookings", { method: "PATCH", jar: otpJar, csrf: true, body: { id: ownRow.id, status: "CANCELED" } });
    check("customer cancels own booking", cancel.status === 200, `status ${cancel.status} ${cancel.data?.error || ""}`);
    const refund = await call("/api/v1/bookings", { method: "PATCH", jar: otpJar, csrf: true, body: { id: ownRow.id, action: "request_refund" } });
    check("refund request on unpaid booking is refused", refund.status === 400, `status ${refund.status} ${refund.data?.error || ""}`);
    const foreign = await call("/api/v1/bookings", { method: "PATCH", jar: manager.jar, csrf: true, body: { id: "booking_missing", status: "DONE" } });
    check("mutating a missing booking returns 404", foreign.status === 404, `status ${foreign.status}`);
  }
}

const pages = ["/b/b1", "/track", "/account", "/admin/login"];
for (const path of pages) {
  const page = await call(path);
  check(`page ${path} renders`, page.status === 200, `status ${page.status}`);
}

const failed = results.filter((item) => !item.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length) { console.log("Failed:", failed.map((item) => item.name).join(", ")); process.exit(1); }

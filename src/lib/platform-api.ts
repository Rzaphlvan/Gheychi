import { NextResponse } from "next/server";
import { db, newId, nowIso, recordAudit, userFromRequest } from "@/lib/platform-db";
import { ALL_ROLES, can, normalizeCapabilities, permissionsFor, type Permission } from "@/lib/permissions";
import { computeCommission, money } from "@/lib/finance";
import { csrfValid, isUnsafeMethod } from "@/lib/session";

export const ROLES = ["SUPER_ADMIN", "ORG_OWNER", "SALON_MANAGER", "BARBER", "RECEPTIONIST", "ACCOUNTANT", "CLIENT"] as const;
export type SalonHoursInterval = { startMin: number; endMin: number };
export type SalonHoursDay = { open: boolean; startMin: number; endMin: number; intervals: SalonHoursInterval[] };
export type SalonWorkingHours = Record<string, SalonHoursDay>;
const SPLIT_DAY = [{ startMin: 540, endMin: 720 }, { startMin: 840, endMin: 1320 }];
export const DEFAULT_SALON_HOURS: SalonWorkingHours = {
  "0": { open: true, startMin: 540, endMin: 1320, intervals: SPLIT_DAY },
  "1": { open: true, startMin: 540, endMin: 1320, intervals: SPLIT_DAY },
  "2": { open: true, startMin: 540, endMin: 1320, intervals: SPLIT_DAY },
  "3": { open: true, startMin: 540, endMin: 1320, intervals: SPLIT_DAY },
  "4": { open: true, startMin: 540, endMin: 1320, intervals: SPLIT_DAY },
  "5": { open: true, startMin: 540, endMin: 1320, intervals: SPLIT_DAY },
  "6": { open: false, startMin: 540, endMin: 1320, intervals: [] },
};
export function salonWorkingHours(settings: unknown): SalonWorkingHours {
  let parsed: any = settings;
  if (typeof parsed === "string") { try { parsed = JSON.parse(parsed); } catch { parsed = {}; } }
  const stored = parsed?.workingHours;
  return Object.fromEntries(Object.entries(DEFAULT_SALON_HOURS).map(([day, fallback]) => {
    const value = stored?.[day];
    if (!value || typeof value.open !== "boolean") return [day, fallback];
    const intervals = Array.isArray(value.intervals)
      ? value.intervals.map((interval: any) => ({ startMin: interval?.startMin, endMin: interval?.endMin }))
      : Number.isInteger(value.startMin) && Number.isInteger(value.endMin) ? [{ startMin: value.startMin, endMin: value.endMin }] : fallback.intervals;
    const validIntervals = intervals.length <= 6 && intervals.every((interval: any, index: number) =>
      Number.isInteger(interval.startMin) && Number.isInteger(interval.endMin) && interval.startMin >= 0 && interval.endMin <= 1440
      && interval.endMin > interval.startMin && (index === 0 || interval.startMin >= intervals[index - 1].endMin));
    const normalized = !value.open ? [] : validIntervals && intervals.length ? intervals : fallback.intervals;
    return [day, { open: value.open, intervals: normalized, startMin: normalized[0]?.startMin ?? fallback.startMin, endMin: normalized.at(-1)?.endMin ?? fallback.endMin }];
  }));
}
export function validSalonWorkingHours(value: unknown): value is SalonWorkingHours {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const hours = value as Record<string, any>;
  return Object.keys(DEFAULT_SALON_HOURS).every((day) => {
    const entry = hours[day];
    if (!entry || typeof entry.open !== "boolean") return false;
    const intervals = Array.isArray(entry.intervals) ? entry.intervals : [{ startMin: entry.startMin, endMin: entry.endMin }];
    if (!entry.open) return !Array.isArray(entry.intervals) || entry.intervals.length === 0;
    if (!intervals.length || intervals.length > 6) return false;
    let previousEnd = -1;
    return intervals.every((interval: any) => {
      const valid = Number.isInteger(interval?.startMin) && Number.isInteger(interval?.endMin)
        && interval.startMin >= 0 && interval.startMin < 1440 && interval.endMin <= 1440
        && interval.endMin > interval.startMin && interval.startMin >= previousEnd;
      if (valid) previousEnd = interval.endMin;
      return valid;
    });
  });
}
export type PlatformRole = typeof ROLES[number];
const ROLE_ALIASES: Record<string, PlatformRole> = { SUPER: "SUPER_ADMIN", OWNER: "ORG_OWNER", MANAGER: "SALON_MANAGER", BRANCH_MANAGER: "SALON_MANAGER", BARBER: "BARBER", RECEPTIONIST: "RECEPTIONIST", ACCOUNTANT: "ACCOUNTANT", CLIENT: "CLIENT" };
const READ_ROLES = ["SUPER_ADMIN", "ORG_OWNER", "SALON_MANAGER", "BARBER", "RECEPTIONIST"];
const WRITE_ROLES = ["SUPER_ADMIN", "ORG_OWNER", "SALON_MANAGER"];
const FINANCE_ROLES = ["SUPER_ADMIN", "ORG_OWNER", "SALON_MANAGER", "ACCOUNTANT"];
/** Every staff member may read finance; a barber only sees his own rows. */
const FINANCE_READ_ROLES = ["SUPER_ADMIN", "ORG_OWNER", "SALON_MANAGER", "ACCOUNTANT", "BARBER", "RECEPTIONIST"];
const BOOKING_ROLES = ["SUPER_ADMIN", "ORG_OWNER", "SALON_MANAGER", "BARBER", "RECEPTIONIST", "CLIENT"];

export function fail(message: string, status = 400) { return NextResponse.json({ error: message }, { status }); }
export function json(data: unknown, status = 200) { return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } }); }
export function parseBody<T = Record<string, unknown>>(request: Request): Promise<T> { return request.json() as Promise<T>; }
export type Scope = {
  user: { id: string; name: string; phone: string; role: string; capabilities: string[]; permissions: Permission[]; viaCookie?: boolean };
  orgId: string;
  salonId: string;
  branchId: string | null;
  barberId: string | null;
  response?: undefined;
};
export type ScopeResult = Scope | { response: NextResponse };

const cleanId = (value: string | null) => (value && value.trim() ? value.trim() : null);

/**
 * Resolves the request scope from the session, never from the body.
 * The requested organisation, salon and branch headers are only hints:
 * each one is checked against the user's memberships before use.
 */
export function getScope(request: Request, allowed: string[] = ALL_ROLES): ScopeResult {
  const user = userFromRequest(request);
  if (!user) return { response: fail("برای ادامه وارد حساب شوید.", 401) };
  if (isUnsafeMethod(request.method) && user.viaCookie && !csrfValid(request, true)) {
    return { response: fail("درخواست معتبر نیست. صفحه را تازه کنید و دوباره تلاش کنید.", 403) };
  }
  const platformRole = ROLE_ALIASES[user.role] || user.role;
  const requestedOrgId = cleanId(request.headers.get("x-organization-id"));
  const requestedSalonId = cleanId(request.headers.get("x-salon-id"));
  const requestedBranchId = cleanId(request.headers.get("x-branch-id"));

  const branchContext = requestedBranchId
    ? db.prepare("SELECT b.salon_id AS salonId,s.organization_id AS orgId FROM branches b JOIN salons s ON s.id=b.salon_id WHERE b.id=?").get(requestedBranchId)
    : null;
  const salonOrg = requestedSalonId ? db.prepare("SELECT organization_id AS orgId FROM salons WHERE id=?").get(requestedSalonId) : null;
  const ownedOrg = db.prepare("SELECT id AS orgId FROM organizations WHERE owner_user_id=? ORDER BY id LIMIT 1").get(user.id);
  const memberOrg = db.prepare("SELECT organization_id AS orgId FROM memberships WHERE user_id=? AND active=1 ORDER BY organization_id LIMIT 1").get(user.id);
  const firstOrg = platformRole === "SUPER_ADMIN" ? db.prepare("SELECT id FROM organizations ORDER BY created_at, id LIMIT 1").get() : null;
  const orgId = requestedOrgId || branchContext?.orgId || salonOrg?.orgId || ownedOrg?.orgId || memberOrg?.orgId || firstOrg?.id || null;
  if (!orgId) return { response: fail("به این مجموعه دسترسی ندارید.", 403) };

  const owner = db.prepare("SELECT 1 FROM organizations WHERE id=? AND owner_user_id=?").get(orgId, user.id);
  const memberships = platformRole === "SUPER_ADMIN"
    ? []
    : db.prepare("SELECT salon_id AS salonId,branch_id AS branchId,role,capabilities_json AS capabilities FROM memberships WHERE user_id=? AND organization_id=? AND active=1").all(user.id, orgId);
  const allowedMemberships = memberships.filter((item: any) =>
    (!requestedSalonId || !item.salonId || item.salonId === requestedSalonId) &&
    (!requestedBranchId || !item.branchId || item.branchId === requestedBranchId)
  );
  if (platformRole !== "SUPER_ADMIN" && !owner && !allowedMemberships.length) {
    return { response: fail("به این مجموعه دسترسی ندارید.", 403) };
  }

  const salonId = requestedSalonId || branchContext?.salonId || allowedMemberships.find((item: any) => item.salonId)?.salonId
    || db.prepare("SELECT id FROM salons WHERE organization_id=? ORDER BY id LIMIT 1").get(orgId)?.id || null;
  if (!salonId || !db.prepare("SELECT 1 FROM salons WHERE id=? AND organization_id=?").get(salonId, orgId)) {
    return { response: fail("سالن انتخاب‌شده متعلق به این مجموعه نیست.", 403) };
  }
  const membership = allowedMemberships.find((item: any) => item.salonId === salonId && item.branchId && (!requestedBranchId || item.branchId === requestedBranchId))
    || allowedMemberships.find((item: any) => !item.salonId)
    || allowedMemberships[0]
    || null;
  let branchId = requestedBranchId || membership?.branchId || null;
  if (branchId && !db.prepare("SELECT 1 FROM branches WHERE id=? AND salon_id=?" ).get(branchId, salonId)) {
    return { response: fail("شعبه انتخاب‌شده متعلق به این سالن نیست.", 403) };
  }

  const role = platformRole === "SUPER_ADMIN" ? "SUPER_ADMIN" : owner ? "ORG_OWNER" : (ROLE_ALIASES[membership?.role] || membership?.role || "");
  if (!role || !allowed.includes(role)) return { response: fail("دسترسی کافی ندارید.", 403) };
  const capabilities = normalizeCapabilities(membership?.capabilities);
  const barberId = db.prepare("SELECT id FROM barbers WHERE user_id=? AND salon_id=? AND active=1").get(user.id, salonId)?.id ?? null;
  return {
    user: { id: user.id, name: user.name, phone: user.phone, role, capabilities, permissions: permissionsFor(role, capabilities), viaCookie: user.viaCookie },
    orgId,
    salonId,
    branchId: branchId || null,
    barberId: barberId || null
  };
}

/** Server-side permission gate. Frontend visibility is never the security boundary. */
export function requirePermission(request: Request, permission: Permission, allowed: string[] = ALL_ROLES): ScopeResult {
  const scope = getScope(request, allowed);
  if (scope.response) return scope;
  if (!can(scope.user.role, scope.user.capabilities, permission)) return { response: fail("دسترسی کافی ندارید.", 403) };
  return scope;
}

export function canAccessBranch(scope: Scope, branchId: string) {
  if (["SUPER_ADMIN", "ORG_OWNER"].includes(scope.user.role)) {
    return !!db.prepare("SELECT 1 FROM branches b JOIN salons s ON s.id=b.salon_id WHERE b.id=? AND s.organization_id=?").get(branchId, scope.orgId);
  }
  return !!db.prepare("SELECT 1 FROM memberships WHERE user_id=? AND organization_id=? AND active=1 AND branch_id=?" ).get(scope.user.id, scope.orgId, branchId)
    || !!db.prepare("SELECT 1 FROM memberships WHERE user_id=? AND organization_id=? AND active=1 AND branch_id IS NULL" ).get(scope.user.id, scope.orgId);
}

export function ensureBranchScope(scope: { user: { id: string; role: string }; orgId: string; salonId: string; branchId?: string | null }, branchId: string) {
  if (!db.prepare("SELECT 1 FROM branches b JOIN salons s ON s.id=b.salon_id WHERE b.id=? AND b.salon_id=? AND s.organization_id=?").get(branchId, scope.salonId, scope.orgId)) return false;
  if (["SUPER_ADMIN", "ORG_OWNER"].includes(scope.user.role)) return true;
  if (!scope.branchId || scope.branchId === branchId) return true;
  return !!db.prepare("SELECT 1 FROM memberships WHERE user_id=? AND organization_id=? AND active=1 AND branch_id=?").get(scope.user.id, scope.orgId, branchId);
}
export const roles = { write: WRITE_ROLES, finance: FINANCE_ROLES, financeRead: FINANCE_READ_ROLES, booking: BOOKING_ROLES, read: READ_ROLES };
export function log(scope: { user: { id: string }; orgId?: string; branchId?: string | null }, action: string, entity: string, id: string, details: unknown = {}) {
  recordAudit(scope.user.id, action, entity, id, details, scope.orgId || "org_demo", scope.branchId || null);
}
export function listPlatforms(scope: { orgId: string; salonId: string; branchId?: string | null }) {
  const org = db.prepare("SELECT id,name,settings_json AS settings FROM organizations WHERE id=?").get(scope.orgId);
  const salons = db.prepare("SELECT id,name,settings_json AS settings FROM salons WHERE organization_id=? ORDER BY name").all(scope.orgId).map((s: any) => ({ ...s, settings: parseJson(s.settings) }));
  const branches = db.prepare("SELECT b.id,b.salon_id AS salonId,b.name,b.address,b.phone,b.chair_count AS chairCount,b.is_open AS isOpen,b.timezone,b.pricing_json AS pricing FROM branches b JOIN salons s ON b.salon_id=s.id WHERE s.organization_id=? ORDER BY b.name").all(scope.orgId).map((b: any) => ({ ...b, isOpen: !!b.isOpen, pricing: parseJson(b.pricing) }));
  return { organization: org ? { ...org, settings: parseJson(org.settings) } : null, salons, branches };
}
export function parseJson(value: string) { try { return JSON.parse(value || "{}"); } catch { return {}; } }
export function listContracts(orgId: string) {
  return db.prepare(`SELECT c.id,c.barber_id AS barberId,b.name AS barberName,c.branch_id AS branchId,br.name AS branchName,c.model,c.terms_json AS terms,c.valid_from AS validFrom,c.valid_until AS validUntil,c.status,c.previous_contract_id AS previousContractId,c.created_at AS createdAt FROM contracts c JOIN barbers bb ON c.barber_id=bb.id JOIN users b ON bb.user_id=b.id JOIN branches br ON c.branch_id=br.id JOIN salons s ON bb.salon_id=s.id WHERE s.organization_id=? ORDER BY c.created_at DESC`).all(orgId).map((c: any) => ({ ...c, terms: parseJson(c.terms) }));
}
export function listFinancials(orgId: string, branchId?: string | null, barberId?: string | null) {
  const params: any[] = [orgId];
  let filter = "";
  if (branchId) { filter += " AND branch_id=?"; params.push(branchId); }
  if (barberId) { filter += " AND barber_id=?"; params.push(barberId); }
  const ledger = db.prepare(`SELECT * FROM ledger WHERE organization_id=?${filter} ORDER BY created_at DESC LIMIT 300`).all(...params);
  const expenses = barberId ? [] : db.prepare(`SELECT * FROM expenses WHERE organization_id=?${branchId ? " AND branch_id=?" : ""} ORDER BY expense_date DESC LIMIT 200`).all(...(branchId ? [orgId, branchId] : [orgId]));
  const settlements = db.prepare(`SELECT * FROM settlements WHERE organization_id=?${filter} ORDER BY created_at DESC LIMIT 200`).all(...params);
  const wallets = barberId
    ? db.prepare(`SELECT b.id AS barberId,u.name AS barberName,COALESCE(SUM(CASE WHEN l.kind IN ('BARBER_COMMISSION','WALLET_CREDIT') THEN l.amount WHEN l.kind IN ('SETTLEMENT','WALLET_DEBIT') THEN -l.amount ELSE 0 END),0) AS balance FROM barbers b JOIN users u ON b.user_id=u.id LEFT JOIN ledger l ON l.barber_id=b.id AND l.organization_id=? WHERE b.id=? GROUP BY b.id`).all(orgId, barberId)
    : db.prepare(`SELECT b.id AS barberId,u.name AS barberName,COALESCE(SUM(CASE WHEN l.kind IN ('BARBER_COMMISSION','WALLET_CREDIT') THEN l.amount WHEN l.kind IN ('SETTLEMENT','WALLET_DEBIT') THEN -l.amount ELSE 0 END),0) AS balance FROM barbers b JOIN users u ON b.user_id=u.id LEFT JOIN ledger l ON l.barber_id=b.id AND l.organization_id=?${branchId ? " AND l.branch_id=?" : ""} WHERE b.salon_id IN (SELECT id FROM salons WHERE organization_id=?) GROUP BY b.id`).all(...(branchId ? [orgId, branchId, orgId] : [orgId, orgId]));
  const totals = db.prepare(`SELECT COALESCE(SUM(CASE WHEN kind='SERVICE_REVENUE' AND status NOT IN ('REFUNDED','REFUND_DUE') THEN amount ELSE 0 END),0) revenue,COALESCE(SUM(CASE WHEN kind='SERVICE_REVENUE' AND status IN ('REFUNDED','REFUND_DUE') THEN amount ELSE 0 END),0) refunded,COALESCE(SUM(CASE WHEN kind='BARBER_COMMISSION' THEN amount ELSE 0 END),0) barberCommission,COALESCE(SUM(CASE WHEN kind='FIXED_RENT' THEN amount ELSE 0 END),0) rentDue FROM ledger WHERE organization_id=?${filter}`).get(...params);
  return { ledger, expenses, settlements, wallets, totals };
}
export function normalizeDigits(value: string) {
  return value.replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}
export function validateDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}
export function todayTehran() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}
export function calcCommission(gross: number, source: string, serviceId: string, terms: any, priorIncome: number) {
  return computeCommission(money(gross), source, serviceId, terms, money(priorIncome));
}
export function localDate(date: string, minute: number) { return `${date}T${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}:00+03:30`; }
export function ensureEntityScope(branchId: string, salonId: string, orgId: string) {
  return !!db.prepare("SELECT 1 FROM branches b JOIN salons s ON s.id=b.salon_id WHERE b.id=? AND s.id=? AND s.organization_id=?").get(branchId, salonId, orgId);
}
export function auditQuery(orgId: string, branchId?: string | null) {
  return db.prepare(`SELECT a.id,a.action,a.entity,a.entity_id AS entityId,a.details_json AS details,a.created_at AS createdAt,u.name AS actor FROM audit_log a LEFT JOIN users u ON a.actor_user_id=u.id WHERE a.organization_id=?${branchId ? " AND a.branch_id=?" : ""} ORDER BY a.created_at DESC LIMIT 300`).all(...(branchId ? [orgId, branchId] : [orgId])).map((x: any) => ({ ...x, details: parseJson(x.details) }));
}
/** Creates the monthly FIXED_RENT rows for active rent contracts. Idempotent per period. */
export function accrueRent(scope: { orgId: string; salonId: string; branchId?: string | null }, period: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) return 0;
  const contracts = db.prepare(`SELECT c.barber_id AS barberId,c.branch_id AS branchId,c.terms_json AS terms,b.salon_id AS salonId FROM contracts c JOIN barbers b ON b.id=c.barber_id WHERE b.salon_id=? AND c.status='ACTIVE' AND c.model IN ('FIXED_RENT','HYBRID')${scope.branchId ? " AND c.branch_id=?" : ""}`).all(...(scope.branchId ? [scope.salonId, scope.branchId] : [scope.salonId]));
  const [year, month] = period.split("-").map(Number);
  const endDay = new Date(year, month, 0).getDate();
  let created = 0;
  for (const contract of contracts as any[]) {
    const terms = parseJson(contract.terms || "{}");
    const amount = money(terms.rentMonthly);
    if (amount <= 0) continue;
    if (db.prepare("SELECT 1 FROM ledger WHERE kind='FIXED_RENT' AND barber_id=? AND branch_id=? AND period_start=?").get(contract.barberId, contract.branchId, `${period}-01`)) continue;
    const dueDay = Math.min(28, Math.max(1, Number(terms.rentDueDay) || 5));
    db.prepare("INSERT INTO ledger(id,organization_id,salon_id,branch_id,barber_id,kind,amount,status,due_date,period_start,period_end,description,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)")
      .run(newId("ledger"), scope.orgId, contract.salonId, contract.branchId, contract.barberId, "FIXED_RENT", amount, "DUE", `${period}-${String(dueDay).padStart(2, "0")}`, `${period}-01`, `${period}-${String(endDay).padStart(2, "0")}`, `اجاره صندلی ${period}`, nowIso());
    created++;
  }
  return created;
}

export function seedId(prefix: string) { return newId(prefix); }
export function isoDateNow() { return nowIso().slice(0, 10); }

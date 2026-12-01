import { NextResponse } from "next/server";
import { db, newId, nowIso, recordAudit, userFromRequest } from "@/lib/platform-db";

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
const ROLE_ALIASES: Record<string, PlatformRole> = { SUPER: "SUPER_ADMIN", OWNER: "ORG_OWNER", MANAGER: "SALON_MANAGER", BARBER: "BARBER", RECEPTIONIST: "RECEPTIONIST", ACCOUNTANT: "ACCOUNTANT", CLIENT: "CLIENT" };
const READ_ROLES = ["SUPER_ADMIN", "ORG_OWNER", "SALON_MANAGER", "BARBER", "RECEPTIONIST", "ACCOUNTANT"];
const WRITE_ROLES = ["SUPER_ADMIN", "ORG_OWNER", "SALON_MANAGER"];
const FINANCE_ROLES = ["SUPER_ADMIN", "ORG_OWNER", "SALON_MANAGER", "ACCOUNTANT"];
const BOOKING_ROLES = ["SUPER_ADMIN", "ORG_OWNER", "SALON_MANAGER", "BARBER", "RECEPTIONIST", "CLIENT"];

export function fail(message: string, status = 400) { return NextResponse.json({ error: message }, { status }); }
export function json(data: unknown, status = 200) { return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } }); }
export function parseBody<T = Record<string, unknown>>(request: Request): Promise<T> { return request.json() as Promise<T>; }
export function getScope(request: Request, allowed: string[] = READ_ROLES) {
  const user = userFromRequest(request);
  if (!user) return { response: fail("برای ادامه وارد حساب شوید.", 401) };
  const platformRole = ROLE_ALIASES[user.role] || user.role;
  const requestedOrgId = request.headers.get("x-organization-id");
  const requestedSalonId = request.headers.get("x-salon-id");
  const requestedBranchId = request.headers.get("x-branch-id");
  const branchContext = requestedBranchId
    ? db.prepare("SELECT b.salon_id AS salonId,s.organization_id AS orgId FROM branches b JOIN salons s ON s.id=b.salon_id WHERE b.id=?").get(requestedBranchId)
    : null;
  const preferredMembership = platformRole === "SUPER_ADMIN" || (requestedOrgId && requestedSalonId) ? null : db.prepare(`SELECT organization_id AS orgId,salon_id AS salonId,branch_id AS branchId FROM memberships WHERE user_id=? AND active=1${requestedOrgId ? " AND organization_id=?" : ""} ORDER BY branch_id IS NULL DESC,salon_id IS NULL,organization_id,salon_id LIMIT 1`).get(...(requestedOrgId ? [user.id, requestedOrgId] : [user.id]));
  const salonOrg = requestedSalonId ? db.prepare("SELECT organization_id AS orgId FROM salons WHERE id=?").get(requestedSalonId) : null;
  const ownedOrg = !requestedOrgId && !preferredMembership ? db.prepare("SELECT id AS orgId FROM organizations WHERE owner_user_id=? ORDER BY id LIMIT 1").get(user.id) : null;
  const orgId = requestedOrgId || salonOrg?.orgId || branchContext?.orgId || preferredMembership?.orgId || ownedOrg?.orgId || "org_demo";
  const salonId = (branchContext?.orgId === orgId ? branchContext.salonId : null) || requestedSalonId || (preferredMembership?.orgId === orgId ? preferredMembership.salonId : null) || db.prepare("SELECT id FROM salons WHERE organization_id=? ORDER BY id LIMIT 1").get(orgId)?.id || "salon_demo";
  let branchId = requestedBranchId || (preferredMembership?.orgId === orgId && preferredMembership?.salonId === salonId ? preferredMembership.branchId : null);
  let membership: any = null;
  if (!db.prepare("SELECT 1 FROM salons WHERE id=? AND organization_id=?").get(salonId, orgId)) return { response: fail("سالن انتخاب‌شده متعلق به این مجموعه نیست.", 403) };
  if (branchId && !db.prepare("SELECT 1 FROM branches WHERE id=? AND salon_id=?").get(branchId, salonId)) return { response: fail("شعبه انتخاب‌شده متعلق به این سالن نیست.", 403) };
  const owner = db.prepare("SELECT 1 FROM organizations WHERE id=? AND owner_user_id=?").get(orgId, user.id);
  if (platformRole !== "SUPER_ADMIN") {
    membership = db.prepare("SELECT role,branch_id AS branchId FROM memberships WHERE user_id=? AND organization_id=? AND active=1 AND (salon_id IS NULL OR salon_id=?) AND (branch_id IS NULL OR branch_id=?) ORDER BY branch_id IS NOT NULL DESC LIMIT 1").get(user.id, orgId, salonId, branchId || "");
    if (!membership && !branchId) {
      membership = db.prepare("SELECT role,branch_id AS branchId FROM memberships WHERE user_id=? AND organization_id=? AND active=1 AND (salon_id IS NULL OR salon_id=?) ORDER BY branch_id IS NOT NULL LIMIT 1").get(user.id, orgId, salonId);
      if (membership?.branchId) branchId = membership.branchId;
    }
    if (!membership && !owner) return { response: fail("به این مجموعه دسترسی ندارید.", 403) };
  }
  const role = owner ? "ORG_OWNER" : platformRole === "SUPER_ADMIN" ? platformRole : (ROLE_ALIASES[membership?.role] || membership?.role || platformRole);
  if (!allowed.includes(role)) return { response: fail("دسترسی کافی ندارید.", 403) };
  return { user: { ...user, role }, orgId, salonId, branchId };
}
export function ensureBranchScope(scope: { user: { role: string }; orgId: string; salonId: string; branchId?: string | null }, branchId: string) {
  if (!db.prepare("SELECT 1 FROM branches b JOIN salons s ON s.id=b.salon_id WHERE b.id=? AND b.salon_id=? AND s.organization_id=?").get(branchId, scope.salonId, scope.orgId)) return false;
  if (scope.branchId && !["SUPER_ADMIN", "ORG_OWNER"].includes(scope.user.role) && scope.branchId !== branchId) return false;
  return true;
}
export const roles = { write: WRITE_ROLES, finance: FINANCE_ROLES, booking: BOOKING_ROLES, read: READ_ROLES };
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
export function listFinancials(orgId: string, branchId?: string | null) {
  const params = branchId ? [orgId, branchId] : [orgId];
  const filter = branchId ? " AND branch_id=?" : "";
  const ledger = db.prepare(`SELECT * FROM ledger WHERE organization_id=?${filter} ORDER BY created_at DESC LIMIT 300`).all(...params);
  const expenses = db.prepare(`SELECT * FROM expenses WHERE organization_id=?${filter} ORDER BY expense_date DESC LIMIT 200`).all(...params);
  const settlements = db.prepare(`SELECT * FROM settlements WHERE organization_id=?${filter} ORDER BY created_at DESC LIMIT 200`).all(...params);
  const wallets = db.prepare(`SELECT b.id AS barberId,u.name AS barberName,COALESCE(SUM(CASE WHEN l.kind IN ('BARBER_COMMISSION','WALLET_CREDIT') THEN l.amount WHEN l.kind IN ('SETTLEMENT','WALLET_DEBIT') THEN -l.amount ELSE 0 END),0) AS balance FROM barbers b JOIN users u ON b.user_id=u.id LEFT JOIN ledger l ON l.barber_id=b.id AND l.organization_id=?${branchId ? " AND l.branch_id=?" : ""} WHERE b.salon_id IN (SELECT id FROM salons WHERE organization_id=?) GROUP BY b.id`).all(...(branchId ? [orgId, branchId, orgId] : [orgId, orgId]));
  const totals = db.prepare(`SELECT COALESCE(SUM(CASE WHEN kind='SERVICE_REVENUE' THEN amount ELSE 0 END),0) revenue,COALESCE(SUM(CASE WHEN kind='BARBER_COMMISSION' THEN amount ELSE 0 END),0) barberCommission,COALESCE(SUM(CASE WHEN kind='FIXED_RENT' THEN amount ELSE 0 END),0) rentDue FROM ledger WHERE organization_id=?${filter}`).get(...params);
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
  const src = terms.sourcePercent?.[source] ?? terms.sourcePercent?.[source.toUpperCase()] ?? terms.barberPercent ?? 50;
  const service = terms.servicePercent?.[serviceId];
  const tiers = Array.isArray(terms.tiers) ? terms.tiers.slice().sort((a: any, b: any) => Number(a.threshold) - Number(b.threshold)) : [];
  const tier = tiers.filter((x: any) => priorIncome >= Number(x.threshold)).at(-1);
  const percent = Math.max(0, Math.min(100, Number(service ?? tier?.percent ?? src)));
  return Math.round(gross * percent / 100);
}
export function localDate(date: string, minute: number) { return `${date}T${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}:00+03:30`; }
export function ensureEntityScope(branchId: string, salonId: string, orgId: string) {
  return !!db.prepare("SELECT 1 FROM branches b JOIN salons s ON s.id=b.salon_id WHERE b.id=? AND s.id=? AND s.organization_id=?").get(branchId, salonId, orgId);
}
export function auditQuery(orgId: string, branchId?: string | null) {
  return db.prepare(`SELECT a.id,a.action,a.entity,a.entity_id AS entityId,a.details_json AS details,a.created_at AS createdAt,u.name AS actor FROM audit_log a LEFT JOIN users u ON a.actor_user_id=u.id WHERE a.organization_id=?${branchId ? " AND a.branch_id=?" : ""} ORDER BY a.created_at DESC LIMIT 300`).all(...(branchId ? [orgId, branchId] : [orgId])).map((x: any) => ({ ...x, details: parseJson(x.details) }));
}
export function seedId(prefix: string) { return newId(prefix); }
export function isoDateNow() { return nowIso().slice(0, 10); }

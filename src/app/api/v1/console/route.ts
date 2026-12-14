import { db } from "@/lib/platform-db";
import { json, log, requirePermission } from "@/lib/platform-api";
import { money } from "@/lib/finance";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isPlatformAdmin(scope: { user: { role: string } }) {
  return scope.user.role === "SUPER_ADMIN";
}

export async function GET(request: Request) {
  const scope = requirePermission(request, "platform.manage");
  if (scope.response) return scope.response;
  if (!isPlatformAdmin(scope)) return json({ error: "دسترسی کافی ندارید." }, 403);

  const organizations = db.prepare(`SELECT o.id,o.name,o.created_at AS createdAt,u.name AS ownerName,u.phone AS ownerPhone,
      (SELECT COUNT(*) FROM branches b JOIN salons s ON s.id=b.salon_id WHERE s.organization_id=o.id) AS branches,
      (SELECT COUNT(DISTINCT m.user_id) FROM memberships m WHERE m.organization_id=o.id AND m.active=1 AND m.role<>'CLIENT') AS employees,
      (SELECT COUNT(*) FROM customers c WHERE c.organization_id=o.id) AS customers,
      (SELECT COUNT(*) FROM bookings bk WHERE bk.organization_id=o.id) AS bookings,
      (SELECT p.name FROM subscriptions sub JOIN plans p ON p.id=sub.plan_id WHERE sub.organization_id=o.id AND sub.status='ACTIVE' ORDER BY sub.created_at DESC LIMIT 1) AS planName,
      (SELECT sub.status FROM subscriptions sub WHERE sub.organization_id=o.id ORDER BY sub.created_at DESC LIMIT 1) AS subscriptionStatus
    FROM organizations o LEFT JOIN users u ON u.id=o.owner_user_id ORDER BY o.created_at DESC`).all();

  const plans = db.prepare("SELECT id,name,price_monthly AS priceMonthly,branch_limit AS branchLimit,employee_limit AS employeeLimit,sms_quota AS smsQuota,active,created_at AS createdAt FROM plans ORDER BY price_monthly").all().map((row: any) => ({ ...row, active: !!row.active }));

  const subscriptions = db.prepare(`SELECT s.id,s.organization_id AS organizationId,o.name AS organizationName,p.name AS planName,s.status,s.starts_at AS startsAt,s.ends_at AS endsAt
    FROM subscriptions s JOIN organizations o ON o.id=s.organization_id JOIN plans p ON p.id=s.plan_id ORDER BY s.created_at DESC LIMIT 100`).all();

  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const health = {
    organizations: organizations.length,
    activeSubscriptions: subscriptions.filter((row: any) => row.status === "ACTIVE").length,
    users: Number(db.prepare("SELECT COUNT(*) AS total FROM users").get()?.total || 0),
    bookingsToday: Number(db.prepare("SELECT COUNT(*) AS total FROM bookings WHERE booking_date=?").get(today)?.total || 0),
    failedNotifications: Number(db.prepare("SELECT COUNT(*) AS total FROM notifications WHERE status='FAILED'").get()?.total || 0),
    failedLogins: Number(db.prepare("SELECT COUNT(*) AS total FROM audit_log WHERE action='LOGIN_FAILED' AND created_at>=?").get(new Date(Date.now() - 7 * 86400000).toISOString())?.total || 0),
    revenue: money(db.prepare("SELECT COALESCE(SUM(amount),0) AS total FROM ledger WHERE kind='SERVICE_REVENUE' AND status='PAID'").get()?.total || 0)
  };
  const recentErrors = db.prepare("SELECT id,action,entity,created_at AS createdAt,details_json AS details FROM audit_log WHERE action='LOGIN_FAILED' ORDER BY created_at DESC LIMIT 10").all();

  return json({ organizations, plans, subscriptions, health, recentErrors });
}

export async function POST(request: Request) {
  const scope = requirePermission(request, "platform.manage");
  if (scope.response) return scope.response;
  if (!isPlatformAdmin(scope)) return json({ error: "دسترسی کافی ندارید." }, 403);
  const body = await request.json().catch(() => null);
  if (!body) return json({ error: "اطلاعات درخواست معتبر نیست." }, 400);
  const now = new Date().toISOString();

  if (body.type === "plan") {
    const name = String(body.name || "").trim();
    if (name.length < 2) return json({ error: "نام پلن الزامی است." }, 400);
    const id = `plan_${crypto.randomUUID()}`;
    db.prepare("INSERT INTO plans(id,name,price_monthly,branch_limit,employee_limit,sms_quota,active,created_at) VALUES(?,?,?,?,?,?,?,?)")
      .run(id, name, money(body.priceMonthly), Math.max(1, Number(body.branchLimit) || 1), Math.max(1, Number(body.employeeLimit) || 1), Math.max(0, Number(body.smsQuota) || 0), body.active === false ? 0 : 1, now);
    log(scope, "CREATE", "plan", id, { name });
    return json({ id }, 201);
  }

  if (body.type === "subscription") {
    const organizationId = String(body.organizationId || "");
    const planId = String(body.planId || "");
    const status = ["ACTIVE", "SUSPENDED", "CANCELED"].includes(String(body.status)) ? String(body.status) : "ACTIVE";
    if (!db.prepare("SELECT 1 FROM organizations WHERE id=?").get(organizationId)) return json({ error: "مجموعه پیدا نشد." }, 404);
    if (!db.prepare("SELECT 1 FROM plans WHERE id=?").get(planId)) return json({ error: "پلن پیدا نشد." }, 404);
    db.exec("BEGIN IMMEDIATE");
    try {
      db.prepare("UPDATE subscriptions SET status='CANCELED',ends_at=? WHERE organization_id=? AND status='ACTIVE'").run(now.slice(0, 10), organizationId);
      const id = `sub_${crypto.randomUUID()}`;
      db.prepare("INSERT INTO subscriptions(id,organization_id,plan_id,status,starts_at,created_at) VALUES(?,?,?,?,?,?)").run(id, organizationId, planId, status, now.slice(0, 10), now);
      log(scope, "UPSERT", "subscription", id, { organizationId, planId, status });
      db.exec("COMMIT");
      return json({ id }, 201);
    } catch (error) { db.exec("ROLLBACK"); throw error; }
  }

  return json({ error: "عملیات پلتفرم پشتیبانی نمی‌شود." }, 400);
}

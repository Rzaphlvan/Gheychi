import { db } from "@/lib/platform-db";
import { ensureBranchScope, getScope, json, log, parseBody, roles } from "@/lib/platform-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const scope = getScope(request, roles.write);
  if (scope.response) return scope.response;
  const branchId = new URL(request.url).searchParams.get("branchId") || scope.branchId;
  if (branchId && !ensureBranchScope(scope, branchId)) return json({ error: "به این شعبه دسترسی ندارید." }, 403);
  const customers = db.prepare(`SELECT c.id,c.name,c.phone,c.source,c.preferences,c.points,c.wallet_balance AS walletBalance,COUNT(bk.id) AS visits,COALESCE(SUM(CASE WHEN bk.status='DONE' THEN bk.price-bk.discount ELSE 0 END),0) AS totalSpent,MAX(bk.booking_date) AS lastVisit FROM customers c LEFT JOIN bookings bk ON bk.customer_id=c.id${branchId ? " AND bk.branch_id=?" : ""} WHERE c.organization_id=? GROUP BY c.id ORDER BY lastVisit DESC`).all(...(branchId ? [branchId, scope.orgId] : [scope.orgId]));
  const retention = customers.filter((c: any) => c.lastVisit && Date.now() - new Date(`${c.lastVisit}T00:00:00Z`).getTime() > 30 * 86400000).map((c: any) => ({ id: c.id, name: c.name, phone: c.phone, lastVisit: c.lastVisit, visits: c.visits }));
  const coupons = db.prepare("SELECT id,code,kind,value,active,expires_at AS expiresAt FROM coupons WHERE organization_id=? ORDER BY code").all(scope.orgId).map((x: any) => ({ ...x, active: !!x.active }));
  const reviews = db.prepare(`SELECT r.id,r.customer_id AS customerId,c.name AS customerName,r.barber_id AS barberId,u.name AS barberName,r.booking_id AS bookingId,r.rating,r.text,r.published,r.created_at AS createdAt FROM reviews r JOIN customers c ON c.id=r.customer_id JOIN barbers b ON b.id=r.barber_id JOIN users u ON u.id=b.user_id WHERE r.organization_id=? ORDER BY r.created_at DESC`).all(scope.orgId).map((x: any) => ({ ...x, published: !!x.published }));
  return json({ customers, retention, coupons, reviews });
}

export async function POST(request: Request) {
  const scope = getScope(request, roles.write);
  if (scope.response) return scope.response;
  try {
    const body = await parseBody<any>(request);
    const now = new Date().toISOString();
    if (body.type === "customer") {
      const phone = String(body.phone || "").trim();
      if (!/^\+?\d{10,15}$/.test(phone) || String(body.name || "").trim().length < 2) return json({ error: "نام و شماره همراه معتبر الزامی است." }, 400);
      const id = `customer_${crypto.randomUUID()}`;
      db.prepare("INSERT INTO customers(id,organization_id,name,phone,source,preferences,created_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(organization_id,phone) DO UPDATE SET name=excluded.name,source=excluded.source,preferences=excluded.preferences").run(id, scope.orgId, String(body.name).trim(), phone, body.source || "PERSONAL", body.preferences || "", now);
      const saved = db.prepare("SELECT id FROM customers WHERE organization_id=? AND phone=?").get(scope.orgId, phone);
      log(scope, "UPSERT", "customer", saved.id, body); return json({ id: saved.id });
    }
    if (body.type === "loyalty") {
      const amount = Number(body.points);
      if (!Number.isInteger(amount) || amount < 0 || amount > 100000) return json({ error: "امتیاز معتبر نیست." }, 400);
      db.prepare("UPDATE customers SET points=points+? WHERE id=? AND organization_id=?").run(amount, body.customerId, scope.orgId);
      log(scope, "ADJUST", "loyalty", body.customerId, { points: amount }); return json({ ok: true });
    }
    if (body.type === "coupon") {
      const code = String(body.code || "").trim().toUpperCase(); const value = Number(body.value);
      if (!/^[A-Z0-9_-]{3,32}$/.test(code) || !Number.isInteger(value) || value <= 0 || (body.kind === "PERCENT" && value > 100)) return json({ error: "کد تخفیف یا مقدار آن معتبر نیست." }, 400);
      const id = `coupon_${crypto.randomUUID()}`;
      db.prepare("INSERT INTO coupons(id,organization_id,code,kind,value,active,expires_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(organization_id,code) DO UPDATE SET kind=excluded.kind,value=excluded.value,active=excluded.active,expires_at=excluded.expires_at").run(id, scope.orgId, code, body.kind === "AMOUNT" ? "AMOUNT" : "PERCENT", value, body.active === false ? 0 : 1, body.expiresAt || null);
      log(scope, "UPSERT", "coupon", code, body); return json({ ok: true });
    }
    if (body.type === "review") {
      const rating = Number(body.rating);
      if (rating < 1 || rating > 5 || !Number.isInteger(rating)) return json({ error: "امتیاز باید بین ۱ تا ۵ باشد." }, 400);
      const id = `review_${crypto.randomUUID()}`;
      db.prepare("INSERT INTO reviews(id,organization_id,booking_id,customer_id,barber_id,rating,text,published,created_at) VALUES(?,?,?,?,?,?,?,?,?)").run(id, scope.orgId, body.bookingId || null, body.customerId, body.barberId, rating, String(body.text || ""), body.published ? 1 : 0, now);
      log(scope, "CREATE", "review", id, body); return json({ id }, 201);
    }
    if (body.type === "reviewModeration") {
      db.prepare("UPDATE reviews SET published=? WHERE id=? AND organization_id=?").run(body.published ? 1 : 0, body.reviewId, scope.orgId);
      log(scope, "MODERATE", "review", body.reviewId, { published: !!body.published }); return json({ ok: true });
    }
    return json({ error: "عملیات مشتری پشتیبانی نمی‌شود." }, 400);
  } catch (error) {
    console.error("customer mutation failed", error);
    return json({ error: "ثبت اطلاعات مشتری انجام نشد." }, 500);
  }
}

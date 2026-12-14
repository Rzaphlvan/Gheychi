import { db } from "@/lib/platform-db";
import { ensureBranchScope, json, log, parseBody, requirePermission } from "@/lib/platform-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function parseTags(value: unknown): string[] {
  const list = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : [];
  return Array.from(new Set(list.map((item) => String(item).trim()).filter(Boolean))).slice(0, 10).map((item) => item.slice(0, 24));
}

function parseJsonList(value: unknown): string[] {
  try {
    const parsed = JSON.parse(String(value || "[]"));
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export async function GET(request: Request) {
  const scope = requirePermission(request, "customer.view");
  if (scope.response) return scope.response;
  const branchId = new URL(request.url).searchParams.get("branchId") || scope.branchId;
  if (branchId && !ensureBranchScope(scope, branchId)) return json({ error: "به این شعبه دسترسی ندارید." }, 403);

  // A barber sees only his own clients, never the whole customer book.
  const ownBarber = scope.user.role === "BARBER" ? scope.barberId : null;
  if (scope.user.role === "BARBER" && !ownBarber) return json({ customers: [], retention: [], coupons: [], reviews: [] });
  const customers = db.prepare(`SELECT c.id,c.name,c.phone,c.source,c.preferences,c.notes,c.tags_json AS tags,c.points,c.wallet_balance AS walletBalance,c.created_at AS createdAt,
      COUNT(bk.id) AS visits,
      COALESCE(SUM(CASE WHEN bk.status='DONE' THEN bk.price-bk.discount ELSE 0 END),0) AS totalSpent,
      MAX(bk.booking_date) AS lastVisit
    FROM customers c LEFT JOIN bookings bk ON bk.customer_id=c.id${branchId ? " AND bk.branch_id=?" : ""}
    WHERE c.organization_id=?${ownBarber ? " AND EXISTS (SELECT 1 FROM bookings own WHERE own.customer_id=c.id AND own.barber_id=?)" : ""} GROUP BY c.id ORDER BY lastVisit DESC`).all(...(ownBarber ? (branchId ? [branchId, scope.orgId, ownBarber] : [scope.orgId, ownBarber]) : (branchId ? [branchId, scope.orgId] : [scope.orgId])))
    .map((row: any) => ({
      ...row,
      tags: parseJsonList(row.tags),
      tier: Number(row.totalSpent) >= 10_000_000 ? "VIP" : Number(row.totalSpent) >= 5_000_000 ? "GOLD" : Number(row.totalSpent) >= 1_500_000 ? "SILVER" : "BRONZE"
    }));

  const now = Date.now();
  const retention = customers.filter((c: any) => c.lastVisit && now - new Date(`${c.lastVisit}T00:00:00Z`).getTime() > 30 * 86400000)
    .map((c: any) => ({ id: c.id, name: c.name, phone: c.phone, lastVisit: c.lastVisit, visits: c.visits }));

  const coupons = db.prepare("SELECT id,code,kind,value,active,expires_at AS expiresAt,used_count AS usedCount FROM coupons WHERE organization_id=? ORDER BY code").all(scope.orgId).map((x: any) => ({ ...x, active: !!x.active }));
  const reviews = db.prepare(`SELECT r.id,r.customer_id AS customerId,c.name AS customerName,r.barber_id AS barberId,u.name AS barberName,r.booking_id AS bookingId,r.rating,r.text,r.published,r.created_at AS createdAt FROM reviews r JOIN customers c ON c.id=r.customer_id JOIN barbers b ON b.id=r.barber_id JOIN users u ON u.id=b.user_id WHERE r.organization_id=? ORDER BY r.created_at DESC`).all(scope.orgId).map((x: any) => ({ ...x, published: !!x.published }));

  return json({ customers, retention, coupons, reviews });
}

export async function POST(request: Request) {
  const body = await parseBody<any>(request).catch(() => null);
  if (!body) return json({ error: "اطلاعات درخواست معتبر نیست." }, 400);

  if (body.type === "review" || body.type === "reviewModeration") {
    const scope = requirePermission(request, "customer.edit");
    if (scope.response) return scope.response;
    try {
      if (body.type === "review") {
        const rating = Number(body.rating);
        if (rating < 1 || rating > 5 || !Number.isInteger(rating)) return json({ error: "امتیاز باید بین ۱ تا ۵ باشد." }, 400);
        const id = `review_${crypto.randomUUID()}`;
        db.prepare("INSERT INTO reviews(id,organization_id,booking_id,customer_id,barber_id,rating,text,published,created_at) VALUES(?,?,?,?,?,?,?,?,?)").run(id, scope.orgId, body.bookingId || null, body.customerId, body.barberId, rating, String(body.text || ""), body.published ? 1 : 0, new Date().toISOString());
        log(scope, "CREATE", "review", id, body); return json({ id }, 201);
      }
      db.prepare("UPDATE reviews SET published=? WHERE id=? AND organization_id=?").run(body.published ? 1 : 0, body.reviewId, scope.orgId);
      log(scope, "MODERATE", "review", body.reviewId, { published: !!body.published }); return json({ ok: true });
    } catch (error) {
      console.error("review mutation failed", error);
      return json({ error: "ثبت نظر انجام نشد." }, 500);
    }
  }

  const scope = requirePermission(request, "customer.create");
  if (scope.response) return scope.response;
  const branchId = scope.branchId;

  try {
    if (body.type === "customer") {
      const name = String(body.name || "").trim();
      const phone = String(body.phone || "").trim();
      if (name.length < 2 || !/^\+?\d{10,15}$/.test(phone)) return json({ error: "نام و شماره همراه معتبر الزامی است." }, 400);
      if (body.customerId) {
        const updateScope = requirePermission(request, "customer.edit");
        if (updateScope.response) return updateScope.response;
        const changed = db.prepare("UPDATE customers SET name=?,phone=?,source=?,preferences=?,notes=?,tags_json=? WHERE id=? AND organization_id=?")
          .run(name, phone, String(body.source || "PERSONAL"), String(body.preferences || ""), String(body.notes || ""), JSON.stringify(parseTags(body.tags)), String(body.customerId), scope.orgId);
        if (Number(changed.changes) !== 1) return json({ error: "مشتری پیدا نشد." }, 404);
        log(scope, "UPDATE", "customer", String(body.customerId), { name, phone }); return json({ id: body.customerId });
      }
      const id = `customer_${crypto.randomUUID()}`;
      db.prepare("INSERT INTO customers(id,organization_id,name,phone,source,preferences,notes,tags_json,created_at) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(organization_id,phone) DO UPDATE SET name=excluded.name,source=excluded.source,preferences=excluded.preferences,notes=excluded.notes,tags_json=excluded.tags_json")
        .run(id, scope.orgId, name, phone, body.source || "PERSONAL", String(body.preferences || ""), String(body.notes || ""), JSON.stringify(parseTags(body.tags)), new Date().toISOString());
      const saved = db.prepare("SELECT id FROM customers WHERE organization_id=? AND phone=?").get(scope.orgId, phone);
      log(scope, "UPSERT", "customer", saved.id, { name, phone }); return json({ id: saved.id });
    }
    if (body.type === "tags" || body.type === "notes") {
      const tags = body.type === "tags" ? parseTags(body.tags) : null;
      const changed = body.type === "tags"
        ? db.prepare("UPDATE customers SET tags_json=? WHERE id=? AND organization_id=?").run(JSON.stringify(tags), body.customerId, scope.orgId)
        : db.prepare("UPDATE customers SET notes=? WHERE id=? AND organization_id=?").run(String(body.notes || ""), body.customerId, scope.orgId);
      if (Number(changed.changes) !== 1) return json({ error: "مشتری پیدا نشد." }, 404);
      log(scope, "UPDATE", "customer", String(body.customerId), { field: body.type }); return json({ ok: true });
    }
    if (body.type === "loyalty") {
      const amount = Number(body.points);
      if (!Number.isInteger(amount) || amount < 0 || amount > 100000) return json({ error: "امتیاز معتبر نیست." }, 400);
      db.prepare("UPDATE customers SET points=points+? WHERE id=? AND organization_id=?").run(amount, body.customerId, scope.orgId);
      log(scope, "ADJUST", "loyalty", body.customerId, { points: amount }); return json({ ok: true });
    }
    if (body.type === "coupon") {
      const couponScope = requirePermission(request, "settings.edit");
      if (couponScope.response) return couponScope.response;
      const code = String(body.code || "").trim().toUpperCase(); const value = Number(body.value);
      if (!/^[A-Z0-9_-]{3,32}$/.test(code) || !Number.isInteger(value) || value <= 0 || (body.kind === "PERCENT" && value > 100)) return json({ error: "کد تخفیف یا مقدار آن معتبر نیست." }, 400);
      const id = `coupon_${crypto.randomUUID()}`;
      db.prepare("INSERT INTO coupons(id,organization_id,code,kind,value,active,expires_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(organization_id,code) DO UPDATE SET kind=excluded.kind,value=excluded.value,active=excluded.active,expires_at=excluded.expires_at").run(id, scope.orgId, code, body.kind === "AMOUNT" ? "AMOUNT" : "PERCENT", value, body.active === false ? 0 : 1, body.expiresAt || null);
      log(scope, "UPSERT", "coupon", code, body); return json({ ok: true });
    }
    void branchId;
    return json({ error: "عملیات مشتری پشتیبانی نمی‌شود." }, 400);
  } catch (error) {
    console.error("customer mutation failed", error);
    return json({ error: "ثبت اطلاعات مشتری انجام نشد." }, 500);
  }
}

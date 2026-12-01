import { db } from "@/lib/platform-db";
import { ensureBranchScope, ensureEntityScope, getScope, json, listPlatforms, log, parseBody, parseJson, roles } from "@/lib/platform-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const scope = getScope(request, roles.write);
  if (scope.response) return scope.response;
  const { orgId, salonId, branchId } = scope;
  const { searchParams } = new URL(request.url);
  const branch = searchParams.get("branchId") || branchId || null;
  if (branch && !ensureBranchScope(scope, branch)) return json({ error: "به این شعبه دسترسی ندارید." }, 403);
  const platform = listPlatforms(scope);
  const manageableSalons = scope.user.role === "SUPER_ADMIN" || scope.user.role === "ORG_OWNER"
    ? platform.salons
    : platform.salons.filter((salon: any) => !!db.prepare("SELECT 1 FROM memberships WHERE user_id=? AND organization_id=? AND active=1 AND role IN ('ORG_OWNER','SALON_MANAGER') AND (salon_id IS NULL OR salon_id=?)").get(scope.user.id, orgId, salon.id));
  const manageableSalonIds = new Set(manageableSalons.map((salon: any) => salon.id));
  const manageableBranches = platform.branches.filter((branch: any) =>
    manageableSalonIds.has(branch.salonId) &&
    (!scope.branchId || ["SUPER_ADMIN", "ORG_OWNER"].includes(scope.user.role) || branch.id === scope.branchId)
  );

  const organizations = scope.user.role === "SUPER_ADMIN"
    ? db.prepare("SELECT id,name,owner_user_id AS ownerUserId,settings_json AS settings FROM organizations ORDER BY name").all().map((x: any) => ({ ...x, settings: parseJson(x.settings) }))
    : db.prepare("SELECT id,name,owner_user_id AS ownerUserId,settings_json AS settings FROM organizations WHERE id=?").all(orgId).map((x: any) => ({ ...x, settings: parseJson(x.settings) }));
  const users = db.prepare(`SELECT u.id,u.name,u.phone,u.email,u.username,m.role,m.organization_id AS organizationId,m.salon_id AS salonId,m.branch_id AS branchId,m.active FROM memberships m JOIN users u ON u.id=m.user_id WHERE m.organization_id=?${branch ? " AND (m.branch_id IS NULL OR m.branch_id=?)" : ""} ORDER BY u.name`).all(...(branch ? [orgId, branch] : [orgId])).map((x: any) => ({ ...x, active: !!x.active }));
  const barbers = db.prepare(`SELECT b.id,b.user_id AS userId,u.name,u.phone,b.specialty,b.active AS active,b.rating FROM barbers b JOIN users u ON u.id=b.user_id WHERE b.salon_id=?${branch ? " AND (EXISTS(SELECT 1 FROM work_schedules w WHERE w.barber_id=b.id AND w.branch_id=?) OR EXISTS(SELECT 1 FROM bookings bk WHERE bk.barber_id=b.id AND bk.branch_id=?))" : ""} ORDER BY u.name`).all(...(branch ? [salonId, branch, branch] : [salonId])).map((b: any) => ({ ...b, active: !!b.active }));
  const services = db.prepare(`SELECT s.id,s.name,s.category,s.duration_min AS durationMin,s.base_price AS basePrice,s.active,s.description,sp.branch_id AS branchId,sp.barber_id AS barberId,sp.price AS customPrice FROM services s LEFT JOIN service_prices sp ON sp.service_id=s.id WHERE s.salon_id=? ORDER BY s.category,s.name`).all(salonId).map((x: any) => ({ ...x, active: !!x.active }));
  const customers = db.prepare(`SELECT id,name,phone,source,preferences,points,wallet_balance AS walletBalance,created_at AS createdAt FROM customers c WHERE organization_id=?${branch ? " AND EXISTS(SELECT 1 FROM bookings bk WHERE bk.customer_id=c.id AND bk.branch_id=?)" : ""} ORDER BY created_at DESC LIMIT 300`).all(...(branch ? [orgId, branch] : [orgId]));
  const contracts = db.prepare(`SELECT c.id,c.barber_id AS barberId,u.name AS barberName,c.branch_id AS branchId,br.name AS branchName,c.model,c.terms_json AS terms,c.valid_from AS validFrom,c.valid_until AS validUntil,c.status,c.previous_contract_id AS previousContractId,c.created_at AS createdAt FROM contracts c JOIN barbers b ON b.id=c.barber_id JOIN users u ON u.id=b.user_id JOIN branches br ON br.id=c.branch_id JOIN salons s ON s.id=b.salon_id WHERE s.organization_id=?${branch ? " AND c.branch_id=?" : ""} ORDER BY c.created_at DESC`).all(...(branch ? [orgId, branch] : [orgId])).map((x: any) => ({ ...x, terms: parseJson(x.terms) }));
  const schedules = db.prepare(`SELECT w.id,w.barber_id AS barberId,u.name AS barberName,w.branch_id AS branchId,w.weekday,w.start_min AS startMin,w.end_min AS endMin,w.active FROM work_schedules w JOIN barbers b ON b.id=w.barber_id JOIN users u ON u.id=b.user_id WHERE b.salon_id=?${branch ? " AND w.branch_id=?" : ""} ORDER BY w.weekday,w.start_min`).all(...(branch ? [salonId, branch] : [salonId])).map((x: any) => ({ ...x, active: !!x.active }));
  const holidays = db.prepare(`SELECT id,organization_id AS organizationId,branch_id AS branchId,holiday_date AS date,title,kind,shared FROM holidays WHERE shared=1 OR (organization_id=? AND (branch_id IS NULL OR branch_id=?)) ORDER BY holiday_date`).all(orgId, branch);
  const leaves = db.prepare(`SELECT l.id,l.barber_id AS barberId,u.name AS barberName,l.branch_id AS branchId,l.leave_date AS date,l.start_min AS startMin,l.end_min AS endMin,l.reason,l.status FROM leaves l JOIN barbers b ON b.id=l.barber_id JOIN users u ON u.id=b.user_id WHERE b.salon_id=?${branch ? " AND l.branch_id=?" : ""} ORDER BY l.leave_date`).all(...(branch ? [salonId, branch] : [salonId]));
  const bookings = db.prepare(`SELECT bk.id,bk.code,bk.branch_id AS branchId,bk.barber_id AS barberId,u.name AS barberName,bk.service_id AS serviceId,s.name AS serviceName,bk.customer_id AS customerId,c.name AS customerName,c.phone,bk.booking_date AS date,bk.start_min AS startMin,bk.end_min AS endMin,bk.source,bk.status,bk.price,bk.discount,bk.paid,bk.refund_status AS refundStatus,bk.note,bk.created_at AS createdAt FROM bookings bk JOIN barbers b ON b.id=bk.barber_id JOIN users u ON u.id=b.user_id JOIN services s ON s.id=bk.service_id JOIN customers c ON c.id=bk.customer_id WHERE bk.organization_id=?${branch ? " AND bk.branch_id=?" : ""} ORDER BY bk.booking_date DESC,bk.start_min DESC LIMIT 400`).all(...(branch ? [orgId, branch] : [orgId]));
  return json({ ...platform, salons: manageableSalons, branches: manageableBranches, organizations, users, barbers, services, customers, contracts, schedules, holidays, leaves, bookings });
}

export async function POST(request: Request) {
  const scope = getScope(request, roles.write);
  if (scope.response) return scope.response;
  try {
    const body = await parseBody<any>(request);
    const type = String(body.type || "");
    const now = new Date().toISOString();
    const { orgId, salonId, user } = scope;
    if (type === "organization") {
      const id = `org_${crypto.randomUUID()}`;
      const name = String(body.name || "").trim();
      if (name.length < 2) return json({ error: "نام مجموعه الزامی است." }, 400);
      const ownerUserId = scope.user.role === "SUPER_ADMIN" ? String(body.ownerUserId || user.id) : user.id;
      if (!db.prepare("SELECT 1 FROM users WHERE id=?").get(ownerUserId)) return json({ error: "مالک انتخاب‌شده پیدا نشد." }, 404);
      db.prepare("INSERT INTO organizations(id,name,owner_user_id,settings_json,created_at) VALUES(?,?,?,?,?)").run(id, name, ownerUserId, JSON.stringify(body.settings || {}), now);
      db.prepare("INSERT INTO memberships(id,user_id,organization_id,role) VALUES(?,?,?,'ORG_OWNER')").run(`member_${crypto.randomUUID()}`, ownerUserId, id);
      log(scope, "CREATE", "organization", id, { name }); return json({ id });
    }
    if (type === "salon") {
      const id = `salon_${crypto.randomUUID()}`;
      const name = String(body.name || "سالن جدید").trim();
      db.prepare("INSERT INTO salons(id,organization_id,name,settings_json,created_at) VALUES(?,?,?,?,?)").run(id, orgId, name, JSON.stringify(body.settings || {}), now);
      log(scope, "CREATE", "salon", id, { name }); return json({ id });
    }
    if (type === "branch") {
      const id = `branch_${crypto.randomUUID()}`;
      const targetSalon = String(body.salonId || salonId);
      if (!db.prepare("SELECT 1 FROM salons WHERE id=? AND organization_id=?").get(targetSalon, orgId)) return json({ error: "سالن انتخاب‌شده متعلق به این مجموعه نیست." }, 403);
      db.prepare("INSERT INTO branches(id,salon_id,name,address,phone,chair_count,pricing_json,created_at) VALUES(?,?,?,?,?,?,?,?)").run(id, targetSalon, String(body.name || "شعبه جدید").trim(), body.address || "", body.phone || "", Math.max(1, Number(body.chairCount) || 1), JSON.stringify(body.pricing || {}), now);
      log({ ...scope, branchId: id }, "CREATE", "branch", id, { name: body.name });
      return json({ id });
    }
    if (type === "organizationSettings") {
      const targetId = String(body.organizationId || orgId);
      if (targetId !== orgId && scope.user.role !== "SUPER_ADMIN") return json({ error: "به این مجموعه دسترسی ندارید." }, 403);
      const organization = db.prepare("SELECT id FROM organizations WHERE id=?").get(targetId);
      if (!organization) return json({ error: "مجموعه پیدا نشد." }, 404);
      db.prepare("UPDATE organizations SET name=?,settings_json=? WHERE id=?").run(String(body.name || "مجموعه قیچی"), JSON.stringify(body.settings || {}), targetId);
      log(scope, "UPDATE", "organization", targetId, body); return json({ ok: true });
    }
    if (type === "salonSettings") {
      const salonIdTarget = String(body.salonId || salonId);
      const allowedSalon = db.prepare("SELECT id FROM salons WHERE id=? AND organization_id=?").get(salonIdTarget, orgId);
      if (!allowedSalon) return json({ error: "سالن پیدا نشد." }, 404);
      db.prepare("UPDATE salons SET name=?,settings_json=? WHERE id=?").run(String(body.name || "سالن قیچی"), JSON.stringify(body.settings || {}), salonIdTarget);
      log(scope, "UPDATE", "salon", salonIdTarget, body); return json({ ok: true });
    }
    if (type === "branchSettings") {
      const branchId = String(body.branchId || "");
      const branch = db.prepare("SELECT b.id,b.salon_id AS salonId FROM branches b JOIN salons s ON s.id=b.salon_id WHERE b.id=? AND s.organization_id=? AND b.salon_id=?").get(branchId, orgId, salonId);
      if (!branch) return json({ error: "شعبه انتخاب‌شده متعلق به این سالن نیست." }, 404);
      if (!ensureBranchScope(scope, branchId)) return json({ error: "به این شعبه دسترسی ندارید." }, 403);
      db.prepare("UPDATE branches SET name=?,address=?,phone=?,chair_count=?,is_open=?,pricing_json=?,timezone=? WHERE id=?").run(body.name, body.address || "", body.phone || "", Math.max(1, Number(body.chairCount) || 1), body.isOpen === false ? 0 : 1, JSON.stringify(body.pricing || {}), body.timezone || "Asia/Tehran", branchId);
      if (body.settings) db.prepare("UPDATE salons SET settings_json=? WHERE id=?").run(JSON.stringify(body.settings), branch.salonId);
      log({ ...scope, branchId }, "UPDATE", "branch", branchId, body); return json({ ok: true });
    }
    if (type === "user") {
      const name = String(body.name || "").trim(); const phone = String(body.phone || "").trim();
      const email = String(body.email || "").trim().toLowerCase() || null;
      const username = String(body.username || "").trim().toLowerCase() || null;
      const role = String(body.role || "CLIENT");
      const assignable = scope.user.role === "SUPER_ADMIN" ? ["ORG_OWNER", "SALON_MANAGER", "BARBER", "RECEPTIONIST", "ACCOUNTANT", "CLIENT"] : ["SALON_MANAGER", "BARBER", "RECEPTIONIST", "ACCOUNTANT", "CLIENT"];
      if (name.length < 2 || !/^\+?\d{10,15}$/.test(phone) || !assignable.includes(role) || String(body.password || "").length < 8 || (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) || (username && !/^[a-zA-Z0-9][a-zA-Z0-9._-]{1,31}$/.test(username))) return json({ error: "نام، موبایل، ایمیل یا نام کاربری و گذرواژه معتبر وارد کنید." }, 400);
      const targetSalonId = String(body.salonId || salonId);
      if (!db.prepare("SELECT 1 FROM salons WHERE id=? AND organization_id=?").get(targetSalonId, orgId)) return json({ error: "سالن انتخاب‌شده متعلق به این مجموعه نیست." }, 403);
      if (body.branchId && !db.prepare("SELECT 1 FROM branches WHERE id=? AND salon_id=?").get(String(body.branchId), targetSalonId)) return json({ error: "شعبه انتخاب‌شده متعلق به این سالن نیست." }, 403);
      const { passwordHash } = await import("@/lib/platform-db");
      const id = `user_${crypto.randomUUID()}`;
      db.prepare("INSERT INTO users(id,name,phone,email,username,password_hash,platform_role,created_at) VALUES(?,?,?,?,?,?,?,?)").run(id, name, phone, email, username, passwordHash(body.password), role, now);
      db.prepare("INSERT INTO memberships(id,user_id,organization_id,salon_id,branch_id,role) VALUES(?,?,?,?,?,?)").run(`member_${crypto.randomUUID()}`, id, orgId, targetSalonId, body.branchId || null, role);
      if (role === "BARBER") db.prepare("INSERT INTO barbers(id,user_id,salon_id,specialty,created_at) VALUES(?,?,?,?,?)").run(`barber_${crypto.randomUUID()}`, id, targetSalonId, String(body.specialty || ""), now);
      log(scope, "CREATE", "user", id, { role, phone, email, username }); return json({ id }, 201);
    }
    if (type === "membership") {
      const id = `member_${crypto.randomUUID()}`;
      const targetUser = db.prepare("SELECT id FROM users WHERE id=?").get(body.userId);
      if (!db.prepare("SELECT 1 FROM organizations WHERE id=?").get(orgId)) return json({ error: "مجموعه معتبر نیست." }, 404);
      const allowedMembershipRoles = scope.user.role === "SUPER_ADMIN" ? ["ORG_OWNER", "SALON_MANAGER", "BARBER", "RECEPTIONIST", "ACCOUNTANT", "CLIENT"] : ["SALON_MANAGER", "BARBER", "RECEPTIONIST", "ACCOUNTANT", "CLIENT"];
      const targetSalonId = String(body.salonId || salonId);
      if (!targetUser || !allowedMembershipRoles.includes(body.role)) return json({ error: "کاربر یا نقش معتبر نیست." }, 400);
      if (!db.prepare("SELECT 1 FROM salons WHERE id=? AND organization_id=?").get(targetSalonId, orgId)) return json({ error: "سالن انتخاب‌شده متعلق به این مجموعه نیست." }, 403);
      if (body.branchId && !db.prepare("SELECT 1 FROM branches WHERE id=? AND salon_id=?").get(String(body.branchId), targetSalonId)) return json({ error: "شعبه انتخاب‌شده متعلق به این سالن نیست." }, 403);
      db.prepare("INSERT INTO memberships(id,user_id,organization_id,salon_id,branch_id,role) VALUES(?,?,?,?,?,?)").run(id, body.userId, orgId, targetSalonId, body.branchId || null, body.role);
      log(scope, "CREATE", "membership", id, { userId: body.userId, role: body.role }); return json({ id });
    }
    if (type === "serviceUpdate") {
      const serviceId = String(body.serviceId || "");
      const service = db.prepare("SELECT id FROM services WHERE id=? AND salon_id=?").get(serviceId, salonId);
      if (!service) return json({ error: "خدمت پیدا نشد." }, 404);
      const name = String(body.name || "").trim(); const duration = Number(body.durationMin); const price = Number(body.basePrice);
      if (name.length < 2 || !Number.isSafeInteger(duration) || duration < 5 || duration > 600 || !Number.isSafeInteger(price) || price < 0) return json({ error: "نام، زمان و قیمت خدمت معتبر نیست." }, 400);
      db.prepare("UPDATE services SET name=?,category=?,duration_min=?,base_price=?,active=?,description=? WHERE id=?").run(name, String(body.category || ""), duration, price, body.active === false ? 0 : 1, String(body.description || ""), serviceId);
      log(scope, "UPDATE", "service", serviceId, body); return json({ ok: true });
    }
    if (type === "service") {
      const id = `service_${crypto.randomUUID()}`;
      const name = String(body.name || "").trim(); const duration = Number(body.durationMin); const basePrice = Number(body.basePrice);
      if (name.length < 2 || !Number.isSafeInteger(duration) || duration < 5 || duration > 600 || !Number.isSafeInteger(basePrice) || basePrice < 0) return json({ error: "نام، زمان و قیمت خدمت معتبر نیست." }, 400);
      if (body.branchId && !ensureEntityScope(String(body.branchId), salonId, orgId)) return json({ error: "شعبه انتخاب‌شده متعلق به این سالن نیست." }, 403);
      db.prepare("INSERT INTO services(id,salon_id,name,category,duration_min,base_price,description,created_at) VALUES(?,?,?,?,?,?,?,?)").run(id, salonId, name, String(body.category || ""), duration, basePrice, String(body.description || ""), now);
      if (body.branchId) db.prepare("INSERT INTO service_prices(id,service_id,branch_id,price) VALUES(?,?,?,?)").run(`price_${crypto.randomUUID()}`, id, body.branchId, Number(body.price ?? basePrice));
      log(scope, "CREATE", "service", id, body); return json({ id });
    }
    if (type === "servicePrice") {
      const serviceId = String(body.serviceId || ""); const branchId = String(body.branchId || "");
      const service = db.prepare("SELECT id FROM services WHERE id=? AND salon_id=?").get(serviceId, salonId);
      if (!service || !ensureEntityScope(branchId, salonId, orgId)) return json({ error: "خدمت یا شعبه متعلق به این سالن نیست." }, 403);
      if (body.barberId && !db.prepare("SELECT 1 FROM barbers WHERE id=? AND salon_id=?").get(String(body.barberId), salonId)) return json({ error: "آرایشگر متعلق به این سالن نیست." }, 403);
      const price = Number(body.price);
      if (!Number.isSafeInteger(price) || price < 0) return json({ error: "قیمت معتبر نیست." }, 400);
      db.prepare(`INSERT INTO service_prices(id,service_id,branch_id,barber_id,price) VALUES(?,?,?,?,?) ON CONFLICT(service_id,branch_id,barber_id) DO UPDATE SET price=excluded.price`).run(`price_${crypto.randomUUID()}`, serviceId, branchId, body.barberId || null, price);
      log({ ...scope, branchId }, "UPSERT", "servicePrice", serviceId, body); return json({ ok: true });
    }
    return json({ error: "نوع عملیات پشتیبانی نمی‌شود." }, 400);
  } catch (error: any) {
    console.error("platform mutation failed", error);
    return json({ error: error?.message?.includes("UNIQUE") ? "این مورد قبلاً ثبت شده است." : "ثبت اطلاعات انجام نشد." }, 500);
  }
}

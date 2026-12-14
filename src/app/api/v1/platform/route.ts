import { db, passwordHash } from "@/lib/platform-db";
import { canAccessBranch, ensureBranchScope, getScope, json, log, parseJson, requirePermission } from "@/lib/platform-api";
import { normalizeCapabilities, normalizeRole, type Capability } from "@/lib/permissions";
import { money } from "@/lib/finance";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OWNER_ONLY = ["SUPER_ADMIN", "ORG_OWNER"];

function assignableRoles(role: string): string[] {
  if (role === "SUPER_ADMIN") return ["ORG_OWNER", "SALON_MANAGER", "BARBER", "RECEPTIONIST", "ACCOUNTANT", "CLIENT"];
  if (role === "ORG_OWNER") return ["SALON_MANAGER", "BARBER", "RECEPTIONIST", "ACCOUNTANT", "CLIENT"];
  if (role === "SALON_MANAGER") return ["BARBER", "RECEPTIONIST", "CLIENT"];
  return [];
}

function planLimits(orgId: string) {
  const subscription = db.prepare(`SELECT s.id,s.status,s.ends_at AS endsAt,p.name AS planName,p.branch_limit AS branchLimit,p.employee_limit AS employeeLimit,p.sms_quota AS smsQuota
    FROM subscriptions s JOIN plans p ON p.id=s.plan_id WHERE s.organization_id=? AND s.status='ACTIVE' ORDER BY s.created_at DESC LIMIT 1`).get(orgId);
  if (!subscription) return null;
  return {
    planName: subscription.planName as string,
    branchLimit: Number(subscription.branchLimit),
    employeeLimit: Number(subscription.employeeLimit),
    smsQuota: Number(subscription.smsQuota),
    status: subscription.status as string
  };
}

function employeeCount(orgId: string) {
  return Number(db.prepare("SELECT COUNT(DISTINCT user_id) AS total FROM memberships WHERE organization_id=? AND active=1 AND role<>'CLIENT'").get(orgId)?.total || 0);
}

function branchCount(orgId: string) {
  return Number(db.prepare("SELECT COUNT(*) AS total FROM branches b JOIN salons s ON s.id=b.salon_id WHERE s.organization_id=?").get(orgId)?.total || 0);
}

export async function GET(request: Request) {
  const scope = requirePermission(request, "settings.view", OWNER_ONLY);
  if (scope.response) return scope.response;
  const { orgId, salonId, branchId } = scope;
  const { searchParams } = new URL(request.url);
  const branch = searchParams.get("branchId") || branchId || null;
  if (branch && !ensureBranchScope(scope, branch)) return json({ error: "به این شعبه دسترسی ندارید." }, 403);

  const organization = db.prepare("SELECT id,name,owner_user_id AS ownerUserId,settings_json AS settings FROM organizations WHERE id=?").get(orgId);
  const salons = db.prepare("SELECT id,name,settings_json AS settings FROM salons WHERE organization_id=? ORDER BY name").all(orgId).map((row: any) => ({ ...row, settings: parseJson(row.settings) }));
  const isOwner = OWNER_ONLY.includes(scope.user.role);
  const manageableSalonIds = new Set<string>(isOwner
    ? salons.map((row: any) => row.id)
    : (db.prepare("SELECT DISTINCT salon_id AS salonId FROM memberships WHERE user_id=? AND organization_id=? AND active=1 AND role IN ('ORG_OWNER','SALON_MANAGER')").all(scope.user.id, orgId) as any[])
      .map((row: any) => row.salonId).filter(Boolean));
  const branches = db.prepare("SELECT b.id,b.salon_id AS salonId,b.name,b.address,b.phone,b.chair_count AS chairCount,b.is_open AS isOpen,b.timezone,b.pricing_json AS pricing FROM branches b JOIN salons s ON b.salon_id=s.id WHERE s.organization_id=? ORDER BY b.name").all(orgId)
    .filter((row: any) => manageableSalonIds.has(row.salonId))
    .filter((row: any) => isOwner || !scope.branchId || row.id === scope.branchId)
    .map((row: any) => ({ ...row, isOpen: !!row.isOpen, pricing: parseJson(row.pricing) }));

  const users = db.prepare(`SELECT u.id,u.name,u.phone,u.email,u.username,m.id AS membershipId,m.role,m.organization_id AS organizationId,m.salon_id AS salonId,m.branch_id AS branchId,m.capabilities_json AS capabilities,m.active
    FROM memberships m JOIN users u ON u.id=m.user_id WHERE m.organization_id=?${branch ? " AND (m.branch_id IS NULL OR m.branch_id=?)" : ""} ORDER BY u.name`)
    .all(...(branch ? [orgId, branch] : [orgId]))
    .map((row: any) => ({ ...row, active: !!row.active, capabilities: normalizeCapabilities(row.capabilities) }));

  const barbers = db.prepare(`SELECT b.id,b.user_id AS userId,u.name,u.phone,b.specialty,b.active,b.rating,b.bio,b.photo_url AS photoUrl,b.display_title AS displayTitle,b.experience_years AS experienceYears,b.is_public AS isPublic FROM barbers b JOIN users u ON u.id=b.user_id WHERE b.salon_id=?${branch ? " AND (EXISTS(SELECT 1 FROM work_schedules w WHERE w.barber_id=b.id AND w.branch_id=?) OR EXISTS(SELECT 1 FROM bookings bk WHERE bk.barber_id=b.id AND bk.branch_id=?))" : ""} ORDER BY u.name`)
    .all(...(branch ? [salonId, branch, branch] : [salonId]))
    .map((row: any) => ({ ...row, active: !!row.active, isPublic: !!row.isPublic }));

  const services = db.prepare("SELECT s.id,s.name,s.category,s.duration_min AS durationMin,s.base_price AS basePrice,s.active,s.description,sp.branch_id AS branchId,sp.barber_id AS barberId,sp.price AS customPrice FROM services s LEFT JOIN service_prices sp ON sp.service_id=s.id WHERE s.salon_id=? ORDER BY s.category,s.name").all(salonId).map((row: any) => ({ ...row, active: !!row.active }));
  const contracts = db.prepare(`SELECT c.id,c.barber_id AS barberId,u.name AS barberName,c.branch_id AS branchId,br.name AS branchName,c.model,c.terms_json AS terms,c.valid_from AS validFrom,c.valid_until AS validUntil,c.status FROM contracts c JOIN barbers b ON b.id=c.barber_id JOIN users u ON u.id=b.user_id JOIN branches br ON br.id=c.branch_id WHERE b.salon_id=?${branch ? " AND c.branch_id=?" : ""} ORDER BY c.created_at DESC`).all(...(branch ? [salonId, branch] : [salonId])).map((row: any) => ({ ...row, terms: parseJson(row.terms) }));
  const schedules = db.prepare(`SELECT w.id,w.barber_id AS barberId,u.name AS barberName,w.branch_id AS branchId,w.weekday,w.start_min AS startMin,w.end_min AS endMin,w.active FROM work_schedules w JOIN barbers b ON b.id=w.barber_id JOIN users u ON u.id=b.user_id WHERE b.salon_id=?${branch ? " AND w.branch_id=?" : ""} ORDER BY w.weekday,w.start_min`).all(...(branch ? [salonId, branch] : [salonId])).map((row: any) => ({ ...row, active: !!row.active }));
  const holidays = db.prepare("SELECT id,organization_id AS organizationId,branch_id AS branchId,holiday_date AS date,title,kind,shared FROM holidays WHERE shared=1 OR (organization_id=? AND (branch_id IS NULL OR branch_id=?)) ORDER BY holiday_date").all(orgId, branch);
  const leaves = db.prepare(`SELECT l.id,l.barber_id AS barberId,u.name AS barberName,l.branch_id AS branchId,l.leave_date AS date,l.start_min AS startMin,l.end_min AS endMin,l.reason,l.status FROM leaves l JOIN barbers b ON b.id=l.barber_id JOIN users u ON u.id=b.user_id WHERE b.salon_id=?${branch ? " AND l.branch_id=?" : ""} ORDER BY l.leave_date`).all(...(branch ? [salonId, branch] : [salonId]));
  const customers = db.prepare(`SELECT id,name,phone,source,points,wallet_balance AS walletBalance,created_at AS createdAt FROM customers c WHERE organization_id=?${branch ? " AND EXISTS(SELECT 1 FROM bookings bk WHERE bk.customer_id=c.id AND bk.branch_id=?)" : ""} ORDER BY created_at DESC LIMIT 200`).all(...(branch ? [orgId, branch] : [orgId]));
  const bookings = db.prepare(`SELECT bk.id,bk.code,bk.branch_id AS branchId,bk.booking_date AS date,bk.start_min AS startMin,bk.status,bk.price,bk.source,c.name AS customerName,s.name AS serviceName FROM bookings bk JOIN customers c ON c.id=bk.customer_id JOIN services s ON s.id=bk.service_id WHERE bk.organization_id=?${branch ? " AND bk.branch_id=?" : ""} ORDER BY bk.booking_date DESC,bk.start_min DESC LIMIT 200`).all(...(branch ? [orgId, branch] : [orgId]));

  return json({
    organization: organization ? { ...organization, settings: parseJson(organization.settings) } : null,
    salons, branches, users, barbers, services, contracts, schedules, holidays, leaves, customers, bookings,
    subscription: planLimits(orgId),
    limits: { employees: employeeCount(orgId), branches: branchCount(orgId) },
    permissions: scope.user.permissions,
    canManageEmployees: scope.user.permissions.includes("employee.edit"),
    canManageSettings: scope.user.permissions.includes("settings.edit")
  });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) return json({ error: "اطلاعات درخواست معتبر نیست." }, 400);
  const scope = getScope(request);
  if (scope.response) return scope.response;
  const role = scope.user.role;
  const type = String(body.type || "");
  const now = new Date().toISOString();
  const { orgId, salonId } = scope;

  const deny = () => json({ error: "دسترسی کافی ندارید." }, 403);

  try {
    if (type === "organization") {
      if (!OWNER_ONLY.includes(role)) return deny();
      const name = String(body.name || "").trim();
      if (name.length < 2) return json({ error: "نام مجموعه الزامی است." }, 400);
      const ownerUserId = role === "SUPER_ADMIN" ? String(body.ownerUserId || scope.user.id) : scope.user.id;
      if (!db.prepare("SELECT 1 FROM users WHERE id=?").get(ownerUserId)) return json({ error: "مالک انتخاب‌شده پیدا نشد." }, 404);
      const id = `org_${crypto.randomUUID()}`;
      const newSalonId = `salon_${crypto.randomUUID()}`;
      const newBranchId = `branch_${crypto.randomUUID()}`;
      db.exec("BEGIN IMMEDIATE");
      try {
        db.prepare("INSERT INTO organizations(id,name,owner_user_id,settings_json,created_at) VALUES(?,?,?,?,?)").run(id, name, ownerUserId, JSON.stringify(body.settings || {}), now);
        db.prepare("INSERT INTO memberships(id,user_id,organization_id,role) VALUES(?,?,?,'ORG_OWNER')").run(`member_${crypto.randomUUID()}`, ownerUserId, id);
        db.prepare("INSERT INTO salons(id,organization_id,name,settings_json,created_at) VALUES(?,?,?,?,?)").run(newSalonId, id, name, JSON.stringify({}), now);
        db.prepare("INSERT INTO branches(id,salon_id,name,address,phone,chair_count,pricing_json,created_at) VALUES(?,?,?,?,?,?,?,?)").run(newBranchId, newSalonId, name, "", "", 1, "{}", now);
        log(scope, "CREATE", "organization", id, { name });
        db.exec("COMMIT");
      } catch (error) { db.exec("ROLLBACK"); throw error; }
      return json({ id });
    }

    if (type === "salon") {
      if (!OWNER_ONLY.includes(role)) return deny();
      const limit = planLimits(orgId);
      const id = `salon_${crypto.randomUUID()}`;
      db.prepare("INSERT INTO salons(id,organization_id,name,settings_json,created_at) VALUES(?,?,?,?,?)").run(id, orgId, String(body.name || "سالن جدید").trim(), JSON.stringify(body.settings || {}), now);
      if (limit && branchCount(orgId) > limit.branchLimit) {
        db.prepare("DELETE FROM salons WHERE id=?").run(id);
        return json({ error: `پلن فعلی بیش از ${limit.branchLimit} شعبه اجازه نمی‌دهد.` }, 409);
      }
      log(scope, "CREATE", "salon", id, { name: body.name }); return json({ id });
    }

    if (type === "branch") {
      if (!OWNER_ONLY.includes(role)) return deny();
      const targetSalon = String(body.salonId || salonId);
      if (!db.prepare("SELECT 1 FROM salons WHERE id=? AND organization_id=?").get(targetSalon, orgId)) return json({ error: "سالن انتخاب‌شده متعلق به این مجموعه نیست." }, 403);
      const limit = planLimits(orgId);
      if (limit && branchCount(orgId) >= limit.branchLimit) return json({ error: `پلن فعلی بیش از ${limit.branchLimit} شعبه اجازه نمی‌دهد.` }, 409);
      const id = `branch_${crypto.randomUUID()}`;
      db.prepare("INSERT INTO branches(id,salon_id,name,address,phone,chair_count,pricing_json,created_at) VALUES(?,?,?,?,?,?,?,?)").run(id, targetSalon, String(body.name || "شعبه جدید").trim(), body.address || "", body.phone || "", Math.max(1, Number(body.chairCount) || 1), JSON.stringify(body.pricing || {}), now);
      log({ ...scope, branchId: id }, "CREATE", "branch", id, { name: body.name }); return json({ id });
    }

    if (type === "organizationSettings") {
      if (!OWNER_ONLY.includes(role)) return deny();
      const targetId = String(body.organizationId || orgId);
      if (targetId !== orgId && role !== "SUPER_ADMIN") return deny();
      if (!db.prepare("SELECT 1 FROM organizations WHERE id=?").get(targetId)) return json({ error: "مجموعه پیدا نشد." }, 404);
      db.prepare("UPDATE organizations SET name=?,settings_json=? WHERE id=?").run(String(body.name || "").trim() || "مجموعه تایما", JSON.stringify(body.settings || {}), targetId);
      log(scope, "UPDATE", "organization", targetId, { name: body.name }); return json({ ok: true });
    }

    if (type === "salonSettings") {
      if (!canAccessBranch(scope, scope.branchId || "") && !OWNER_ONLY.includes(role)) return deny();
      const targetSalon = String(body.salonId || salonId);
      if (!db.prepare("SELECT 1 FROM salons WHERE id=? AND organization_id=?").get(targetSalon, orgId)) return json({ error: "سالن پیدا نشد." }, 404);
      const allowed = OWNER_ONLY.includes(role) || !!db.prepare("SELECT 1 FROM memberships WHERE user_id=? AND organization_id=? AND active=1 AND role IN ('SALON_MANAGER') AND (salon_id IS NULL OR salon_id=?)").get(scope.user.id, orgId, targetSalon);
      if (!allowed) return deny();
      db.prepare("UPDATE salons SET name=?,settings_json=? WHERE id=?").run(String(body.name || "").trim() || "سالن تایما", JSON.stringify(body.settings || {}), targetSalon);
      log(scope, "UPDATE", "salon", targetSalon, { name: body.name }); return json({ ok: true });
    }

    if (type === "branchSettings") {
      if (!scope.user.permissions.includes("settings.edit")) return deny();
      const branchId = String(body.branchId || "");
      const branch = db.prepare("SELECT b.id,b.salon_id AS salonId FROM branches b JOIN salons s ON s.id=b.salon_id WHERE b.id=? AND s.organization_id=? AND b.salon_id=?").get(branchId, orgId, salonId);
      if (!branch) return json({ error: "شعبه پیدا نشد." }, 404);
      if (!ensureBranchScope(scope, branchId)) return deny();
      db.prepare("UPDATE branches SET name=?,address=?,phone=?,chair_count=?,is_open=?,pricing_json=?,timezone=? WHERE id=?").run(String(body.name || "").trim() || "شعبه", String(body.address || ""), String(body.phone || ""), Math.max(1, Number(body.chairCount) || 1), body.isOpen === false ? 0 : 1, JSON.stringify(body.pricing || {}), String(body.timezone || "Asia/Tehran"), branchId);
      log({ ...scope, branchId }, "UPDATE", "branch", branchId, { name: body.name }); return json({ ok: true });
    }

    if (type === "user") {
      if (!scope.user.permissions.includes("employee.create")) return deny();
      const name = String(body.name || "").trim();
      const phone = String(body.phone || "").trim();
      const email = String(body.email || "").trim().toLowerCase() || null;
      const username = String(body.username || "").trim().toLowerCase() || null;
      const targetRole = normalizeRole(String(body.role || ""));
      const password = String(body.password || "");
      const capabilities = normalizeCapabilities(body.capabilities);
      if (name.length < 2 || !/^\+?\d{10,15}$/.test(phone) || !targetRole || !assignableRoles(role).includes(targetRole)) return json({ error: "نام، نقش یا شماره همراه معتبر نیست." }, 400);
      if (password.length < 8 || (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) || (username && !/^[a-zA-Z0-9][a-zA-Z0-9._-]{1,31}$/.test(username))) return json({ error: "گذرواژه، ایمیل یا نام کاربری معتبر نیست." }, 400);

      const targetSalon = String(body.salonId || salonId);
      if (!db.prepare("SELECT 1 FROM salons WHERE id=? AND organization_id=?").get(targetSalon, orgId)) return json({ error: "سالن انتخاب‌شده متعلق به این مجموعه نیست." }, 403);
      let targetBranch = body.branchId ? String(body.branchId) : (role === "SALON_MANAGER" ? scope.branchId : null);
      if (targetBranch) {
        if (!db.prepare("SELECT 1 FROM branches WHERE id=? AND salon_id=?").get(targetBranch, targetSalon)) return json({ error: "شعبه انتخاب‌شده متعلق به این سالن نیست." }, 403);
        if (!ensureBranchScope(scope, targetBranch)) return deny();
      }
      if (targetRole !== "CLIENT" && !targetBranch && role === "SALON_MANAGER") targetBranch = scope.branchId;
      const limit = planLimits(orgId);
      if (limit && employeeCount(orgId) >= limit.employeeLimit) return json({ error: `پلان فعلی بیش از ${limit.employeeLimit} کارمند اجازه نمی‌دهد.` }, 409);

      const id = `user_${crypto.randomUUID()}`;
      db.exec("BEGIN IMMEDIATE");
      try {
        db.prepare("INSERT INTO users(id,name,phone,email,username,password_hash,platform_role,created_at) VALUES(?,?,?,?,?,?,?,?)").run(id, name, phone, email, username, passwordHash(password), targetRole, now);
        db.prepare("INSERT INTO memberships(id,user_id,organization_id,salon_id,branch_id,role,capabilities_json) VALUES(?,?,?,?,?,?,?)").run(`member_${crypto.randomUUID()}`, id, orgId, targetSalon, targetBranch, targetRole, JSON.stringify(capabilities));
        if (targetRole === "BARBER" || capabilities.includes("SERVE_CLIENTS")) {
          db.prepare("INSERT INTO barbers(id,user_id,salon_id,specialty,display_title,bio,created_at) VALUES(?,?,?,?,?,?,?)").run(`barber_${crypto.randomUUID()}`, id, targetSalon, String(body.specialty || ""), String(body.displayTitle || ""), String(body.bio || ""), now);
        }
        log(scope, "CREATE", "user", id, { role: targetRole, phone, capabilities });
        db.exec("COMMIT");
      } catch (error) {
        db.exec("ROLLBACK");
        if (String(error).includes("UNIQUE")) return json({ error: "این شماره، ایمیل یا نام کاربری قبلاً ثبت شده است." }, 409);
        throw error;
      }
      return json({ id }, 201);
    }

    if (type === "userUpdate") {
      if (!scope.user.permissions.includes("employee.edit")) return deny();
      const userId = String(body.userId || "");
      const membership = db.prepare("SELECT id,role,branch_id AS branchId,salon_id AS salonId,capabilities_json AS capabilities FROM memberships WHERE user_id=? AND organization_id=? AND active=1").get(userId, orgId);
      if (!membership) return json({ error: "کارمند پیدا نشد." }, 404);
      if (!memberIsManageable(scope, membership)) return deny();
      const currentRole = normalizeRole(membership.role);
      if (currentRole === "ORG_OWNER" && !OWNER_ONLY.includes(role)) return deny();

      const nextName = String(body.name ?? "").trim();
      const nextPhone = String(body.phone ?? "").trim();
      const nextRole = body.role ? normalizeRole(String(body.role)) : currentRole;
      const nextCapabilities = body.capabilities === undefined ? normalizeCapabilities(membership.capabilities) : normalizeCapabilities(body.capabilities);
      const nextActive = body.active === undefined ? true : body.active === true;
      if (nextName && nextName.length < 2) return json({ error: "نام معتبر نیست." }, 400);
      if (nextPhone && !/^\+?\d{10,15}$/.test(nextPhone)) return json({ error: "شماره همراه معتبر نیست." }, 400);
      if (nextRole !== currentRole && (!nextRole || !assignableRoles(role).includes(nextRole))) return deny();

      db.exec("BEGIN IMMEDIATE");
      try {
        if (nextName || nextPhone) db.prepare("UPDATE users SET name=COALESCE(NULLIF(?,''),name),phone=COALESCE(NULLIF(?,''),phone) WHERE id=?").run(nextName, nextPhone, userId);
        db.prepare("UPDATE memberships SET role=?,capabilities_json=?,active=? WHERE id=?").run(nextRole, JSON.stringify(nextCapabilities), nextActive ? 1 : 0, membership.id);
        if (nextActive) {
          if (nextRole === "BARBER" || nextCapabilities.includes("SERVE_CLIENTS")) {
            const existingBarber = db.prepare("SELECT id FROM barbers WHERE user_id=? AND salon_id=?").get(userId, membership.salonId);
            if (!existingBarber) db.prepare("INSERT INTO barbers(id,user_id,salon_id,specialty,created_at) VALUES(?,?,?,?,?)").run(`barber_${crypto.randomUUID()}`, userId, membership.salonId, "", now);
            else db.prepare("UPDATE barbers SET active=1 WHERE id=?").run(existingBarber.id);
          }
        } else {
          db.prepare("UPDATE barbers SET active=0 WHERE user_id=? AND salon_id=?").run(userId, membership.salonId);
          db.prepare("DELETE FROM sessions WHERE user_id=?").run(userId);
        }
        log(scope, "UPDATE", "user", userId, { role: nextRole, capabilities: nextCapabilities, active: nextActive });
        db.exec("COMMIT");
      } catch (error) {
        db.exec("ROLLBACK");
        if (String(error).includes("UNIQUE")) return json({ error: "این شماره همراه قبلاً ثبت شده است." }, 409);
        throw error;
      }
      return json({ ok: true });
    }

    if (type === "membership") {
      if (!scope.user.permissions.includes("employee.edit")) return deny();
      const userId = String(body.userId || "");
      const targetRole = normalizeRole(String(body.role || ""));
      if (!db.prepare("SELECT 1 FROM users WHERE id=?").get(userId)) return json({ error: "کاربر پیدا نشد." }, 400);
      if (!targetRole || !assignableRoles(role).includes(targetRole)) return deny();
      const targetSalon = String(body.salonId || salonId);
      if (!db.prepare("SELECT 1 FROM salons WHERE id=? AND organization_id=?").get(targetSalon, orgId)) return json({ error: "سالن انتخاب‌شده متعلق به این مجموعه نیست." }, 403);
      const targetBranch = body.branchId ? String(body.branchId) : null;
      if (targetBranch) {
        if (!db.prepare("SELECT 1 FROM branches WHERE id=? AND salon_id=?").get(targetBranch, targetSalon)) return json({ error: "شعبه انتخاب‌شده متعلق به این سالن نیست." }, 403);
        if (!ensureBranchScope(scope, targetBranch)) return deny();
      }
      const duplicate = db.prepare("SELECT 1 FROM memberships WHERE user_id=? AND organization_id=? AND role=? AND salon_id=? AND (branch_id IS ? OR branch_id=?)").get(userId, orgId, targetRole, targetSalon, targetBranch, targetBranch);
      if (duplicate) return json({ error: "این دسترسی قبلاً ثبت شده است." }, 409);
      const id = `member_${crypto.randomUUID()}`;
      db.prepare("INSERT INTO memberships(id,user_id,organization_id,salon_id,branch_id,role,capabilities_json) VALUES(?,?,?,?,?,?,?)").run(id, userId, orgId, targetSalon, targetBranch, targetRole, JSON.stringify(normalizeCapabilities(body.capabilities)));
      log(scope, "CREATE", "membership", id, { userId, role: targetRole, branchId: targetBranch }); return json({ id });
    }

    if (type === "membershipRemove") {
      if (!scope.user.permissions.includes("employee.edit")) return deny();
      const membership = db.prepare("SELECT id,user_id AS userId,role,branch_id AS branchId,salon_id AS salonId FROM memberships WHERE id=? AND organization_id=?").get(String(body.membershipId || ""), orgId);
      if (!membership) return json({ error: "دسترسی پیدا نشد." }, 404);
      if (!memberIsManageable(scope, membership)) return deny();
      if (normalizeRole(membership.role) === "ORG_OWNER") return json({ error: "دسترسی مالک مجموعه حذف نمی‌شود." }, 409);
      db.prepare("DELETE FROM memberships WHERE id=?").run(membership.id);
      if (!db.prepare("SELECT 1 FROM memberships WHERE user_id=? AND organization_id=? AND active=1").get(membership.userId, orgId)) {
        db.prepare("UPDATE barbers SET active=0 WHERE user_id=?").run(membership.userId);
        db.prepare("DELETE FROM sessions WHERE user_id=?").run(membership.userId);
      }
      log(scope, "DELETE", "membership", membership.id, { userId: membership.userId }); return json({ ok: true });
    }

    if (type === "service" || type === "serviceUpdate" || type === "servicePrice") {
      const permission = type === "service" ? "service.create" : "service.edit";
      if (!scope.user.permissions.includes(permission)) return deny();
      if (!OWNER_ONLY.includes(role) && !scope.user.permissions.includes("service.edit")) return deny();
      if (type === "servicePrice") {
        const serviceId = String(body.serviceId || "");
        const targetBranch = String(body.branchId || scope.branchId || "");
        if (!db.prepare("SELECT 1 FROM services WHERE id=? AND salon_id=?").get(serviceId, salonId)) return json({ error: "خدمت پیدا نشد." }, 404);
        if (!targetBranch || !ensureBranchScope(scope, targetBranch)) return deny();
        if (body.barberId && !db.prepare("SELECT 1 FROM barbers WHERE id=? AND salon_id=?").get(body.barberId, salonId)) return json({ error: "آرایشگر معتبر نیست." }, 404);
        const amount = money(body.price);
        db.prepare("INSERT INTO service_prices(id,service_id,branch_id,barber_id,price) VALUES(?,?,?,?,?) ON CONFLICT(service_id,branch_id,barber_id) DO UPDATE SET price=excluded.price").run(`price_${crypto.randomUUID()}`, serviceId, targetBranch, body.barberId || null, amount);
        log(scope, "UPSERT", "servicePrice", serviceId, { targetBranch, amount }); return json({ ok: true });
      }
      if (type === "serviceUpdate") {
        const serviceId = String(body.serviceId || "");
        if (!db.prepare("SELECT 1 FROM services WHERE id=? AND salon_id=?").get(serviceId, salonId)) return json({ error: "خدمت پیدا نشد." }, 404);
        const name = String(body.name || "").trim(); const duration = Number(body.durationMin); const price = money(body.basePrice);
        if (name.length < 2 || !Number.isSafeInteger(duration) || duration < 5 || duration > 600) return json({ error: "نام، زمان و قیمت خدمت معتبر نیست." }, 400);
        db.prepare("UPDATE services SET name=?,category=?,duration_min=?,base_price=?,active=?,description=? WHERE id=?").run(name, String(body.category || ""), duration, price, body.active === false ? 0 : 1, String(body.description || ""), serviceId);
        log(scope, "UPDATE", "service", serviceId, { name }); return json({ ok: true });
      }
      const name = String(body.name || "").trim(); const duration = Number(body.durationMin); const basePrice = money(body.basePrice);
      if (name.length < 2 || !Number.isSafeInteger(duration) || duration < 5 || duration > 600) return json({ error: "نام، زمان و قیمت خدمت معتبر نیست." }, 400);
      const id = `service_${crypto.randomUUID()}`;
      db.prepare("INSERT INTO services(id,salon_id,name,category,duration_min,base_price,description,created_at) VALUES(?,?,?,?,?,?,?,?)").run(id, salonId, name, String(body.category || ""), duration, basePrice, String(body.description || ""), now);
      log(scope, "CREATE", "service", id, { name }); return json({ id }, 201);
    }

    return json({ error: "عملیات مدیریتی پشتیبانی نمی‌شود." }, 400);
  } catch (error) {
    console.error("platform mutation failed", error);
    return json({ error: "ذخیره تغییرات انجام نشد." }, 500);
  }
}

function memberIsManageable(scope: { user: { role: string }; orgId: string; branchId: string | null }, membership: { role: string; branchId?: string | null }) {
  if (["SUPER_ADMIN", "ORG_OWNER"].includes(scope.user.role)) return true;
  if (!scope.branchId) return true;
  return !membership.branchId || membership.branchId === scope.branchId;
}

export type { Capability };

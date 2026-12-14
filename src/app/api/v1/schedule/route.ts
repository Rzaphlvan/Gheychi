import { db } from "@/lib/platform-db";
import { accrueRent, ensureBranchScope, json, log, parseBody, requirePermission, salonWorkingHours, todayTehran, validSalonWorkingHours, validateDate } from "@/lib/platform-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const scope = requirePermission(request, "calendar.view");
  if (scope.response) return scope.response;
  const searchParams = new URL(request.url).searchParams;
  const selectedSalonId = searchParams.get("salonId") || scope.salonId;
  if (!db.prepare("SELECT 1 FROM salons WHERE id=? AND organization_id=?").get(selectedSalonId, scope.orgId)) return json({ error: "آرایشگاه انتخاب‌شده متعلق به این مجموعه نیست." }, 403);

  const isOwner = ["SUPER_ADMIN", "ORG_OWNER"].includes(scope.user.role);
  const managesSalon = isOwner || !!db.prepare("SELECT 1 FROM memberships WHERE user_id=? AND organization_id=? AND active=1 AND role IN ('ORG_OWNER','SALON_MANAGER') AND (salon_id IS NULL OR salon_id=?)").get(scope.user.id, scope.orgId, selectedSalonId);
  const barberOwnSalon = scope.user.role === "BARBER" && selectedSalonId === scope.salonId;
  if (!managesSalon && !barberOwnSalon) return json({ error: "برای مدیریت ساعت این آرایشگاه دسترسی ندارید." }, 403);

  const requestedBranch = searchParams.get("branchId");
  if (requestedBranch && !ensureBranchScope(scope, requestedBranch)) return json({ error: "به این شعبه دسترسی ندارید." }, 403);
  const branchId = requestedBranch || (selectedSalonId === scope.salonId ? scope.branchId : null);
  const barberId = scope.user.role === "BARBER" ? scope.barberId : null;

  const scheduleQuery = `SELECT w.id,w.barber_id AS barberId,u.name AS barberName,w.branch_id AS branchId,w.weekday,w.start_min AS startMin,w.end_min AS endMin,w.active FROM work_schedules w JOIN barbers b ON b.id=w.barber_id JOIN users u ON u.id=b.user_id WHERE b.salon_id=?${branchId ? " AND w.branch_id=?" : ""}${barberId ? " AND w.barber_id=?" : ""} ORDER BY w.weekday,w.start_min`;
  const schedules = db.prepare(scheduleQuery).all(...[selectedSalonId, ...(branchId ? [branchId] : []), ...(barberId ? [barberId] : [])]).map((row: any) => ({ ...row, active: !!row.active }));

  const holidays = db.prepare(`SELECT id,holiday_date AS date,title,kind,shared,branch_id AS branchId FROM holidays WHERE shared=1 OR (organization_id=? AND (branch_id IS NULL${branchId ? " OR branch_id=?" : ""})) ORDER BY holiday_date`).all(...[scope.orgId, ...(branchId ? [branchId] : [])]);
  const leaves = db.prepare(`SELECT l.id,l.barber_id AS barberId,u.name AS barberName,l.branch_id AS branchId,l.leave_date AS date,l.start_min AS startMin,l.end_min AS endMin,l.reason,l.status FROM leaves l JOIN barbers b ON b.id=l.barber_id JOIN users u ON u.id=b.user_id WHERE b.salon_id=?${branchId ? " AND l.branch_id=?" : ""}${barberId ? " AND l.barber_id=?" : ""} ORDER BY l.leave_date`).all(...[selectedSalonId, ...(branchId ? [branchId] : []), ...(barberId ? [barberId] : [])]);

  const salon = db.prepare("SELECT id,name,settings_json AS settings FROM salons WHERE id=? AND organization_id=?").get(selectedSalonId, scope.orgId);
  const salons = isOwner
    ? db.prepare("SELECT id,name FROM salons WHERE organization_id=? ORDER BY name").all(scope.orgId)
    : db.prepare("SELECT s.id,s.name FROM salons s WHERE s.organization_id=? AND EXISTS(SELECT 1 FROM memberships m WHERE m.user_id=? AND m.organization_id=s.organization_id AND m.active=1 AND (m.salon_id IS NULL OR m.salon_id=s.id)) ORDER BY s.name").all(scope.orgId, scope.user.id);

  return json({
    schedules,
    holidays,
    leaves,
    salon: salon ? { id: salon.id, name: salon.name, workingHours: salonWorkingHours(salon.settings) } : null,
    salons,
    barberId: scope.barberId
  });
}

export async function POST(request: Request) {
  const body = await parseBody<any>(request).catch(() => null);
  if (!body) return json({ error: "اطلاعات درخواست معتبر نیست." }, 400);
  const type = String(body.type || "");

  if (type === "rentAccrual") {
    const scope = requirePermission(request, "finance.manage");
    if (scope.response) return scope.response;
    const branchId = String(body.branchId || scope.branchId || "");
    if (!branchId || !ensureBranchScope(scope, branchId)) return json({ error: "به این شعبه دسترسی ندارید." }, 403);
    const branch = db.prepare("SELECT b.id,b.salon_id AS salonId FROM branches b JOIN salons s ON s.id=b.salon_id WHERE b.id=? AND s.organization_id=?").get(branchId, scope.orgId);
    if (!branch) return json({ error: "شعبه پیدا نشد." }, 404);
    const period = String(body.period || todayTehran().slice(0, 7));
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) return json({ error: "دوره اجاره معتبر نیست." }, 400);
    const created = accrueRent({ orgId: scope.orgId, salonId: branch.salonId, branchId }, period);
    log({ ...scope, branchId }, "ACCRUE", "rent", period, { created });
    return json({ created });
  }

  if (type === "salonHours") {
    const scope = requirePermission(request, "settings.edit");
    if (scope.response) return scope.response;
    if (!validSalonWorkingHours(body.workingHours)) return json({ error: "ساعت کاری برای همه روزها را معتبر وارد کنید." }, 400);
    const selectedSalonId = String(body.salonId || scope.salonId);
    const salon = db.prepare("SELECT id,settings_json AS settings FROM salons WHERE id=? AND organization_id=?").get(selectedSalonId, scope.orgId);
    if (!salon) return json({ error: "آرایشگاه پیدا نشد." }, 404);
    const owner = ["SUPER_ADMIN", "ORG_OWNER"].includes(scope.user.role) || !!db.prepare("SELECT 1 FROM organizations WHERE id=? AND owner_user_id=?").get(scope.orgId, scope.user.id);
    const member = !!db.prepare("SELECT 1 FROM memberships WHERE user_id=? AND organization_id=? AND active=1 AND role IN ('ORG_OWNER','SALON_MANAGER') AND (salon_id IS NULL OR salon_id=?)").get(scope.user.id, scope.orgId, selectedSalonId);
    if (!owner && !member) return json({ error: "برای مدیریت ساعت این آرایشگاه دسترسی ندارید." }, 403);
    const settings = JSON.parse(salon.settings || "{}");
    settings.workingHours = body.workingHours;
    db.prepare("UPDATE salons SET settings_json=? WHERE id=?").run(JSON.stringify(settings), selectedSalonId);
    log(scope, "UPDATE", "salonWorkingHours", selectedSalonId, { workingHours: body.workingHours });
    return json({ salon: { id: selectedSalonId, workingHours: body.workingHours } });
  }

  const scope = requirePermission(request, "calendar.edit");
  if (scope.response) return scope.response;
  try {
    if (type === "schedule") {
      const barberId = scope.user.role === "BARBER" ? scope.barberId : String(body.barberId || "");
      const branchId = String(body.branchId || scope.branchId || "");
      if (!barberId) return json({ error: "آرایشگر معتبر نیست." }, 400);
      if (!branchId || !ensureBranchScope(scope, branchId)) return json({ error: "به این شعبه دسترسی ندارید." }, 403);
      if (!db.prepare("SELECT 1 FROM barbers WHERE id=? AND salon_id=?").get(barberId, scope.salonId)) return json({ error: "آرایشگر معتبر نیست." }, 404);
      if (!db.prepare("SELECT 1 FROM branches b JOIN salons s ON s.id=b.salon_id WHERE b.id=? AND s.organization_id=? AND b.salon_id=?").get(branchId, scope.orgId, scope.salonId)) return json({ error: "شعبه معتبر نیست." }, 404);
      const weekday = Number(body.weekday); const startMin = Number(body.startMin); const endMin = Number(body.endMin);
      if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6 || !Number.isInteger(startMin) || !Number.isInteger(endMin) || startMin < 0 || endMin > 1440 || endMin <= startMin) return json({ error: "اطلاعات برنامه کاری معتبر نیست." }, 400);
      const id = `schedule_${crypto.randomUUID()}`;
      db.prepare("INSERT INTO work_schedules(id,barber_id,branch_id,weekday,start_min,end_min,active) VALUES(?,?,?,?,?,?,?) ON CONFLICT(barber_id,branch_id,weekday) DO UPDATE SET start_min=excluded.start_min,end_min=excluded.end_min,active=excluded.active").run(id, barberId, branchId, weekday, startMin, endMin, body.active === false ? 0 : 1);
      log({ ...scope, branchId }, "UPSERT", "schedule", id, { barberId, weekday, startMin, endMin }); return json({ id });
    }

    if (type === "holiday") {
      const date = String(body.date || "");
      const targetBranch = body.branchId ? String(body.branchId) : null;
      if (!validateDate(date) || !String(body.title || "").trim()) return json({ error: "عنوان و تاریخ تعطیلی الزامی است." }, 400);
      if (targetBranch && !ensureBranchScope(scope, targetBranch)) return json({ error: "به این شعبه دسترسی ندارید." }, 403);
      const shared = body.shared === true;
      if (shared && scope.user.role !== "SUPER_ADMIN") return json({ error: "ثبت تعطیلی سراسری فقط برای مدیر پلتفرم مجاز است." }, 403);
      if (!shared && targetBranch && !db.prepare("SELECT 1 FROM branches WHERE id=? AND salon_id=?").get(targetBranch, scope.salonId)) return json({ error: "شعبه انتخاب‌شده متعلق به این آرایشگاه نیست." }, 403);
      const id = `holiday_${crypto.randomUUID()}`;
      db.prepare("INSERT INTO holidays(id,organization_id,branch_id,holiday_date,title,kind,shared,created_by,created_at) VALUES(?,?,?,?,?,?,?,?,?)").run(id, shared ? null : scope.orgId, shared ? null : targetBranch, date, String(body.title).trim(), shared ? "IRANIAN_SHARED" : "CUSTOM", shared ? 1 : 0, scope.user.id, new Date().toISOString());
      log(scope, "CREATE", "holiday", id, { date }); return json({ id }, 201);
    }

    if (type === "leave") {
      const barberId = scope.user.role === "BARBER" ? scope.barberId : String(body.barberId || "");
      const branchId = String(body.branchId || scope.branchId || "");
      const date = String(body.date || "");
      if (!barberId || !db.prepare("SELECT 1 FROM barbers WHERE id=? AND salon_id=?").get(barberId, scope.salonId)) return json({ error: "آرایشگر یا تاریخ مرخصی معتبر نیست." }, 400);
      if (!branchId || !ensureBranchScope(scope, branchId)) return json({ error: "به این شعبه دسترسی ندارید." }, 403);
      if (!validateDate(date)) return json({ error: "تاریخ مرخصی معتبر نیست." }, 400);
      const start = Number(body.startMin ?? 0); const end = Number(body.endMin ?? 1440);
      if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end > 1440 || end <= start) return json({ error: "بازه مرخصی معتبر نیست." }, 400);
      const id = `leave_${crypto.randomUUID()}`;
      const status = scope.user.role === "BARBER" ? "PENDING" : "APPROVED";
      db.prepare("INSERT INTO leaves(id,barber_id,branch_id,leave_date,start_min,end_min,reason,status,created_at) VALUES(?,?,?,?,?,?,?,?,?)").run(id, barberId, branchId, date, start, end, String(body.reason || ""), status, new Date().toISOString());
      log({ ...scope, branchId }, "CREATE", "leave", id, { barberId, date, status }); return json({ id, status }, 201);
    }

    if (type === "approveLeave" || type === "rejectLeave") {
      if (scope.user.role === "BARBER") return json({ error: "دسترسی کافی ندارید." }, 403);
      const id = String(body.id || "");
      const leave = db.prepare("SELECT l.id,l.barber_id AS barberId,l.branch_id AS branchId,b.salon_id AS salonId,l.status FROM leaves l JOIN barbers b ON b.id=l.barber_id WHERE l.id=?").get(id);
      if (!leave || leave.salonId !== scope.salonId) return json({ error: "مرخصی پیدا نشد." }, 404);
      if (leave.branchId && !ensureBranchScope(scope, leave.branchId)) return json({ error: "به این شعبه دسترسی ندارید." }, 403);
      const status = type === "approveLeave" ? "APPROVED" : "REJECTED";
      const changed = db.prepare("UPDATE leaves SET status=? WHERE id=? AND status='PENDING'").run(status, id);
      if (Number(changed.changes) !== 1) return json({ error: "این درخواست در انتظار تایید نیست." }, 409);
      log({ ...scope, branchId: leave.branchId }, "UPDATE", "leave", id, { status }); return json({ ok: true });
    }

    if (type === "removeHoliday" || type === "removeLeave") {
      const table = type === "removeHoliday" ? "holidays" : "leaves";
      const id = String(body.id || "");
      const row = db.prepare(type === "removeHoliday"
        ? "SELECT branch_id AS branchId,organization_id AS organizationId,shared FROM holidays WHERE id=?"
        : "SELECT l.branch_id AS branchId,l.barber_id AS barberId,l.status FROM leaves l WHERE l.id=?").get(id);
      if (!row) return json({ error: "مورد پیدا نشد." }, 404);
      if (type === "removeHoliday" && (row.shared || row.organizationId !== scope.orgId)) return json({ error: "حذف تعطیلی سراسری مجاز نیست." }, 403);
      if (type === "removeLeave" && scope.user.role === "BARBER" && (row.barberId !== scope.barberId || row.status !== "PENDING")) return json({ error: "فقط درخواست مرخصی در انتظار را می‌توانید حذف کنید." }, 403);
      if (row.branchId && !ensureBranchScope(scope, row.branchId)) return json({ error: "به این شعبه دسترسی ندارید." }, 403);
      db.prepare(`DELETE FROM ${table} WHERE id=?`).run(id);
      log({ ...scope, branchId: row.branchId || null }, "DELETE", type === "removeHoliday" ? "holiday" : "leave", id); return json({ ok: true });
    }

    return json({ error: "عملیات تقویم پشتیبانی نمی‌شود." }, 400);
  } catch (error) {
    console.error("schedule mutation failed", error);
    return json({ error: "ثبت تغییرات زمان‌بندی انجام نشد." }, 500);
  }
}

import { db } from "@/lib/platform-db";
import { ensureBranchScope, json, listFinancials, log, parseBody, requirePermission } from "@/lib/platform-api";
import { money } from "@/lib/finance";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const scope = requirePermission(request, "finance.view");
  if (scope.response) return scope.response;
  const branchId = new URL(request.url).searchParams.get("branchId") || scope.branchId;
  if (branchId && !ensureBranchScope(scope, branchId)) return json({ error: "به این شعبه دسترسی ندارید." }, 403);

  // A barber sees his own money only. Managers and the accountant see the branch.
  const ownBarber = scope.user.role === "BARBER" ? scope.barberId : null;
  if (scope.user.role === "BARBER" && !ownBarber) {
    return json({ totals: { revenue: 0, refunded: 0, barberCommission: 0, rentDue: 0 }, ledger: [], expenses: [], settlements: [], wallets: [], rentDue: [], mine: true });
  }

  const current = listFinancials(scope.orgId, branchId, ownBarber);
  const rentParams: any[] = [scope.orgId];
  let rentFilter = "";
  if (branchId) { rentFilter += " AND l.branch_id=?"; rentParams.push(branchId); }
  if (ownBarber) { rentFilter += " AND l.barber_id=?"; rentParams.push(ownBarber); }
  const rentDue = db.prepare(`SELECT l.id,l.branch_id AS branchId,br.name AS branchName,l.barber_id AS barberId,u.name AS barberName,l.amount,l.due_date AS dueDate,l.status,l.period_start AS periodStart,l.description FROM ledger l LEFT JOIN branches br ON br.id=l.branch_id LEFT JOIN barbers b ON b.id=l.barber_id LEFT JOIN users u ON u.id=b.user_id WHERE l.organization_id=? AND l.kind='FIXED_RENT' AND l.status='DUE'${rentFilter} ORDER BY l.due_date`).all(...rentParams);
  return json({ ...current, rentDue, mine: Boolean(ownBarber) });
}

export async function POST(request: Request) {
  const body = await parseBody<any>(request).catch(() => null);
  if (!body) return json({ error: "اطلاعات درخواست معتبر نیست." }, 400);

  const scope = requirePermission(request, "finance.create");
  if (scope.response) return scope.response;
  try {
    const branchId = String(body.branchId || scope.branchId || "");
    if (!branchId) return json({ error: "شعبه انتخاب نشده است." }, 400);
    if (!ensureBranchScope(scope, branchId)) return json({ error: "به این شعبه دسترسی ندارید." }, 403);
    const branch = db.prepare("SELECT b.id,s.id AS salonId FROM branches b JOIN salons s ON s.id=b.salon_id WHERE b.id=? AND s.organization_id=?").get(branchId, scope.orgId);
    if (!branch) return json({ error: "شعبه پیدا نشد." }, 404);
    const now = new Date().toISOString();

    if (body.type === "expense") {
      const amount = money(body.amount);
      if (amount <= 0) return json({ error: "مبلغ هزینه معتبر نیست." }, 400);
      const id = `expense_${crypto.randomUUID()}`;
      db.prepare("INSERT INTO expenses(id,organization_id,branch_id,category,description,amount,expense_date,created_by,created_at) VALUES(?,?,?,?,?,?,?,?,?)").run(id, scope.orgId, branchId, String(body.category || "سایر"), String(body.description || ""), amount, String(body.date || now.slice(0, 10)), scope.user.id, now);
      log({ ...scope, branchId }, "CREATE", "expense", id, { amount, category: body.category }); return json({ id }, 201);
    }

    if (body.type === "settlement") {
      const manage = requirePermission(request, "finance.manage");
      if (manage.response) return manage.response;
      const amount = money(body.amount);
      if (amount <= 0) return json({ error: "مبلغ تسویه معتبر نیست." }, 400);
      const start = String(body.periodStart || now.slice(0, 10)); const end = String(body.periodEnd || start);
      const barberId = body.barberId || null;
      if (barberId && !db.prepare("SELECT 1 FROM barbers WHERE id=? AND salon_id=?").get(barberId, branch.salonId)) return json({ error: "آرایشگر انتخاب‌شده معتبر نیست." }, 404);
      const id = `settlement_${crypto.randomUUID()}`;
      db.exec("BEGIN IMMEDIATE");
      try {
        db.prepare("INSERT INTO settlements(id,organization_id,branch_id,barber_id,period_type,period_start,period_end,amount,status,created_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)").run(id, scope.orgId, branchId, barberId, body.periodType || "DAILY", start, end, amount, "PAID", scope.user.id, now);
        db.prepare("INSERT INTO ledger(id,organization_id,salon_id,branch_id,barber_id,kind,amount,status,period_start,period_end,description,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)").run(`ledger_${crypto.randomUUID()}`, scope.orgId, branch.salonId, branchId, barberId, "SETTLEMENT", amount, "PAID", start, end, body.description || "تسویه حساب", now);
        log({ ...scope, branchId }, "CREATE", "settlement", id, { amount, barberId });
        db.exec("COMMIT");
        return json({ id }, 201);
      } catch (error) { db.exec("ROLLBACK"); throw error; }
    }

    if (body.type === "rentPayment") {
      const manage = requirePermission(request, "finance.manage");
      if (manage.response) return manage.response;
      const id = String(body.ledgerId || "");
      const rent = db.prepare("SELECT l.id,l.barber_id AS barberId,l.amount,l.due_date AS dueDate FROM ledger l WHERE l.id=? AND l.organization_id=? AND l.branch_id=? AND l.kind='FIXED_RENT' AND l.status='DUE'").get(id, scope.orgId, branchId);
      if (!rent) return json({ error: "اجاره پرداخت‌نشده پیدا نشد." }, 404);
      db.exec("BEGIN IMMEDIATE");
      try {
        db.prepare("UPDATE ledger SET status='PAID' WHERE id=?").run(id);
        db.prepare("INSERT INTO settlements(id,organization_id,branch_id,barber_id,period_type,period_start,period_end,amount,status,created_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)").run(`settlement_${crypto.randomUUID()}`, scope.orgId, branchId, rent.barberId, "RENT", rent.dueDate, rent.dueDate, Number(rent.amount), "PAID", scope.user.id, now);
        log({ ...scope, branchId }, "PAY", "rent", id); db.exec("COMMIT"); return json({ ok: true });
      } catch (error) { db.exec("ROLLBACK"); throw error; }
    }

    if (body.type === "rentAccrual") {
      const manage = requirePermission(request, "finance.manage");
      if (manage.response) return manage.response;
      const { accrueRent } = await import("@/lib/platform-api");
      const created = accrueRent({ orgId: scope.orgId, salonId: branch.salonId, branchId }, String(body.period || now.slice(0, 7)));
      log({ ...scope, branchId }, "ACCRUE", "rent", String(body.period || now.slice(0, 7)), { created });
      return json({ created });
    }

    return json({ error: "نوع عملیات مالی پشتیبانی نمی‌شود." }, 400);
  } catch (error) {
    console.error("finance mutation failed", error);
    return json({ error: "ثبت عملیات مالی انجام نشد." }, 500);
  }
}

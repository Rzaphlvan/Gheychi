import { db } from "@/lib/platform-db";
import { ensureBranchScope, getScope, json, log, parseBody, roles } from "@/lib/platform-api";
import { listFinancials } from "@/lib/platform-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const scope = getScope(request, roles.finance);
  if (scope.response) return scope.response;
  const branchId = new URL(request.url).searchParams.get("branchId") || scope.branchId;
  if (branchId && !ensureBranchScope(scope, branchId)) return json({ error: "به این شعبه دسترسی ندارید." }, 403);
  const current = listFinancials(scope.orgId, branchId);
  const rentDue = db.prepare(`SELECT l.id,l.branch_id AS branchId,br.name AS branchName,l.barber_id AS barberId,u.name AS barberName,l.amount,l.due_date AS dueDate,l.status,l.description FROM ledger l LEFT JOIN branches br ON br.id=l.branch_id LEFT JOIN barbers b ON b.id=l.barber_id LEFT JOIN users u ON u.id=b.user_id WHERE l.organization_id=? AND l.kind='FIXED_RENT' AND l.status='DUE'${branchId ? " AND l.branch_id=?" : ""} ORDER BY l.due_date`).all(...(branchId ? [scope.orgId, branchId] : [scope.orgId]));
  return json({ ...current, rentDue });
}

export async function POST(request: Request) {
  const scope = getScope(request, roles.finance);
  if (scope.response) return scope.response;
  try {
    const body = await parseBody<any>(request);
    const now = new Date().toISOString();
    const branchId = String(body.branchId || scope.branchId || "branch_tehran");
    if (!ensureBranchScope(scope, branchId)) return json({ error: "به این شعبه دسترسی ندارید." }, 403);
    const branch = db.prepare("SELECT b.id,s.id AS salonId FROM branches b JOIN salons s ON s.id=b.salon_id WHERE b.id=? AND s.organization_id=?").get(branchId, scope.orgId);
    if (!branch) return json({ error: "شعبه پیدا نشد." }, 404);
    if (body.type === "expense") {
      const amount = Number(body.amount);
      if (!Number.isSafeInteger(amount) || amount <= 0) return json({ error: "مبلغ هزینه معتبر نیست." }, 400);
      const id = `expense_${crypto.randomUUID()}`;
      db.prepare("INSERT INTO expenses(id,organization_id,branch_id,category,description,amount,expense_date,created_by,created_at) VALUES(?,?,?,?,?,?,?,?,?)").run(id, scope.orgId, branchId, String(body.category || "سایر"), String(body.description || ""), amount, body.date || now.slice(0, 10), scope.user.id, now);
      log({ ...scope, branchId }, "CREATE", "expense", id, body); return json({ id }, 201);
    }
    if (body.type === "settlement") {
      const amount = Number(body.amount);
      if (!Number.isSafeInteger(amount) || amount < 0) return json({ error: "مبلغ تسویه معتبر نیست." }, 400);
      const start = String(body.periodStart || now.slice(0, 10)); const end = String(body.periodEnd || start);
      const id = `settlement_${crypto.randomUUID()}`;
      db.exec("BEGIN IMMEDIATE");
      try {
        db.prepare("INSERT INTO settlements(id,organization_id,branch_id,barber_id,period_type,period_start,period_end,amount,status,created_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)").run(id, scope.orgId, branchId, body.barberId || null, body.periodType || "DAILY", start, end, amount, "PAID", scope.user.id, now);
        db.prepare("INSERT INTO ledger(id,organization_id,salon_id,branch_id,barber_id,kind,amount,status,period_start,period_end,description,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)").run(`ledger_${crypto.randomUUID()}`, scope.orgId, branch.salonId, branchId, body.barberId || null, "SETTLEMENT", amount, "PAID", start, end, body.description || "تسویه حساب", now);
        if (body.barberId) db.prepare("UPDATE users SET id=id WHERE id=(SELECT user_id FROM barbers WHERE id=?)").run(body.barberId);
        log({ ...scope, branchId }, "CREATE", "settlement", id, body);
        db.exec("COMMIT"); return json({ id }, 201);
      } catch (error) { db.exec("ROLLBACK"); throw error; }
    }
    if (body.type === "rentPayment") {
      const id = String(body.ledgerId || "");
      const rent = db.prepare("SELECT id,barber_id AS barberId,amount,due_date AS dueDate,salon_id AS salonId FROM ledger JOIN branches ON branches.id=ledger.branch_id WHERE ledger.id=? AND ledger.organization_id=? AND ledger.branch_id=? AND ledger.kind='FIXED_RENT' AND ledger.status='DUE'").get(id, scope.orgId, branchId);
      if (!rent) return json({ error: "اجاره پرداخت‌نشده پیدا نشد." }, 404);
      db.prepare("UPDATE ledger SET status='PAID' WHERE id=?").run(id);
      const settlementId = `settlement_${crypto.randomUUID()}`;
      db.prepare("INSERT INTO settlements(id,organization_id,branch_id,barber_id,period_type,period_start,period_end,amount,status,created_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)").run(settlementId, scope.orgId, branchId, rent.barberId, "RENT", rent.dueDate, rent.dueDate, Number(rent.amount), "PAID", scope.user.id, now);
      log({ ...scope, branchId }, "PAY", "rent", id, { settlementId }); return json({ ok: true });
    }
    return json({ error: "نوع عملیات مالی پشتیبانی نمی‌شود." }, 400);
  } catch (error) {
    console.error("finance mutation failed", error);
    return json({ error: "ثبت عملیات مالی انجام نشد." }, 500);
  }
}

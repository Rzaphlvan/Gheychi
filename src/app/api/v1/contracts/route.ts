import { db } from "@/lib/platform-db";
import { ensureBranchScope, json, log, parseBody, requirePermission, todayTehran, validateDate } from "@/lib/platform-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const scope = requirePermission(request, "employee.view");
  if (scope.response) return scope.response;
  const branchId = new URL(request.url).searchParams.get("branchId") || scope.branchId;
  if (branchId && !ensureBranchScope(scope, branchId)) return json({ error: "به این شعبه دسترسی ندارید." }, 403);
  const ownBarber = scope.user.role === "BARBER" ? scope.barberId : null;
  const contracts = db.prepare(`SELECT c.id,c.barber_id AS barberId,u.name AS barberName,c.branch_id AS branchId,br.name AS branchName,c.model,c.terms_json AS terms,c.valid_from AS validFrom,c.valid_until AS validUntil,c.status,c.previous_contract_id AS previousContractId,c.created_at AS createdAt FROM contracts c JOIN barbers b ON b.id=c.barber_id JOIN users u ON u.id=b.user_id JOIN branches br ON br.id=c.branch_id JOIN salons s ON s.id=b.salon_id WHERE s.organization_id=?${branchId ? " AND c.branch_id=?" : ""}${ownBarber ? " AND c.barber_id=?" : ""} ORDER BY c.created_at DESC`).all(...[scope.orgId, ...(branchId ? [branchId] : []), ...(ownBarber ? [ownBarber] : [])]).map((c: any) => ({ ...c, terms: JSON.parse(c.terms || "{}") }));
  return json({ contracts });
}

export async function POST(request: Request) {
  const scope = requirePermission(request, "employee.edit");
  if (scope.response) return scope.response;
  try {
    const body = await parseBody<any>(request);
    const { barberId, branchId, model, terms = {}, validFrom, validUntil, action } = body;
    if (!branchId || !ensureBranchScope(scope, String(branchId))) return json({ error: "به این شعبه دسترسی ندارید." }, 403);
    const barber = db.prepare("SELECT b.id FROM barbers b JOIN branches br ON br.salon_id=b.salon_id WHERE b.id=? AND br.id=? AND b.salon_id=? AND br.salon_id=b.salon_id").get(barberId, branchId, scope.salonId);
    const belongs = barber && db.prepare("SELECT 1 FROM branches b JOIN salons s ON s.id=b.salon_id WHERE b.id=? AND s.id=? AND s.organization_id=?").get(branchId, scope.salonId, scope.orgId);
    if (!barber || !belongs) return json({ error: "آرایشگر یا شعبه معتبر نیست." }, 404);

    if (action === "end") {
      const id = String(body.contractId || "");
      const endDate = String(validUntil || todayTehran());
      if (!validateDate(endDate)) return json({ error: "تاریخ پایان قرارداد معتبر نیست." }, 400);
      const changed = db.prepare("UPDATE contracts SET status='ENDED',valid_until=? WHERE id=? AND barber_id=? AND branch_id=? AND status='ACTIVE'").run(endDate, id, barberId, branchId);
      if (Number(changed.changes) !== 1) return json({ error: "قرارداد فعال پیدا نشد." }, 404);
      log({ ...scope, branchId }, "END", "contract", id); return json({ ok: true });
    }

    const allowed = ["PERCENTAGE", "FIXED_RENT", "HYBRID", "CUSTOM"];
    if (!allowed.includes(model)) return json({ error: "مدل قرارداد معتبر نیست." }, 400);
    const start = String(validFrom || todayTehran());
    if (!validateDate(start) || (validUntil && (!validateDate(String(validUntil)) || String(validUntil) < start))) return json({ error: "بازه قرارداد معتبر نیست." }, 400);
    if (validUntil && String(validUntil) < todayTehran()) return json({ error: "قرارداد جدید در گذشته پایان نمی‌یابد." }, 400);
    const validation = validateTerms(model, terms);
    if (validation) return json({ error: validation }, 400);

    db.exec("BEGIN IMMEDIATE");
    try {
      const previous = db.prepare("SELECT id,valid_from AS validFrom FROM contracts WHERE barber_id=? AND branch_id=? AND status='ACTIVE' ORDER BY valid_from DESC LIMIT 1").get(barberId, branchId);
      if (previous && String(previous.validFrom) > start) { db.exec("ROLLBACK"); return json({ error: "قرارداد جدید نباید پیش از قرارداد فعال آغاز شود." }, 409); }
      if (previous) db.prepare("UPDATE contracts SET status='RENEWED',valid_until=? WHERE id=?").run(start, previous.id);
      const id = `contract_${crypto.randomUUID()}`;
      db.prepare("INSERT INTO contracts(id,barber_id,branch_id,model,terms_json,valid_from,valid_until,status,previous_contract_id,created_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)").run(id, barberId, branchId, model, JSON.stringify(terms), start, validUntil || null, "ACTIVE", previous?.id || null, scope.user.id, new Date().toISOString());
      log({ ...scope, branchId }, "CREATE", "contract", id, { model });
      db.exec("COMMIT");
      return json({ id, previousContractId: previous?.id || null }, 201);
    } catch (error) { db.exec("ROLLBACK"); throw error; }
  } catch (error) {
    console.error("contract mutation failed", error);
    return json({ error: "ثبت قرارداد انجام نشد." }, 500);
  }
}

function validateTerms(model: string, terms: any) {
  if (!terms || typeof terms !== "object" || Array.isArray(terms)) return "شرایط قرارداد معتبر نیست.";
  if (model === "PERCENTAGE" || model === "HYBRID" || model === "CUSTOM") {
    const percentage = Number(terms.barberPercent ?? 50);
    if (!Number.isFinite(percentage) || percentage < 0 || percentage > 100) return "درصد سهم باید بین صفر تا صد باشد.";
    for (const [source, value] of Object.entries(terms.sourcePercent || {})) if (!Number.isFinite(Number(value)) || Number(value) < 0 || Number(value) > 100) return `درصد مشتری ${source} معتبر نیست.`;
    for (const [service, value] of Object.entries(terms.servicePercent || {})) if (!Number.isFinite(Number(value)) || Number(value) < 0 || Number(value) > 100) return `درصد خدمت ${service} معتبر نیست.`;
    if (Array.isArray(terms.tiers)) {
      const thresholds = terms.tiers.map((x: any) => Number(x.threshold));
      if (thresholds.some((x: number) => !Number.isFinite(x) || x < 0) || new Set(thresholds).size !== thresholds.length || terms.tiers.some((x: any) => !Number.isFinite(Number(x.percent)) || Number(x.percent) < 0 || Number(x.percent) > 100)) return "پلکان‌های پورسانت معتبر نیستند.";
    }
  }
  if (model === "FIXED_RENT" || model === "HYBRID" || model === "CUSTOM") {
    if (!Number.isSafeInteger(Number(terms.rentMonthly ?? 0)) || Number(terms.rentMonthly ?? 0) < 0) return "مبلغ اجاره معتبر نیست.";
    const dueDay = Number(terms.rentDueDay ?? 5);
    if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) return "روز سررسید اجاره باید بین ۱ تا ۳۱ باشد.";
  }
  return null;
}

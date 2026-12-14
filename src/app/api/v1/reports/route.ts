import { db } from "@/lib/platform-db";
import { auditQuery, ensureBranchScope, json, requirePermission } from "@/lib/platform-api";
import { inRange, money, periodRange, summarize, type PeriodKey } from "@/lib/finance";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const scope = requirePermission(request, "report.view");
  if (scope.response) return scope.response;
  const params = new URL(request.url).searchParams;
  const branchId = params.get("branchId") || scope.branchId;
  if (branchId && !ensureBranchScope(scope, branchId)) return json({ error: "به این شعبه دسترسی ندارید." }, 403);

  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const period = (params.get("period") || "month") as PeriodKey;
  const range = periodRange(period, today, params.get("from") || undefined, params.get("to") || undefined);

  const ledgerParams: any[] = [scope.orgId];
  let ledgerFilter = "";
  if (branchId) { ledgerFilter += " AND branch_id=?"; ledgerParams.push(branchId); }
  if (scope.user.role === "BARBER") { ledgerFilter += " AND barber_id=?"; ledgerParams.push(scope.barberId); }
  const ledger = db.prepare(`SELECT id,kind,amount,status,branch_id AS branchId,barber_id AS barberId,created_at FROM ledger WHERE organization_id=?${ledgerFilter} ORDER BY created_at DESC LIMIT 2000`).all(...ledgerParams)
    .filter((row: any) => inRange(row.created_at, range));

  const expenseFilter = branchId ? " AND branch_id=?" : "";
  const expenses = db.prepare(`SELECT amount,expense_date AS date,branch_id AS branchId FROM expenses WHERE organization_id=?${expenseFilter}`).all(...(branchId ? [scope.orgId, branchId] : [scope.orgId]))
    .filter((row: any) => inRange(row.date, range));

  const bookingParams: any[] = [scope.orgId, range.from, range.to];
  let bookingFilter = "";
  if (branchId) { bookingFilter += " AND branch_id=?"; bookingParams.push(branchId); }
  const bookings = db.prepare(`SELECT booking_date AS date,source,status,price,discount,paid,barber_id AS barberId,service_id AS serviceId,branch_id AS branchId FROM bookings WHERE organization_id=? AND booking_date>=? AND booking_date<=?${bookingFilter}`).all(...bookingParams);

  const grouped = Object.groupBy(bookings as any[], (row: any) => row.source) as Record<string, any[] | undefined>;
  const bySource = Object.entries(grouped).map(([source, group]) => ({
    count: (group || []).length,
    revenue: (group || []).reduce((sum: number, row: any) => sum + (row.status === "DONE" ? money(row.price) - money(row.discount) : 0), 0),
    source
  }));

  const byService = db.prepare(`SELECT s.name AS serviceName,COUNT(b.id) AS count,COALESCE(SUM(CASE WHEN b.status='DONE' THEN b.price-b.discount ELSE 0 END),0) AS revenue FROM bookings b JOIN services s ON s.id=b.service_id WHERE b.organization_id=? AND b.booking_date>=? AND b.booking_date<=?${branchId ? " AND b.branch_id=?" : ""} GROUP BY s.id ORDER BY revenue DESC`).all(...(branchId ? [scope.orgId, range.from, range.to, branchId] : [scope.orgId, range.from, range.to]));

  const byBarber = ledger.reduce((list: any[], row: any) => {
    if (!["SERVICE_REVENUE", "BARBER_COMMISSION"].includes(row.kind)) return list;
    const name = db.prepare("SELECT u.name FROM barbers b JOIN users u ON u.id=b.user_id WHERE b.id=?").get(row.barberId)?.name || "—";
    list.push({ barberName: name, barberId: row.barberId, kind: row.kind, amount: money(row.amount) });
    return list;
  }, []);

  const audit = auditQuery(scope.orgId, branchId).filter((row: any) => inRange(row.createdAt, range));

  return json({
    range,
    summary: summarize(ledger, expenses),
    finance: { totals: summarize(ledger, expenses), ledger },
    bySource,
    byService,
    byBarber,
    audit
  });
}

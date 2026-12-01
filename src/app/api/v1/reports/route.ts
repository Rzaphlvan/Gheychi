import { db } from "@/lib/platform-db";
import { auditQuery, ensureBranchScope, getScope, json, listFinancials, roles } from "@/lib/platform-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const scope = getScope(request, roles.finance);
  if (scope.response) return scope.response;
  const branchId = new URL(request.url).searchParams.get("branchId") || scope.branchId;
  if (branchId && !ensureBranchScope(scope, branchId)) return json({ error: "به این شعبه دسترسی ندارید." }, 403);
  const audit = auditQuery(scope.orgId, branchId);
  const finance = listFinancials(scope.orgId, branchId);
  const bookings = db.prepare(`SELECT booking_date AS date,source,status,price,discount,paid,barber_id AS barberId,service_id AS serviceId,branch_id AS branchId FROM bookings WHERE organization_id=?${branchId ? " AND branch_id=?" : ""}`).all(...(branchId ? [scope.orgId, branchId] : [scope.orgId]));
  const bySource = Object.groupBy(bookings as any[], (b: any) => b.source);
  const byBarber = db.prepare(`SELECT u.name AS barberName,l.barber_id AS barberId,l.kind,COALESCE(SUM(l.amount),0) AS amount FROM ledger l LEFT JOIN barbers b ON b.id=l.barber_id LEFT JOIN users u ON u.id=b.user_id WHERE l.organization_id=?${branchId ? " AND l.branch_id=?" : ""} GROUP BY l.barber_id,l.kind ORDER BY u.name`).all(...(branchId ? [scope.orgId, branchId] : [scope.orgId]));
  const byService = db.prepare(`SELECT s.name AS serviceName,COUNT(b.id) AS count,COALESCE(SUM(b.price-b.discount),0) AS revenue FROM bookings b JOIN services s ON s.id=b.service_id WHERE b.organization_id=?${branchId ? " AND b.branch_id=?" : ""} GROUP BY s.id ORDER BY revenue DESC`).all(...(branchId ? [scope.orgId, branchId] : [scope.orgId]));
  const contracts = db.prepare(`SELECT c.id,c.model,c.status,c.valid_from AS validFrom,c.valid_until AS validUntil,c.terms_json AS terms,u.name AS barberName,br.name AS branchName FROM contracts c JOIN barbers b ON b.id=c.barber_id JOIN users u ON u.id=b.user_id JOIN branches br ON br.id=c.branch_id JOIN salons s ON s.id=b.salon_id WHERE s.organization_id=?${branchId ? " AND c.branch_id=?" : ""} ORDER BY c.created_at DESC`).all(...(branchId ? [scope.orgId, branchId] : [scope.orgId])).map((x: any) => ({ ...x, terms: JSON.parse(x.terms) }));
  return json({ finance, audit, bySource: Object.entries(bySource).map(([source, rows]: any) => ({ source, count: rows.length, revenue: rows.reduce((n: number, x: any) => n + Number(x.price) - Number(x.discount), 0) })), byBarber, byService, contracts });
}

import { db } from "@/lib/platform-db";
import { json, normalizeDigits as digits, requirePermission as gate } from "@/lib/platform-api";
import { can as hasPermission } from "@/lib/permissions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * One search endpoint for the panel palette. Results never leave the scope of
 * the signed-in user: own branch, own salon and, for a barber, own clients.
 */
export async function GET(request: Request) {
  const scope = gate(request, "booking.view");
  if (scope.response) return scope.response;
  const raw = digits(new URL(request.url).searchParams.get("q") || "").trim().slice(0, 40);
  if (raw.length < 2) return json({ customers: [], bookings: [] });
  const like = `%${raw}%`;

  const branchFilter = scope.branchId ? " AND bk.branch_id=?" : "";
  const barberFilter = scope.user.role === "BARBER" && scope.barberId ? " AND bk.barber_id=?" : "";
  const bookingParams: any[] = [scope.orgId, like, like, like];
  if (scope.branchId) bookingParams.push(scope.branchId);
  if (barberFilter) bookingParams.push(scope.barberId);
  const bookings = db.prepare(`SELECT bk.id,bk.code,bk.booking_date AS date,bk.start_min AS startMin,bk.status,c.name AS customerName,c.phone
    FROM bookings bk JOIN customers c ON c.id=bk.customer_id
    WHERE bk.organization_id=? AND (bk.code LIKE ? OR c.phone LIKE ? OR c.name LIKE ?)${branchFilter}${barberFilter}
    ORDER BY bk.booking_date DESC, bk.start_min DESC LIMIT 5`).all(...bookingParams);

  let customers: any[] = [];
  if (hasPermission(scope.user.role, scope.user.capabilities, "customer.view")) {
    const own = scope.user.role === "BARBER" && scope.barberId ? " AND EXISTS (SELECT 1 FROM bookings ob WHERE ob.customer_id=c.id AND ob.barber_id=?)" : "";
    const params: any[] = [scope.orgId, like, like];
    if (own) params.push(scope.barberId);
    customers = db.prepare(`SELECT c.id,c.name,c.phone,c.tags_json AS tags,c.wallet_balance AS walletBalance
      FROM customers c WHERE c.organization_id=? AND (c.name LIKE ? OR c.phone LIKE ?)${own}
      ORDER BY c.created_at DESC LIMIT 5`).all(...params).map((row: any) => {
      let tags: string[] = [];
      try { const parsed = JSON.parse(String(row.tags || "[]")); tags = Array.isArray(parsed) ? parsed.map(String) : []; } catch { tags = []; }
      return { ...row, tags };
    });
  }

  return json({ query: raw, customers, bookings });
}

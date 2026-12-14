import { db } from "@/lib/platform-db";
import { getScope, json, todayTehran } from "@/lib/platform-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Live counters for the sidebar. Every count uses the same scope as its page. */
export async function GET(request: Request) {
  const scope = getScope(request);
  if (scope.response) return scope.response;
  if (scope.user.role === "CLIENT") return json({ bookingsToday: 0, pending: 0, refunds: 0, leaves: 0, unpaid: 0 });

  const today = todayTehran();
  const branch = scope.branchId;
  const barber = scope.user.role === "BARBER" ? scope.barberId : null;
  const bookingScope = `organization_id=?${branch ? " AND branch_id=?" : ""}${barber ? " AND barber_id=?" : ""}`;
  const base = [scope.orgId, ...(branch ? [branch] : []), ...(barber ? [barber] : [])];

  const count = (sql: string, params: any[]) => Number(db.prepare(sql).get(...params)?.total || 0);
  const bookingsToday = count(`SELECT COUNT(*) AS total FROM bookings WHERE ${bookingScope} AND booking_date=? AND status NOT IN ('CANCELED','NO_SHOW')`, [...base, today]);
  const pending = count(`SELECT COUNT(*) AS total FROM bookings WHERE ${bookingScope} AND status='PENDING'`, base);
  const unpaid = count(`SELECT COUNT(*) AS total FROM bookings WHERE ${bookingScope} AND status='DONE' AND paid < (price - discount)`, base);
  const refunds = count(`SELECT COUNT(*) AS total FROM bookings WHERE ${bookingScope} AND refund_status='PENDING'`, base);

  const leaves = barber
    ? count("SELECT COUNT(*) AS total FROM leaves WHERE barber_id=? AND status='PENDING'", [barber])
    : count(`SELECT COUNT(*) AS total FROM leaves l JOIN barbers b ON b.id=l.barber_id JOIN salons s ON s.id=b.salon_id WHERE s.organization_id=?${branch ? " AND l.branch_id=?" : ""} AND l.status='PENDING'`, [scope.orgId, ...(branch ? [branch] : [])]);

  return json({ bookingsToday, pending, refunds, leaves, unpaid, date: today });
}

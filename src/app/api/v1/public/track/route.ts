import { db } from "@/lib/platform-db";
import { json, normalizeDigits } from "@/lib/platform-api";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public booking lookup: a code plus the customer phone. No account needed. */
export async function POST(request: Request) {
  const limit = rateLimit(clientKey(request, "track"), 20, 10 * 60 * 1000);
  if (!limit.ok) return json({ error: "درخواست‌ها زیاد بود. کمی بعد تلاش کنید." }, 429);
  const body = await request.json().catch(() => null);
  const code = normalizeDigits(String(body?.code || "").trim()).toUpperCase();
  const phone = normalizeDigits(String(body?.phone || "").trim()).replace(/[\s()-]/g, "");
  if (!code || !/^\+?\d{10,15}$/.test(phone)) return json({ error: "کد پیگیری و شماره همراه را وارد کنید." }, 400);

  const booking = db.prepare(`SELECT bk.code,bk.booking_date AS date,bk.start_min AS startMin,bk.end_min AS endMin,bk.status,bk.price,bk.discount,bk.refund_status AS refundStatus,bk.checked_in_at AS checkedInAt,
      s.name AS serviceName,u.name AS barberName,br.name AS branchName,br.address,br.phone AS branchPhone
    FROM bookings bk JOIN customers c ON c.id=bk.customer_id JOIN services s ON s.id=bk.service_id JOIN barbers b ON b.id=bk.barber_id JOIN users u ON u.id=b.user_id JOIN branches br ON br.id=bk.branch_id
    WHERE bk.code=? AND c.phone=? LIMIT 1`).get(code, phone);
  if (!booking) return json({ error: "نوبتی با این کد و شماره پیدا نشد." }, 404);
  return json({ booking });
}

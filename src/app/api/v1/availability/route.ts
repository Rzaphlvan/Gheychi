import { db } from "@/lib/platform-db";
import { json, salonWorkingHours, todayTehran, validateDate } from "@/lib/platform-api";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public endpoint: slots for one service and one chair. No internal settings leave the server. */
export async function GET(request: Request) {
  const limit = rateLimit(clientKey(request, "availability"), 120, 60 * 1000);
  if (!limit.ok) return json({ error: "درخواست‌های زمان‌های آزاد زیاد بود. کمی بعد تلاش کنید." }, 429);

  const { searchParams } = new URL(request.url);
  const branchId = searchParams.get("branchId") || "";
  const barberId = searchParams.get("barberId") || "";
  const serviceId = searchParams.get("serviceId") || "";
  const date = searchParams.get("date") || "";
  if (!branchId || !barberId || !serviceId) return json({ error: "شعبه، آرایشگر و خدمت الزامی است." }, 400);
  if (!validateDate(date)) return json({ error: "تاریخ معتبر نیست." }, 400);
  if (date < todayTehran()) return json({ error: "تاریخ باید امروز یا آینده باشد." }, 400);

  const branch = db.prepare("SELECT b.id,b.salon_id AS salonId,b.chair_count AS chairCount,b.is_open AS isOpen,s.organization_id AS orgId,s.settings_json AS settings FROM branches b JOIN salons s ON s.id=b.salon_id WHERE b.id=?").get(branchId);
  if (!branch) return json({ error: "شعبه پیدا نشد." }, 404);
  const service = db.prepare("SELECT duration_min AS durationMin FROM services WHERE id=? AND salon_id=? AND active=1").get(serviceId, branch.salonId);
  const barber = db.prepare("SELECT id FROM barbers WHERE id=? AND salon_id=? AND active=1 AND is_public=1").get(barberId, branch.salonId);
  if (!service || !barber || !branch.isOpen) return json({ slots: [], error: "خدمت، آرایشگر یا شعبه فعال نیست." }, 404);

  const barberPrice = db.prepare("SELECT price FROM service_prices WHERE service_id=? AND branch_id=? AND barber_id=?").get(serviceId, branchId, barberId);
  const branchPrice = barberPrice || db.prepare("SELECT price FROM service_prices WHERE service_id=? AND branch_id=? AND barber_id IS NULL").get(serviceId, branchId);
  const price = Number(branchPrice?.price ?? db.prepare("SELECT base_price FROM services WHERE id=?").get(serviceId)?.base_price ?? 0);

  const holiday = db.prepare("SELECT title FROM holidays WHERE holiday_date=? AND (shared=1 OR organization_id=? OR branch_id=?) LIMIT 1").get(date, branch.orgId, branchId);
  const weekday = (new Date(`${date}T12:00:00Z`).getUTCDay() + 1) % 7;
  const salonDay = salonWorkingHours(branch.settings)[String(weekday)];
  const shift = db.prepare("SELECT start_min AS startMin,end_min AS endMin FROM work_schedules WHERE barber_id=? AND branch_id=? AND weekday=? AND active=1").get(barberId, branchId, weekday);
  if (holiday || !salonDay.open || !shift) return json({ slots: [], closed: true, reason: holiday?.title || (!salonDay.open ? "آرایشگاه در این روز تعطیل است." : "برنامه کاری آرایشگر ثبت نشده است.") });

  const workWindows = salonDay.intervals
    .map((interval) => ({ startMin: Math.max(Number(shift.startMin), interval.startMin), endMin: Math.min(Number(shift.endMin), interval.endMin) }))
    .filter((interval) => interval.endMin > interval.startMin);
  if (!workWindows.length) return json({ slots: [], closed: true, reason: "ساعت کاری آرایشگاه با برنامه آرایشگر هم‌پوشانی ندارد." });

  const leave = db.prepare("SELECT start_min AS startMin,end_min AS endMin FROM leaves WHERE barber_id=? AND branch_id=? AND leave_date=? AND status='APPROVED'").all(barberId, branchId, date);
  const existing = db.prepare("SELECT barber_id AS barberId,start_min AS startMin,end_min AS endMin FROM bookings WHERE branch_id=? AND booking_date=? AND status NOT IN ('CANCELED','NO_SHOW')").all(branchId, date);
  const chairs = Math.max(1, Number(branch.chairCount) || 1);
  const duration = Number(service.durationMin);
  const slots: Array<{ startMin: number; endMin: number; available: boolean; priceToman: number }> = [];
  const tehranNow = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tehran", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
  const nowMinute = Number(tehranNow.find((part) => part.type === "hour")?.value || 0) * 60 + Number(tehranNow.find((part) => part.type === "minute")?.value || 0);
  const currentDateTehran = todayTehran();

  for (const window of workWindows) {
    for (let start = window.startMin; start + duration <= window.endMin; start += 15) {
      const end = start + duration;
      const chairBusy = existing.some((item: any) => item.barberId === barberId && start < Number(item.endMin) && end > Number(item.startMin));
      const onLeave = leave.some((item: any) => start < Number(item.endMin) && end > Number(item.startMin));
      // Chair capacity: how many other appointments already occupy the shop in this window.
      const seated = existing.filter((item: any) => start < Number(item.endMin) && end > Number(item.startMin)).length;
      const full = seated >= chairs && !chairBusy;
      const past = date === currentDateTehran && start <= nowMinute;
      slots.push({ startMin: start, endMin: end, available: !chairBusy && !onLeave && !full && !past, priceToman: price });
    }
  }
  return json({ slots, durationMin: duration, priceToman: price, chairs });
}

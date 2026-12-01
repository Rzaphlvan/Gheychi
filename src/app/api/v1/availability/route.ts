import { db } from "@/lib/platform-db";
import { ensureBranchScope, getScope, json, salonWorkingHours, todayTehran, validateDate } from "@/lib/platform-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const branchId = searchParams.get("branchId") || request.headers.get("x-branch-id") || "branch_tehran";
  const barberId = searchParams.get("barberId") || "b1";
  const serviceId = searchParams.get("serviceId") || "s1";
  const date = searchParams.get("date") || "";
  const orgId = searchParams.get("organizationId") || request.headers.get("x-organization-id") || "org_demo";
  const salonId = searchParams.get("salonId") || request.headers.get("x-salon-id") || "salon_demo";
  if (!validateDate(date)) return json({ error: "تاریخ معتبر نیست." }, 400);
  if (date < todayTehran()) return json({ error: "تاریخ باید امروز یا آینده باشد." }, 400);
  const scope = getScope(request, ["SUPER_ADMIN", "ORG_OWNER", "SALON_MANAGER", "BARBER", "RECEPTIONIST", "ACCOUNTANT", "CLIENT"]);
  if (request.headers.has("authorization")) {
    if (scope.response) return scope.response;
    if (scope.orgId !== orgId || scope.salonId !== salonId || !ensureBranchScope(scope, branchId)) return json({ error: "به این شعبه دسترسی ندارید." }, 403);
  }
  const branchRow = db.prepare("SELECT b.id FROM branches b JOIN salons s ON s.id=b.salon_id WHERE b.id=? AND b.salon_id=? AND s.organization_id=?").get(branchId, salonId, orgId);
  if (!branchRow) return json({ error: "شعبه پیدا نشد." }, 404);
  const service = db.prepare("SELECT duration_min AS durationMin FROM services WHERE id=? AND salon_id=? AND active=1").get(serviceId, salonId);
  const branch = db.prepare("SELECT id FROM branches WHERE id=? AND salon_id=? AND is_open=1").get(branchId, salonId);
  const barber = db.prepare("SELECT id FROM barbers WHERE id=? AND salon_id=? AND active=1").get(barberId, salonId);
  if (!service || !branch || !barber) return json({ slots: [], error: "خدمت، آرایشگر یا شعبه فعال نیست." }, 404);
  const barberPrice = db.prepare("SELECT price FROM service_prices WHERE service_id=? AND branch_id=? AND barber_id=?").get(serviceId, branchId, barberId);
  const branchPrice = barberPrice || db.prepare("SELECT price FROM service_prices WHERE service_id=? AND branch_id=? AND barber_id IS NULL").get(serviceId, branchId);
  const price = Number(branchPrice?.price ?? db.prepare("SELECT base_price FROM services WHERE id=?").get(serviceId)?.base_price ?? 0);
  const holiday = db.prepare("SELECT title FROM holidays WHERE holiday_date=? AND (shared=1 OR organization_id=? OR branch_id=?) LIMIT 1").get(date, orgId, branchId);
  const weekday = (new Date(`${date}T12:00:00Z`).getUTCDay() + 1) % 7;
  const salon = db.prepare("SELECT settings_json AS settings FROM salons WHERE id=?").get(salonId);
  const salonDay = salonWorkingHours(salon?.settings)[String(weekday)];
  const shift = db.prepare("SELECT start_min AS startMin,end_min AS endMin FROM work_schedules WHERE barber_id=? AND branch_id=? AND weekday=? AND active=1").get(barberId, branchId, weekday);
  if (holiday || !salonDay.open || !shift) return json({ slots: [], closed: true, reason: holiday?.title || (!salonDay.open ? "آرایشگاه در این روز تعطیل است." : "برنامه کاری آرایشگر ثبت نشده است.") });
  const workWindows = salonDay.intervals
    .map((interval) => ({ startMin: Math.max(Number(shift.startMin), interval.startMin), endMin: Math.min(Number(shift.endMin), interval.endMin) }))
    .filter((interval) => interval.endMin > interval.startMin);
  if (!workWindows.length) return json({ slots: [], closed: true, reason: "ساعت کاری آرایشگاه با برنامه آرایشگر هم‌پوشانی ندارد." });
  const leave = db.prepare("SELECT start_min AS startMin,end_min AS endMin FROM leaves WHERE barber_id=? AND branch_id=? AND leave_date=? AND status='APPROVED'").all(barberId, branchId, date);
  const existing = db.prepare("SELECT start_min AS startMin,end_min AS endMin FROM bookings WHERE barber_id=? AND branch_id=? AND booking_date=? AND status NOT IN ('CANCELED','CANCELLED','NO_SHOW')").all(barberId, branchId, date);
  const duration = Number(service.durationMin); const slots = [];
  const tehranNow = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tehran", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
  const nowMinute = Number(tehranNow.find((part) => part.type === "hour")?.value || 0) * 60 + Number(tehranNow.find((part) => part.type === "minute")?.value || 0);
  const currentDateTehran = todayTehran();
  for (const window of workWindows) {
    for (let start = window.startMin; start + duration <= window.endMin; start += 15) {
      const end = start + duration;
      const unavailable = [...leave, ...existing].some((x: any) => start < Number(x.endMin) && end > Number(x.startMin)) || (date === currentDateTehran && start <= nowMinute);
      slots.push({ startMin: start, endMin: end, available: !unavailable, priceToman: price });
    }
  }
  return json({ slots, durationMin: duration, priceToman: price });
}

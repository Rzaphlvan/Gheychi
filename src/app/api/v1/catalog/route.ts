import { db } from "@/lib/platform-db";
import { json } from "@/lib/platform-api";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Public booking catalogue: only what a customer needs to pick a service,
 * a chair and a branch. No settings, no customer data, no finance.
 */
export async function GET(request: Request) {
  const limit = rateLimit(clientKey(request, "catalog"), 120, 60 * 1000);
  if (!limit.ok) return json({ error: "درخواست‌ها زیاد بود. کمی بعد تلاش کنید." }, 429);

  const { searchParams } = new URL(request.url);
  const barberId = searchParams.get("barberId") || "";
  const requestedBranchId = searchParams.get("branchId") || "";
  const salonIdParam = searchParams.get("salonId") || "";

  const barberRow = barberId
    ? db.prepare("SELECT b.id,b.salon_id AS salonId FROM barbers b WHERE b.id=? AND b.active=1 AND b.is_public=1").get(barberId)
    : null;
  if (barberId && !barberRow) return json({ error: "آرایشگر پیدا نشد." }, 404);

  const salonId = barberRow?.salonId || salonIdParam;
  if (!salonId) return json({ error: "سالن انتخاب نشده است." }, 400);
  const salon = db.prepare("SELECT s.id,s.name,o.id AS organizationId FROM salons s JOIN organizations o ON o.id=s.organization_id WHERE s.id=?").get(salonId);
  if (!salon) return json({ error: "سالن پیدا نشد." }, 404);

  const branches = db.prepare("SELECT id,name,address,phone,chair_count AS chairCount,is_open AS isOpen FROM branches WHERE salon_id=? AND is_open=1 ORDER BY name").all(salonId)
    .map((branch: any) => ({ ...branch, isOpen: !!branch.isOpen }));
  if (!branches.length) return json({ error: "برای این سالن شعبه فعالی در دسترس نیست." }, 404);

  if (requestedBranchId && !branches.some((branch: any) => branch.id === requestedBranchId)) {
    return json({ error: "شعبه انتخاب‌شده در دسترس نیست." }, 404);
  }
  const scheduleBranch = barberId
    ? db.prepare("SELECT branch_id AS branchId FROM work_schedules WHERE barber_id=? AND active=1 LIMIT 1").get(barberId)?.branchId
    : null;
  const branchId = requestedBranchId
    || (scheduleBranch && branches.some((branch: any) => branch.id === scheduleBranch) ? scheduleBranch : branches[0].id);

  const services = db.prepare("SELECT s.id,s.name,s.category,s.duration_min AS durationMin,COALESCE((SELECT price FROM service_prices WHERE service_id=s.id AND branch_id=? AND barber_id IS NULL),(SELECT price FROM service_prices WHERE service_id=s.id AND branch_id=? AND barber_id IS NOT NULL LIMIT 1),s.base_price) AS priceToman FROM services s WHERE s.salon_id=? AND s.active=1 ORDER BY s.category,s.name").all(branchId, branchId, salonId);

  const barbers = db.prepare(`SELECT b.id,u.name,b.specialty,b.rating,b.bio,b.photo_url AS photoUrl,b.display_title AS displayTitle,b.experience_years AS experienceYears
    FROM barbers b JOIN users u ON u.id=b.user_id
    WHERE b.salon_id=? AND b.active=1 AND b.is_public=1 AND EXISTS(SELECT 1 FROM work_schedules w WHERE w.barber_id=b.id AND w.branch_id=? AND w.active=1)
    ORDER BY u.name`).all(salonId, branchId);

  return json({
    shop: { id: salon.id, name: salon.name },
    selectedBranchId: branchId,
    services,
    barbers,
    branches,
    selectedBarber: barberId ? barbers.find((item: any) => item.id === barberId) || null : null
  });
}

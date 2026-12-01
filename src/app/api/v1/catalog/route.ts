import { db } from "@/lib/platform-db";
import { json } from "@/lib/platform-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const salonId = searchParams.get("salonId") || request.headers.get("x-salon-id") || "salon_demo";
  const requestedBranchId = searchParams.has("branchId") ? searchParams.get("branchId") : request.headers.get("x-branch-id");
  const salon = db.prepare("SELECT s.id,s.name,s.settings_json AS settings,o.id AS organizationId,o.name AS organizationName FROM salons s JOIN organizations o ON o.id=s.organization_id WHERE s.id=?").get(salonId);
  if (!salon) return json({ error: "سالن پیدا نشد." }, 404);
  const selectedBranch = requestedBranchId
    ? db.prepare("SELECT id,salon_id AS salonId FROM branches WHERE id=? AND salon_id=?").get(requestedBranchId, salonId)
    : db.prepare("SELECT id,salon_id AS salonId FROM branches WHERE salon_id=? AND is_open=1 ORDER BY name LIMIT 1").get(salonId);
  if (!selectedBranch) return json({ error: requestedBranchId ? "شعبه انتخاب‌شده متعلق به این سالن نیست." : "برای این سالن شعبه فعالی در دسترس نیست." }, requestedBranchId ? 403 : 404);
  const branchId = selectedBranch.id;
  const services = db.prepare("SELECT s.id,s.name,s.category,s.duration_min AS durationMin,COALESCE((SELECT price FROM service_prices WHERE service_id=s.id AND branch_id=? AND barber_id IS NULL),(SELECT price FROM service_prices WHERE service_id=s.id AND branch_id=? AND barber_id IS NOT NULL LIMIT 1),s.base_price) AS priceToman,s.active FROM services s WHERE s.salon_id=? AND s.active=1 ORDER BY s.category,s.name").all(branchId, branchId, salonId);
  const barbers = db.prepare("SELECT b.id,u.name,b.specialty,b.rating,b.active FROM barbers b JOIN users u ON u.id=b.user_id WHERE b.salon_id=? AND b.active=1 AND EXISTS(SELECT 1 FROM work_schedules w WHERE w.barber_id=b.id AND w.branch_id=? AND w.active=1) ORDER BY u.name").all(salonId, branchId);
  const branches = db.prepare("SELECT b.id,b.salon_id AS salonId,b.name,b.address,b.phone,b.chair_count AS chairCount,b.is_open AS isOpen FROM branches b WHERE b.salon_id=? ORDER BY b.name").all(salonId);
  return json({ shop: { id: salon.id, organizationId: salon.organizationId, name: salon.name, organizationName: salon.organizationName, settings: JSON.parse(salon.settings) }, selectedBranchId: selectedBranch.id, services, barbers, branches });
}

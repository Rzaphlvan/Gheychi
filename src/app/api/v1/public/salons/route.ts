import { db } from "@/lib/platform-db";
import { json } from "@/lib/platform-api";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Public shop directory for fast booking: salons that have at least one
 * public barber, with the barbers and branches a customer may pick.
 * No customer data and no settings leave this route.
 */
export async function GET(request: Request) {
  const limit = rateLimit(clientKey(request, "salons"), 120, 60 * 1000);
  if (!limit.ok) return json({ error: "درخواست‌ها زیاد بود. کمی بعد تلاش کنید." }, 429);

  const salons = db.prepare(`
    SELECT s.id, s.name, o.name AS organizationName,
      (SELECT COUNT(*) FROM services sv WHERE sv.salon_id=s.id AND sv.active=1) AS serviceCount,
      (SELECT MIN(sv.base_price) FROM services sv WHERE sv.salon_id=s.id AND sv.active=1) AS minPrice
    FROM salons s
    JOIN organizations o ON o.id=s.organization_id
    WHERE EXISTS (SELECT 1 FROM barbers b WHERE b.salon_id=s.id AND b.active=1 AND b.is_public=1)
    ORDER BY s.name`).all();

  if (!salons.length) return json({ salons: [] });

  const barbers = db.prepare(`
    SELECT b.id, b.salon_id AS salonId, u.name, b.specialty, b.rating,
           b.photo_url AS photoUrl, b.display_title AS displayTitle, b.experience_years AS experienceYears
    FROM barbers b
    JOIN users u ON u.id=b.user_id
    WHERE b.active=1 AND b.is_public=1
    ORDER BY u.name`).all() as any[];

  const branches = db.prepare(
    "SELECT id, salon_id AS salonId, name, address, phone FROM branches WHERE is_open=1 ORDER BY name"
  ).all() as any[];

  return json({
    salons: (salons as any[]).map((salon) => ({
      id: salon.id,
      name: salon.name,
      organizationName: salon.organizationName,
      serviceCount: salon.serviceCount,
      minPrice: salon.minPrice,
      barbers: barbers.filter((barber) => barber.salonId === salon.id).map(({ salonId, ...rest }) => rest),
      branches: branches.filter((branch) => branch.salonId === salon.id).map(({ salonId, ...rest }) => rest)
    }))
  });
}

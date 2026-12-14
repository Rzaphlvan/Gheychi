import { db } from "@/lib/platform-db";
import { getScope, json, log, requirePermission } from "@/lib/platform-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public portfolio read, or the barber's own editable list. */
export async function GET(request: Request) {
  const barberId = new URL(request.url).searchParams.get("barberId") || "";
  const actor = getScope(request);
  const ownBarber = actor.response ? null : actor.user.role === "BARBER" ? actor.barberId : null;
  const target = barberId || ownBarber;
  if (!target) return json({ items: [] });

  const owner = !actor.response && (ownBarber === target || ["SUPER_ADMIN", "ORG_OWNER", "SALON_MANAGER"].includes(actor.user.role));
  const barber = db.prepare("SELECT id,salon_id AS salonId FROM barbers WHERE id=?").get(target);
  if (!barber) return json({ error: "آرایشگر پیدا نشد." }, 404);
  if (!actor.response && actor.salonId !== barber.salonId && !["SUPER_ADMIN", "ORG_OWNER"].includes(actor.user.role)) {
    return json({ error: "به این پروفایل دسترسی ندارید." }, 403);
  }
  const items = db.prepare(`SELECT id,image_url AS imageUrl,caption,published,sort_order AS sortOrder,created_at AS createdAt FROM portfolio_items WHERE barber_id=?${owner ? "" : " AND published=1"} ORDER BY sort_order,created_at DESC`).all(target)
    .map((row: any) => ({ ...row, published: !!row.published }));
  return json({ items });
}

export async function POST(request: Request) {
  const scope = requirePermission(request, "portfolio.edit");
  if (scope.response) return scope.response;
  const body = await request.json().catch(() => null);
  if (!body) return json({ error: "اطلاعات درخواست معتبر نیست." }, 400);
  try {
    const barberId = scope.user.role === "BARBER" ? scope.barberId : String(body.barberId || scope.barberId || "");
    if (!barberId) return json({ error: "آرایشگر پیدا نشد." }, 404);
    const barber = db.prepare("SELECT id,salon_id AS salonId FROM barbers WHERE id=?").get(barberId);
    if (!barber || barber.salonId !== scope.salonId) return json({ error: "آرایشگر معتبر نیست." }, 404);

    if (body.action === "delete") {
      const changed = db.prepare("DELETE FROM portfolio_items WHERE id=? AND barber_id=?").run(String(body.id || ""), barberId);
      if (Number(changed.changes) !== 1) return json({ error: "نمونه‌کار پیدا نشد." }, 404);
      log(scope, "DELETE", "portfolio", String(body.id)); return json({ ok: true });
    }
    if (body.action === "publish") {
      db.prepare("UPDATE portfolio_items SET published=? WHERE id=? AND barber_id=?").run(body.published === false ? 0 : 1, String(body.id || ""), barberId);
      log(scope, "UPDATE", "portfolio", String(body.id)); return json({ ok: true });
    }

    const imageUrl = String(body.imageUrl || "");
    if (!/^\/uploads\/[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/.test(imageUrl)) return json({ error: "تصویر معتبر نیست. فایل را دوباره بارگذاری کنید." }, 400);
    const caption = String(body.caption || "").slice(0, 120);
    const id = `portfolio_${crypto.randomUUID()}`;
    db.prepare("INSERT INTO portfolio_items(id,barber_id,image_url,caption,published,sort_order,created_at) VALUES(?,?,?,?,?,?,?)").run(id, barberId, imageUrl, caption, body.published === false ? 0 : 1, Number(body.sortOrder) || 0, new Date().toISOString());
    log(scope, "CREATE", "portfolio", id, { imageUrl }); return json({ id }, 201);
  } catch (error) {
    console.error("portfolio mutation failed", error);
    return json({ error: "ذخیره نمونه‌کار انجام نشد." }, 500);
  }
}

export async function PATCH(request: Request) {
  const scope = requirePermission(request, "portfolio.edit");
  if (scope.response) return scope.response;
  const body = await request.json().catch(() => null);
  if (!body?.barberId) return json({ error: "اطلاعات پروفایل معتبر نیست." }, 400);
  const barberId = scope.user.role === "BARBER" ? scope.barberId : String(body.barberId);
  if (!barberId) return json({ error: "آرایشگر پیدا نشد." }, 404);
  const barber = db.prepare("SELECT id,salon_id AS salonId FROM barbers WHERE id=?").get(barberId);
  if (!barber || barber.salonId !== scope.salonId) return json({ error: "آرایشگر معتبر نیست." }, 404);
  const bio = String(body.bio ?? "").slice(0, 600);
  const displayTitle = String(body.displayTitle ?? "").slice(0, 80);
  const experience = Math.max(0, Math.min(60, Number(body.experienceYears) || 0));
  const specialty = String(body.specialty ?? "").slice(0, 80);
  db.prepare("UPDATE barbers SET bio=?,display_title=?,experience_years=?,specialty=?,is_public=? WHERE id=?").run(bio, displayTitle, experience, specialty, body.isPublic === false ? 0 : 1, barberId);
  log(scope, "UPDATE", "barberProfile", barberId); return json({ ok: true });
}

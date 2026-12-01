import { NextResponse } from "next/server";
import { authenticate, db, userFromRequest } from "@/lib/platform-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const identifier = String(body.identifier ?? body.phone ?? "").trim();
    const password = String(body.password ?? "");
    const normalizedIdentifier = identifier
      .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
      .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
      .replace(/[\u06F0-\u06F9]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
      .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
    const normalizedPhone = normalizedIdentifier.replace(/[\s()-]/g, "");
    const isPhone = /^\+?\d{10,15}$/.test(normalizedPhone);
    const isEmail = identifier.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier);
    const isUsername = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,31}$/.test(identifier);
    const demoPasswordAllowed = process.env.NODE_ENV !== "production"
      && ({ admin: "admin", "admin@gheychi.local": "admin", user: "user", "user@gheychi.local": "user", barber: "barber", "barber@gheychi.local": "barber" } as Record<string, string>)[identifier.toLowerCase()] === password;
    if ((!isPhone && !isEmail && !isUsername) || (!demoPasswordAllowed && password.length < 8) || password.length > 256) {
      return NextResponse.json({ error: "شماره موبایل، ایمیل یا نام کاربری و گذرواژه معتبر وارد کنید." }, { status: 400 });
    }
    const session = authenticate(identifier, password);
    if (!session) return NextResponse.json({ error: "اطلاعات ورود نادرست است." }, { status: 401 });
    return NextResponse.json(session, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("auth login failed", error);
    return NextResponse.json({ error: "ورود انجام نشد." }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const user = userFromRequest(request);
  if (!user) return NextResponse.json({ error: "نشست معتبر نیست." }, { status: 401 });
  const memberships = db.prepare(`SELECT m.role,m.organization_id AS organizationId,m.salon_id AS salonId,m.branch_id AS branchId,o.name AS organizationName FROM memberships m JOIN organizations o ON o.id=m.organization_id WHERE m.user_id=? AND m.active=1`).all(user.id);
  return NextResponse.json({ user, memberships }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
  if (token) {
    const { createHash } = await import("node:crypto");
    db.prepare("DELETE FROM sessions WHERE token_hash=?").run(createHash("sha256").update(token).digest("hex"));
  }
  return NextResponse.json({ ok: true });
}

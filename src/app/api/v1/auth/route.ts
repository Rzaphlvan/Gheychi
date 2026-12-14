import { NextResponse } from "next/server";
import { authenticate, db, deleteSession, recordAudit, userFromRequest } from "@/lib/platform-db";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { clearedSessionCookies, CSRF_COOKIE, newCsrfToken, parseCookies, sessionCookies } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function normalize(identifier: string) {
  return identifier
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[\u06F0-\u06F9]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const identifier = String(body.identifier ?? body.phone ?? "").trim();
    const password = String(body.password ?? "");
    const normalizedIdentifier = normalize(identifier);
    const normalizedPhone = normalizedIdentifier.replace(/[\s()-]/g, "");
    const isPhone = /^\+?\d{10,15}$/.test(normalizedPhone);
    const isEmail = identifier.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier);
    const isUsername = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,31}$/.test(identifier);

    const byIp = rateLimit(clientKey(request, "login-ip"), 30, 10 * 60 * 1000);
    if (!byIp.ok) return NextResponse.json({ error: "تلاش‌های ورود بیش از حد بود. کمی بعد دوباره تلاش کنید." }, { status: 429, headers: { "Retry-After": String(byIp.retryAfter) } });
    const byAccount = rateLimit(`login-account:${normalizedPhone || identifier.toLowerCase()}`, 8, 10 * 60 * 1000);
    if (!byAccount.ok) return NextResponse.json({ error: "تلاش‌های ورود این حساب بیش از حد بود. کمی بعد دوباره تلاش کنید." }, { status: 429, headers: { "Retry-After": String(byAccount.retryAfter) } });

    const demoPasswordAllowed = process.env.NODE_ENV !== "production"
      && ({ admin: "admin", "admin@tiyma.local": "admin", user: "user", "user@tiyma.local": "user", barber: "barber", "barber@tiyma.local": "barber" } as Record<string, string>)[identifier.toLowerCase()] === password;
    if ((!isPhone && !isEmail && !isUsername) || (!demoPasswordAllowed && password.length < 8) || password.length > 256) {
      return NextResponse.json({ error: "شماره موبایل، ایمیل یا نام کاربری و گذرواژه معتبر وارد کنید." }, { status: 400 });
    }

    const session = authenticate(identifier, password);
    if (!session) {
      recordAudit(null, "LOGIN_FAILED", "auth", "login", { identifier: normalizedPhone ? `***${normalizedPhone.slice(-4)}` : "hidden" }, null, null);
      return NextResponse.json({ error: "اطلاعات ورود نادرست است." }, { status: 401 });
    }

    const response = NextResponse.json(
      { token: session.token, expiresAt: session.expiresAt, csrf: newCsrfToken(), user: session.user },
      { headers: { "Cache-Control": "no-store" } }
    );
    // HttpOnly cookie for the web panel; the token body keeps older clients working.
    const csrf = newCsrfToken();
    for (const header of sessionCookies(session.token, csrf)) response.headers.append("Set-Cookie", header);
    return response;
  } catch (error) {
    console.error("auth login failed", error);
    return NextResponse.json({ error: "ورود انجام نشد." }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const user = userFromRequest(request);
  if (!user) return NextResponse.json({ error: "نشست معتبر نیست." }, { status: 401 });
  const memberships = db.prepare(`SELECT m.role,m.organization_id AS organizationId,m.salon_id AS salonId,m.branch_id AS branchId,m.capabilities_json AS capabilities,o.name AS organizationName FROM memberships m JOIN organizations o ON o.id=m.organization_id WHERE m.user_id=? AND m.active=1`).all(user.id);
  const csrf = parseCookies(request.headers.get("cookie"))[CSRF_COOKIE] || "";
  return NextResponse.json({ user, memberships, csrf }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "")
    || parseCookies(request.headers.get("cookie")).tiyma_session
    || "";
  deleteSession(token);
  const response = NextResponse.json({ ok: true });
  for (const header of clearedSessionCookies()) response.headers.append("Set-Cookie", header);
  return response;
}

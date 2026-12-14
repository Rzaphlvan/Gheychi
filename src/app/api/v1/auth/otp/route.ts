import { createHash, randomInt } from "node:crypto";
import { NextResponse } from "next/server";
import { createSession, db, passwordHash, recordAudit } from "@/lib/platform-db";
import { normalizeDigits } from "@/lib/platform-api";
import { sendSms } from "@/lib/notifications";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { newCsrfToken, sessionCookies } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const codeHash = (phone: string, code: string) => createHash("sha256").update(`${phone}:${code}`).digest("hex");

/**
 * Customer sign-in with a one-time code. The code is delivered by the SMS
 * provider. On a development machine the code is also returned so the flow
 * can be tested without a paid provider; production never returns it.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const phone = normalizeDigits(String(body?.phone || "").trim()).replace(/[\s()-]/g, "");
  if (!/^\+?\d{10,15}$/.test(phone)) return NextResponse.json({ error: "شماره همراه معتبر وارد کنید." }, { status: 400 });
  const phase = String(body?.phase || "request");

  if (phase === "request") {
    const byPhone = rateLimit(`otp-phone:${phone}`, 3, 10 * 60 * 1000);
    const byIp = rateLimit(clientKey(request, "otp-ip"), 10, 10 * 60 * 1000);
    if (!byPhone.ok || !byIp.ok) return NextResponse.json({ error: "درخواست کد زیاد بود. کمی بعد تلاش کنید." }, { status: 429 });

    const code = String(randomInt(100000, 999999));
    const now = new Date().toISOString();
    const expires = new Date(Date.now() + 5 * 60000).toISOString();
    db.prepare("UPDATE otp_codes SET used=1 WHERE phone=? AND used=0").run(phone);
    db.prepare("INSERT INTO otp_codes(id,phone,code_hash,expires_at,attempts,used,created_at) VALUES(?,?,?,?,0,0,?)").run(`otp_${crypto.randomUUID()}`, phone, codeHash(phone, code), expires, now);
    const sent = await sendSms(phone, `کد ورود تایما: ${code}\nاین کد ۵ دقیقه معتبر است.`);
    if (!sent.ok) return NextResponse.json({ error: "ارسال پیامک انجام نشد. بعداً تلاش کنید." }, { status: 502 });
    return NextResponse.json({ ok: true, via: sent.provider, ...(process.env.NODE_ENV !== "production" ? { devCode: code } : {}) });
  }

  const attempt = rateLimit(`otp-verify:${phone}`, 8, 10 * 60 * 1000);
  if (!attempt.ok) return NextResponse.json({ error: "تلاش‌های تایید زیاد بود." }, { status: 429 });
  const code = normalizeDigits(String(body?.code || "").trim());
  /* A new client may send a name with the code; an old client keeps the saved name. */
  const wantedName = String(body?.name || "").trim().slice(0, 60);
  const row = db.prepare("SELECT id,code_hash AS hash,expires_at AS expiresAt,attempts FROM otp_codes WHERE phone=? AND used=0 ORDER BY created_at DESC LIMIT 1").get(phone);
  if (!row) return NextResponse.json({ error: "کد معتبر نیست. کد جدید بگیرید." }, { status: 400 });
  if (row.expiresAt <= new Date().toISOString()) return NextResponse.json({ error: "کد منقضی شده است. کد جدید بگیرید." }, { status: 400 });
  if (Number(row.attempts) >= 5) return NextResponse.json({ error: "تعداد تلاش این کد تمام شد. کد جدید بگیرید." }, { status: 429 });
  db.prepare("UPDATE otp_codes SET attempts=attempts+1 WHERE id=?").run(row.id);
  if (row.hash !== codeHash(phone, code)) return NextResponse.json({ error: "کد وارد‌شده درست نیست." }, { status: 401 });
  db.prepare("UPDATE otp_codes SET used=1 WHERE id=?").run(row.id);

  let user = db.prepare("SELECT id,name,phone FROM users WHERE phone=?").get(phone);
  if (!user) {
    const id = `user_${crypto.randomUUID()}`;
    const newName = wantedName.length >= 2 ? wantedName : "مشتری";
    db.prepare("INSERT INTO users(id,name,phone,password_hash,platform_role,created_at) VALUES(?,?,?,?,?,?)").run(id, newName, phone, passwordHash(`otp-${crypto.randomUUID()}`), "CLIENT", new Date().toISOString());
    user = { id, name: newName, phone };
  } else if (wantedName.length >= 2 && ["مشتری", ""].includes(String(user.name || "").trim())) {
    db.prepare("UPDATE users SET name=? WHERE id=?").run(wantedName, user.id);
    user = { id: user.id, name: wantedName, phone: user.phone };
  }
  if (!db.prepare("SELECT 1 FROM memberships WHERE user_id=? AND active=1").get(user.id)) {
    const customer = db.prepare("SELECT organization_id AS orgId FROM customers WHERE phone=? LIMIT 1").get(phone);
    if (customer) {
      const salon = db.prepare("SELECT id FROM salons WHERE organization_id=? ORDER BY id LIMIT 1").get(customer.orgId);
      db.prepare("INSERT INTO memberships(id,user_id,organization_id,salon_id,role) VALUES(?,?,?,?,?)").run(`member_${crypto.randomUUID()}`, user.id, customer.orgId, salon?.id || null, "CLIENT");
    }
  }

  const session = createSession(user.id);
  recordAudit(user.id, "LOGIN", "auth", "otp", {}, null, null);
  const csrf = newCsrfToken();
  const response = NextResponse.json({ token: session.token, expiresAt: session.expiresAt, user: { id: user.id, name: user.name, phone: user.phone, role: "CLIENT" } }, { headers: { "Cache-Control": "no-store" } });
  for (const header of sessionCookies(session.token, csrf)) response.headers.append("Set-Cookie", header);
  return response;
}

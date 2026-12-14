/**
 * Session transport helpers. Server-only: used by API route handlers.
 * The token still works as `Authorization: Bearer` for existing clients,
 * and as an HttpOnly cookie for the web panel.
 */
import { createHash, randomBytes } from "node:crypto";

export const SESSION_COOKIE = "tiyma_session";
export const CSRF_COOKIE = "tiyma_csrf";
export const CSRF_HEADER = "x-tiyma-csrf";
const MAX_AGE_SECONDS = 30 * 86400;

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function newToken() {
  return randomBytes(32).toString("base64url");
}

export function newCsrfToken() {
  return randomBytes(18).toString("base64url");
}

export function parseCookies(header: string | null): Record<string, string> {
  if (!header) return {};
  const result: Record<string, string> = {};
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    const name = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (!name) continue;
    try {
      result[name] = decodeURIComponent(value);
    } catch {
      result[name] = value;
    }
  }
  return result;
}

export function readSession(request: Request): { token: string; viaCookie: boolean } {
  const bearer = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  if (bearer) return { token: bearer, viaCookie: false };
  const cookie = parseCookies(request.headers.get("cookie"))[SESSION_COOKIE];
  return { token: cookie || "", viaCookie: Boolean(cookie) };
}

export function isUnsafeMethod(method: string) {
  return !["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase());
}

/** Double-submit check: cookie-authenticated writes must echo the CSRF cookie in a header. */
export function csrfValid(request: Request, viaCookie: boolean) {
  if (!viaCookie) return true;
  const cookies = parseCookies(request.headers.get("cookie"));
  const expected = cookies[CSRF_COOKIE] || "";
  const provided = request.headers.get(CSRF_HEADER) || "";
  if (!expected || !provided || expected.length !== provided.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ provided.charCodeAt(i);
  return diff === 0;
}

function cookie(name: string, value: string, options: { httpOnly: boolean; maxAge: number }) {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    "SameSite=Lax",
    `Max-Age=${options.maxAge}`
  ];
  if (options.httpOnly) parts.push("HttpOnly");
  if (process.env.NODE_ENV === "production") parts.push("Secure");
  return parts.join("; ");
}

export function sessionCookies(token: string, csrf: string) {
  return [
    cookie(SESSION_COOKIE, token, { httpOnly: true, maxAge: MAX_AGE_SECONDS }),
    cookie(CSRF_COOKIE, csrf, { httpOnly: false, maxAge: MAX_AGE_SECONDS })
  ];
}

export function clearedSessionCookies() {
  return [
    cookie(SESSION_COOKIE, "", { httpOnly: true, maxAge: 0 }),
    cookie(CSRF_COOKIE, "", { httpOnly: false, maxAge: 0 })
  ];
}

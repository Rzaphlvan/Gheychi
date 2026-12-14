/**
 * Small in-memory limiter for login, OTP and public endpoints.
 * One process only; a multi-instance deployment must move this to a shared store.
 */

type Bucket = { hits: number[]; blockedUntil: number };

const buckets = new Map<string, Bucket>();

export type LimitResult = { ok: boolean; retryAfter: number; remaining: number };

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): LimitResult {
  const bucket = buckets.get(key) || { hits: [], blockedUntil: 0 };
  if (bucket.blockedUntil > now) {
    return { ok: false, retryAfter: Math.ceil((bucket.blockedUntil - now) / 1000), remaining: 0 };
  }
  bucket.hits = bucket.hits.filter((time) => now - time < windowMs);
  if (bucket.hits.length >= limit) {
    bucket.blockedUntil = now + windowMs;
    buckets.set(key, bucket);
    return { ok: false, retryAfter: Math.ceil(windowMs / 1000), remaining: 0 };
  }
  bucket.hits.push(now);
  buckets.set(key, bucket);
  return { ok: true, retryAfter: 0, remaining: Math.max(0, limit - bucket.hits.length) };
}

export function resetRateLimit(key: string) {
  buckets.delete(key);
}

export function clientKey(request: Request, scope: string) {
  const forwarded = request.headers.get("x-forwarded-for") || "";
  const ip = forwarded.split(",")[0].trim() || request.headers.get("x-real-ip") || "local";
  return `${scope}:${ip}`;
}

/** Drops old buckets so a long-running process does not grow forever. */
export function pruneRateLimits(now = Date.now()) {
  for (const [key, bucket] of Array.from(buckets.entries())) {
    const stale = bucket.blockedUntil < now && bucket.hits.every((time: number) => now - time > 3600000);
    if (stale) buckets.delete(key);
  }
}

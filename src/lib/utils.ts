import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { BookingStatus } from "@/lib/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

/** Convert Latin digits / separators to Persian digits. */
export function fa(n: number | string): string {
  return String(n).replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)]);
}

/** Format a present numeric value as Toman; show a dash when data is unavailable. */
export function toman(n: number | string | null | undefined): string {
  if (n == null || (typeof n === "string" && n.trim() === "")) return "— تومان";
  const value = typeof n === "number" ? n : Number(n);
  if (!Number.isFinite(value)) return "— تومان";
  return fa(value.toLocaleString("en-US")) + " تومان";
}

/** minutes-from-midnight → "HH:MM" (Persian digits) */
export function minutesToTime(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return fa(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
}

/** ISO date → Jalali date string using Intl (fa-IR calendar). */
export function formatJalali(iso: string, opts?: { withWeekday?: boolean; withYear?: boolean }): string {
  const d = new Date(iso.slice(0, 10) + "T12:00:00Z");
  const options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "long",
    timeZone: "Asia/Tehran",
    ...(opts?.withWeekday ? { weekday: "long" } : {}),
    ...(opts?.withYear === false ? {} : { year: "numeric" })
  };
  return new Intl.DateTimeFormat("fa-IR", options).format(d);
}

export function todayIso(): string {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(new Date()).map((part) => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function addDaysIso(iso: string, days: number): string {
  const d = new Date(iso.slice(0, 10) + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

export const STATUS_META: Record<BookingStatus, { label: string; badge: string; dot: string }> = {
  PENDING: { label: "در انتظار تایید", badge: "bg-amber-50 text-amber-700", dot: "bg-amber-400" },
  CONFIRMED: { label: "تایید شده", badge: "bg-sky-50 text-sky-700", dot: "bg-sky-400" },
  IN_CHAIR: { label: "پشت صندلی", badge: "bg-violet-50 text-violet-700", dot: "bg-violet-400" },
  DONE: { label: "انجام شده", badge: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-400" },
  CANCELED: { label: "لغو شده", badge: "bg-rose-50 text-rose-700", dot: "bg-rose-400" },
  NO_SHOW: { label: "نیامده", badge: "bg-neutral-100 text-neutral-600", dot: "bg-neutral-400" }
};

export const PAYMENT_META: Record<string, string> = {
  CASH: "نقدی",
  CARD: "کارتخوان",
  WALLET: "کیف پول",
  ONLINE: "آنلاین"
};

export const TIER_META: Record<string, { label: string; badge: string }> = {
  BRONZE: { label: "برنزی", badge: "bg-orange-50 text-orange-700" },
  SILVER: { label: "نقره‌ای", badge: "bg-slate-100 text-slate-700" },
  GOLD: { label: "طلایی", badge: "bg-amber-50 text-amber-700" },
  VIP: { label: "ویژه", badge: "bg-brass-soft text-brass-deep" }
};

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarClock, CalendarDays, Clock3, RefreshCw, Scissors, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn, fa, formatJalali, minutesToTime, STATUS_META, todayIso } from "@/lib/utils";

type TimelineBooking = {
  id: string;
  code: string;
  date: string;
  startMin: number;
  endMin: number;
  status: keyof typeof STATUS_META;
  customerName: string;
  serviceName: string;
  barberName: string;
};

const ACTIVE = new Set(["PENDING", "CONFIRMED", "IN_CHAIR"]);
const liveTime = new Intl.DateTimeFormat("fa-IR", { timeZone: "Asia/Tehran", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const minutePartsTime = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tehran", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const liveDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit" });

function tehranMinute(now: Date) {
  const parts = Object.fromEntries(minutePartsTime.formatToParts(now).map((part) => [part.type, part.value]));
  return Number(parts.hour || 0) * 60 + Number(parts.minute || 0);
}

export function LiveTimeline() {
  const [now, setNow] = useState(() => new Date());
  const [date, setDate] = useState(todayIso);
  const [bookings, setBookings] = useState<TimelineBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const minute = tehranMinute(now);

  const refresh = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const token = localStorage.getItem("tiyma_session") || "";
      const branchId = localStorage.getItem("tiyma_branch") || "";
      const query = new URLSearchParams({ date });
      if (branchId) query.set("branchId", branchId);
      const response = await fetch(`/api/v1/bookings?${query}`, {
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(branchId ? { "x-branch-id": branchId } : {}) },
        cache: "no-store"
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "برنامه‌ی امروز دریافت نشد.");
      setBookings(Array.isArray(result.bookings) ? result.bookings : []);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "ارتباط با سرور برقرار نشد.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [date]);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => {
      const current = new Date();
      setNow(current);
      const currentDate = liveDate.format(current);
      setDate((previous) => previous === currentDate ? previous : currentDate);
    }, 15_000);
    const dataTimer = window.setInterval(() => void refresh(true), 60_000);
    return () => { window.clearInterval(timer); window.clearInterval(dataTimer); };
  }, [refresh]);

  const sorted = useMemo(() => [...bookings].sort((a, b) => a.startMin - b.startMin), [bookings]);
  const currentBooking = sorted.find((booking) => ACTIVE.has(booking.status) && booking.startMin <= minute && booking.endMin > minute);
  const nextBooking = sorted.find((booking) => ACTIVE.has(booking.status) && booking.startMin > minute);
  const invalidUpcoming = sorted.find((booking) => booking.status === "DONE" && booking.startMin > minute);
  const featuredBooking = currentBooking || nextBooking || invalidUpcoming;
  const markerIndex = !currentBooking ? sorted.findIndex((booking) => booking.startMin > minute) : -1;

  return (
    <div className="space-y-5" dir="rtl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-muted-foreground">برنامه‌ی امروز شعبه</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight">نمای زنده‌ی نوبت‌ها</h1>
          <p className="mt-1 text-sm text-muted-foreground">زمان تهران · {formatJalali(date, { withWeekday: true })}</p>
        </div>
        <Button type="button" variant="outline" onClick={() => void refresh(true)} disabled={loading || refreshing}>
          <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} aria-hidden="true" />
          تازه‌سازی
        </Button>
      </header>

      {error ? <div role="alert" className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</div> : null}

      <section className="grid gap-3 md:grid-cols-[minmax(240px,0.8fr)_minmax(0,1.2fr)]" aria-label="وضعیت فعلی برنامه">
        <article className="relative overflow-hidden rounded-3xl border border-primary/15 bg-gradient-to-br from-primary/[0.08] via-card to-card p-5 shadow-sm">
          <div className="absolute -left-8 -top-8 h-32 w-32 rounded-full bg-primary/[0.06] blur-2xl" aria-hidden="true" />
          <div className="relative flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Clock3 className="h-5 w-5" aria-hidden="true" /></span>
            <div>
              <p className="text-xs font-medium text-muted-foreground">ساعت فعلی</p>
              <p className="mt-0.5 text-3xl font-black tabular-nums tracking-tight" aria-live="off">{liveTime.format(now)}</p>
            </div>
            <span className="mr-auto inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" /> زنده</span>
          </div>
          <div className="relative mt-5 flex items-center justify-between border-t border-border/50 pt-3 text-xs">
            <span className="text-muted-foreground">نوبت‌های امروز</span>
            <span className="font-bold tabular-nums">{loading ? "…" : fa(sorted.length)}</span>
          </div>
        </article>

        <article className={cn("rounded-3xl border p-5 shadow-sm transition-colors", currentBooking ? "border-emerald-500/20 bg-emerald-500/[0.035]" : invalidUpcoming && !nextBooking ? "border-amber-500/25 bg-amber-500/[0.035]" : "border-border/60 bg-card")} aria-live="polite">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <CalendarClock className="h-4 w-4 text-primary" aria-hidden="true" />
            {currentBooking ? "در حال حاضر" : nextBooking ? "نوبت بعدی" : invalidUpcoming ? "نوبت بعدی · بررسی وضعیت" : "نوبت بعدی"}
          </div>
          {loading ? <div className="mt-4 h-12 animate-pulse rounded-xl bg-muted" aria-hidden="true" /> : featuredBooking ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-lg font-bold">{featuredBooking.customerName}</p>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><Scissors className="h-3.5 w-3.5" aria-hidden="true" />{featuredBooking.serviceName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1"><UserRound className="h-3.5 w-3.5" aria-hidden="true" />{featuredBooking.barberName}</span>
                </p>
              </div>
              <div className="rounded-2xl bg-muted/70 px-4 py-2 text-center">
                <p className="text-lg font-extrabold tabular-nums">{fa(minutesToTime(featuredBooking.startMin))}</p>
                <p className="text-[10px] text-muted-foreground">{currentBooking ? "شروع نوبت" : "زمان شروع"}</p>
              </div>
            </div>
          ) : <div className="mt-3 rounded-2xl bg-muted/45 px-4 py-3 text-sm text-muted-foreground">برای ادامه‌ی امروز نوبتی در صف نیست.</div>}
          {invalidUpcoming && !currentBooking && !nextBooking ? <p className="mt-3 border-t border-amber-500/15 pt-3 text-xs text-amber-800 dark:text-amber-200">این نوبت برای ساعت آینده ثبت شده اما وضعیت آن «انجام‌شده» است؛ لطفاً اطلاعات را بررسی کنید.</p> : null}
          {currentBooking && nextBooking ? <p className="mt-3 border-t border-border/50 pt-3 text-xs text-muted-foreground">نفر بعدی: <strong className="font-semibold text-foreground">{nextBooking.customerName}</strong> · {fa(minutesToTime(nextBooking.startMin))}</p> : null}
        </article>
      </section>

      <section className="rounded-3xl border border-border/60 bg-card p-4 shadow-sm sm:p-6" aria-labelledby="live-timeline-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="live-timeline-title" className="font-bold">خط زمانی امروز</h2>
            <p className="mt-1 text-xs text-muted-foreground">وضعیت و ترتیب نوبت‌های شعبه بر اساس ساعت شروع</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-[11px] font-semibold text-muted-foreground"><CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />{fa(sorted.length)} نوبت</span>
        </div>

        {loading ? <div className="mt-5 space-y-3" aria-busy="true">{[1, 2, 3].map((item) => <div key={item} className="h-20 animate-pulse rounded-2xl bg-muted" />)}</div>
          : sorted.length ? <ol className="relative mt-5 space-y-3 before:absolute before:bottom-5 before:right-[2.4rem] before:top-5 before:w-px before:bg-border/70">
            {sorted.map((booking, index) => {
              const isCurrent = currentBooking?.id === booking.id;
              const invalidFutureDone = booking.status === "DONE" && booking.startMin > minute;
              const isPast = booking.endMin <= minute || ["DONE", "CANCELED", "NO_SHOW"].includes(booking.status);
              return <li key={booking.id}>
                {!currentBooking && index === markerIndex ? <div className="relative z-10 flex items-center gap-3 py-1.5"><span className="mr-[2.05rem] h-2.5 w-2.5 rounded-full bg-primary ring-4 ring-primary/10"/><span className="rounded-full bg-primary/10 px-3 py-1 text-[10px] font-bold text-primary">اکنون · {liveTime.format(now)}</span><span className="h-px flex-1 bg-primary/20"/></div> : null}
                <article className={cn("relative z-10 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border p-3 transition-[border-color,background-color,box-shadow] duration-300 sm:flex-nowrap sm:gap-4 sm:p-4", isCurrent ? "border-emerald-500/35 bg-emerald-500/[0.045] shadow-sm" : invalidFutureDone ? "border-amber-500/25 bg-amber-500/[0.035]" : isPast ? "border-border/40 bg-muted/20 opacity-70" : "border-border/60 bg-background/70 hover:border-primary/20")}>
                  <span className={cn("mr-[1.05rem] h-3 w-3 shrink-0 rounded-full ring-4", isCurrent ? "animate-pulse bg-emerald-500 ring-emerald-500/10" : isPast ? "bg-muted-foreground/35 ring-muted/50" : "bg-primary/70 ring-primary/10")} aria-hidden="true" />
                  <div className="min-w-[4.5rem] text-center">
                    <p className="text-sm font-bold tabular-nums">{fa(minutesToTime(booking.startMin))}</p>
                    <p className="mt-0.5 text-[10px] tabular-nums text-muted-foreground">تا {fa(minutesToTime(booking.endMin))}</p>
                  </div>
                  <div className="min-w-0 flex-1 basis-40 border-r border-border/60 pr-3 sm:basis-auto sm:pr-4">
                    <p className="truncate text-sm font-bold">{booking.customerName}</p>
                    <p className="mt-1 truncate text-xs text-muted-foreground">{booking.serviceName} <span aria-hidden="true">·</span> {booking.barberName}</p>
                  </div>
                  <span className={cn("shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold", invalidFutureDone ? "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200" : STATUS_META[booking.status]?.badge || "border-border bg-muted text-muted-foreground")}>
                    {invalidFutureDone ? "بررسی وضعیت" : isCurrent ? "در حال خدمت" : STATUS_META[booking.status]?.label || booking.status}
                  </span>
                </article>
              </li>;
            })}
            {!currentBooking && markerIndex < 0 ? <li className="relative z-10 flex items-center gap-3 py-1.5"><span className="mr-[2.05rem] h-2.5 w-2.5 rounded-full bg-muted-foreground/35 ring-4 ring-muted/50"/><span className="rounded-full bg-muted px-3 py-1 text-[10px] font-semibold text-muted-foreground">پایان نوبت‌های امروز · {liveTime.format(now)}</span></li> : null}
          </ol>
          : <div className="mt-5 rounded-2xl border border-dashed border-border px-4 py-12 text-center text-sm text-muted-foreground">امروز هنوز نوبتی ثبت نشده است.</div>}
      </section>
    </div>
  );
}

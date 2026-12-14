"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarClock, CircleDollarSign, Clock3, RefreshCw, Users, Wallet } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatCard } from "@/components/admin/StatCard";
import { AreaChart, DonutChart, HBarChart } from "@/components/charts/Charts";
import { BookingStatusActions } from "@/components/admin/BookingStatusActions";
import { NewBookingDialog } from "@/components/admin/NewBookingDialog";
import { apiGet, errorMessage } from "@/lib/api-client";
import { addDaysIso, cn, fa, formatJalali, minutesToTime, todayIso, toman } from "@/lib/utils";
import { isManagerRole, normalizeRole } from "@/lib/roles";

type BookingRow = {
  id: string; code: string; startMin: number; endMin: number; status: string;
  price: number; discount: number; paid: number; serviceName: string; barberName: string; customerName: string;
};
type FinanceData = { totals?: { revenue?: number; barberCommission?: number; rentDue?: number }; ledger?: Array<{ kind: string; amount: number; created_at: string }> };
type ReportsData = {
  audit?: Array<{ id: string; action: string; entity: string; actor?: string; createdAt: string }>;
  byService?: Array<{ serviceName: string; count: number; revenue: number }>;
  byBarber?: Array<{ barberName: string; kind: string; amount: number }>;
};
type CustomersData = { customers?: Array<{ id: string }> };

function readUser(): { role: string; name: string } {
  if (typeof window === "undefined") return { role: "", name: "" };
  try {
    const user = JSON.parse(localStorage.getItem("tiyma_user") || "{}");
    return { role: String(user.role || ""), name: String(user.name || "") };
  } catch {
    return { role: "", name: "" };
  }
}

export default function DashboardPage() {
  const [user, setUser] = useState({ role: "", name: "" });
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [finance, setFinance] = useState<FinanceData | null>(null);
  const [reports, setReports] = useState<ReportsData | null>(null);
  const [customers, setCustomers] = useState<CustomersData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const normalized = normalizeRole(user.role);
  const canManage = isManagerRole(user.role);
  const canSeeReports = canManage || normalized === "ACCOUNTANT";
  const canSeeMoney = Boolean(normalized);
  const isBarber = normalized === "BARBER";
  const today = todayIso();

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [bookingData, financeData, reportData, customerData] = await Promise.all([
        apiGet<{ bookings: BookingRow[] }>("/api/v1/bookings", { date: today }),
        canSeeMoney ? apiGet<FinanceData>("/api/v1/finance").catch(() => null) : Promise.resolve(null),
        canSeeReports ? apiGet<ReportsData>("/api/v1/reports").catch(() => null) : Promise.resolve(null),
        canManage ? apiGet<CustomersData>("/api/v1/customers").catch(() => null) : Promise.resolve(null)
      ]);
      setBookings(Array.isArray(bookingData.bookings) ? bookingData.bookings : []);
      setFinance(financeData);
      setReports(reportData);
      setCustomers(customerData);
    } catch (reason) {
      setError(errorMessage(reason, "برنامه امروز دریافت نشد."));
    } finally {
      setLoading(false);
    }
  }, [canManage, canSeeMoney, canSeeReports, today]);

  useEffect(() => {
    setUser(readUser());
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  /* A barber sees his own chair only. */
  const myBookings = isBarber && user.name ? bookings.filter((row) => row.barberName === user.name) : bookings;
  const active = myBookings.filter((row) => !["CANCELED", "NO_SHOW"].includes(row.status));
  const done = myBookings.filter((row) => row.status === "DONE");
  const todayRevenue = done.reduce((sum, row) => sum + Math.max(0, Number(row.price) - Number(row.discount)), 0);

  const revenueSeries = useMemo(() => {
    const byDay = new Map<string, number>();
    for (const entry of finance?.ledger || []) {
      if (entry.kind !== "SERVICE_REVENUE") continue;
      const day = String(entry.created_at || "").slice(0, 10);
      if (!day) continue;
      byDay.set(day, (byDay.get(day) || 0) + Number(entry.amount || 0));
    }
    return Array.from({ length: 14 }, (_, index) => {
      const day = addDaysIso(today, index - 13);
      return { label: fa(Number(day.slice(8))), value: byDay.get(day) || 0 };
    });
  }, [finance, today]);

  const serviceShare = useMemo(
    () => (reports?.byService || []).filter((row) => Number(row.revenue) > 0).slice(0, 6).map((row) => ({ label: row.serviceName, value: Number(row.revenue) })),
    [reports]
  );

  const barberRevenue = useMemo(() => {
    const totals = new Map<string, number>();
    for (const row of reports?.byBarber || []) {
      if (row.kind !== "SERVICE_REVENUE") continue;
      totals.set(row.barberName, (totals.get(row.barberName) || 0) + Number(row.amount || 0));
    }
    return Array.from(totals, ([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, 6);
  }, [reports]);

  return (
    <div className="space-y-5" dir="rtl">
      <PageHeader
        title={isBarber ? "داشبورد من" : "داشبورد"}
        description={`${isBarber ? "نوبت‌های شما" : "برنامه امروز و اعداد همان روز"} · ${formatJalali(today, { withWeekday: true })}`}
        actions={
          <>
            {isBarber ? null : <NewBookingDialog onCreated={() => void load()} />}
            <Link href="/admin/timeline" className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border/60 bg-card px-4 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
              <Clock3 className="h-4 w-4" aria-hidden="true" /> برنامه زنده
            </Link>
            <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border/60 bg-card px-4 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
              <RefreshCw className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"} aria-hidden="true" /> تازه‌سازی
            </button>
          </>
        }
      />

      {error ? <p role="alert" className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p> : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="نوبت‌های امروز" value={`${fa(active.length)} نوبت`} hint={`${fa(myBookings.length)} نوبت ثبت‌شده`} icon={CalendarClock} tone="bg-amber-500/10 text-amber-600 dark:text-amber-300" loading={loading} />
        <StatCard label="درآمد امروز" value={toman(todayRevenue)} hint={`${fa(done.length)} نوبت انجام‌شده`} icon={CircleDollarSign} tone="bg-emerald-500/10 text-emerald-600 dark:text-emerald-300" loading={loading} />
        {canSeeMoney ? (
          <>
            <StatCard label={isBarber ? "درآمد خدمات من" : "درآمد ثبت‌شده مجموعه"} value={toman(finance?.totals?.revenue)} hint="در دفتر مالی" icon={Wallet} tone="bg-sky-500/10 text-sky-600 dark:text-sky-300" loading={loading} />
            <StatCard label={isBarber ? "پورسانت من" : "پورسانت آرایشگران"} value={toman(finance?.totals?.barberCommission)} hint={`اجاره سررسید: ${toman(finance?.totals?.rentDue)}`} icon={Users} tone="bg-violet-500/10 text-violet-600 dark:text-violet-300" loading={loading} />
          </>
        ) : (
          <>
            <StatCard label="نوبت در انتظار تایید" value={`${fa(myBookings.filter((row) => row.status === "PENDING").length)} نوبت`} hint="از برنامه امروز" icon={Clock3} tone="bg-sky-500/10 text-sky-600 dark:text-sky-300" loading={loading} />
            <StatCard label="پشت صندلی" value={`${fa(myBookings.filter((row) => row.status === "IN_CHAIR").length)} نوبت`} hint="در حال خدمت" icon={Users} tone="bg-violet-500/10 text-violet-600 dark:text-violet-300" loading={loading} />
          </>
        )}
      </div>

      {canManage ? (
        <section aria-labelledby="setup-title" className="rounded-3xl border border-border/60 bg-card p-4 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="setup-title" className="text-sm font-bold">اولین بار است؟ این چهار قدم را کامل کنید</h2>
            <span className="text-[11px] text-muted-foreground">بعد از آن، کار روزانه از «نوبت‌ها» و «برنامه زنده» شروع می‌شود.</span>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { href: "/admin/branches", label: "۱. اطلاعات شعبه", hint: "نام، تلفن و صندلی" },
              { href: "/admin/settings", label: "۲. ساعت کاری", hint: "ساعت باز و بسته" },
              { href: "/admin/services", label: "۳. خدمات و قیمت", hint: "خدمت، مدت و مبلغ" },
              { href: "/admin/staff", label: "۴. آرایشگران", hint: "تیم و پورسانت" }
            ].map((step) => (
              <Link key={step.href} href={step.href} className="rounded-2xl border border-border/60 bg-background/60 px-3.5 py-3 transition-colors hover:border-primary/40 hover:bg-muted">
                <span className="block text-xs font-semibold">{step.label}</span>
                <span className="mt-0.5 block text-[11px] text-muted-foreground">{step.hint}</span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <div className={cn("grid gap-4", canSeeReports && "lg:grid-cols-3")}>
        <section className={cn("rounded-3xl border border-border/60 bg-card p-5 shadow-card", canSeeReports && "lg:col-span-2")} aria-labelledby="today-title">
          <div className="flex items-center justify-between">
            <h2 id="today-title" className="font-bold">برنامه امروز</h2>
            <Link href="/admin/bookings" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:opacity-70 dark:text-brass-light">
              همه نوبت‌ها <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          {loading ? (
            <div className="mt-4 space-y-3" aria-busy="true">{[1, 2, 3].map((item) => <div key={item} className="h-20 animate-pulse rounded-2xl bg-muted" />)}</div>
          ) : myBookings.length === 0 ? (
            <p className="mt-6 rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">امروز نوبتی ثبت نشده است.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {[...myBookings].sort((a, b) => a.startMin - b.startMin).map((row) => (
                <article key={row.id} className="rounded-2xl border border-border/60 bg-background/70 p-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="w-[4.25rem] shrink-0 rounded-xl bg-muted/65 px-2 py-2 text-center ring-1 ring-border/40">
                      <div className="text-sm font-bold tabular-nums">{fa(minutesToTime(row.startMin))}</div>
                      <div className="mt-0.5 text-[10px] tabular-nums text-muted-foreground">تا {fa(minutesToTime(row.endMin))}</div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-semibold">{row.customerName}</div>
                      <div className="mt-1 truncate text-xs text-muted-foreground">{row.serviceName} <span aria-hidden="true">·</span> {row.barberName}</div>
                    </div>
                    <div className="hidden shrink-0 text-left sm:block">
                      <div className="text-[13px] font-semibold tabular-nums">{toman(Number(row.price) - Number(row.discount))}</div>
                      <div className="mt-1 text-[10px] text-muted-foreground">{row.code}</div>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border/50 pt-3">
                    <span className="text-[11px] font-medium text-muted-foreground sm:hidden">{toman(Number(row.price) - Number(row.discount))}</span>
                    <BookingStatusActions id={row.id} status={row.status as never} onChange={() => void load()} />
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {canSeeReports ? (
          <section className="rounded-3xl border border-border/60 bg-card p-5 shadow-card" aria-labelledby="share-title">
            <h2 id="share-title" className="font-bold">سهم خدمات از درآمد</h2>
            <div className="mt-5"><DonutChart data={serviceShare} centerLabel="بر اساس درآمد ثبت‌شده" /></div>
          </section>
        ) : null}
      </div>

      {canSeeReports ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <section className="rounded-3xl border border-border/60 bg-card p-5 shadow-card lg:col-span-2" aria-labelledby="revenue-title">
            <div className="flex items-center justify-between">
              <h2 id="revenue-title" className="font-bold">روند درآمد ۱۴ روز اخیر</h2>
              <Link href="/admin/reports" className="text-xs font-semibold text-primary dark:text-brass-light">گزارش کامل</Link>
            </div>
            <div className="mt-5"><AreaChart data={revenueSeries} /></div>
          </section>
          <section className="rounded-3xl border border-border/60 bg-card p-5 shadow-card" aria-labelledby="barber-title">
            <h2 id="barber-title" className="font-bold">درآمد آرایشگران</h2>
            <div className="mt-4"><HBarChart data={barberRevenue} emptyText="درآمدی برای نمایش نیست." /></div>
          </section>
        </div>
      ) : null}

      {reports?.audit?.length ? (
        <section className="rounded-3xl border border-border/60 bg-card p-5 shadow-card" aria-labelledby="activity-title">
          <div className="flex items-center justify-between">
            <h2 id="activity-title" className="font-bold">آخرین رویدادها</h2>
            <Link href="/admin/audit" className="text-xs font-semibold text-primary dark:text-brass-light">گزارش کامل</Link>
          </div>
          <div className="mt-3 divide-y divide-border/50">
            {reports.audit.slice(0, 6).map((entry) => (
              <div key={entry.id} className="flex items-center gap-2 py-2.5 text-[11px]">
                <span className="text-muted-foreground">{formatJalali(entry.createdAt?.slice(0, 10) || "", { withYear: false })}</span>
                <span className="font-medium">{entry.actor || "سیستم"}</span>
                <span className="truncate text-muted-foreground">· {entry.action} · {entry.entity}</span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {customers ? (
        <p className="text-[11px] text-muted-foreground">
          {fa(customers.customers?.length || 0)} مشتری در این شعبه ثبت شده است.{" "}
          <Link href="/admin/customers" className="font-semibold text-primary dark:text-brass-light">مشاهده مشتریان</Link>
        </p>
      ) : null}
    </div>
  );
}

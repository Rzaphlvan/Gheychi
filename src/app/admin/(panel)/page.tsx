"use client";

import Link from "next/link";
import { ArrowLeft, CalendarClock, CircleDollarSign, ClipboardList, Clock3, PackageOpen, Scissors, Star, TrendingUp, Users } from "lucide-react";
import { BookingStatusActions } from "@/components/admin/BookingStatusActions";
import { RevenueBars, ShareBar } from "@/components/admin/RevenueBars";
import { NewBookingDialog } from "@/components/admin/NewBookingDialog";
import { ADMIN, auditLog, barbers, bookings, hourlyDensity, products, revenueSeries, reviews, services, SHOP, waitlist } from "@/lib/data";
import { fa, formatJalali, minutesToTime, STATUS_META, todayIso, toman } from "@/lib/utils";

export default function DashboardPage() {
  const today = todayIso();
  const todayBookings = bookings.filter((b) => b.date === today).sort((a, b) => a.startMin - b.startMin);
  const monthDone = bookings.filter((b) => b.status === "DONE");
  const revenue = monthDone.reduce((sum, b) => sum + Math.max(0, b.priceToman - b.discountToman), 0);
  const paid = monthDone.reduce((sum, b) => sum + b.paidToman, 0);
  const todayRevenue = todayBookings.filter((b) => b.status === "DONE").reduce((sum, b) => sum + Math.max(0, b.priceToman - b.discountToman), 0);
  const activeToday = todayBookings.filter((b) => !["CANCELED", "NO_SHOW"].includes(b.status));
  const pendingReviews = reviews.filter((r) => !r.isPublished).length;
  const waiting = waitlist.filter((w) => w.status === "WAITING").length;
  const lowStock = products.filter((p) => p.isActive && p.stock <= 2).length;

  const barberStats = barbers
    .filter((b) => b.isActive)
    .map((b) => {
      const rows = monthDone.filter((x) => x.barberName === b.name);
      return { ...b, count: rows.length, revenue: rows.reduce((s, x) => s + Math.max(0, x.priceToman - x.discountToman), 0) };
    })
    .sort((a, b) => b.revenue - a.revenue);

  const serviceShare = services
    .filter((s) => s.isActive)
    .map((s) => ({ name: s.name, count: monthDone.filter((b) => b.serviceName === s.name).length, color: s.color }))
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const cards = [
    { label: "درآمد ۳۰ روز", value: toman(revenue), hint: "پرداخت‌شده: " + toman(paid), icon: CircleDollarSign, color: "bg-emerald-50 text-emerald-600" },
    { label: "نوبت‌های امروز", value: fa(activeToday.length) + " نوبت", hint: todayRevenue ? "درآمد امروز " + toman(todayRevenue) : "هنوز نوبتی انجام نشده", icon: CalendarClock, color: "bg-amber-50 text-amber-600" },
    { label: "مشتریان باشگاه", value: fa(8) + " نفر", hint: "کل مشتریان این شعبه", icon: Users, color: "bg-sky-50 text-sky-600" },
    { label: "میانگین نوبت", value: monthDone.length ? toman(Math.round(revenue / monthDone.length)) : "—", hint: fa(monthDone.length) + " نوبت انجام‌شده", icon: TrendingUp, color: "bg-violet-50 text-violet-600" }
  ];

  return (
    <div className="space-y-5" dir="rtl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] text-muted-foreground">خوش آمدی، {ADMIN.name}</p>
          <h1 className="mt-1 text-xl font-black">{SHOP.name} — شعبه سعادت‌آباد</h1>
          <p className="mt-1 text-[11px] text-muted-foreground">امروز {formatJalali(today, { withWeekday: true })}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <NewBookingDialog />
          <Link href="/admin/settings" className="flex min-h-10 items-center gap-1 rounded-xl border border-border bg-card px-3 py-2 text-[11px]">
            <Clock3 className="h-3.5 w-3.5" /> ساعت کاری و استراحت
          </Link>
          <Link href="/admin/reports" className="flex min-h-10 items-center gap-1 rounded-xl border border-border bg-card px-3 py-2 text-[11px]">
            <TrendingUp className="h-3.5 w-3.5" /> گزارش‌ها
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl border border-border/60 bg-card p-3.5 shadow-sm">
            <div className={"flex h-8 w-8 items-center justify-center rounded-xl " + c.color}><c.icon className="h-4 w-4" /></div>
            <div className="mt-2 text-base font-black">{c.value}</div>
            <div className="mt-0.5 text-[10px] text-muted-foreground">{c.label}</div>
            <div className="mt-1 text-[8px] text-muted-foreground/80">{c.hint}</div>
          </div>
        ))}
      </div>

      {(pendingReviews > 0 || waiting > 0 || lowStock > 0) && (
        <div className="flex flex-wrap gap-2">
          {pendingReviews > 0 && <Link href="/admin/reviews" className="flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1.5 text-[10px] text-amber-800"><Star className="h-3 w-3" /> {fa(pendingReviews)} نظر منتشرنشده</Link>}
          {waiting > 0 && <Link href="/admin/waitlist" className="flex items-center gap-1 rounded-full bg-sky-50 px-3 py-1.5 text-[10px] text-sky-800"><Clock3 className="h-3 w-3" /> {fa(waiting)} نفر در لیست انتظار</Link>}
          {lowStock > 0 && <Link href="/admin/products" className="flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1.5 text-[10px] text-rose-800"><PackageOpen className="h-3 w-3" /> {fa(lowStock)} محصول کم‌موجود</Link>}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">برنامه امروز</h2>
            <Link href="/admin/bookings" className="flex items-center gap-1 text-[10px] text-primary">همه نوبت‌ها <ArrowLeft className="h-3 w-3" /></Link>
          </div>
          {todayBookings.length === 0 ? (
            <div className="mt-8 rounded-xl border border-dashed border-border p-6 text-center text-[11px] text-muted-foreground">امروز نوبتی ثبت نشده است.</div>
          ) : (
            <div className="mt-3 divide-y divide-border/50">
              {todayBookings.map((b) => (
                <div key={b.id} className="flex items-center gap-2 py-2.5">
                  <div className="w-10 text-center">
                    <div className="text-[10px] font-bold">{fa(minutesToTime(b.startMin))}</div>
                    <div className="text-[8px] text-muted-foreground">{fa(minutesToTime(b.endMin))}</div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[11px] font-medium">{b.customerName} <span className="text-[9px] text-muted-foreground">· {b.serviceName}</span></div>
                    <div className="mt-0.5 text-[9px] text-muted-foreground">{b.barberName} {b.checkedInAt ? "· پذیرش شده" : ""}</div>
                  </div>
                  <span className="hidden text-[10px] text-muted-foreground sm:block">{toman(b.priceToman - b.discountToman)}</span>
                  <BookingStatusActions id={b.id} status={b.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
          <h2 className="flex items-center gap-1 text-sm font-bold"><Scissors className="h-4 w-4 text-primary" /> عملکرد آرایشگران</h2>
          <div className="mt-3 space-y-2.5">
            {barberStats.slice(0, 6).map((s, i) => (
              <div key={s.id} className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-muted text-[9px] font-bold">{fa(i + 1)}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[10px] font-medium">{s.name}</div>
                  <div className="text-[8px] text-muted-foreground">{fa(s.count)} نوبت · امتیاز {fa(s.rating.toFixed(1))}</div>
                </div>
                <span className="text-[9px] font-semibold">{s.revenue ? toman(s.revenue) : "—"}</span>
              </div>
            ))}
            {!barberStats.length && <p className="text-[10px] text-muted-foreground">آرایشگری ثبت نشده.</p>}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1 text-sm font-bold"><CircleDollarSign className="h-4 w-4 text-primary" /> روند درآمد ۱۴ روز اخیر</h2>
            <Link href="/admin/reports" className="text-[10px] text-primary">گزارش کامل</Link>
          </div>
          <div className="mt-4">
            <RevenueBars data={revenueSeries.map((r) => ({ label: fa(Number(r.date.slice(8))), value: r.revenue }))} height={150} />
          </div>
        </div>
        <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
          <h2 className="text-sm font-bold">شلوغی ساعت‌های امروز</h2>
          <div className="mt-4">
            <RevenueBars data={hourlyDensity.map((h) => ({ label: h.hour, value: h.count * 2_500_000 }))} height={120} showValues={false} />
          </div>
          <div className="mt-4 space-y-2 border-t border-border/50 pt-3">
            <h3 className="text-[10px] font-bold text-muted-foreground">سهم خدمات</h3>
            {serviceShare.map((s) => (
              <ShareBar key={s.name} label={s.name} value={s.count} total={monthDone.length} color="bg-primary/80" />
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-1 text-sm font-bold"><ClipboardList className="h-4 w-4 text-primary" /> آخرین فعالیت‌ها</h2>
          <Link href="/admin/audit" className="text-[10px] text-primary">گزارش کامل</Link>
        </div>
        <div className="mt-3 divide-y divide-border/50">
          {auditLog.slice(0, 6).map((a) => (
            <div key={a.id} className="flex items-center gap-2 py-2">
              <span className="text-[9px] text-muted-foreground">{a.createdAt}</span>
              <span className="text-[10px]">{a.actor}</span>
              <span className="truncate text-[9px] text-muted-foreground">· {a.action} · {a.target}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

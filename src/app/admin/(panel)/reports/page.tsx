"use client";

import { useState } from "react";
import { Download, TrendingUp, Wallet } from "lucide-react";
import { DateFilter } from "@/components/admin/DateFilter";
import { RevenueBars, ShareBar } from "@/components/admin/RevenueBars";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { barbers, bookings, revenueSeries, services, waitlist } from "@/lib/data";
import { fa, formatJalali, minutesToTime, todayIso, toman } from "@/lib/utils";

export default function ReportsPage() {
  const [date, setDate] = useState(todayIso());
  const done = bookings.filter((b) => b.status === "DONE");

  const revenue = done.reduce((s, b) => s + Math.max(0, b.priceToman - b.discountToman), 0);
  const discounts = done.reduce((s, b) => s + b.discountToman, 0);
  const noShow = bookings.filter((b) => b.status === "NO_SHOW").length;
  const canceled = bookings.filter((b) => b.status === "CANCELED").length;

  const settlement = barbers
    .filter((b) => b.isActive)
    .map((b) => {
      const rows = done.filter((x) => x.barberName === b.name);
      const gross = rows.reduce((s, x) => s + Math.max(0, x.priceToman - x.discountToman), 0);
      const share = Math.round((gross * b.commissionPercent) / 100);
      return { name: b.name, count: rows.length, gross, percent: b.commissionPercent, share, net: gross - share };
    })
    .sort((a, b) => b.gross - a.gross);

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-black">گزارش و تسویه</h1>
          <p className="mt-1 text-[10px] text-muted-foreground">درآمد، سهم آرایشگران و گزارش‌های مالی شعبه.</p>
        </div>
        <div className="flex items-center gap-2">
          <DateFilter date={date} onChange={setDate} />
          <Button size="sm" variant="outline"><Download className="h-3.5 w-3.5" /> خروجی اکسل</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-border/60 bg-card p-3.5 shadow-sm">
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground"><TrendingUp className="h-3.5 w-3.5 text-emerald-500" /> درآمد ناخالص</div>
          <div className="mt-1 text-base font-black">{toman(revenue)}</div>
          <div className="mt-1 text-[8px] text-muted-foreground">۳۰ روز اخیر · {fa(done.length)} نوبت</div>
        </div>
        <div className="rounded-2xl border border-border/60 bg-card p-3.5 shadow-sm">
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground"><Wallet className="h-3.5 w-3.5 text-sky-500" /> کل تخفیف‌ها</div>
          <div className="mt-1 text-base font-black">{toman(discounts)}</div>
          <div className="mt-1 text-[8px] text-muted-foreground">کدهای تخفیف و باشگاه</div>
        </div>
        <div className="rounded-2xl border border-border/60 bg-card p-3.5 shadow-sm">
          <div className="text-[10px] text-muted-foreground">لغو و عدم حضور</div>
          <div className="mt-1 text-base font-black">{fa(canceled + noShow)}</div>
          <div className="mt-1 text-[8px] text-muted-foreground">{fa(canceled)} لغو · {fa(noShow)} عدم حضور</div>
        </div>
        <div className="rounded-2xl border border-border/60 bg-card p-3.5 shadow-sm">
          <div className="text-[10px] text-muted-foreground">نفرات در صف انتظار</div>
          <div className="mt-1 text-base font-black">{fa(waitlist.filter((w) => w.status === "WAITING").length)}</div>
          <div className="mt-1 text-[8px] text-muted-foreground">فرصت فروش بیشتر</div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm lg:col-span-2">
          <h2 className="text-sm font-bold">روند درآمد ۱۴ روز اخیر</h2>
          <div className="mt-4">
            <RevenueBars data={revenueSeries.map((r) => ({ label: fa(Number(r.date.slice(8))), value: r.revenue }))} height={180} />
          </div>
        </div>
        <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
          <h2 className="text-sm font-bold">سهم خدمات از نوبت‌ها</h2>
          <div className="mt-4 space-y-3">
            {services.slice(0, 6).map((s) => (
              <ShareBar key={s.id} label={s.name} value={done.filter((b) => b.serviceName === s.name).length} total={done.length} />
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
        <h2 className="flex items-center gap-1.5 text-sm font-bold"><Wallet className="h-4 w-4 text-primary" /> تسویه با آرایشگران</h2>
        <div className="mt-3">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>آرایشگر</TableHead>
                <TableHead>تعداد نوبت</TableHead>
                <TableHead>درآمد ناخالص</TableHead>
                <TableHead>درصد پورسانت</TableHead>
                <TableHead>سهم آرایشگر</TableHead>
                <TableHead>مانده قابل پرداخت</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {settlement.map((s) => (
                <TableRow key={s.name}>
                  <TableCell className="text-[11px] font-medium">{s.name}</TableCell>
                  <TableCell className="text-[10px]">{fa(s.count)} نوبت</TableCell>
                  <TableCell className="text-[10px] font-semibold">{toman(s.gross)}</TableCell>
                  <TableCell className="text-[10px]">{fa(s.percent)}٪</TableCell>
                  <TableCell className="text-[10px] text-amber-600">{toman(s.share)}</TableCell>
                  <TableCell className="text-[10px] font-bold text-emerald-600">{toman(s.net)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
        <h2 className="text-sm font-bold">جزئیات نوبت‌های انجام‌شده</h2>
        <div className="mt-3">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>کد</TableHead>
                <TableHead>تاریخ</TableHead>
                <TableHead>ساعت</TableHead>
                <TableHead>خدمت</TableHead>
                <TableHead>آرایشگر</TableHead>
                <TableHead>مبلغ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {done.slice(0, 10).map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="font-mono text-[10px] text-muted-foreground">{b.code}</TableCell>
                  <TableCell className="text-[9px]">{formatJalali(b.date, { withYear: false })}</TableCell>
                  <TableCell className="text-[9px]">{fa(minutesToTime(b.startMin))}</TableCell>
                  <TableCell className="text-[10px]">{b.serviceName}</TableCell>
                  <TableCell className="text-[10px]">{b.barberName}</TableCell>
                  <TableCell className="text-[10px] font-semibold">{toman(Math.max(0, b.priceToman - b.discountToman))}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}

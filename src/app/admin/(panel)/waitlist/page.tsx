"use client";

import { useState } from "react";
import { Bell, Check, ListOrdered, Phone, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { waitlist as seed } from "@/lib/data";
import { cn, fa, formatJalali } from "@/lib/utils";
import type { WaitlistDTO } from "@/lib/types";

const STATUS_META: Record<WaitlistDTO["status"], { label: string; badge: string }> = {
  WAITING: { label: "در انتظار", badge: "bg-amber-50 text-amber-700" },
  CALLED: { label: "تماس گرفته شد", badge: "bg-sky-50 text-sky-700" },
  BOOKED: { label: "نوبت گرفت", badge: "bg-emerald-50 text-emerald-700" },
  EXPIRED: { label: "منقضی", badge: "bg-neutral-100 text-neutral-500" }
};

export default function WaitlistPage() {
  const [rows, setRows] = useState<WaitlistDTO[]>(seed);
  const [toast, setToast] = useState<string | null>(null);

  function setStatus(id: string, status: WaitlistDTO["status"], msg: string) {
    setRows((prev) => prev.map((w) => (w.id === id ? { ...w, status } : w)));
    setToast(msg);
    setTimeout(() => setToast(null), 1800);
  }

  const waiting = rows.filter((w) => w.status === "WAITING").length;

  return (
    <div className="space-y-4" dir="rtl">
      <div>
        <h1 className="text-lg font-black">لیست انتظار و صف</h1>
        <p className="mt-1 text-[10px] text-muted-foreground">وقتی نوبتی لغو می‌شود، به‌صورت خودکار به نفر بعدی اطلاع داده می‌شود.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(["WAITING", "CALLED", "BOOKED", "EXPIRED"] as const).map((s) => (
          <div key={s} className="rounded-2xl border border-border/60 bg-card p-3.5 shadow-sm">
            <div className="text-base font-black">{fa(rows.filter((w) => w.status === s).length)}</div>
            <div className="mt-0.5 text-[10px] text-muted-foreground">{STATUS_META[s].label}</div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
        <div className="mb-3 flex items-center gap-1.5">
          <ListOrdered className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-bold">صف انتظار ({fa(waiting)} نفر فعال)</h2>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>مشتری</TableHead>
              <TableHead>خدمت درخواستی</TableHead>
              <TableHead>تاریخ ترجیحی</TableHead>
              <TableHead>ثبت‌شده در</TableHead>
              <TableHead>وضعیت</TableHead>
              <TableHead>عملیات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((w) => (
              <TableRow key={w.id} className={cn(w.status === "EXPIRED" && "opacity-50")}>
                <TableCell>
                  <div className="text-[11px] font-medium">{w.customerName}</div>
                  <div className="flex items-center gap-1 text-[9px] text-muted-foreground"><Phone className="h-2.5 w-2.5" /> {fa(w.phone)}</div>
                </TableCell>
                <TableCell className="text-[11px]">{w.serviceName}</TableCell>
                <TableCell className="text-[10px]">{formatJalali(w.preferredDate, { withYear: false })}</TableCell>
                <TableCell className="text-[9px] text-muted-foreground">{formatJalali(w.createdAt, { withYear: false })}</TableCell>
                <TableCell><Badge className={STATUS_META[w.status].badge}>{STATUS_META[w.status].label}</Badge></TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    {w.status === "WAITING" && (
                      <>
                        <Button size="sm" variant="outline" className="h-7 px-2 text-[9px]" onClick={() => setStatus(w.id, "CALLED", `برای ${w.customerName} پیامک ارسال شد`)}>
                          <Bell className="h-3 w-3" /> اطلاع‌رسانی
                        </Button>
                        <Button size="sm" className="h-7 px-2 text-[9px]" onClick={() => setStatus(w.id, "BOOKED", `${w.customerName} نوبت گرفت`)}>
                          <Check className="h-3 w-3" /> تبدیل به نوبت
                        </Button>
                      </>
                    )}
                    {w.status === "CALLED" && (
                      <Button size="sm" className="h-7 px-2 text-[9px]" onClick={() => setStatus(w.id, "BOOKED", `${w.customerName} نوبت گرفت`)}>
                        <Check className="h-3 w-3" /> تبدیل به نوبت
                      </Button>
                    )}
                    {(w.status === "WAITING" || w.status === "CALLED") && (
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-[9px] text-rose-500" onClick={() => setStatus(w.id, "EXPIRED", "از صف حذف شد")}>
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-primary px-5 py-3 text-xs text-primary-foreground shadow-soft animate-pop">
          {toast}
        </div>
      )}
    </div>
  );
}

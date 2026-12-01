"use client";

import { ClipboardList, Download, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { auditLog } from "@/lib/data";

const KINDS: Record<string, string> = {
  "تغییر وضعیت نوبت": "bg-sky-50 text-sky-700",
  "ثبت نوبت جدید": "bg-emerald-50 text-emerald-700",
  "انتشار نظر": "bg-amber-50 text-amber-700",
  "یادآوری پیامکی": "bg-violet-50 text-violet-700",
  "ویرایش خدمت": "bg-orange-50 text-orange-700",
  "انصراف از نوبت": "bg-rose-50 text-rose-700",
  "ایجاد کد تخفیف": "bg-brass-soft text-brass-deep"
};

export default function AuditPage() {
  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-black">گزارش رویدادها</h1>
          <p className="mt-1 text-[10px] text-muted-foreground">تاریخچه کامل عملیات انجام‌شده در پنل مدیریت.</p>
        </div>
        <div className="flex items-center gap-2">
          <Select className="h-9 w-[150px] text-[11px]" defaultValue="ALL">
            <option value="ALL">همه رویدادها</option>
            <option value="BOOKING">نوبت‌ها</option>
            <option value="FINANCE">مالی</option>
            <option value="SETTINGS">تنظیمات</option>
          </Select>
          <Button size="sm" variant="outline"><Download className="h-3.5 w-3.5" /> خروجی</Button>
        </div>
      </div>

      <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
        <div className="mb-3 flex items-center gap-1.5">
          <ClipboardList className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-bold">{auditLog.length} رویداد ثبت‌شده</h2>
          <Filter className="mr-auto h-3.5 w-3.5 text-muted-foreground" />
        </div>
        <div className="divide-y divide-border/50">
          {auditLog.map((a) => (
            <div key={a.id} className="flex flex-wrap items-center gap-2 py-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-[10px] font-bold">{a.actor.slice(0, 1)}</span>
              <div className="min-w-0 flex-1">
                <div className="text-[11px]">
                  <span className="font-bold">{a.actor}</span>
                  <span className="text-muted-foreground"> · {a.action}</span>
                </div>
                <div className="mt-0.5 truncate text-[9px] text-muted-foreground">{a.target}</div>
              </div>
              <span className={"rounded-full px-2.5 py-1 text-[8px] " + (KINDS[a.action] ?? "bg-muted text-muted-foreground")}>{a.action}</span>
              <span className="w-16 text-left text-[9px] text-muted-foreground">{a.createdAt}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

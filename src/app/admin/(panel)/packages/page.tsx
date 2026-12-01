"use client";

import { useState } from "react";
import { CalendarDays, Pencil, Plus, Ticket, Trash2, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { packages as seed } from "@/lib/data";
import { fa, toman } from "@/lib/utils";
import type { PackageDTO } from "@/lib/types";

export default function PackagesPage() {
  const [rows, setRows] = useState<PackageDTO[]>(seed);
  const [editing, setEditing] = useState<PackageDTO | null>(null);

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setRows((prev) => (prev.some((p) => p.id === editing.id) ? prev.map((p) => (p.id === editing.id ? editing : p)) : [...prev, editing]));
    setEditing(null);
  }

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-black">پکیج‌ها و اشتراک‌ها</h1>
          <p className="mt-1 text-[10px] text-muted-foreground">پکیج‌های چندجلسه‌ای برای افزایش وفاداری و فروش پیش‌پرداخت.</p>
        </div>
        <Button size="sm" onClick={() => setEditing({ id: "pk" + (rows.length + 1), name: "", sessions: 4, priceToman: 0, validityDays: 30, soldCount: 0, isActive: true })}>
          <Plus className="h-3.5 w-3.5" /> پکیج جدید
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((p) => (
          <div key={p.id} className={"rounded-2xl border border-border/60 bg-card p-4 shadow-sm " + (!p.isActive && "opacity-50")}>
            <div className="flex items-start justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brass-soft text-brass-deep">
                <Ticket className="h-5 w-5" />
              </div>
              <Badge className={p.isActive ? "bg-emerald-50 text-emerald-700" : "bg-neutral-100 text-neutral-500"}>
                {p.isActive ? "فعال" : "غیرفعال"}
              </Badge>
            </div>
            <h3 className="mt-3 text-[12px] font-bold leading-6">{p.name}</h3>
            <div className="mt-3 rounded-xl bg-muted/50 px-3 py-2.5">
              <div className="text-sm font-black text-primary">{toman(p.priceToman)}</div>
              <div className="mt-0.5 text-[8px] text-muted-foreground">
                هر جلسه {toman(Math.round(p.priceToman / p.sessions))} · صرفه‌جویی {fa(Math.round((1 - p.priceToman / (p.sessions * 180_000)) * 100))}٪
              </div>
            </div>
            <div className="mt-3 flex items-center gap-3 text-[9px] text-muted-foreground">
              <span className="flex items-center gap-1"><CalendarDays className="h-3 w-3" /> {fa(p.validityDays)} روز اعتبار</span>
              <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {fa(p.sessions)} جلسه</span>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-border/50 pt-3">
              <div>
                <div className="text-[11px] font-bold">{fa(p.soldCount)} فروش</div>
                <div className="text-[8px] text-muted-foreground">درآمد {toman(p.soldCount * p.priceToman)}</div>
              </div>
              <div className="flex gap-1">
                <Button size="sm" variant="outline" className="h-7 px-2 text-[9px]" onClick={() => setEditing(p)}><Pencil className="h-3 w-3" /> ویرایش</Button>
                <Button size="sm" variant="ghost" className="h-7 px-2 text-[9px] text-rose-500" onClick={() => setRows((prev) => prev.filter((x) => x.id !== p.id))}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Dialog open={!!editing} onClose={() => setEditing(null)}>
        <DialogHeader>
          <DialogTitle>ویرایش پکیج</DialogTitle>
          <DialogDescription>شرایط پکیج را تنظیم کنید.</DialogDescription>
        </DialogHeader>
        {editing && (
          <form onSubmit={save} className="space-y-3">
            <div>
              <label className="mb-1 block text-[10px] text-muted-foreground">نام پکیج</label>
              <Input required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-[10px] text-muted-foreground">تعداد جلسه</label>
                <Input type="number" required value={editing.sessions} onChange={(e) => setEditing({ ...editing, sessions: Number(e.target.value) })} />
              </div>
              <div>
                <label className="mb-1 block text-[10px] text-muted-foreground">قیمت (تومان)</label>
                <Input type="number" required value={editing.priceToman} onChange={(e) => setEditing({ ...editing, priceToman: Number(e.target.value) })} />
              </div>
              <div>
                <label className="mb-1 block text-[10px] text-muted-foreground">اعتبار (روز)</label>
                <Input type="number" required value={editing.validityDays} onChange={(e) => setEditing({ ...editing, validityDays: Number(e.target.value) })} />
              </div>
            </div>
            <Button type="submit" className="w-full">ذخیره</Button>
          </form>
        )}
      </Dialog>
    </div>
  );
}

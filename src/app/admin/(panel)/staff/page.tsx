"use client";

import { useState } from "react";
import { Award, CalendarDays, Pencil, Phone, Plus, Star, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { barbers as seed, bookings, branches, services } from "@/lib/data";
import { fa, toman } from "@/lib/utils";
import type { BarberDTO } from "@/lib/types";

export default function StaffPage() {
  const [rows, setRows] = useState<BarberDTO[]>(seed);
  const [editing, setEditing] = useState<BarberDTO | null>(null);

  const done = bookings.filter((b) => b.status === "DONE");

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setRows((prev) => (prev.some((b) => b.id === editing.id) ? prev.map((b) => (b.id === editing.id ? editing : b)) : [...prev, editing]));
    setEditing(null);
  }

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-black">آرایشگران</h1>
          <p className="mt-1 text-[10px] text-muted-foreground">تیم، پورسانت، تخصص و عملکرد هر آرایشگر.</p>
        </div>
        <Button size="sm" onClick={() => setEditing({ id: "br" + (rows.length + 1), name: "", title: "آرایشگر", phone: "", photoUrl: null, commissionPercent: 30, specialty: "", rating: 5, isActive: true, branchId: branches[0].id })}>
          <Plus className="h-3.5 w-3.5" /> آرایشگر جدید
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((b) => {
          const rowsB = done.filter((x) => x.barberName === b.name);
          const revenue = rowsB.reduce((s, x) => s + Math.max(0, x.priceToman - x.discountToman), 0);
          return (
            <div key={b.id} className={"rounded-2xl border border-border/60 bg-card p-4 shadow-sm " + (!b.isActive && "opacity-50")}>
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-base font-bold text-primary-foreground">
                  {b.name.replace("آقا ", "").slice(0, 1)}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-[12px] font-bold">{b.name}</h3>
                  <p className="text-[9px] text-muted-foreground">{b.title}</p>
                </div>
                <Badge className={b.isActive ? "bg-emerald-50 text-emerald-700" : "bg-neutral-100 text-neutral-500"}>
                  {b.isActive ? "فعال" : "غیرفعال"}
                </Badge>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Badge variant="outline"><Award className="h-2.5 w-2.5" /> {b.specialty}</Badge>
                <Badge variant="brass"><Star className="h-2.5 w-2.5 fill-current" /> {fa(b.rating.toFixed(1))}</Badge>
                <Badge variant="outline">پورسانت {fa(b.commissionPercent)}٪</Badge>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border/50 pt-3 text-center">
                <div>
                  <div className="text-[11px] font-bold">{fa(rowsB.length)}</div>
                  <div className="text-[8px] text-muted-foreground">نوبت انجام‌شده</div>
                </div>
                <div>
                  <div className="text-[11px] font-bold">{toman(revenue)}</div>
                  <div className="text-[8px] text-muted-foreground">درآمد</div>
                </div>
                <div>
                  <div className="text-[11px] font-bold">{toman(Math.round(revenue * b.commissionPercent / 100))}</div>
                  <div className="text-[8px] text-muted-foreground">سهم آرایشگر</div>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-1">
                <Button size="sm" variant="outline" className="h-7 flex-1 text-[9px]" onClick={() => setEditing(b)}><Pencil className="h-3 w-3" /> ویرایش</Button>
                <Button size="sm" variant="outline" className="h-7 flex-1 text-[9px]"><CalendarDays className="h-3 w-3" /> برنامه</Button>
                <Button size="sm" variant="ghost" className="h-7 px-2 text-[9px]"><Phone className="h-3 w-3" /></Button>
              </div>
            </div>
          );
        })}
      </div>

      <Dialog open={!!editing} onClose={() => setEditing(null)}>
        <DialogHeader>
          <DialogTitle>ویرایش آرایشگر</DialogTitle>
          <DialogDescription>اطلاعات تیم را به‌روز کنید.</DialogDescription>
        </DialogHeader>
        {editing && (
          <form onSubmit={save} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[10px] text-muted-foreground">نام</label>
                <Input required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-[10px] text-muted-foreground">موبایل</label>
                <Input required value={editing.phone} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[10px] text-muted-foreground">عنوان</label>
              <Input value={editing.title ?? ""} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[10px] text-muted-foreground">تخصص</label>
                <Input value={editing.specialty} onChange={(e) => setEditing({ ...editing, specialty: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-[10px] text-muted-foreground">پورسانت (٪)</label>
                <Input type="number" value={editing.commissionPercent} onChange={(e) => setEditing({ ...editing, commissionPercent: Number(e.target.value) })} />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[10px] text-muted-foreground">شعبه</label>
              <Select value={editing.branchId} onChange={(e) => setEditing({ ...editing, branchId: e.target.value })}>
                {branches.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </Select>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-muted/50 px-3 py-2.5 text-[10px]">
              <TrendingUp className="h-3.5 w-3.5 text-primary" />
              خدمات قابل ارائه: {services.slice(0, 3).map((s) => s.name).join("، ")} و ...
            </div>
            <Button type="submit" className="w-full">ذخیره</Button>
          </form>
        )}
      </Dialog>
    </div>
  );
}

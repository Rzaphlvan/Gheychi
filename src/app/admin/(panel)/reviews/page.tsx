"use client";

import { useState } from "react";
import { Check, Eye, EyeOff, Star, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { reviews as seed } from "@/lib/data";
import { fa, formatJalali } from "@/lib/utils";
import type { ReviewDTO } from "@/lib/types";

function Stars({ n }: { n: number }) {
  return (
    <span className="flex items-center gap-0.5">
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} className={"h-3 w-3 " + (i < n ? "fill-amber-400 text-amber-400" : "text-neutral-300")} />
      ))}
    </span>
  );
}

export default function ReviewsPage() {
  const [rows, setRows] = useState<ReviewDTO[]>(seed);
  const [filter, setFilter] = useState("ALL");

  const filtered = rows.filter((r) => (filter === "ALL" ? true : filter === "PENDING" ? !r.isPublished : r.isPublished));
  const avg = rows.length ? (rows.reduce((s, r) => s + r.rating, 0) / rows.length).toFixed(1) : "—";

  function togglePublish(id: string) {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, isPublished: !r.isPublished } : r)));
  }

  return (
    <div className="space-y-4" dir="rtl">
      <div>
        <h1 className="text-lg font-black">نظرات</h1>
        <p className="mt-1 text-[10px] text-muted-foreground">نظرات مشتریان را بررسی و منتشر کنید.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-border/60 bg-card p-3.5 shadow-sm">
          <div className="flex items-center gap-1 text-base font-black">{fa(avg)} <Star className="h-4 w-4 fill-amber-400 text-amber-400" /></div>
          <div className="mt-0.5 text-[10px] text-muted-foreground">میانگین امتیاز</div>
        </div>
        <div className="rounded-2xl border border-border/60 bg-card p-3.5 shadow-sm">
          <div className="text-base font-black">{fa(rows.length)}</div>
          <div className="mt-0.5 text-[10px] text-muted-foreground">کل نظرات</div>
        </div>
        <div className="rounded-2xl border border-border/60 bg-card p-3.5 shadow-sm">
          <div className="text-base font-black text-amber-600">{fa(rows.filter((r) => !r.isPublished).length)}</div>
          <div className="mt-0.5 text-[10px] text-muted-foreground">در انتظار انتشار</div>
        </div>
        <div className="rounded-2xl border border-border/60 bg-card p-3.5 shadow-sm">
          <div className="text-base font-black text-emerald-600">{fa(rows.filter((r) => r.rating >= 4).length)}</div>
          <div className="mt-0.5 text-[10px] text-muted-foreground">رضایت ۴ به بالا</div>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {[
          { value: "ALL", label: "همه" },
          { value: "PENDING", label: "در انتظار انتشار" },
          { value: "PUBLISHED", label: "منتشرشده" }
        ].map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setFilter(f.value)}
            className={"rounded-full px-3.5 py-1.5 text-[10px] transition-colors " + (filter === f.value ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/70")}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.map((r) => (
          <div key={r.id} className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brass-soft text-[11px] font-bold text-brass-deep">{r.customerName.slice(0, 1)}</span>
                <div>
                  <div className="text-[11px] font-bold">{r.customerName}</div>
                  <div className="text-[9px] text-muted-foreground">برای {r.barberName} · {formatJalali(r.createdAt, { withYear: false })}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Stars n={r.rating} />
                <Badge className={r.isPublished ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}>
                  {r.isPublished ? "منتشرشده" : "در انتظار"}
                </Badge>
              </div>
            </div>
            <p className="mt-3 rounded-xl bg-muted/40 px-3 py-2.5 text-[11px] leading-6 text-muted-foreground">{r.text}</p>
            <div className="mt-3 flex items-center gap-1">
              <Button size="sm" variant={r.isPublished ? "outline" : "default"} className="h-8 px-3 text-[10px]" onClick={() => togglePublish(r.id)}>
                {r.isPublished ? <><EyeOff className="h-3 w-3" /> عدم انتشار</> : <><Check className="h-3 w-3" /> انتشار</>}
              </Button>
              <Button size="sm" variant="ghost" className="h-8 px-3 text-[10px]"><Eye className="h-3 w-3" /> مشاهده نوبت</Button>
              <Button size="sm" variant="ghost" className="h-8 px-3 text-[10px] text-rose-500" onClick={() => setRows((prev) => prev.filter((x) => x.id !== r.id))}>
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          </div>
        ))}
        {!filtered.length && (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center text-[11px] text-muted-foreground">نظری با این فیلتر یافت نشد.</div>
        )}
      </div>
    </div>
  );
}

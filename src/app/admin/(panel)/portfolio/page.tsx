"use client";

import { useState } from "react";
import { Heart, Images, Plus, Share2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { gallery } from "@/lib/data";
import { fa } from "@/lib/utils";

const FILTERS = ["همه", "فید", "کلاسیک", "ریش", "رنگ"];

export default function PortfolioPage() {
  const [filter, setFilter] = useState("همه");
  const [liked, setLiked] = useState<Record<string, boolean>>({});

  const items = gallery.filter((g) => {
    if (filter === "همه") return true;
    if (filter === "فید") return g.style.toLowerCase().includes("fade") || g.title.includes("فید");
    if (filter === "کلاسیک") return g.title.includes("کلاسیک") || g.title.includes("پومپادور");
    if (filter === "ریش") return g.title.includes("ریش");
    return false;
  });

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-black">گالری و نمونه‌کار</h1>
          <p className="mt-1 text-[10px] text-muted-foreground">نمونه‌کارهای تیم را منتشر کنید تا مشتریان هنگام رزرو ببینند.</p>
        </div>
        <Button size="sm"><Plus className="h-3.5 w-3.5" /> افزودن نمونه‌کار</Button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={"rounded-full px-3.5 py-1.5 text-[10px] transition-colors " + (filter === f ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/70")}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((g) => (
          <div key={g.id} className="group overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm">
            <div className="relative flex aspect-square items-center justify-center" style={{ backgroundColor: g.color + "22" }}>
              <span className="text-4xl transition-transform group-hover:scale-110">✂️</span>
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/50 to-transparent p-2">
                <button
                  type="button"
                  onClick={() => setLiked((p) => ({ ...p, [g.id]: !p[g.id] }))}
                  className={"flex items-center gap-1 rounded-full px-2 py-1 text-[9px] " + (liked[g.id] ? "bg-rose-500 text-white" : "bg-card/80 text-rose-500")}
                >
                  <Heart className={"h-3 w-3 " + (liked[g.id] && "fill-current")} /> {fa(g.likes + (liked[g.id] ? 1 : 0))}
                </button>
                <button type="button" className="rounded-full bg-card/80 p-1.5 text-muted-foreground"><Share2 className="h-3 w-3" /></button>
              </div>
            </div>
            <div className="p-3">
              <h3 className="text-[11px] font-bold">{g.title}</h3>
              <div className="mt-1 flex items-center justify-between">
                <Badge variant="outline">{g.style}</Badge>
                <span className="text-[8px] text-muted-foreground">{g.barberName}</span>
              </div>
            </div>
          </div>
        ))}
        <button type="button" className="flex min-h-[180px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary">
          <Images className="h-6 w-6" />
          <span className="text-[10px]">افزودن تصویر</span>
        </button>
      </div>
    </div>
  );
}

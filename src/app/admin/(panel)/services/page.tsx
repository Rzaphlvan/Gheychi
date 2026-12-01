"use client";

import { useState } from "react";
import { Clock3, Pencil, Plus, Scissors, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { services as seed } from "@/lib/data";
import { fa, toman } from "@/lib/utils";
import type { ServiceDTO } from "@/lib/types";

const CATEGORIES = ["همه", "مو", "ریش", "ترکیبی", "ماساژ"];

export default function ServicesPage() {
  const [rows, setRows] = useState<ServiceDTO[]>(seed);
  const [cat, setCat] = useState("همه");
  const [editing, setEditing] = useState<ServiceDTO | null>(null);
  const [creating, setCreating] = useState(false);

  const filtered = rows.filter((s) => (cat === "همه" ? true : s.category === cat));

  function toggle(id: string) {
    setRows((prev) => prev.map((s) => (s.id === id ? { ...s, isActive: !s.isActive } : s)));
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (editing) {
      setRows((prev) => prev.map((s) => (s.id === editing.id ? editing : s)));
    } else {
      const id = "s" + (rows.length + 1);
      setRows((prev) => [...prev, { ...editing!, id }]);
    }
    setEditing(null);
    setCreating(false);
  }

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-black">خدمات</h1>
          <p className="mt-1 text-[10px] text-muted-foreground">قیمت، مدت و دسته‌بندی خدمات سلمانی را مدیریت کنید.</p>
        </div>
        <Button size="sm" onClick={() => { setEditing({ id: "", name: "", category: "مو", durationMin: 30, priceToman: 0, color: "#c2884a", description: "", isActive: true }); setCreating(true); }}>
          <Plus className="h-3.5 w-3.5" /> خدمت جدید
        </Button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={"rounded-full px-3.5 py-1.5 text-[10px] transition-colors " + (cat === c ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/70")}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((s) => (
          <div key={s.id} className={"rounded-2xl border border-border/60 bg-card p-4 shadow-sm transition-opacity " + (!s.isActive && "opacity-50")}>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl text-white" style={{ backgroundColor: s.color }}>
                  <Scissors className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-[12px] font-bold">{s.name}</h3>
                  <Badge variant="outline" className="mt-1">{s.category}</Badge>
                </div>
              </div>
              <button type="button" onClick={() => toggle(s.id)} className={"h-5 w-9 rounded-full p-0.5 transition-colors " + (s.isActive ? "bg-emerald-400" : "bg-neutral-300")} aria-label="فعال/غیرفعال">
                <span className={"block h-4 w-4 rounded-full bg-card transition-transform " + (s.isActive ? "translate-x-0" : "-translate-x-4")} />
              </button>
            </div>
            <p className="mt-2 line-clamp-2 text-[9px] leading-5 text-muted-foreground">{s.description}</p>
            <div className="mt-3 flex items-center justify-between border-t border-border/50 pt-3">
              <div>
                <div className="text-[11px] font-bold">{toman(s.priceToman)}</div>
                <div className="mt-0.5 flex items-center gap-1 text-[8px] text-muted-foreground"><Clock3 className="h-2.5 w-2.5" /> {fa(s.durationMin)} دقیقه</div>
              </div>
              <div className="flex gap-1">
                <Button size="sm" variant="outline" className="h-7 px-2 text-[9px]" onClick={() => { setEditing(s); setCreating(false); }}>
                  <Pencil className="h-3 w-3" /> ویرایش
                </Button>
                <Button size="sm" variant="ghost" className="h-7 px-2 text-[9px] text-rose-500" onClick={() => setRows((prev) => prev.filter((x) => x.id !== s.id))}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Dialog open={!!editing} onClose={() => setEditing(null)}>
        <DialogHeader>
          <DialogTitle>{creating ? "خدمت جدید" : "ویرایش خدمت"}</DialogTitle>
          <DialogDescription>اطلاعات خدمت را ویرایش کنید.</DialogDescription>
        </DialogHeader>
        {editing && (
          <form onSubmit={save} className="space-y-3">
            <div>
              <label className="mb-1 block text-[10px] text-muted-foreground">نام خدمت</label>
              <Input required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[10px] text-muted-foreground">دسته‌بندی</label>
                <Select value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })}>
                  {CATEGORIES.filter((c) => c !== "همه").map((c) => <option key={c} value={c}>{c}</option>)}
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-[10px] text-muted-foreground">رنگ</label>
                <Input type="color" value={editing.color} onChange={(e) => setEditing({ ...editing, color: e.target.value })} className="h-11 p-1" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[10px] text-muted-foreground">قیمت (تومان)</label>
                <Input type="number" required value={editing.priceToman} onChange={(e) => setEditing({ ...editing, priceToman: Number(e.target.value) })} />
              </div>
              <div>
                <label className="mb-1 block text-[10px] text-muted-foreground">مدت (دقیقه)</label>
                <Input type="number" required value={editing.durationMin} onChange={(e) => setEditing({ ...editing, durationMin: Number(e.target.value) })} />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[10px] text-muted-foreground">توضیحات</label>
              <Textarea value={editing.description ?? ""} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
            </div>
            <Button type="submit" className="w-full">ذخیره</Button>
          </form>
        )}
      </Dialog>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Clock3, Pencil, Plus, RefreshCw, Scissors } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { apiGet, apiPost, errorMessage } from "@/lib/api-client";
import { fa, toman } from "@/lib/utils";

type Service = {
  id: string; name: string; category: string; durationMin: number;
  basePrice: number; active: boolean; description: string;
};

const EMPTY: Service = { id: "", name: "", category: "مو", durationMin: 30, basePrice: 0, active: true, description: "" };

export default function ServicesPage() {
  const [rows, setRows] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("ALL");
  const [editing, setEditing] = useState<Service | null>(null);
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiGet<{ services: Service[] }>("/api/v1/platform");
      const unique = new Map<string, Service>();
      for (const row of data.services || []) {
        if (!unique.has(row.id)) unique.set(row.id, { ...row, basePrice: Number(row.basePrice) });
      }
      setRows(Array.from(unique.values()));
    } catch (reason) {
      setError(errorMessage(reason, "فهرست خدمات دریافت نشد."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const categories = useMemo(() => Array.from(new Set(rows.map((row) => row.category).filter(Boolean))), [rows]);
  const filtered = rows
    .filter((row) => (category === "ALL" ? true : row.category === category))
    .filter((row) => (query ? row.name.includes(query) || row.category.includes(query) : true));

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError("");
    try {
      if (creating) {
        await apiPost("/api/v1/platform", {
          type: "service", name: editing.name, category: editing.category,
          durationMin: editing.durationMin, basePrice: editing.basePrice, description: editing.description
        });
      } else {
        await apiPost("/api/v1/platform", {
          type: "serviceUpdate", serviceId: editing.id, name: editing.name, category: editing.category,
          durationMin: editing.durationMin, basePrice: editing.basePrice, active: editing.active, description: editing.description
        });
      }
      setEditing(null);
      setCreating(false);
      await load();
    } catch (reason) {
      setError(errorMessage(reason, "ذخیره خدمت انجام نشد."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4" dir="rtl">
      <PageHeader
        title="خدمات و قیمت"
        description="خدمتی که در نوبت‌ها استفاده می‌شود را این‌جا تعریف کنید. نام، مدت و قیمت این صفحه در رزرو واقعی اثر دارد."
        actions={
          <>
            <Button size="sm" variant="outline" onClick={() => void load()} disabled={loading}>
              <RefreshCw className={loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} /> تازه‌سازی
            </Button>
            <Button size="sm" onClick={() => { setEditing({ ...EMPTY }); setCreating(true); }}>
              <Plus className="h-3.5 w-3.5" /> خدمت جدید
            </Button>
          </>
        }
      />

      {error ? <p role="alert" className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p> : null}

      <div className="flex flex-wrap items-center gap-2">
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="جستجوی نام خدمت…" className="h-9 w-56 text-xs" />
        <Select value={category} onChange={(event) => setCategory(event.target.value)} className="h-9 w-40 text-xs">
          <option value="ALL">همه دسته‌ها</option>
          {categories.map((item) => <option key={item} value={item}>{item}</option>)}
        </Select>
        <span className="text-[11px] text-muted-foreground">{fa(filtered.length)} خدمت</span>
      </div>

      <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
        {loading ? (
          <div className="space-y-2" aria-busy="true">{[1, 2, 3, 4].map((item) => <div key={item} className="h-12 animate-pulse rounded-xl bg-muted" />)}</div>
        ) : filtered.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">خدمتی با این فیلتر پیدا نشد.</p>
        ) : (
          <div className="divide-y divide-border/50">
            {filtered.map((row) => (
              <div key={row.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Scissors className="h-4 w-4" aria-hidden="true" /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold">{row.name}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-[10px] text-muted-foreground">
                    <Clock3 className="h-3 w-3 shrink-0" aria-hidden="true" /> {fa(row.durationMin)} دقیقه
                    {row.description ? <span className="truncate">· {row.description}</span> : null}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-semibold tabular-nums">{toman(row.basePrice)}</span>
                <div className="flex w-full items-center gap-2 sm:w-auto">
                  <Badge variant="outline">{row.category || "بدون دسته"}</Badge>
                  <Badge variant={row.active ? "success" : "secondary"}>{row.active ? "فعال" : "غیرفعال"}</Badge>
                  <Button size="sm" variant="outline" className="mr-auto h-8 px-3 text-[10px] sm:mr-0" onClick={() => { setEditing({ ...row }); setCreating(false); }}>
                    <Pencil className="h-3 w-3" /> ویرایش
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={editing !== null} onClose={() => { if (!saving) { setEditing(null); setCreating(false); } }}>
        {editing ? (
          <>
            <DialogHeader>
              <DialogTitle>{creating ? "خدمت جدید" : "ویرایش خدمت"}</DialogTitle>
              <DialogDescription>این اطلاعات در فهرست رزرو به مشتری نشان داده می‌شود.</DialogDescription>
            </DialogHeader>
            <form onSubmit={save} className="space-y-3">
              <label className="block space-y-1 text-xs text-muted-foreground">
                <span>نام خدمت</span>
                <Input required minLength={2} value={editing.name} onChange={(event) => setEditing({ ...editing, name: event.target.value })} />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs text-muted-foreground">
                  <span>دسته‌بندی</span>
                  <Input value={editing.category} onChange={(event) => setEditing({ ...editing, category: event.target.value })} />
                </label>
                <label className="block space-y-1 text-xs text-muted-foreground">
                  <span>مدت (دقیقه)</span>
                  <Input type="number" min={5} max={600} required value={editing.durationMin} onChange={(event) => setEditing({ ...editing, durationMin: Number(event.target.value) })} />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs text-muted-foreground">
                  <span>قیمت پایه (تومان)</span>
                  <Input type="number" min={0} required value={editing.basePrice} onChange={(event) => setEditing({ ...editing, basePrice: Number(event.target.value) })} />
                </label>
                <label className="block space-y-1 text-xs text-muted-foreground">
                  <span>وضعیت</span>
                  <Select value={editing.active ? "1" : "0"} onChange={(event) => setEditing({ ...editing, active: event.target.value === "1" })}>
                    <option value="1">فعال</option>
                    <option value="0">غیرفعال</option>
                  </Select>
                </label>
              </div>
              <label className="block space-y-1 text-xs text-muted-foreground">
                <span>توضیح (اختیاری)</span>
                <Textarea value={editing.description} onChange={(event) => setEditing({ ...editing, description: event.target.value })} />
              </label>
              <Button type="submit" className="w-full" disabled={saving}>{saving ? "در حال ذخیره…" : "ذخیره"}</Button>
            </form>
          </>
        ) : null}
      </Dialog>
    </div>
  );
}

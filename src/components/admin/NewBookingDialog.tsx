"use client";

import { FormEvent, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function NewBookingDialog({ onCreated }: { onCreated?: (name: string) => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [services, setServices] = useState<any[]>([]);
  const [barbers, setBarbers] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [slots, setSlots] = useState<any[]>([]);
  const [branchId, setBranchId] = useState("branch_tehran");
  async function show() {
    setError(""); setOpen(true);
    try {
      const token = localStorage.getItem("gheychi_session") || "";
      const currentBranch = localStorage.getItem("gheychi_branch") || "branch_tehran";
      setBranchId(currentBranch);
      const response = await fetch(`/api/v1/catalog?branchId=${encodeURIComponent(currentBranch)}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "فهرست خدمات بارگیری نشد.");
      setServices(data.services || []); setBarbers(data.barbers || []); setBranches(data.branches || []); setSlots([]);
    } catch (e) { setError(e instanceof Error ? e.message : "فهرست خدمات بارگیری نشد."); }
  }
  async function loadSlots(form: HTMLFormElement | null) {
    if (!form) return;
    const values = new FormData(form);
    const date = String(values.get("date") || "");
    const barberId = String(values.get("barberId") || "");
    const serviceId = String(values.get("serviceId") || "");
    if (!date || !barberId || !serviceId) { setSlots([]); return; }
    try {
      const token = localStorage.getItem("gheychi_session") || "";
      const response = await fetch(`/api/v1/availability?organizationId=org_demo&salonId=salon_demo&branchId=${encodeURIComponent(branchId)}&barberId=${encodeURIComponent(barberId)}&serviceId=${encodeURIComponent(serviceId)}&date=${encodeURIComponent(date)}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "زمان‌های آزاد بارگیری نشدند.");
      setSlots(data.slots || []);
      if (data.closed) setError(data.reason || "این شعبه در این روز تعطیل است.");
    } catch (e) { setError(e instanceof Error ? e.message : "زمان‌های آزاد بارگیری نشدند."); setSlots([]); }
  }
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    const payload = { organizationId: "org_demo", salonId: "salon_demo", branchId, barberId: form.get("barberId"), serviceId: form.get("serviceId"), date: form.get("date"), startMin: timeMinutes(String(form.get("time"))), customerName: form.get("customerName"), phone: form.get("phone"), note: form.get("note"), source: "WALK_IN" };
    try {
      const token = localStorage.getItem("gheychi_session") || "";
      const response = await fetch("/api/v1/bookings", { method: "POST", headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), "x-branch-id": branchId }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "رزرو ثبت نشد.");
      onCreated?.(String(form.get("customerName"))); setOpen(false);
    } catch (e) { setError(e instanceof Error ? e.message : "رزرو ثبت نشد."); }
    finally { setBusy(false); }
  }
  return <>
    <Button size="sm" onClick={() => void show()}><Plus className="h-3.5 w-3.5"/> نوبت جدید</Button>
    {open && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="new-booking-title" dir="rtl" className="w-full max-w-lg rounded-2xl border border-border bg-card p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between"><h2 id="new-booking-title" className="font-bold">ثبت نوبت حضوری</h2><button type="button" aria-label="بستن" onClick={() => setOpen(false)} className="rounded-lg px-2 py-1 text-muted-foreground hover:bg-muted">×</button></div>
        <form onSubmit={create} className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-[10px] text-muted-foreground">شعبه<select value={branchId} onChange={async (e) => { setBranchId(e.target.value); setSlots([]); try { const token = localStorage.getItem("gheychi_session") || ""; const r = await fetch(`/api/v1/catalog?branchId=${encodeURIComponent(e.target.value)}`, {headers: token ? {Authorization:`Bearer ${token}`} : {}}); const d = await r.json(); if (!r.ok) throw new Error(d.error || "فهرست به‌روز نشد."); setServices(d.services || []); setBarbers(d.barbers || []); } catch (reason) { setError(reason instanceof Error ? reason.message : "فهرست به‌روز نشد."); } }} className="h-10 w-full rounded-xl border border-border bg-card px-3 text-xs text-foreground">{branches.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          <label className="space-y-1 text-[10px] text-muted-foreground">خدمت<select name="serviceId" required className="h-10 w-full rounded-xl border border-border bg-card px-3 text-xs text-foreground" onChange={(e) => { setSlots([]); const form = e.currentTarget.form; if (form) void loadSlots(form); }}>{services.map((x) => <option key={x.id} value={x.id}>{x.name} · {x.priceToman}</option>)}</select></label>
          <label className="space-y-1 text-[10px] text-muted-foreground">آرایشگر<select name="barberId" required className="h-10 w-full rounded-xl border border-border bg-card px-3 text-xs text-foreground" onChange={(e) => { setSlots([]); const form = e.currentTarget.form; if (form) void loadSlots(form); }}>{barbers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          <label className="space-y-1 text-[10px] text-muted-foreground">تاریخ<Input name="date" type="date" required min={tehranToday()} className="h-10 text-xs" onChange={(e) => void loadSlots(e.currentTarget.form)}/></label>
          <label className="space-y-1 text-[10px] text-muted-foreground">زمان آزاد<select name="time" required className="h-10 w-full rounded-xl border border-border bg-card px-3 text-xs text-foreground" disabled={!slots.some((x) => x.available)}>{slots.filter((x) => x.available).map((x) => <option key={x.startMin} value={minutesTime(x.startMin)}>{minutesTime(x.startMin)} · {x.priceToman}</option>)}</select></label>
          <label className="space-y-1 text-[10px] text-muted-foreground">نام مشتری<Input name="customerName" required minLength={2} className="h-10 text-xs"/></label>
          <label className="space-y-1 text-[10px] text-muted-foreground">شماره همراه<Input name="phone" required inputMode="tel" pattern="\\+?[0-9]{10,15}" className="h-10 text-xs"/></label>
          <label className="space-y-1 text-[10px] text-muted-foreground sm:col-span-2">یادداشت<Input name="note" className="h-10 text-xs"/></label>
          {error && <p role="alert" className="sm:col-span-2 rounded-lg bg-destructive/10 p-2 text-xs text-destructive">{error}</p>}
          <div className="flex justify-end gap-2 sm:col-span-2"><Button type="button" variant="outline" onClick={() => setOpen(false)}>انصراف</Button><Button type="submit" disabled={busy}>{busy ? "در حال ثبت…" : "ثبت درخواست نوبت"}</Button></div>
        </form>
      </div>
    </div>}
  </>;
}
function timeMinutes(value: string) { const [h,m] = value.split(":").map(Number); return h * 60 + m; }
function minutesTime(value: number) { return `${String(Math.floor(value / 60)).padStart(2,"0")}:${String(value % 60).padStart(2,"0")}`; }
function tehranToday() { return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()); }

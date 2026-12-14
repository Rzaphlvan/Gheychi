"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, Check, ChevronLeft, Clock3, MapPin, Phone, Scissors, Star, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { addDaysIso, fa, formatJalali, minutesToTime, todayIso, toman } from "@/lib/utils";

type Option = { id: string; name: string };
type Service = { id: string; name: string; category: string; durationMin: number; priceToman: number };
type Barber = { id: string; name: string; specialty: string; rating: number; bio: string; photoUrl: string | null; displayTitle: string; experienceYears: number };
type Branch = { id: string; name: string; address: string; phone: string; chairCount: number };
type Catalog = { shop: { id: string; name: string }; selectedBranchId: string; services: Service[]; barbers: Barber[]; branches: Branch[]; selectedBarber: Barber | null };
type Slot = { startMin: number; endMin: number; available: boolean; priceToman: number };

export function PublicBooking({ barberId }: { barberId: string }) {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [serviceId, setServiceId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [date, setDate] = useState(todayIso());
  const [slots, setSlots] = useState<Slot[]>([]);
  const [closedReason, setClosedReason] = useState("");
  const [slot, setSlot] = useState<number | null>(null);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", note: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ code: string; date: string; startMin: number; serviceName: string } | null>(null);

  const dates = useMemo(() => Array.from({ length: 14 }, (_, index) => addDaysIso(todayIso(), index)), []);
  const barber = catalog?.selectedBarber || catalog?.barbers.find((item) => item.id === barberId) || null;
  const service = catalog?.services.find((item) => item.id === serviceId) || null;
  const branch = catalog?.branches.find((item) => item.id === branchId) || null;

  useEffect(() => {
    fetch(`/api/v1/catalog?barberId=${encodeURIComponent(barberId)}`, { cache: "no-store" })
      .then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error || "صفحه رزرو بارگیری نشد."); return data as Catalog; })
      .then((data) => {
        setCatalog(data);
        setBranchId(data.selectedBranchId);
        setServiceId(data.services[0]?.id || "");
        setError(data.services.length ? "" : "برای این آرایشگر خدمتی ثبت نشده است.");
      })
      .catch((reason) => setError(reason instanceof Error ? reason.message : "صفحه رزرو بارگیری نشد."))
      .finally(() => setLoading(false));
  }, [barberId]);

  const loadSlots = useCallback(async () => {
    if (!serviceId || !branchId || !date) return;
    setSlotsLoading(true); setError(""); setClosedReason(""); setSlot(null);
    try {
      const response = await fetch(`/api/v1/availability?branchId=${encodeURIComponent(branchId)}&barberId=${encodeURIComponent(barberId)}&serviceId=${encodeURIComponent(serviceId)}&date=${encodeURIComponent(date)}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "زمان‌های آزاد دریافت نشد.");
      setSlots(data.slots || []);
      if (data.closed) setClosedReason(data.reason || "این روز تعطیل است.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "زمان‌های آزاد دریافت نشد.");
      setSlots([]);
    } finally { setSlotsLoading(false); }
  }, [barberId, branchId, serviceId, date]);

  useEffect(() => { if (step === 2) void loadSlots(); }, [step, loadSlots]);

  async function submit() {
    if (!service || slot === null || !branchId) return;
    if (form.name.trim().length < 2) return setError("نام خود را وارد کنید.");
    if (!/^\+?\d{10,15}$/.test(form.phone.trim())) return setError("شماره همراه معتبر وارد کنید.");
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/v1/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branchId, barberId, serviceId, date, startMin: slot,
          customerName: form.name.trim(), phone: form.phone.trim(), note: form.note,
          source: "ONLINE", guest: true
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "رزرو ثبت نشد.");
      setDone({ code: data.booking.code, date, startMin: slot, serviceName: data.booking.serviceName });
      setStep(4);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "رزرو ثبت نشد.");
    } finally { setBusy(false); }
  }

  if (loading) return <div className="mx-auto max-w-xl space-y-3 p-4" aria-busy="true"><div className="h-40 animate-pulse rounded-3xl bg-muted" /><div className="h-64 animate-pulse rounded-3xl bg-muted" /></div>;
  if (!catalog || !barber) return <div className="mx-auto max-w-xl p-6"><p className="rounded-2xl border border-destructive/25 bg-destructive/5 p-4 text-sm text-destructive">{error || "این صفحه رزرو در دسترس نیست."}</p></div>;

  if (step === 4 && done) {
    return (
      <div className="mx-auto max-w-xl space-y-3 p-4" dir="rtl">
        <div className="rounded-3xl border border-emerald-500/25 bg-emerald-500/5 p-6 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-white"><Check className="h-7 w-7" /></span>
          <h1 className="mt-4 text-xl font-black">نوبت شما ثبت شد</h1>
          <p className="mt-1 text-sm text-muted-foreground">کد پیگیری را نگه دارید. وضعیت نوبت را از همین کد ببینید.</p>
          <p className="mt-4 rounded-2xl bg-card px-4 py-3 text-lg font-black tracking-widest" dir="ltr">{done.code}</p>
          <dl className="mt-4 space-y-1.5 text-[12px]">
            <div className="flex justify-between"><dt className="text-muted-foreground">خدمت</dt><dd className="font-semibold">{done.serviceName}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">تاریخ</dt><dd className="font-semibold">{formatJalali(done.date, { withWeekday: true })}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">ساعت</dt><dd className="font-semibold">{minutesToTime(done.startMin)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">آرایشگر</dt><dd className="font-semibold">{barber.name}</dd></div>
          </dl>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link href={`/track?code=${encodeURIComponent(done.code)}&phone=${encodeURIComponent(form.phone)}`} className="inline-flex min-h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">پیگیری نوبت</Link>
            <Link href="/" className="inline-flex min-h-10 items-center rounded-full border border-border px-5 text-sm font-semibold">صفحه اصلی</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-3 p-3 sm:p-4" dir="rtl">
      <header className="overflow-hidden rounded-3xl border border-border/60 bg-card shadow-card">
        <div className="flex items-center gap-3 p-4">
          {barber.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={barber.photoUrl} alt={barber.name} className="h-16 w-16 rounded-2xl object-cover" />
          ) : <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-xl font-black text-primary-foreground">{barber.name.slice(0, 1)}</span>}
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold text-primary">{catalog.shop.name}</p>
            <h1 className="truncate text-lg font-black">{barber.name}</h1>
            <p className="truncate text-[11px] text-muted-foreground">{barber.displayTitle || barber.specialty || "آرایشگر"}</p>
            <div className="mt-1 flex items-center gap-2 text-[10px] text-muted-foreground">
              <span className="flex items-center gap-0.5"><Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {fa(Number(barber.rating || 0).toFixed(1))}</span>
              {barber.experienceYears ? <span>{fa(barber.experienceYears)} سال تجربه</span> : null}
            </div>
          </div>
        </div>
        {barber.bio ? <p className="border-t border-border/50 px-4 py-3 text-[11px] leading-6 text-muted-foreground">{barber.bio}</p> : null}
      </header>

      <ol className="flex items-center gap-1 text-[10px]">
        {["خدمت", "زمان", "اطلاعات"].map((label, index) => (
          <li key={label} className={"flex-1 rounded-full px-2 py-1 text-center " + (step === index + 1 ? "bg-primary text-primary-foreground" : step > index + 1 ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground")}>{label}</li>
        ))}
      </ol>

      {error ? <p role="alert" className="rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-xs text-destructive">{error}</p> : null}

      {step === 1 ? (
        <section className="space-y-3">
          {catalog.branches.length > 1 ? (
            <div className="rounded-2xl border border-border/60 bg-card p-3">
              <h2 className="mb-2 flex items-center gap-1 text-xs font-bold"><MapPin className="h-3.5 w-3.5 text-primary" /> شعبه</h2>
              <div className="flex flex-wrap gap-1.5">
                {catalog.branches.map((item) => (
                  <button key={item.id} type="button" onClick={() => setBranchId(item.id)} className={"rounded-full border px-3 py-1.5 text-[11px] " + (branchId === item.id ? "border-primary bg-primary/10 font-semibold text-primary" : "border-border/60")}>{item.name}</button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="space-y-2">
            <h2 className="flex items-center gap-1 text-xs font-bold"><Scissors className="h-3.5 w-3.5 text-primary" /> خدمت را انتخاب کنید</h2>
            {catalog.services.map((item) => (
              <button key={item.id} type="button" onClick={() => setServiceId(item.id)} className={"flex w-full items-center gap-2 rounded-2xl border p-3 text-right " + (serviceId === item.id ? "border-primary/50 bg-primary/5" : "border-border/60 bg-card")}>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] font-semibold">{item.name}</span>
                  <span className="mt-0.5 flex items-center gap-1 text-[10px] text-muted-foreground"><Clock3 className="h-3 w-3" /> {fa(item.durationMin)} دقیقه · {item.category}</span>
                </span>
                <span className="shrink-0 text-[11px] font-bold tabular-nums">{toman(item.priceToman)}</span>
              </button>
            ))}
          </div>

          {branch ? (
            <p className="flex flex-wrap items-center gap-2 rounded-2xl bg-muted/50 px-3 py-2 text-[10px] text-muted-foreground">
              <MapPin className="h-3.5 w-3.5" /> {branch.name} · {branch.address || "آدرس ثبت نشده"}
              <a href={`tel:${branch.phone}`} className="flex items-center gap-1 text-primary"><Phone className="h-3 w-3" /> {fa(branch.phone || "")}</a>
            </p>
          ) : null}

          <Button className="w-full" disabled={!serviceId || !branchId} onClick={() => setStep(2)}>انتخاب زمان <ChevronLeft className="h-4 w-4" /></Button>
        </section>
      ) : null}

      {step === 2 ? (
        <section className="space-y-3">
          <div className="rounded-2xl border border-border/60 bg-card p-3">
            <h2 className="mb-2 flex items-center gap-1 text-xs font-bold"><CalendarDays className="h-3.5 w-3.5 text-primary" /> روز</h2>
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
              {dates.map((item) => (
                <button key={item} type="button" onClick={() => setDate(item)} className={"shrink-0 rounded-xl border px-2.5 py-2 text-center " + (date === item ? "border-primary bg-primary/10 text-primary" : "border-border/60")}>
                  <span className="block text-[10px] font-bold">{formatJalali(item, { withYear: false })}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-border/60 bg-card p-3">
            <h2 className="mb-2 flex items-center gap-1 text-xs font-bold"><Clock3 className="h-3.5 w-3.5 text-primary" /> ساعت</h2>
            {slotsLoading ? <div className="grid grid-cols-4 gap-1.5">{[1, 2, 3, 4, 5, 6, 7, 8].map((item) => <div key={item} className="h-9 animate-pulse rounded-lg bg-muted" />)}</div>
              : closedReason ? <p className="rounded-xl bg-muted/60 px-3 py-3 text-[11px] text-muted-foreground">{closedReason}</p>
              : slots.filter((item) => item.available).length === 0 ? <p className="rounded-xl bg-muted/60 px-3 py-3 text-[11px] text-muted-foreground">برای این روز زمان آزادی نیست. روز دیگری را انتخاب کنید.</p>
              : <div className="grid grid-cols-4 gap-1.5">
                {slots.filter((item) => item.available).map((item) => (
                  <button key={item.startMin} type="button" onClick={() => setSlot(item.startMin)} className={"h-9 rounded-lg border text-[11px] font-semibold tabular-nums " + (slot === item.startMin ? "border-primary bg-primary text-primary-foreground" : "border-border/60 hover:bg-muted")}>{minutesToTime(item.startMin)}</button>
                ))}
              </div>}
          </div>

          <div className="flex items-center justify-between gap-2">
            <Button variant="outline" onClick={() => setStep(1)}>قبلی</Button>
            <Button disabled={slot === null} onClick={() => setStep(3)}>ادامه</Button>
          </div>
        </section>
      ) : null}

      {step === 3 ? (
        <section className="space-y-3">
          <div className="rounded-2xl border border-border/60 bg-card p-4">
            <h2 className="flex items-center gap-1 text-xs font-bold"><UserRound className="h-3.5 w-3.5 text-primary" /> مشخصات شما</h2>
            <div className="mt-3 space-y-2">
              <label className="block space-y-1 text-[11px] text-muted-foreground">نام و نام خانوادگی<Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="مثلا رضا محمدی" /></label>
              <label className="block space-y-1 text-[11px] text-muted-foreground">شماره همراه<Input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} inputMode="tel" dir="ltr" placeholder="0912..." /></label>
              <label className="block space-y-1 text-[11px] text-muted-foreground">توضیح (اختیاری)<Textarea value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} placeholder="مثلا مو کوتاه، خط ریش تمیز" /></label>
            </div>
          </div>

          <div className="rounded-2xl bg-muted/50 px-3 py-2.5 text-[11px]">
            <div className="flex justify-between"><span className="text-muted-foreground">خدمت</span><span className="font-semibold">{service?.name}</span></div>
            <div className="mt-1 flex justify-between"><span className="text-muted-foreground">زمان</span><span className="font-semibold">{formatJalali(date, { withWeekday: true })} · {slot !== null ? minutesToTime(slot) : ""}</span></div>
            <div className="mt-1 flex justify-between"><span className="text-muted-foreground">مبلغ</span><span className="font-semibold">{toman(service?.priceToman)}</span></div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <Button variant="outline" onClick={() => setStep(2)}>قبلی</Button>
            <Button disabled={busy} onClick={() => void submit()}>{busy ? "در حال ثبت…" : "ثبت نوبت"}</Button>
          </div>
          <p className="text-center text-[10px] text-muted-foreground">پرداخت در محل انجام می‌شود. برای لغو، کد پیگیری را نگه دارید.</p>
        </section>
      ) : null}

      {catalog.services.length ? <p className="pt-2 text-center text-[10px] text-muted-foreground">رزرو آنلاین تایما · {catalog.shop.name}</p> : null}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Check, Clock3, Copy, Minus, Plus, Save, Store, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SHOP } from "@/lib/data";

const WEEKDAYS = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];
type Interval = { startMin: number; endMin: number };
type DayHours = { open: boolean; startMin: number; endMin: number; intervals: Interval[] };
const DEFAULT_HOURS: DayHours[] = WEEKDAYS.map((_, index) => index === 6
  ? { open: false, startMin: 540, endMin: 1320, intervals: [] }
  : { open: true, startMin: 540, endMin: 1320, intervals: [{ startMin: 540, endMin: 720 }, { startMin: 840, endMin: 1320 }] });
const toTime = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
const toMinutes = (time: string) => { const [hour, minute] = time.split(":").map(Number); return hour * 60 + minute; };

export default function SettingsPage() {
  const [hours, setHours] = useState(DEFAULT_HOURS);
  const [salons, setSalons] = useState<Array<{ id: string; name: string }>>([]);
  const [salonId, setSalonId] = useState("");
  const [loadingHours, setLoadingHours] = useState(true);
  const [savingHours, setSavingHours] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(false);
  const [previewDay, setPreviewDay] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const requestedSalonId = new URLSearchParams(window.location.search).get("salonId");
    if (requestedSalonId && !salonId) {
      setSalonId(requestedSalonId);
      return () => { cancelled = true; };
    }
    const token = localStorage.getItem("gheychi_session") || "";
    setLoadingHours(true);
    fetch(`/api/v1/schedule${salonId ? `?salonId=${encodeURIComponent(salonId)}` : ""}`, { headers: { Authorization: `Bearer ${token}`, ...(salonId ? { "x-salon-id": salonId } : {}) } })
      .then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error || "بارگیری ساعت کاری انجام نشد."); return data; })
      .then((data) => {
        if (cancelled) return;
        const options = (data.salons || []).map((salon: { id: string; name: string }) => ({ id: salon.id, name: salon.name }));
        setSalons(options);
        const selected = salonId || data.salon?.id || options[0]?.id || "";
        if (!salonId && selected) setSalonId(selected);
        if (data.salon?.id === selected && data.salon.workingHours) {
          setHours(WEEKDAYS.map((_, index) => {
            const day = data.salon.workingHours[String(index)] || DEFAULT_HOURS[index];
            const intervals = Array.isArray(day.intervals) ? day.intervals : day.open ? [{ startMin: day.startMin, endMin: day.endMin }] : [];
            return { open: day.open, intervals, startMin: intervals[0]?.startMin ?? day.startMin, endMin: intervals.at(-1)?.endMin ?? day.endMin };
          }));
        }
        setError("");
      })
      .catch((reason) => { if (!cancelled) setError(reason instanceof Error ? reason.message : "بارگیری ساعت کاری انجام نشد."); })
      .finally(() => { if (!cancelled) setLoadingHours(false); });
    return () => { cancelled = true; };
  }, [salonId]);

  async function saveHours() {
    setSavingHours(true); setError("");
    try {
      const token = localStorage.getItem("gheychi_session") || "";
      const response = await fetch("/api/v1/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(salonId ? { "x-salon-id": salonId } : {}) },
        body: JSON.stringify({ type: "salonHours", salonId, workingHours: Object.fromEntries(hours.map((day, index) => [String(index), day])) })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "ذخیره ساعت کاری انجام نشد.");
      setToast(true); window.setTimeout(() => setToast(false), 1800);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "ذخیره ساعت کاری انجام نشد."); }
    finally { setSavingHours(false); }
  }

  function toggle(i: number) {
    setHours((prev) => prev.map((day, idx) => idx !== i ? day : day.open
      ? { ...day, open: false, intervals: [] }
      : { ...day, open: true, intervals: day.intervals.length ? day.intervals : [{ startMin: 540, endMin: 720 }, { startMin: 840, endMin: 1320 }] }));
  }

  function updateInterval(dayIndex: number, intervalIndex: number, key: keyof Interval, value: string) {
    setHours((prev) => prev.map((day, idx) => idx !== dayIndex ? day : {
      ...day,
      intervals: day.intervals.map((interval, part) => part !== intervalIndex ? interval : { ...interval, [key]: toMinutes(value) })
    }));
  }

  function addInterval(dayIndex: number) {
    setHours((prev) => prev.map((day, idx) => {
      if (idx !== dayIndex || day.intervals.length >= 6) return day;
      const lastEnd = day.intervals.at(-1)?.endMin ?? 540;
      const startMin = Math.min(1380, lastEnd + 60);
      const endMin = Math.min(1440, startMin + 120);
      return endMin > startMin ? { ...day, intervals: [...day.intervals, { startMin, endMin }] } : day;
    }));
  }

  function removeInterval(dayIndex: number, intervalIndex: number) {
    setHours((prev) => prev.map((day, idx) => idx !== dayIndex ? day : {
      ...day,
      intervals: day.intervals.filter((_, part) => part !== intervalIndex),
      open: day.intervals.length > 1
    }));
  }

  function applyToWeekdays(dayIndex: number) {
    const source = hours[dayIndex];
    setHours((prev) => prev.map((day, idx) => idx === 6 ? day : { ...source, intervals: source.intervals.map((interval) => ({ ...interval })) }));
  }

  const hasInvalidIntervals = hours.some((day) => day.open && (!day.intervals.length || day.intervals.some((item, index) =>
    item.startMin < 0 || item.endMin > 1440 || item.endMin <= item.startMin || (index > 0 && item.startMin < day.intervals[index - 1].endMin))));

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/60 bg-card p-4">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-black"><Clock3 className="h-5 w-5 text-primary" /> ساعت کاری سالن</h1>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">ساعت شروع و پایان هر نوبت را جدا کنید؛ فاصلهٔ بین بازه‌ها خودکار زمان استراحت و غیرقابل رزرو است.</p>
        </div>
        <Button onClick={saveHours} disabled={savingHours || loadingHours || !salonId || hasInvalidIntervals}><Save className="h-4 w-4" /> {savingHours ? "در حال ذخیره…" : "ذخیره تغییرات"}</Button>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <section className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-primary" /><h2 className="font-bold">برنامهٔ هفتگی</h2></div>
            {salons.length > 1 && <label className="block min-w-48 text-xs text-muted-foreground">انتخاب سالن
              <select value={salonId} onChange={(event) => setSalonId(event.target.value)} className="mt-1 h-10 w-full rounded-xl border border-border bg-card px-3 text-sm text-foreground">
                {salons.map((salon) => <option key={salon.id} value={salon.id}>{salon.name}</option>)}
              </select>
            </label>}
          </div>
          {loadingHours ? <p className="py-6 text-center text-sm text-muted-foreground">در حال دریافت برنامه…</p> : <div className="mt-4 space-y-3">
              {hours.map((day, dayIndex) => (
                <article key={WEEKDAYS[dayIndex]} className="rounded-xl border border-border/60 p-3 sm:p-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <button type="button" role="switch" aria-checked={day.open} aria-label={`فعال‌سازی ${WEEKDAYS[dayIndex]}`} onClick={() => toggle(dayIndex)} className={`relative h-7 w-12 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${day.open ? "bg-emerald-600" : "bg-muted-foreground/40"}`}>
                      <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${day.open ? "right-1" : "right-6"}`} />
                    </button>
                    <div className="min-w-20"><h3 className="font-bold">{WEEKDAYS[dayIndex]}</h3><p className="text-xs text-muted-foreground">{!day.open ? "تعطیل" : `${day.intervals.length} بازهٔ کاری`}</p></div>
                    {day.open && <div className="mr-auto flex flex-wrap gap-2">
                      <Button type="button" variant="outline" size="sm" onClick={() => applyToWeekdays(dayIndex)} disabled={dayIndex === 6}><Copy className="h-3.5 w-3.5" />تکرار برای روزهای کاری</Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => addInterval(dayIndex)} disabled={day.intervals.length >= 6}><Plus className="h-3.5 w-3.5" />افزودن بازه</Button>
                    </div>}
                  </div>
                  {day.open && <div className="mt-3 space-y-2 border-r-2 border-primary/20 pr-3 sm:pr-5">
                    {day.intervals.map((interval, intervalIndex) => (
                      <div key={`${dayIndex}-${intervalIndex}`} className="grid grid-cols-[1fr_auto_1fr_auto] items-center gap-2 rounded-lg bg-muted/40 p-2 sm:max-w-xl">
                        <label className="space-y-1 text-xs text-muted-foreground"><span>شروع</span><input aria-label={`${WEEKDAYS[dayIndex]} بازه ${intervalIndex + 1} شروع`} type="time" value={toTime(interval.startMin)} onChange={(event) => updateInterval(dayIndex, intervalIndex, "startMin", event.target.value)} className="h-10 w-full min-w-0 rounded-lg border border-border bg-card px-2 text-sm text-foreground" /></label>
                        <span className="mt-5 text-xs text-muted-foreground">تا</span>
                        <label className="space-y-1 text-xs text-muted-foreground"><span>پایان</span><input aria-label={`${WEEKDAYS[dayIndex]} بازه ${intervalIndex + 1} پایان`} type="time" value={toTime(interval.endMin)} onChange={(event) => updateInterval(dayIndex, intervalIndex, "endMin", event.target.value)} className="h-10 w-full min-w-0 rounded-lg border border-border bg-card px-2 text-sm text-foreground" /></label>
                        <button type="button" aria-label="حذف بازه" onClick={() => removeInterval(dayIndex, intervalIndex)} className="mt-5 flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><X className="h-4 w-4" /></button>
                      </div>
                    ))}
                    {day.intervals.length > 1 && <p className="flex items-center gap-1 text-xs text-amber-700 dark:text-amber-400"><Clock3 className="h-3.5 w-3.5" />فاصلهٔ بین بازه‌ها برای استراحت و رزرو نشدن است.</p>}
                    {day.intervals.some((part, index) => part.endMin <= part.startMin || (index > 0 && part.startMin < day.intervals[index - 1].endMin)) && <p role="alert" className="text-xs text-destructive">بازه‌ها نباید هم‌پوشانی داشته باشند و ساعت پایان باید بعد از شروع باشد.</p>}
                  </div>}
                </article>
              ))}
            </div>}
        </section>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
            <h2 className="flex items-center gap-2 font-bold"><Store className="h-4 w-4 text-primary" /> سالن</h2>
            <p className="mt-2 text-sm">{salons.find((salon) => salon.id === salonId)?.name || SHOP.name}</p>
            <p className="mt-3 text-xs leading-6 text-muted-foreground">این برنامه برای کل سالن است و در رزروهای وب و اندروید اعمال می‌شود. شیفت جداگانهٔ آرایشگر هم باید با این ساعت‌ها هم‌پوشانی داشته باشد.</p>
          </section>
          <section className="rounded-2xl border border-primary/15 bg-primary/5 p-4">
            <h2 className="font-bold">پیش‌نمایش برنامه</h2>
            <label className="mt-2 block text-xs text-muted-foreground">روز
              <select value={previewDay} onChange={(event) => setPreviewDay(Number(event.target.value))} className="mt-1 h-10 w-full rounded-xl border border-border bg-card px-3 text-sm text-foreground">
                {WEEKDAYS.map((name, index) => <option value={index} key={name}>{name}</option>)}
              </select>
            </label>
            <div className="mt-4 space-y-2">
              {!hours[previewDay]?.open ? <div className="rounded-xl bg-card px-3 py-3 text-sm text-muted-foreground">این روز تعطیل است؛ رزرو پذیرفته نمی‌شود.</div> : hours[previewDay]?.intervals.map((period, index, list) => <div key={index}>
                <div className="flex items-center justify-between rounded-xl bg-card px-3 py-3 text-sm"><span>{toTime(period.startMin)} تا {toTime(period.endMin)}</span><Check className="h-4 w-4 text-emerald-600" /></div>
                {list[index + 1] && list[index + 1].startMin > period.endMin && <div className="my-2 flex items-center justify-center gap-2 rounded-xl border border-dashed border-amber-500/40 px-3 py-2 text-xs text-amber-700 dark:text-amber-400"><Minus className="h-3.5 w-3.5" />{toTime(period.endMin)} تا {toTime(list[index + 1].startMin)} · استراحت · رزرو بسته</div>}
              </div>)}
            </div>
          </section>
        </aside>
      </div>

      {error && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{error}</p>}
      {hasInvalidIntervals && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">ساعت‌ها را بررسی کنید: بازه‌ها باید مرتب، جدا از هم و با پایان بعد از شروع باشند.</p>}
      {toast && (
        <div role="status" className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-primary px-5 py-3 text-xs text-primary-foreground shadow-soft animate-pop">
          برنامهٔ هفتگی ذخیره شد ✓
        </div>
      )}
    </div>
  );
}

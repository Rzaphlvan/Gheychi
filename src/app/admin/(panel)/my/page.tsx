"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, Clock3, ImagePlus, RefreshCw, Save, Trash2, Wallet } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { QrCard } from "@/components/QrCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiGet, apiPatch, apiPost, errorMessage } from "@/lib/api-client";
import { fa, formatJalali, minutesToTime, todayIso } from "@/lib/utils";

type Me = {
  user: { name: string; role: string; capabilities: string[] };
  branchId: string | null;
  branches: Array<{ id: string; name: string }>;
  barbers: Array<{ id: string; specialty: string; bio: string; displayTitle: string; experienceYears: number; isPublic: boolean; rating: number }>;
};
type Schedule = { id: string; weekday: number; startMin: number; endMin: number; active: boolean; branchId: string };
type Leave = { id: string; date: string; startMin: number; endMin: number; reason: string; status: string };
type ScheduleData = { schedules: Schedule[]; leaves: Leave[] };
type Portfolio = { items: Array<{ id: string; imageUrl: string; caption: string; published: boolean }> };

const WEEKDAYS = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];
const DEFAULT_SHIFT = { start: "09:00", end: "21:00" };

function toMinutes(time: string) {
  const [hour, minute] = time.split(":").map(Number);
  return (hour || 0) * 60 + (minute || 0);
}
function toTime(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

export default function MyWorkspacePage() {
  const [me, setMe] = useState<Me | null>(null);
  const [schedule, setSchedule] = useState<ScheduleData | null>(null);
  const [portfolio, setPortfolio] = useState<Portfolio>({ items: [] });
  const [shifts, setShifts] = useState<Record<number, { start: string; end: string; active: boolean }>>({});
  const [profile, setProfile] = useState({ displayTitle: "", specialty: "", bio: "", experienceYears: 0, isPublic: true });
  const [leave, setLeave] = useState({ date: todayIso(), reason: "" });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const barber = me?.barbers?.[0] || null;
  const branchId = me?.branchId || me?.branches?.[0]?.id || "";

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const meData = await apiGet<Me>("/api/v1/me");
      setMe(meData);
      const barberId = meData.barbers?.[0]?.id;
      if (!barberId) { setLoading(false); return; }
      setProfile({
        displayTitle: meData.barbers[0].displayTitle || "",
        specialty: meData.barbers[0].specialty || "",
        bio: meData.barbers[0].bio || "",
        experienceYears: meData.barbers[0].experienceYears || 0,
        isPublic: meData.barbers[0].isPublic !== false
      });
      const [scheduleData, portfolioData] = await Promise.all([
        apiGet<ScheduleData>(`/api/v1/schedule?barberId=${encodeURIComponent(barberId)}`),
        apiGet<Portfolio>(`/api/v1/portfolio?barberId=${encodeURIComponent(barberId)}`)
      ]);
      setSchedule(scheduleData);
      setPortfolio(portfolioData);
      const next: Record<number, { start: string; end: string; active: boolean }> = {};
      for (let weekday = 0; weekday < 7; weekday++) {
        const row = scheduleData.schedules.find((item) => item.weekday === weekday);
        next[weekday] = row ? { start: toTime(row.startMin), end: toTime(row.endMin), active: row.active } : { ...DEFAULT_SHIFT, active: false };
      }
      setShifts(next);
    } catch (reason) {
      setError(errorMessage(reason, "اطلاعات کار من دریافت نشد."));
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function run(task: () => Promise<unknown>, success: string) {
    setBusy(true); setError(""); setMessage("");
    try { await task(); setMessage(success); await load(); }
    catch (reason) { setError(errorMessage(reason, "ذخیره تغییر انجام نشد.")); }
    finally { setBusy(false); }
  }

  async function upload(file: File) {
    setBusy(true); setError(""); setMessage("");
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/v1/uploads", { method: "POST", body, headers: (() => {
        const token = localStorage.getItem("tiyma_session") || "";
        const csrf = document.cookie.split("; ").find((item) => item.startsWith("tiyma_csrf="))?.slice("tiyma_csrf=".length) || "";
        return { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(csrf ? { "x-tiyma-csrf": decodeURIComponent(csrf) } : {}) };
      })() });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "بارگذاری انجام نشد.");
      await apiPost("/api/v1/portfolio", { barberId: barber?.id, imageUrl: data.url, caption: "" });
      setMessage("تصویر به نمونه‌کارها اضافه شد.");
      await load();
    } catch (reason) { setError(errorMessage(reason, "بارگذاری تصویر انجام نشد.")); }
    finally { setBusy(false); }
  }

  if (loading) return <div className="space-y-3" aria-busy="true"><div className="h-24 animate-pulse rounded-3xl bg-muted" /><div className="h-72 animate-pulse rounded-3xl bg-muted" /></div>;

  return (
    <div className="space-y-4" dir="rtl">
      <PageHeader
        title="کار من"
        description="ساعت کاری، مرخصی، پروفایل، نمونه‌کار و لینک رزرو شما."
        actions={<Button size="sm" variant="outline" onClick={() => void load()} disabled={loading}><RefreshCw className="h-3.5 w-3.5" /> تازه‌سازی</Button>}
      />

      {error ? <p role="alert" className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p> : null}
      {message ? <p role="status" className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">{message}</p> : null}

      {!barber ? (
        <p className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
          پروفایل آرایشگری برای این حساب ثبت نشده است. از مدیر شعبه بخواهید مسئولیت «پشت صندلی کار می‌کند» را فعال کند.
        </p>
      ) : (
        <>
          <section className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-border/60 bg-card p-4">
              <p className="text-[10px] text-muted-foreground">نام حرفه‌ای</p>
              <p className="mt-1 text-sm font-bold">{profile.displayTitle || me?.user.name}</p>
            </div>
            <div className="rounded-2xl border border-border/60 bg-card p-4">
              <p className="text-[10px] text-muted-foreground">امتیاز</p>
              <p className="mt-1 text-sm font-bold">{fa(Number(barber.rating || 0).toFixed(1))} از ۵</p>
            </div>
            <div className="rounded-2xl border border-border/60 bg-card p-4">
              <p className="text-[10px] text-muted-foreground">نمایش عمومی</p>
              <p className="mt-1 text-sm font-bold">{profile.isPublic ? "فعال" : "غیرفعال"}</p>
            </div>
          </section>

          <QrCard url={`https://tiyma.ir/b/${barber.id}`} name={me?.user.name || "آرایشگر"} />

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
              <h2 className="flex items-center gap-1.5 text-sm font-bold"><Clock3 className="h-4 w-4 text-primary" /> ساعت کاری هفتگی</h2>
              <p className="mt-1 text-[10px] text-muted-foreground">شعبه: {me?.branches.find((item) => item.id === branchId)?.name || "—"}</p>
              <div className="mt-3 space-y-1.5">
                {WEEKDAYS.map((label, weekday) => (
                  <div key={label} className="flex flex-wrap items-center gap-2 rounded-xl border border-border/50 px-2 py-1.5 text-[11px]">
                    <label className="flex min-w-24 items-center gap-1.5 font-semibold">
                      <input type="checkbox" checked={shifts[weekday]?.active || false} onChange={(event) => setShifts({ ...shifts, [weekday]: { ...(shifts[weekday] || { ...DEFAULT_SHIFT, active: false }), active: event.target.checked } })} className="h-3.5 w-3.5" />
                      {label}
                    </label>
                    <input type="time" value={shifts[weekday]?.start || DEFAULT_SHIFT.start} disabled={!shifts[weekday]?.active} onChange={(event) => setShifts({ ...shifts, [weekday]: { ...shifts[weekday], start: event.target.value } })} className="h-8 rounded-lg border border-border bg-card px-2 text-[11px]" aria-label={`شروع ${label}`} />
                    <span className="text-muted-foreground">تا</span>
                    <input type="time" value={shifts[weekday]?.end || DEFAULT_SHIFT.end} disabled={!shifts[weekday]?.active} onChange={(event) => setShifts({ ...shifts, [weekday]: { ...shifts[weekday], end: event.target.value } })} className="h-8 rounded-lg border border-border bg-card px-2 text-[11px]" aria-label={`پایان ${label}`} />
                    <Button size="sm" variant="outline" className="mr-auto h-7 text-[10px]" disabled={busy} onClick={() => void run(async () => {
                      const shift = shifts[weekday];
                      await apiPost("/api/v1/schedule", { type: "schedule", barberId: barber.id, branchId, weekday, startMin: toMinutes(shift.start), endMin: toMinutes(shift.end), active: shift.active });
                    }, `ساعت ${label} ذخیره شد.`)}>ذخیره</Button>
                  </div>
                ))}
              </div>
            </section>

            <div className="space-y-4">
              <section className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
                <h2 className="flex items-center gap-1.5 text-sm font-bold"><CalendarDays className="h-4 w-4 text-primary" /> مرخصی</h2>
                <div className="mt-2 flex flex-wrap items-end gap-2">
                  <label className="space-y-1 text-[10px] text-muted-foreground">تاریخ<input type="date" value={leave.date} min={todayIso()} onChange={(event) => setLeave({ ...leave, date: event.target.value })} className="h-9 rounded-xl border border-border bg-card px-2 text-[11px]" /></label>
                  <label className="min-w-32 flex-1 space-y-1 text-[10px] text-muted-foreground">علت<input value={leave.reason} onChange={(event) => setLeave({ ...leave, reason: event.target.value })} className="h-9 w-full rounded-xl border border-border bg-card px-2 text-[11px]" /></label>
                  <Button size="sm" className="h-9 text-[10px]" disabled={busy} onClick={() => void run(() => apiPost("/api/v1/schedule", { type: "leave", date: leave.date, startMin: 0, endMin: 1440, reason: leave.reason }), "درخواست مرخصی ثبت شد و در انتظار تایید است.")}>ثبت درخواست</Button>
                </div>
                {schedule?.leaves.length ? (
                  <ul className="mt-3 space-y-1 text-[11px]">
                    {schedule.leaves.map((item) => (
                      <li key={item.id} className="flex items-center justify-between gap-2 rounded-lg bg-muted/40 px-2 py-1.5">
                        <span>{formatJalali(item.date, { withYear: false })} {item.startMin || item.endMin ? "" : "· تمام روز"}</span>
                        <Badge variant={item.status === "APPROVED" ? "success" : item.status === "PENDING" ? "warning" : "secondary"}>{item.status === "APPROVED" ? "تایید‌شده" : item.status === "PENDING" ? "در انتظار" : "رد‌شده"}</Badge>
                        {item.status === "PENDING" ? <button type="button" aria-label="حذف درخواست" disabled={busy} onClick={() => void run(() => apiPost("/api/v1/schedule", { type: "removeLeave", id: item.id }), "درخواست حذف شد.")} className="text-destructive"><Trash2 className="h-3.5 w-3.5" /></button> : null}
                      </li>
                    ))}
                  </ul>
                ) : <p className="mt-3 text-[10px] text-muted-foreground">مرخصی ثبت نشده است.</p>}
              </section>

              <section className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
                <h2 className="flex items-center gap-1.5 text-sm font-bold"><Wallet className="h-4 w-4 text-primary" /> پروفایل</h2>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <label className="space-y-1 text-[10px] text-muted-foreground">عنوان حرفه‌ای<Input value={profile.displayTitle} onChange={(event) => setProfile({ ...profile, displayTitle: event.target.value })} className="h-9 text-[11px]" /></label>
                  <label className="space-y-1 text-[10px] text-muted-foreground">تخصص<Input value={profile.specialty} onChange={(event) => setProfile({ ...profile, specialty: event.target.value })} className="h-9 text-[11px]" /></label>
                  <label className="space-y-1 text-[10px] text-muted-foreground">سال تجربه<Input type="number" min={0} max={60} value={profile.experienceYears} onChange={(event) => setProfile({ ...profile, experienceYears: Number(event.target.value) })} className="h-9 text-[11px]" /></label>
                  <label className="flex items-end gap-2 text-[10px] text-muted-foreground"><input type="checkbox" checked={profile.isPublic} onChange={(event) => setProfile({ ...profile, isPublic: event.target.checked })} className="mb-3 h-4 w-4" /> نمایش عمومی</label>
                  <label className="space-y-1 text-[10px] text-muted-foreground sm:col-span-2">درباره من<Textarea value={profile.bio} onChange={(event) => setProfile({ ...profile, bio: event.target.value })} className="text-[11px]" /></label>
                </div>
                <Button size="sm" className="mt-2 h-8 w-full text-[10px]" disabled={busy} onClick={() => void run(() => apiPatch("/api/v1/portfolio", { barberId: barber.id, ...profile }), "پروفایل ذخیره شد.")}><Save className="h-3.5 w-3.5" /> ذخیره پروفایل</Button>
              </section>
            </div>
          </div>

          <section className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-sm font-bold"><ImagePlus className="h-4 w-4 text-primary" /> نمونه‌کارها</h2>
              <label className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-border/60 px-3 text-[10px] font-semibold hover:bg-muted">
                افزودن تصویر
                <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file); event.target.value = ""; }} />
              </label>
            </div>
            {portfolio.items.length ? (
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {portfolio.items.map((item) => (
                  <figure key={item.id} className="overflow-hidden rounded-xl border border-border/60">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.imageUrl} alt={item.caption || "نمونه‌کار"} className="h-28 w-full object-cover" />
                    <figcaption className="flex items-center justify-between gap-1 p-1.5 text-[9px]">
                      <button type="button" className="text-muted-foreground" disabled={busy} onClick={() => void run(() => apiPost("/api/v1/portfolio", { action: "publish", id: item.id, published: !item.published }), item.published ? "تصویر پنهان شد." : "تصویر منتشر شد.")}>{item.published ? "منتشر" : "پنهان"}</button>
                      <button type="button" aria-label="حذف تصویر" className="text-destructive" disabled={busy} onClick={() => void run(() => apiPost("/api/v1/portfolio", { action: "delete", id: item.id }), "تصویر حذف شد.")}><Trash2 className="h-3 w-3" /></button>
                    </figcaption>
                  </figure>
                ))}
              </div>
            ) : <p className="mt-3 rounded-xl border border-dashed border-border py-6 text-center text-[11px] text-muted-foreground">هنوز تصویری اضافه نشده است. JPG، PNG یا WebP تا ۳ مگابایت.</p>}
          </section>

          <p className="text-center text-[10px] text-muted-foreground"><Link href="/admin/finance" className="text-primary">درآمد من</Link> · ساعت‌ها با برنامه سالن و نوبت‌ها هم‌خوان می‌شوند.</p>
          {schedule?.schedules.length ? <p className="text-center text-[9px] text-muted-foreground">{fa(schedule.schedules.length)} شیفت ثبت‌شده · نمونه {minutesToTime(schedule.schedules[0].startMin)}</p> : null}
        </>
      )}
    </div>
  );
}

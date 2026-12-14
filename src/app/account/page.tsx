"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiGet, apiPatch, apiPost, errorMessage } from "@/lib/api-client";
import { STATUS_META, fa, formatJalali, minutesToTime, toman, todayIso } from "@/lib/utils";

type Booking = { id: string; code: string; date: string; startMin: number; endMin: number; status: string; price: number; discount: number; paid: number; refundStatus: string; serviceName: string; barberName: string; branchId: string };

export default function AccountPage() {
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState("");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadBookings = useCallback(async () => {
    try {
      const data = await apiGet<{ bookings: Booking[] }>("/api/v1/bookings");
      setBookings(data.bookings || []);
    } catch {
      setBookings([]);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void loadBookings(); }, [loadBookings]);

  async function requestCode() {
    setBusy(true); setError("");
    try {
      const data = await apiPost<{ devCode?: string }>("/api/v1/auth/otp", { phase: "request", phone });
      setDevCode(data.devCode || "");
      setStep("code");
      setMessage("کد ورود برای شما پیامک شد.");
    } catch (reason) { setError(errorMessage(reason, "ارسال کد انجام نشد.")); }
    finally { setBusy(false); }
  }

  async function verify() {
    setBusy(true); setError("");
    try {
      await apiPost("/api/v1/auth/otp", { phase: "verify", phone, code });
      localStorage.removeItem("tiyma_session");
      setMessage("وارد شدید.");
      await loadBookings();
    } catch (reason) { setError(errorMessage(reason, "کد درست نیست.")); }
    finally { setBusy(false); }
  }

  async function cancel(booking: Booking) {
    setBusy(true); setError(""); setMessage("");
    try {
      await apiPatch("/api/v1/bookings", { id: booking.id, status: "CANCELED" });
      setMessage("نوبت لغو شد.");
      await loadBookings();
    } catch (reason) { setError(errorMessage(reason, "لغو نوبت انجام نشد.")); }
    finally { setBusy(false); }
  }

  async function requestRefund(booking: Booking) {
    setBusy(true); setError(""); setMessage("");
    try {
      await apiPatch("/api/v1/bookings", { id: booking.id, action: "request_refund" });
      setMessage("درخواست بازپرداخت ثبت شد.");
      await loadBookings();
    } catch (reason) { setError(errorMessage(reason, "ثبت درخواست انجام نشد.")); }
    finally { setBusy(false); }
  }

  async function logout() {
    await fetch("/api/v1/auth", { method: "DELETE" }).catch(() => {});
    setBookings([]);
    setStep("phone");
    setPhone(""); setCode(""); setMessage("");
  }

  const upcoming = bookings.filter((item) => item.date >= todayIso() && !["CANCELED", "DONE", "NO_SHOW"].includes(item.status));
  const past = bookings.filter((item) => !upcoming.includes(item));

  return (
    <div className="mx-auto max-w-lg space-y-3 p-4" dir="rtl">
      <header className="rounded-3xl border border-border/60 bg-card p-5 text-center shadow-card">
        <h1 className="text-xl font-black">حساب من</h1>
        <p className="mt-1 text-xs text-muted-foreground">ورود با شماره همراه، بدون گذرواژه.</p>
      </header>

      {error ? <p role="alert" className="rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-xs text-destructive">{error}</p> : null}
      {message ? <p role="status" className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-3 text-xs text-emerald-700 dark:text-emerald-300">{message}</p> : null}

      <form className="space-y-2 rounded-2xl border border-border/60 bg-card p-4" onSubmit={(event) => { event.preventDefault(); void (step === "phone" ? requestCode() : verify()); }}>
        <label className="block space-y-1 text-[11px] text-muted-foreground">شماره همراه
          <Input value={phone} onChange={(event) => setPhone(event.target.value)} dir="ltr" placeholder="0912..." autoComplete="tel" />
        </label>
        {step === "code" ? (
          <label className="block space-y-1 text-[11px] text-muted-foreground">کد پیامک‌شده
            <Input value={code} onChange={(event) => setCode(event.target.value)} dir="ltr" inputMode="numeric" placeholder="۶ رقم" />
          </label>
        ) : null}
        {devCode ? <p className="rounded-xl bg-amber-500/10 px-3 py-2 text-[10px] text-amber-700 dark:text-amber-300">حالت توسعه: کد شما {devCode}</p> : null}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? "…" : step === "phone" ? "دریافت کد" : "ورود"}</Button>
        {step === "code" ? <button type="button" onClick={() => setStep("phone")} className="w-full text-center text-[10px] text-muted-foreground">تغییر شماره</button> : null}
      </form>

      <section className="rounded-2xl border border-border/60 bg-card p-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-1 text-sm font-bold"><CalendarDays className="h-4 w-4 text-primary" /> نوبت‌های من</h2>
          <button type="button" onClick={() => void logout()} className="flex items-center gap-1 text-[10px] text-muted-foreground"><LogOut className="h-3 w-3" /> خروج</button>
        </div>
        {loading ? <div className="mt-3 space-y-2">{[1, 2].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-muted" />)}</div>
          : bookings.length === 0 ? <p className="mt-3 rounded-xl border border-dashed border-border px-3 py-6 text-center text-[11px] text-muted-foreground">برای این شماره نوبتی ثبت نشده است. یک آرایشگر انتخاب کنید و رزرو کنید.</p>
          : (
            <div className="mt-3 space-y-2">
              {[...upcoming, ...past].map((booking) => (
                <article key={booking.id} className="rounded-xl border border-border/60 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold">{booking.serviceName} · {booking.barberName}</span>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[9px]">{STATUS_META[booking.status as keyof typeof STATUS_META]?.label || booking.status}</span>
                  </div>
                  <p className="mt-1 text-[10px] text-muted-foreground">{formatJalali(booking.date, { withWeekday: true })} · {minutesToTime(booking.startMin)} · {toman(Number(booking.price) - Number(booking.discount))}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Link href={`/track?code=${encodeURIComponent(booking.code)}&phone=${encodeURIComponent(phone)}`} className="text-[10px] text-primary">پیگیری</Link>
                    {upcoming.includes(booking) ? <Button size="sm" variant="outline" className="h-7 text-[10px]" disabled={busy} onClick={() => void cancel(booking)}>لغو نوبت</Button> : null}
                    {booking.status === "CANCELED" && Number(booking.paid) > 0 && booking.refundStatus !== "REFUNDED" ? <Button size="sm" variant="outline" className="h-7 text-[10px]" disabled={busy} onClick={() => void requestRefund(booking)}>درخواست بازپرداخت</Button> : null}
                  </div>
                </article>
              ))}
            </div>
          )}
      </section>

      <p className="text-center text-[10px] text-muted-foreground">{fa(bookings.length)} نوبت در سابقه · <Link href="/" className="text-primary">صفحه اصلی تایما</Link></p>
    </div>
  );
}

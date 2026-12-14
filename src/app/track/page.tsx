"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, Clock3, MapPin, Search, Scissors, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { STATUS_META, fa, formatJalali, minutesToTime, toman } from "@/lib/utils";

type Booking = {
  code: string; date: string; startMin: number; endMin: number; status: string;
  price: number; discount: number; refundStatus: string; serviceName: string;
  barberName: string; branchName: string; address: string; branchPhone: string; checkedInAt: string | null;
};

export default function TrackPage() {
  const [code, setCode] = useState("");
  const [phone, setPhone] = useState("");
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialCode = params.get("code") || "";
    const initialPhone = params.get("phone") || "";
    if (initialCode) setCode(initialCode);
    if (initialPhone) setPhone(initialPhone);
    if (initialCode && initialPhone) void search(initialCode, initialPhone);
  }, []);

  async function search(nextCode = code, nextPhone = phone) {
    setBusy(true); setError(""); setBooking(null);
    try {
      const response = await fetch("/api/v1/public/track", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: nextCode, phone: nextPhone }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "نوبت پیدا نشد.");
      setBooking(data.booking);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "نوبت پیدا نشد.");
    } finally { setBusy(false); }
  }

  const status = booking ? STATUS_META[booking.status as keyof typeof STATUS_META] : null;

  return (
    <div className="mx-auto max-w-lg space-y-3 p-4" dir="rtl">
      <header className="rounded-3xl border border-border/60 bg-card p-5 text-center shadow-card">
        <h1 className="text-xl font-black">پیگیری نوبت</h1>
        <p className="mt-1 text-xs text-muted-foreground">کد پیگیری و شماره همراه رزرو را وارد کنید.</p>
      </header>

      <form className="space-y-2 rounded-2xl border border-border/60 bg-card p-4" onSubmit={(event) => { event.preventDefault(); void search(); }}>
        <label className="block space-y-1 text-[11px] text-muted-foreground">کد پیگیری<Input value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} dir="ltr" placeholder="GH-123456" /></label>
        <label className="block space-y-1 text-[11px] text-muted-foreground">شماره همراه<Input value={phone} onChange={(event) => setPhone(event.target.value)} dir="ltr" placeholder="0912..." /></label>
        <Button type="submit" className="w-full" disabled={busy}><Search className="h-4 w-4" /> {busy ? "در حال جستجو…" : "دیدن نوبت"}</Button>
      </form>

      {error ? <p role="alert" className="rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-xs text-destructive">{error}</p> : null}

      {booking ? (
        <section className="rounded-2xl border border-border/60 bg-card p-4 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-muted px-3 py-1 text-[11px] font-bold">{booking.code}</span>
            {status ? <span className="rounded-full px-3 py-1 text-[11px] font-bold" style={{ backgroundColor: "var(--muted)" }}>{status.label}</span> : null}
          </div>
          <ul className="mt-4 space-y-2 text-[12px]">
            <li className="flex items-center gap-2"><Scissors className="h-4 w-4 text-primary" /> {booking.serviceName}</li>
            <li className="flex items-center gap-2"><UserRound className="h-4 w-4 text-primary" /> {booking.barberName}</li>
            <li className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-primary" /> {formatJalali(booking.date, { withWeekday: true })}</li>
            <li className="flex items-center gap-2"><Clock3 className="h-4 w-4 text-primary" /> {minutesToTime(booking.startMin)} تا {minutesToTime(booking.endMin)}</li>
            <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" /> {booking.branchName} · {booking.address || "آدرس ثبت نشده"}</li>
          </ul>
          <div className="mt-3 flex items-center justify-between border-t border-border/50 pt-3 text-[11px]">
            <span className="text-muted-foreground">مبلغ</span>
            <span className="font-bold">{toman(Number(booking.price) - Number(booking.discount))}</span>
          </div>
          {booking.refundStatus === "PENDING" ? <p className="mt-2 rounded-xl bg-amber-500/10 px-3 py-2 text-[10px] text-amber-700 dark:text-amber-300">درخواست بازپرداخت شما در حال بررسی است.</p> : null}
          {booking.refundStatus === "REFUNDED" ? <p className="mt-2 rounded-xl bg-emerald-500/10 px-3 py-2 text-[10px] text-emerald-700 dark:text-emerald-300">مبلغ این نوبت بازپرداخت شده است.</p> : null}
          {booking.checkedInAt ? <p className="mt-2 text-[10px] text-muted-foreground">ورود شما ثبت شده است.</p> : null}
          <div className="mt-4 text-center text-[10px] text-muted-foreground">برای تغییر یا لغو، با شعبه تماس بگیرید: <a href={`tel:${booking.branchPhone}`} className="text-primary" dir="ltr">{fa(booking.branchPhone || "")}</a></div>
        </section>
      ) : null}

      <div className="flex justify-center gap-3 text-[11px]">
        <Link href="/account" className="text-primary" >حساب من</Link>
        <Link href="/" className="text-muted-foreground">صفحه اصلی</Link>
      </div>
    </div>
  );
}

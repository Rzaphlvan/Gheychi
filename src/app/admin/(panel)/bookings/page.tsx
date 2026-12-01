"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { BookingStatusActions } from "@/components/admin/BookingStatusActions";
import { DateFilter } from "@/components/admin/DateFilter";
import { NewBookingDialog } from "@/components/admin/NewBookingDialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { bookings as demoBookings } from "@/lib/data";
import { fa, formatJalali, minutesToTime, PAYMENT_META, todayIso, toman } from "@/lib/utils";
import type { BookingStatus } from "@/lib/types";

const STATUS_FILTERS: { value: string; label: string }[] = [
  { value: "ALL", label: "همه وضعیت‌ها" },
  { value: "PENDING", label: "در انتظار تایید" },
  { value: "CONFIRMED", label: "تایید شده" },
  { value: "IN_CHAIR", label: "پشت صندلی" },
  { value: "DONE", label: "انجام شده" },
  { value: "CANCELED", label: "لغو شده" },
  { value: "NO_SHOW", label: "نیامده" }
];

export default function BookingsPage() {
  const [date, setDate] = useState(todayIso());
  const [status, setStatus] = useState("ALL");
  const [q, setQ] = useState("");
  const [rowsData, setRowsData] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    try {
      const token = localStorage.getItem("gheychi_session") || "";
      const branchId = localStorage.getItem("gheychi_branch") || "";
      const response = await fetch(`/api/v1/bookings?date=${encodeURIComponent(date)}${branchId ? `&branchId=${encodeURIComponent(branchId)}` : ""}`, {headers:{...(token ? {Authorization:`Bearer ${token}`} : {}), ...(branchId ? {"x-branch-id":branchId} : {})}});
      const result = await response.json(); if (!response.ok) throw new Error(result.error || "نوبت‌ها بارگیری نشدند.");
      setRowsData((result.bookings || []).map((b:any) => ({...b, priceToman:Number(b.price), discountToman:Number(b.discount), paidToman:Number(b.paid), serviceColor:"#3b82f6", paymentMethod:"ONLINE"}))); setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "نوبت‌ها بارگیری نشدند."); setRowsData([]); }
    finally { setLoading(false); }
  }, [date]);
  useEffect(() => { setLoading(true); void load(); }, [load]);
  const rows = useMemo(() => rowsData.filter((b) => (status === "ALL" ? true : b.status === status)).filter((b) => (q ? b.customerName.includes(q) || b.phone.includes(q) || b.code.includes(q) : true)).sort((a, b) => (a.date === b.date ? a.startMin - b.startMin : a.date < b.date ? 1 : -1)), [rowsData, status, q]);
  const dayTotal = rows.filter((b) => b.status === "DONE").reduce((s, b) => s + Math.max(0, b.priceToman - b.discountToman), 0);

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-black">نوبت‌ها</h1>
          <p className="mt-1 text-[10px] text-muted-foreground">مدیریت کامل نوبت‌های شعبه · {formatJalali(date, { withWeekday: true })}</p>
        </div>
        <NewBookingDialog onCreated={() => void load()}/>
      </div>

      {error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-xs text-destructive">{error}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <DateFilter date={date} onChange={setDate} />
        <div className="relative min-w-[180px] flex-1">
          <Search className="absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجوی نام، موبایل یا کد نوبت..." className="h-9 pr-9 text-[11px]" />
        </div>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="h-9 w-[150px] text-[11px]">
          {STATUS_FILTERS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </Select>
      </div>

      <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-[11px] text-muted-foreground">{loading ? "در حال بارگیری…" : `${fa(rows.length)} نوبت یافت شد`}</p>
          <p className="text-[11px] text-muted-foreground">جمع انجام‌شده: <span className="font-bold text-foreground">{toman(dayTotal)}</span></p>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>کد</TableHead>
              <TableHead>مشتری</TableHead>
              <TableHead>خدمت</TableHead>
              <TableHead>آرایشگر</TableHead>
              <TableHead>تاریخ و ساعت</TableHead>
              <TableHead>مبلغ</TableHead>
              <TableHead>پرداخت</TableHead>
              <TableHead>وضعیت</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((b) => (
              <TableRow key={b.id}>
                <TableCell className="font-mono text-[10px] text-muted-foreground">{b.code}</TableCell>
                <TableCell>
                  <div className="text-[11px] font-medium">{b.customerName}</div>
                  <div className="text-[9px] text-muted-foreground">{fa(b.phone)}</div>
                </TableCell>
                <TableCell>
                  <span className="flex items-center gap-1 text-[11px]">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: b.serviceColor }} />
                    {b.serviceName}
                  </span>
                </TableCell>
                <TableCell className="text-[11px]">{b.barberName}</TableCell>
                <TableCell>
                  <div className="text-[10px]">{formatJalali(b.date, { withYear: false })}</div>
                  <div className="text-[9px] text-muted-foreground">{fa(minutesToTime(b.startMin))} تا {fa(minutesToTime(b.endMin))}</div>
                </TableCell>
                <TableCell>
                  <div className="text-[10px] font-semibold">{toman(b.priceToman - b.discountToman)}</div>
                  {b.discountToman > 0 && <div className="text-[8px] text-emerald-600">تخفیف {toman(b.discountToman)}</div>}
                </TableCell>
                <TableCell className="text-[9px] text-muted-foreground">{PAYMENT_META[b.paymentMethod]}</TableCell>
                <TableCell><BookingStatusActions id={b.id} status={b.status as BookingStatus} onChange={() => void load()} /></TableCell>
              </TableRow>
            ))}
            {!rows.length && (
              <TableRow><TableCell colSpan={8} className="py-8 text-center text-[11px] text-muted-foreground">نوبتی با این فیلترها یافت نشد.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

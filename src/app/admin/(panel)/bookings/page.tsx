"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDownUp, ChevronLeft, ChevronRight, Copy, Download, Eye, Search, StickyNote, Trash2, X } from "lucide-react";
import { BookingStatusActions } from "@/components/admin/BookingStatusActions";
import { DateFilter } from "@/components/admin/DateFilter";
import { NewBookingDialog } from "@/components/admin/NewBookingDialog";
import { PageHeader } from "@/components/admin/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { downloadCsv, paginate, sortRows, toCsv, type SortDir } from "@/lib/list";
import { fa, formatJalali, minutesToTime, PAYMENT_META, STATUS_META, todayIso, toman } from "@/lib/utils";
import type { BookingStatus } from "@/lib/types";
import { normalizeRole } from "@/lib/roles";

type Row = {
  id: string; code: string; date: string; startMin: number; endMin: number; status: BookingStatus; priceToman: number;
  discountToman: number; paidToman: number; paymentMethod: string; serviceName: string; barberName: string;
  customerName: string; phone: string; note?: string; refundStatus?: string; checkedInAt?: string | null;
  startedAt?: string | null; completedAt?: string | null;
};

const CHIPS: Array<{ value: string; label: string }> = [
  { value: "ALL", label: "همه" },
  { value: "OPEN", label: "در جریان" },
  { value: "PENDING", label: "در انتظار تایید" },
  { value: "IN_CHAIR", label: "پشت صندلی" },
  { value: "UNPAID", label: "پرداخت ناقص" },
  { value: "DONE", label: "انجام‌شده" },
  { value: "CANCELED", label: "لغوشده" }
];

export default function BookingsPage() {
  const [date, setDate] = useState(todayIso());
  const [chip, setChip] = useState("ALL");
  const [q, setQ] = useState("");
  const [rowsData, setRowsData] = useState<Row[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState({ role: "", name: "" });
  const [mineOnly, setMineOnly] = useState(false);
  const [sortKey, setSortKey] = useState<"time" | "price" | "name">("time");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState<string[]>([]);
  const [detail, setDetail] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialQuery = params.get("q");
    const initialDate = params.get("date");
    if (initialQuery) setQ(initialQuery);
    if (initialDate && /^\d{4}-\d{2}-\d{2}$/.test(initialDate)) setDate(initialDate);
  }, []);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("tiyma_user") || "{}");
      const role = normalizeRole(saved.role);
      setUser({ role, name: String(saved.name || "") });
      if (role === "BARBER") setMineOnly(true);
    } catch { /* keep the branch view */ }
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes((event.target as HTMLElement)?.tagName)) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const isBarber = user.role === "BARBER";
  const load = useCallback(async () => {
    try {
      const token = localStorage.getItem("tiyma_session") || "";
      const branchId = localStorage.getItem("tiyma_branch") || "";
      const response = await fetch(`/api/v1/bookings?date=${encodeURIComponent(date)}${branchId ? `&branchId=${encodeURIComponent(branchId)}` : ""}`, { headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(branchId ? { "x-branch-id": branchId } : {}) } });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "نوبت‌ها بارگیری نشدند.");
      setRowsData((result.bookings || []).map((b: any) => ({ ...b, priceToman: Number(b.price), discountToman: Number(b.discount), paidToman: Number(b.paid), paymentMethod: String(b.paymentMethod || "CASH") })));
      setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "نوبت‌ها بارگیری نشدند."); setRowsData([]); }
    finally { setLoading(false); }
  }, [date]);
  useEffect(() => { setLoading(true); setSelected([]); void load(); }, [load]);

  const filtered = useMemo(() => {
    const rows = rowsData
      .filter((row) => {
        if (chip === "OPEN") return ["PENDING", "CONFIRMED", "IN_CHAIR"].includes(row.status);
        if (chip === "UNPAID") return row.status !== "CANCELED" && row.paidToman < row.priceToman - row.discountToman;
        return chip === "ALL" ? true : row.status === chip;
      })
      .filter((row) => (q ? `${row.customerName} ${row.phone} ${row.code}`.includes(q) : true))
      .filter((row) => (isBarber && mineOnly ? row.barberName === user.name : true));
    const value = sortKey === "price" ? (row: Row) => row.priceToman : sortKey === "name" ? (row: Row) => row.customerName : (row: Row) => row.startMin;
    return sortRows(rows, value, sortDir);
  }, [rowsData, chip, q, isBarber, mineOnly, user.name, sortKey, sortDir]);

  useEffect(() => { setPage(1); }, [chip, q, sortKey, sortDir, pageSize]);
  const view = paginate(filtered, page, pageSize);
  const doneTotal = filtered.filter((row) => row.status === "DONE").reduce((sum, row) => sum + Math.max(0, row.priceToman - row.discountToman), 0);
  const unpaidTotal = filtered.filter((row) => row.status !== "CANCELED").reduce((sum, row) => sum + Math.max(0, row.priceToman - row.discountToman - row.paidToman), 0);
  const allChecked = view.rows.length > 0 && view.rows.every((row) => selected.includes(row.id));

  async function patch(id: string, body: Record<string, unknown>) {
    const token = localStorage.getItem("tiyma_session") || "";
    const csrf = document.cookie.split("; ").find((item) => item.startsWith("tiyma_csrf="))?.slice("tiyma_csrf=".length) || "";
    const response = await fetch("/api/v1/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(csrf ? { "x-tiyma-csrf": decodeURIComponent(csrf) } : {}) },
      body: JSON.stringify({ id, ...body })
    });
    if (!response.ok) { const data = await response.json(); throw new Error(data.error || "تغییر نوبت انجام نشد."); }
  }

  async function checkIn(id: string) {
    try { await patch(id, { action: "check_in" }); setError(""); await load(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "ثبت ورود انجام نشد."); }
  }

  async function cancelSelected() {
    if (!selected.length) return;
    setBusy(true); setError("");
    let failed = 0;
    for (const id of selected) {
      try { await patch(id, { status: "CANCELED" }); } catch { failed += 1; }
    }
    setSelected([]);
    await load();
    setBusy(false);
    if (failed) setError(`${fa(failed)} نوبت لغو نشد. وضعیت آن‌ها را بررسی کنید.`);
  }

  function exportCsv() {
    const csv = toCsv(
      ["کد", "مشتری", "موبایل", "خدمت", "آرایشگر", "تاریخ", "ساعت", "مبلغ", "پرداخت", "وضعیت"],
      filtered.map((row) => [row.code, row.customerName, row.phone, row.serviceName, row.barberName, row.date, minutesToTime(row.startMin), row.priceToman - row.discountToman, PAYMENT_META[row.paymentMethod] || row.paymentMethod, STATUS_META[row.status]?.label || row.status])
    );
    downloadCsv(`bookings-${date}.csv`, csv);
  }

  async function copy(text: string) {
    try { await navigator.clipboard.writeText(text); } catch { /* clipboard blocked */ }
  }

  function statusBadge(status: BookingStatus) {
    const meta = STATUS_META[status];
    return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold ${meta.badge}`}><span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />{meta.label}</span>;
  }

  return (
    <div className="space-y-4" dir="rtl">
      <PageHeader
        title="نوبت‌ها"
        description={`${isBarber && mineOnly ? "نوبت‌های شما" : "همه نوبت‌های شعبه"} · ${formatJalali(date, { withWeekday: true })}`}
        actions={<><Button size="sm" variant="outline" onClick={exportCsv} disabled={!filtered.length}><Download className="h-3.5 w-3.5" /> خروجی CSV</Button><NewBookingDialog onCreated={() => void load()} /></>}
      />

      {error ? <p role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs text-destructive">{error}</p> : null}

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border/60 bg-card px-3 py-2"><p className="text-[10px] text-muted-foreground">نوبت این روز</p><p className="text-base font-black tabular-nums">{fa(filtered.length)}</p></div>
        <div className="rounded-xl border border-border/60 bg-card px-3 py-2"><p className="text-[10px] text-muted-foreground">در انتظار تایید</p><p className="text-base font-black tabular-nums">{fa(filtered.filter((row) => row.status === "PENDING").length)}</p></div>
        <div className="rounded-xl border border-border/60 bg-card px-3 py-2"><p className="text-[10px] text-muted-foreground">جمع انجام‌شده</p><p className="text-sm font-black tabular-nums">{toman(doneTotal)}</p></div>
        <div className="rounded-xl border border-border/60 bg-card px-3 py-2"><p className="text-[10px] text-muted-foreground">مانده پرداخت</p><p className="text-sm font-black tabular-nums text-amber-600 dark:text-amber-300">{toman(unpaidTotal)}</p></div>
      </div>

      <div className="space-y-2 rounded-2xl border border-border/60 bg-card p-3">
        <div className="flex flex-wrap items-center gap-2">
          <DateFilter date={date} onChange={setDate} />
          <div className="relative min-w-[180px] flex-1">
            <Search className="absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input ref={searchRef} value={q} onChange={(event) => setQ(event.target.value)} placeholder="جستجوی نام، موبایل یا کد نوبت ( / )" className="h-9 pr-9 text-[11px]" />
          </div>
          <Select value={sortKey} onChange={(event) => setSortKey(event.target.value as typeof sortKey)} className="h-9 w-[140px] text-[11px]" aria-label="ترتیب">
            <option value="time">ترتیب: ساعت</option>
            <option value="price">ترتیب: مبلغ</option>
            <option value="name">ترتیب: نام</option>
          </Select>
          <button type="button" onClick={() => setSortDir((current) => (current === "asc" ? "desc" : "asc"))} aria-label="جهت ترتیب" className="flex h-9 w-9 items-center justify-center rounded-xl border border-border/60 bg-card text-muted-foreground hover:bg-muted"><ArrowDownUp className="h-3.5 w-3.5" /></button>
          {isBarber ? (
            <button type="button" aria-pressed={mineOnly} onClick={() => setMineOnly((value) => !value)} className={`h-9 rounded-xl border px-3 text-[11px] font-semibold ${mineOnly ? "border-primary/40 bg-primary/10 text-primary dark:border-brass/40 dark:bg-brass/15 dark:text-brass-light" : "border-border/60 bg-card text-muted-foreground hover:bg-muted"}`}>{mineOnly ? "فقط نوبت‌های من" : "همه نوبت‌ها"}</button>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CHIPS.map((item) => (
            <button key={item.value} type="button" aria-pressed={chip === item.value} onClick={() => setChip(item.value)} className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition-colors ${chip === item.value ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"}`}>{item.label}</button>
          ))}
        </div>
      </div>

      {selected.length ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-primary/25 bg-primary/5 px-3 py-2 text-[11px]">
          <span className="font-semibold">{fa(selected.length)} نوبت انتخاب شده</span>
          <Button size="sm" variant="outline" className="h-7 text-[10px]" disabled={busy} onClick={() => void cancelSelected()}><Trash2 className="h-3 w-3" /> لغو انتخاب‌شده‌ها</Button>
          <button type="button" onClick={() => setSelected([])} className="text-[10px] text-muted-foreground"><X className="h-3 w-3" /> پاک کردن</button>
        </div>
      ) : null}

      <div className="rounded-2xl border border-border/60 bg-card shadow-sm">
        <div className="hidden max-h-[68vh] overflow-auto md:block">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-muted/95 backdrop-blur">
              <TableRow>
                <TableHead className="w-8"><input type="checkbox" aria-label="انتخاب همه" checked={allChecked} onChange={(event) => setSelected(event.target.checked ? view.rows.map((row) => row.id) : [])} className="h-3.5 w-3.5" /></TableHead>
                <TableHead>کد</TableHead>
                <TableHead>مشتری</TableHead>
                <TableHead>خدمت</TableHead>
                <TableHead>آرایشگر</TableHead>
                <TableHead>ساعت</TableHead>
                <TableHead>مبلغ</TableHead>
                <TableHead>وضعیت</TableHead>
                <TableHead className="w-20">عملیات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {view.rows.map((row) => (
                <TableRow key={row.id} data-state={selected.includes(row.id) ? "selected" : undefined} className={selected.includes(row.id) ? "bg-primary/5" : undefined}>
                  <TableCell><input type="checkbox" aria-label={`انتخاب ${row.customerName}`} checked={selected.includes(row.id)} onChange={(event) => setSelected((current) => event.target.checked ? [...current, row.id] : current.filter((id) => id !== row.id))} className="h-3.5 w-3.5" /></TableCell>
                  <TableCell className="font-mono text-[10px] text-muted-foreground" dir="ltr">{row.code}</TableCell>
                  <TableCell>
                    <button type="button" onClick={() => setDetail(row)} className="text-right">
                      <span className="block text-[11px] font-semibold hover:text-primary">{row.customerName}</span>
                      <span className="block text-[9px] text-muted-foreground" dir="ltr">{fa(row.phone)}</span>
                    </button>
                  </TableCell>
                  <TableCell className="text-[11px]">{row.serviceName}</TableCell>
                  <TableCell className="text-[11px]">{row.barberName}</TableCell>
                  <TableCell className="text-[10px] tabular-nums">{minutesToTime(row.startMin)}–{minutesToTime(row.endMin)}</TableCell>
                  <TableCell>
                    <span className="block text-[10px] font-semibold tabular-nums">{toman(row.priceToman - row.discountToman)}</span>
                    {row.paidToman > 0 ? <span className="block text-[8px] text-emerald-600">پرداخت‌شده</span> : row.status !== "CANCELED" ? <span className="block text-[8px] text-amber-600">پرداخت نشده</span> : null}
                  </TableCell>
                  <TableCell>{statusBadge(row.status)}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => setDetail(row)} aria-label="جزئیات" className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"><Eye className="h-3.5 w-3.5" /></button>
                      {row.status === "CONFIRMED" && !row.checkedInAt ? <button type="button" onClick={() => void checkIn(row.id)} className="rounded-lg border border-primary/30 px-1.5 py-1 text-[9px] font-semibold text-primary">ورود</button> : null}
                      <BookingStatusActions id={row.id} status={row.status} onChange={() => void load()} />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!view.rows.length && <TableRow><TableCell colSpan={9} className="py-10 text-center text-[11px] text-muted-foreground">{loading ? "در حال بارگیری…" : "نوبتی با این فیلترها یافت نشد."}</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>

        <div className="space-y-2 p-3 md:hidden">
          {view.rows.map((row) => (
            <article key={row.id} className="rounded-2xl border border-border/60 bg-background/70 p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold">{row.customerName}</p>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{row.serviceName} · {row.barberName}</p>
                </div>
                <span className="shrink-0 rounded-lg bg-muted px-2 py-1 text-[10px] font-bold tabular-nums">{fa(minutesToTime(row.startMin))}</span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 border-t border-border/50 pt-2 text-[11px]">
                <span className="font-semibold tabular-nums">{toman(row.priceToman - row.discountToman)}</span>
                {statusBadge(row.status)}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => setDetail(row)} className="rounded-lg border border-border/60 px-2 py-1 text-[10px]">جزئیات</button>
                {row.status === "CONFIRMED" && !row.checkedInAt ? <button type="button" onClick={() => void checkIn(row.id)} className="rounded-lg border border-primary/30 px-2 py-1 text-[10px] font-semibold text-primary">ثبت ورود</button> : null}
                <BookingStatusActions id={row.id} status={row.status} onChange={() => void load()} />
              </div>
            </article>
          ))}
          {!view.rows.length && <p className="rounded-2xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">{loading ? "در حال بارگیری…" : "نوبتی با این فیلترها یافت نشد."}</p>}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 px-3 py-2 text-[10px] text-muted-foreground">
          <span>{loading ? "در حال بارگیری…" : `${fa(view.from)}–${fa(view.to)} از ${fa(view.total)}`}</span>
          <div className="flex items-center gap-1.5">
            <Select value={String(pageSize)} onChange={(event) => setPageSize(Number(event.target.value))} className="h-7 w-[86px] text-[10px]" aria-label="تعداد در صفحه">
              <option value="10">۱۰ ردیف</option><option value="25">۲۵ ردیف</option><option value="50">۵۰ ردیف</option>
            </Select>
            <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={view.page <= 1} aria-label="صفحه قبل" className="flex h-7 w-7 items-center justify-center rounded-lg border border-border/60 disabled:opacity-40"><ChevronRight className="h-3.5 w-3.5" /></button>
            <span className="tabular-nums">{fa(view.page)} / {fa(view.pages)}</span>
            <button type="button" onClick={() => setPage((current) => Math.min(view.pages, current + 1))} disabled={view.page >= view.pages} aria-label="صفحه بعد" className="flex h-7 w-7 items-center justify-center rounded-lg border border-border/60 disabled:opacity-40"><ChevronLeft className="h-3.5 w-3.5" /></button>
          </div>
        </div>
      </div>

      <Dialog open={detail !== null} onClose={() => setDetail(null)}>
        {detail ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">{detail.customerName} {statusBadge(detail.status)}</DialogTitle>
              <DialogDescription>کد پیگیری <span className="font-mono" dir="ltr">{detail.code}</span> · {formatJalali(detail.date, { withWeekday: true })} · {minutesToTime(detail.startMin)} تا {minutesToTime(detail.endMin)}</DialogDescription>
            </DialogHeader>
            <div className="space-y-2 text-[11px]">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-muted/60 p-2"><p className="text-[9px] text-muted-foreground">خدمت</p><p className="font-semibold">{detail.serviceName}</p></div>
                <div className="rounded-xl bg-muted/60 p-2"><p className="text-[9px] text-muted-foreground">آرایشگر</p><p className="font-semibold">{detail.barberName}</p></div>
                <div className="rounded-xl bg-muted/60 p-2"><p className="text-[9px] text-muted-foreground">مبلغ</p><p className="font-semibold tabular-nums">{toman(detail.priceToman - detail.discountToman)}</p>{detail.discountToman ? <p className="text-[8px] text-emerald-600">تخفیف {toman(detail.discountToman)}</p> : null}</div>
                <div className="rounded-xl bg-muted/60 p-2"><p className="text-[9px] text-muted-foreground">پرداخت</p><p className="font-semibold">{PAYMENT_META[detail.paymentMethod] || detail.paymentMethod} {detail.paidToman > 0 ? "· پرداخت‌شده" : "· پرداخت نشده"}</p></div>
              </div>
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/60 p-2">
                <span className="text-muted-foreground">موبایل:</span><span dir="ltr" className="font-mono">{fa(detail.phone)}</span>
                <button type="button" onClick={() => void copy(detail.phone)} className="mr-auto flex items-center gap-1 text-[10px] text-primary"><Copy className="h-3 w-3" /> کپی</button>
              </div>
              {detail.note ? <p className="flex items-start gap-1 rounded-xl bg-amber-500/10 p-2 text-[10px] text-amber-700 dark:text-amber-300"><StickyNote className="mt-0.5 h-3 w-3 shrink-0" /> {detail.note}</p> : null}
              <div className="flex flex-wrap gap-2 text-[9px] text-muted-foreground">
                {detail.checkedInAt ? <span>ورود: {new Date(detail.checkedInAt).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" })}</span> : null}
                {detail.startedAt ? <span>شروع خدمت ثبت شده</span> : null}
                {detail.completedAt ? <span>پایان خدمت ثبت شده</span> : null}
                {["PENDING", "REFUNDED", "REJECTED"].includes(detail.refundStatus || "") ? <Badge variant="warning">بازپرداخت: {detail.refundStatus === "PENDING" ? "در انتظار" : detail.refundStatus === "REFUNDED" ? "انجام شد" : "رد شد"}</Badge> : null}
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button type="button" size="sm" variant="outline" onClick={() => void copy(`${window.location.origin}/track?code=${encodeURIComponent(detail.code)}&phone=${encodeURIComponent(detail.phone)}`)}><Copy className="h-3.5 w-3.5" /> کپی لینک پیگیری</Button>
                <Link href={`/admin/customers?q=${encodeURIComponent(detail.phone)}`} className="inline-flex h-9 items-center rounded-full border border-border/60 px-3 text-[11px] font-semibold hover:bg-muted">پرونده مشتری</Link>
                <Button type="button" size="sm" variant="outline" onClick={() => { setDetail(null); void load(); }}>بستن</Button>
              </div>
            </div>
          </>
        ) : null}
      </Dialog>
    </div>
  );
}

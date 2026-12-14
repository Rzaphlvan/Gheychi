"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Copy, Download, Eye, Gift, Pencil, Plus, RefreshCw, Search, Star, Tag, Users, Wallet, X } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatCard } from "@/components/admin/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { apiGet, apiPost, errorMessage } from "@/lib/api-client";
import { downloadCsv, paginate, sortRows, toCsv, type SortDir } from "@/lib/list";
import { fa, formatJalali, toman } from "@/lib/utils";

type Customer = {
  id: string; name: string; phone: string; source: string; preferences: string; notes: string;
  tags: string[]; tier: string; points: number; walletBalance: number; visits: number; totalSpent: number; lastVisit: string | null;
};
type Retention = { id: string; name: string; phone: string; lastVisit: string; visits: number };

const SOURCE_LABEL: Record<string, string> = { WALK_IN: "گذری", PERSONAL: "شخصی آرایشگر", REFERRAL: "معرفی‌شده", ONLINE: "آنلاین" };
const TIER_LABEL: Record<string, string> = { BRONZE: "برنزی", SILVER: "نقره‌ای", GOLD: "طلایی", VIP: "ویژه" };
const EMPTY = { id: "", name: "", phone: "", source: "PERSONAL", preferences: "", notes: "", tags: "" };
const CHIPS = [
  { value: "ALL", label: "همه" },
  { value: "VIP", label: "طلایی و ویژه" },
  { value: "REMINDER", label: "نیازمند یادآوری" },
  { value: "WALLET", label: "کیف پول دار" },
  { value: "TAGGED", label: "برچسب‌دار" }
];
type SortKey = "lastVisit" | "spend" | "visits" | "name";

export default function CustomersPage() {
  const [rows, setRows] = useState<Customer[]>([]);
  const [retention, setRetention] = useState<Retention[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("ALL");
  const [tier, setTier] = useState("ALL");
  const [chip, setChip] = useState("ALL");
  const [sortKey, setSortKey] = useState<SortKey>("lastVisit");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkTag, setBulkTag] = useState("");
  const [editing, setEditing] = useState<typeof EMPTY | null>(null);
  const [detail, setDetail] = useState<Customer | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const data = await apiGet<{ customers: Customer[]; retention: Retention[] }>("/api/v1/customers");
      setRows(data.customers || []);
      setRetention(data.retention || []);
    } catch (reason) { setError(errorMessage(reason, "فهرست مشتریان دریافت نشد.")); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get("q");
    if (initial) setQuery(initial);
  }, []);

  const reminderIds = useMemo(() => new Set(retention.map((item) => item.id)), [retention]);
  const filtered = useMemo(() => {
    const list = rows
      .filter((row) => (source === "ALL" ? true : row.source === source))
      .filter((row) => (tier === "ALL" ? true : row.tier === tier))
      .filter((row) => {
        if (chip === "VIP") return row.tier === "GOLD" || row.tier === "VIP";
        if (chip === "REMINDER") return reminderIds.has(row.id);
        if (chip === "WALLET") return Number(row.walletBalance) > 0;
        if (chip === "TAGGED") return row.tags.length > 0;
        return true;
      })
      .filter((row) => (query ? row.name.includes(query) || row.phone.includes(query) || row.tags.some((tag) => tag.includes(query)) : true));
    const value = sortKey === "spend" ? (row: Customer) => Number(row.totalSpent) : sortKey === "visits" ? (row: Customer) => Number(row.visits) : sortKey === "name" ? (row: Customer) => row.name : (row: Customer) => row.lastVisit || "";
    return sortRows(list, value, sortDir);
  }, [rows, source, tier, chip, query, reminderIds, sortKey, sortDir]);

  useEffect(() => { setPage(1); }, [source, tier, chip, query, pageSize]);
  const view = paginate(filtered, page, pageSize);
  const totalSpent = filtered.reduce((sum, row) => sum + Number(row.totalSpent || 0), 0);
  const totalWallet = filtered.reduce((sum, row) => sum + Number(row.walletBalance || 0), 0);
  const allChecked = view.rows.length > 0 && view.rows.every((row) => selected.includes(row.id));

  async function save() {
    if (!editing) return;
    setSaving(true); setError(""); setMessage("");
    try {
      await apiPost("/api/v1/customers", {
        type: "customer",
        customerId: editing.id || undefined,
        name: editing.name, phone: editing.phone, source: editing.source,
        preferences: editing.preferences, notes: editing.notes,
        tags: editing.tags.split(",").map((tag) => tag.trim()).filter(Boolean)
      });
      setMessage(editing.id ? "مشتری به‌روزرسانی شد." : "مشتری جدید ثبت شد.");
      setEditing(null);
      await load();
    } catch (reason) { setError(errorMessage(reason, "ذخیره مشتری انجام نشد.")); }
    finally { setSaving(false); }
  }

  async function applyBulkTag() {
    const tag = bulkTag.trim();
    if (!tag || !selected.length) return;
    setSaving(true); setError(""); setMessage("");
    let failed = 0;
    for (const id of selected) {
      const row = rows.find((item) => item.id === id);
      if (!row) continue;
      const tags = Array.from(new Set([...row.tags, tag])).slice(0, 10);
      try {
        await apiPost("/api/v1/customers", { type: "customer", customerId: row.id, name: row.name, phone: row.phone, source: row.source, preferences: row.preferences, notes: row.notes, tags });
      } catch { failed += 1; }
    }
    setSelected([]);
    setBulkTag("");
    await load();
    setSaving(false);
    setMessage(failed ? `${fa(selected.length - failed)} مشتری برچسب گرفتند.` : `برچسب «${tag}» برای ${fa(selected.length)} مشتری ثبت شد.`);
  }

  async function copyPhones() {
    const phones = filtered.map((row) => row.phone).join("\n");
    if (!phones) return;
    try { await navigator.clipboard.writeText(phones); setMessage(`شماره ${fa(filtered.length)} مشتری کپی شد.`); } catch { setError("مرورگر اجازه کپی نداد."); }
  }

  function exportCsv() {
    const csv = toCsv(
      ["نام", "موبایل", "سطح", "مراجعه", "مجموع خرید", "کیف پول", "آخرین مراجعه", "برچسب", "یادداشت"],
      filtered.map((row) => [row.name, row.phone, TIER_LABEL[row.tier] || row.tier, row.visits, row.totalSpent, row.walletBalance, row.lastVisit || "", row.tags.join(" | "), row.notes])
    );
    downloadCsv("customers.csv", csv);
  }

  async function copy(text: string) {
    try { await navigator.clipboard.writeText(text); } catch { /* clipboard blocked */ }
  }

  return (
    <div className="space-y-4" dir="rtl">
      <PageHeader
        title="مشتریان و باشگاه"
        description="سابقه، برچسب، یادداشت و کیف پول هر مشتری. مشتری جدید هنگام ثبت نوبت هم ساخته می‌شود."
        actions={
          <>
            <Button size="sm" variant="outline" onClick={() => void copyPhones()} disabled={!filtered.length}><Copy className="h-3.5 w-3.5" /> کپی شماره‌ها</Button>
            <Button size="sm" variant="outline" onClick={exportCsv} disabled={!filtered.length}><Download className="h-3.5 w-3.5" /> خروجی CSV</Button>
            <Button size="sm" variant="outline" onClick={() => void load()} disabled={loading}><RefreshCw className={loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} /> تازه‌سازی</Button>
            <Button size="sm" onClick={() => setEditing({ ...EMPTY })}><Plus className="h-3.5 w-3.5" /> مشتری جدید</Button>
          </>
        }
      />

      {error ? <p role="alert" className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p> : null}
      {message ? <p role="status" className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">{message}</p> : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="کل مشتریان" value={`${fa(filtered.length)} نفر`} icon={Users} loading={loading} />
        <StatCard label="مجموع خرید" value={toman(totalSpent)} hint="از نوبت‌های انجام‌شده" icon={Star} tone="bg-amber-500/10 text-amber-600 dark:text-amber-300" loading={loading} />
        <StatCard label="مانده کیف پول" value={toman(totalWallet)} icon={Wallet} tone="bg-sky-500/10 text-sky-600 dark:text-sky-300" loading={loading} />
        <StatCard label="نیازمند یادآوری" value={`${fa(filtered.filter((row) => reminderIds.has(row.id)).length)} نفر`} hint="بیش از ۳۰ روز" icon={Gift} tone="bg-emerald-500/10 text-emerald-600 dark:text-emerald-300" loading={loading} />
      </div>

      <div className="space-y-2 rounded-2xl border border-border/60 bg-card p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="جستجوی نام، موبایل یا برچسب…" className="h-9 pr-9 text-xs" />
          </div>
          <Select value={source} onChange={(event) => setSource(event.target.value)} className="h-9 w-36 text-xs" aria-label="مبدأ">
            <option value="ALL">همه مبدأها</option>
            {Object.entries(SOURCE_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
          <Select value={tier} onChange={(event) => setTier(event.target.value)} className="h-9 w-32 text-xs" aria-label="سطح">
            <option value="ALL">همه سطح‌ها</option>
            {Object.entries(TIER_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
          <Select value={sortKey} onChange={(event) => setSortKey(event.target.value as SortKey)} className="h-9 w-36 text-xs" aria-label="ترتیب">
            <option value="lastVisit">آخرین مراجعه</option>
            <option value="spend">بیشترین خرید</option>
            <option value="visits">بیشترین مراجعه</option>
            <option value="name">نام</option>
          </Select>
          <button type="button" onClick={() => setSortDir((current) => (current === "asc" ? "desc" : "asc"))} className="h-9 rounded-xl border border-border/60 px-2 text-[10px] font-semibold text-muted-foreground hover:bg-muted">{sortDir === "asc" ? "صعودی" : "نزولی"}</button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CHIPS.map((item) => (
            <button key={item.value} type="button" aria-pressed={chip === item.value} onClick={() => setChip(item.value)} className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition-colors ${chip === item.value ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"}`}>{item.label}</button>
          ))}
        </div>
      </div>

      {selected.length ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-primary/25 bg-primary/5 px-3 py-2 text-[11px]">
          <span className="font-semibold">{fa(selected.length)} مشتری انتخاب شده</span>
          <Input value={bulkTag} onChange={(event) => setBulkTag(event.target.value)} placeholder="برچسب گروهی" className="h-8 w-40 text-[11px]" />
          <Button size="sm" variant="outline" className="h-8 text-[10px]" disabled={saving || !bulkTag.trim()} onClick={() => void applyBulkTag()}><Tag className="h-3 w-3" /> افزودن برچسب</Button>
          <button type="button" onClick={() => setSelected([])} className="text-[10px] text-muted-foreground"><X className="h-3 w-3" /> پاک کردن</button>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm">
        <div className="hidden max-h-[65vh] overflow-auto md:block">
          <Table containerClassName="rounded-none border-0 shadow-none">
            <TableHeader className="sticky top-0 z-10 bg-muted/95 backdrop-blur">
              <TableRow>
                <TableHead className="w-8"><input type="checkbox" aria-label="انتخاب همه" checked={allChecked} onChange={(event) => setSelected(event.target.checked ? view.rows.map((row) => row.id) : [])} className="h-3.5 w-3.5" /></TableHead>
                <TableHead>مشتری</TableHead>
                <TableHead>سطح</TableHead>
                <TableHead>مراجعه</TableHead>
                <TableHead>مجموع خرید</TableHead>
                <TableHead>برچسب</TableHead>
                <TableHead>کیف پول</TableHead>
                <TableHead>آخرین مراجعه</TableHead>
                <TableHead className="w-24">عملیات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {view.rows.map((row) => (
                <TableRow key={row.id} className={selected.includes(row.id) ? "bg-primary/5" : undefined}>
                  <TableCell><input type="checkbox" aria-label={`انتخاب ${row.name}`} checked={selected.includes(row.id)} onChange={(event) => setSelected((current) => event.target.checked ? [...current, row.id] : current.filter((id) => id !== row.id))} className="h-3.5 w-3.5" /></TableCell>
                  <TableCell>
                    <button type="button" onClick={() => setDetail(row)} className="text-right">
                      <span className="block text-[11px] font-semibold hover:text-primary">{row.name}</span>
                      <span className="block text-[10px] text-muted-foreground" dir="ltr">{fa(row.phone)}</span>
                      {row.notes ? <span className="mt-0.5 block max-w-44 truncate text-[9px] text-muted-foreground">{row.notes}</span> : null}
                    </button>
                  </TableCell>
                  <TableCell><Badge variant="outline">{TIER_LABEL[row.tier] || row.tier}</Badge></TableCell>
                  <TableCell className="text-[10px] tabular-nums">{fa(row.visits)}</TableCell>
                  <TableCell className="text-[10px] font-semibold tabular-nums">{toman(row.totalSpent)}</TableCell>
                  <TableCell><div className="flex max-w-40 flex-wrap gap-1">{row.tags.length ? row.tags.map((tag) => <span key={tag} className="rounded bg-muted px-1.5 py-0.5 text-[9px]">{tag}</span>) : <span className="text-[9px] text-muted-foreground">—</span>}</div></TableCell>
                  <TableCell className="text-[10px] tabular-nums">{Number(row.walletBalance) ? toman(row.walletBalance) : "—"}</TableCell>
                  <TableCell className="text-[10px] text-muted-foreground">{row.lastVisit ? formatJalali(row.lastVisit, { withYear: false }) : "—"}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => setDetail(row)} aria-label="کارت مشتری" className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"><Eye className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => setEditing({ id: row.id, name: row.name, phone: row.phone, source: row.source, preferences: row.preferences || "", notes: row.notes || "", tags: row.tags.join(", ") })} aria-label="ویرایش" className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"><Pencil className="h-3.5 w-3.5" /></button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!view.rows.length && <TableRow><TableCell colSpan={9} className="py-10 text-center text-[11px] text-muted-foreground">{loading ? "در حال بارگیری…" : "مشتری با این فیلتر پیدا نشد."}</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>

        <div className="space-y-2 p-3 md:hidden">
          {view.rows.map((row) => (
            <article key={row.id} className="rounded-2xl border border-border/60 bg-background/70 p-3">
              <div className="flex items-start justify-between gap-2">
                <button type="button" onClick={() => setDetail(row)} className="min-w-0 text-right">
                  <p className="truncate text-xs font-bold">{row.name}</p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground" dir="ltr">{fa(row.phone)}</p>
                </button>
                <Badge variant="outline">{TIER_LABEL[row.tier] || row.tier}</Badge>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-1 border-t border-border/50 pt-2 text-[10px] text-muted-foreground">
                <span>{fa(row.visits)} مراجعه</span><span>{toman(row.totalSpent)}</span><span>{row.lastVisit ? formatJalali(row.lastVisit, { withYear: false }) : "—"}</span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <button type="button" onClick={() => setEditing({ id: row.id, name: row.name, phone: row.phone, source: row.source, preferences: row.preferences || "", notes: row.notes || "", tags: row.tags.join(", ") })} className="rounded-lg border border-border/60 px-2 py-1 text-[10px]">ویرایش</button>
                <button type="button" onClick={() => void copy(row.phone)} className="flex items-center gap-1 text-[10px] text-primary"><Copy className="h-3 w-3" /> کپی تلفن</button>
              </div>
            </article>
          ))}
          {!view.rows.length && <p className="rounded-2xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">{loading ? "در حال بارگیری…" : "مشتری با این فیلتر پیدا نشد."}</p>}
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

      <section className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
        <h2 className="text-sm font-bold">مشتریان نیازمند یادآوری</h2>
        <p className="mt-1 text-[11px] text-muted-foreground">بیش از ۳۰ روز از آخرین مراجعه گذشته است.</p>
        {retention.length === 0 ? <p className="mt-4 rounded-xl border border-dashed border-border px-4 py-6 text-center text-xs text-muted-foreground">همه مشتریان در ۳۰ روز اخیر مراجعه کرده‌اند.</p> : (
          <ul className="mt-3 divide-y divide-border/50">
            {retention.slice(0, 10).map((row) => (
              <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-[11px]">
                <span className="font-medium">{row.name}</span>
                <span className="text-muted-foreground" dir="ltr">{fa(row.phone)}</span>
                <span className="text-muted-foreground">{formatJalali(row.lastVisit, { withYear: false })}</span>
                <span className="text-muted-foreground">{fa(row.visits)} مراجعه</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Dialog open={detail !== null} onClose={() => setDetail(null)}>
        {detail ? (
          <>
            <DialogHeader>
              <DialogTitle>{detail.name} <Badge variant="outline">{TIER_LABEL[detail.tier] || detail.tier}</Badge></DialogTitle>
              <DialogDescription>کارت مشتری · {SOURCE_LABEL[detail.source] || detail.source}{detail.lastVisit ? ` · آخرین مراجعه ${formatJalali(detail.lastVisit)}` : ""}</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-xl bg-muted/60 p-2"><p className="text-[9px] text-muted-foreground">مراجعه</p><p className="font-bold">{fa(detail.visits)} بار</p></div>
              <div className="rounded-xl bg-muted/60 p-2"><p className="text-[9px] text-muted-foreground">مجموع خرید</p><p className="font-bold">{toman(detail.totalSpent)}</p></div>
              <div className="rounded-xl bg-muted/60 p-2"><p className="text-[9px] text-muted-foreground">کیف پول</p><p className="font-bold">{toman(detail.walletBalance)}</p></div>
              <div className="rounded-xl bg-muted/60 p-2"><p className="text-[9px] text-muted-foreground">امتیاز</p><p className="font-bold">{fa(detail.points)}</p></div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-border/60 p-2 text-[11px]">
              <span className="text-muted-foreground">موبایل:</span><span dir="ltr" className="font-mono">{fa(detail.phone)}</span>
              <button type="button" onClick={() => void copy(detail.phone)} className="mr-auto flex items-center gap-1 text-[10px] text-primary"><Copy className="h-3 w-3" /> کپی</button>
            </div>
            {detail.tags.length ? <p className="mt-2 flex flex-wrap gap-1">{detail.tags.map((tag) => <span key={tag} className="rounded bg-muted px-1.5 py-0.5 text-[9px]">{tag}</span>)}</p> : null}
            {detail.preferences ? <p className="mt-2 text-[10px] text-muted-foreground">ترجیح: {detail.preferences}</p> : null}
            {detail.notes ? <p className="mt-2 rounded-xl bg-amber-500/10 p-2 text-[10px] text-amber-700 dark:text-amber-300">یادداشت: {detail.notes}</p> : null}
            <div className="mt-3 flex gap-2">
              <Button type="button" size="sm" onClick={() => { setEditing({ id: detail.id, name: detail.name, phone: detail.phone, source: detail.source, preferences: detail.preferences || "", notes: detail.notes || "", tags: detail.tags.join(", ") }); setDetail(null); }}><Pencil className="h-3.5 w-3.5" /> ویرایش</Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setDetail(null)}>بستن</Button>
            </div>
          </>
        ) : null}
      </Dialog>

      <Dialog open={editing !== null} onClose={() => setEditing(null)}>
        {editing ? (
          <>
            <DialogHeader>
              <DialogTitle>{editing.id ? "ویرایش مشتری" : "مشتری جدید"}</DialogTitle>
              <DialogDescription>یادداشت و برچسب به تیم کمک می‌کند مشتری را بهتر بشناسد. این اطلاعات فقط در همین مجموعه دیده می‌شود.</DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <label className="block space-y-1 text-[11px] text-muted-foreground">نام<Input value={editing.name} onChange={(event) => setEditing({ ...editing, name: event.target.value })} /></label>
              <label className="block space-y-1 text-[11px] text-muted-foreground">شماره همراه<Input value={editing.phone} onChange={(event) => setEditing({ ...editing, phone: event.target.value })} dir="ltr" /></label>
              <label className="block space-y-1 text-[11px] text-muted-foreground">منبع
                <Select value={editing.source} onChange={(event) => setEditing({ ...editing, source: event.target.value })}>
                  {Object.entries(SOURCE_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </Select>
              </label>
              <label className="block space-y-1 text-[11px] text-muted-foreground">برچسب‌ها (با ویرگول جدا کنید)<Input value={editing.tags} onChange={(event) => setEditing({ ...editing, tags: event.target.value })} placeholder="وفادار، فید، عصرها" /></label>
              <label className="block space-y-1 text-[11px] text-muted-foreground">ترجیحات<Input value={editing.preferences} onChange={(event) => setEditing({ ...editing, preferences: event.target.value })} placeholder="مثلا اصلاح کوتاه" /></label>
              <label className="block space-y-1 text-[11px] text-muted-foreground">یادداشت داخلی<Textarea value={editing.notes} onChange={(event) => setEditing({ ...editing, notes: event.target.value })} placeholder="نکته‌های مهم برای تیم" /></label>
              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" size="sm" variant="outline" onClick={() => setEditing(null)}>انصراف</Button>
                <Button type="button" size="sm" disabled={saving} onClick={() => void save()}>{saving ? "در حال ذخیره…" : "ذخیره"}</Button>
              </div>
            </div>
          </>
        ) : null}
      </Dialog>
    </div>
  );
}

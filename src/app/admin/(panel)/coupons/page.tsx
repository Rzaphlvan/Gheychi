"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw, Ticket } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatCard } from "@/components/admin/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { JalaliDatePicker } from "@/components/admin/JalaliDatePicker";
import { apiGet, apiPost, errorMessage } from "@/lib/api-client";
import { fa, formatJalali, toman } from "@/lib/utils";

type Coupon = { id: string; code: string; kind: "PERCENT" | "AMOUNT"; value: number; active: boolean; expiresAt: string | null };

export default function CouponsPage() {
  const [rows, setRows] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [code, setCode] = useState("");
  const [kind, setKind] = useState<"PERCENT" | "AMOUNT">("PERCENT");
  const [value, setValue] = useState("");
  const [expiresAt, setExpiresAt] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiGet<{ coupons: Coupon[] }>("/api/v1/customers");
      setRows(data.coupons || []);
    } catch (reason) {
      setError(errorMessage(reason, "کدهای تخفیف دریافت نشد."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await apiPost("/api/v1/customers", {
        type: "coupon",
        code: code.trim().toUpperCase(),
        kind,
        value: Number(value),
        expiresAt: expiresAt || null,
        active: true
      });
      setMessage("کد تخفیف ذخیره شد.");
      setCode("");
      setValue("");
      setExpiresAt("");
      await load();
    } catch (reason) {
      setError(errorMessage(reason, "ثبت کد تخفیف انجام نشد."));
    } finally {
      setSaving(false);
    }
  }

  const activeCount = rows.filter((row) => row.active).length;

  return (
    <div className="space-y-4" dir="rtl">
      <PageHeader
        title="کد تخفیف"
        description="کد تخفیف در ثبت نوبت پذیرفته می‌شود. مبلغ یا درصد از قیمت خدمت کم می‌شود."
        actions={
          <Button size="sm" variant="outline" onClick={() => void load()} disabled={loading}>
            <RefreshCw className={loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} /> تازه‌سازی
          </Button>
        }
      />

      {error ? <p role="alert" className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p> : null}
      {message ? <p role="status" className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">{message}</p> : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="کل کدها" value={fa(rows.length)} icon={Ticket} loading={loading} />
        <StatCard label="کدهای فعال" value={fa(activeCount)} icon={Ticket} tone="bg-emerald-500/10 text-emerald-600 dark:text-emerald-300" loading={loading} />
        <StatCard label="کدهای غیرفعال" value={fa(rows.length - activeCount)} icon={Ticket} tone="bg-amber-500/10 text-amber-600 dark:text-amber-300" loading={loading} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[380px_minmax(0,1fr)]">
        <form onSubmit={create} className="space-y-3 rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
          <h2 className="text-sm font-bold">کد تخفیف جدید</h2>
          <label className="block space-y-1 text-xs text-muted-foreground">
            <span>کد</span>
            <Input required value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder="مثلا FIDEMONDAY" className="font-mono" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1 text-xs text-muted-foreground">
              <span>نوع</span>
              <Select value={kind} onChange={(event) => setKind(event.target.value as "PERCENT" | "AMOUNT")}>
                <option value="PERCENT">درصدی</option>
                <option value="AMOUNT">مبلغ ثابت</option>
              </Select>
            </label>
            <label className="block space-y-1 text-xs text-muted-foreground">
              <span>مقدار</span>
              <Input type="number" min={1} required value={value} onChange={(event) => setValue(event.target.value)} placeholder={kind === "PERCENT" ? "۱۵" : "۵۰۰۰۰"} />
            </label>
          </div>
          <div className="space-y-1 text-xs text-muted-foreground">
            <span className="block">تاریخ انقضا (اختیاری)</span>
            <JalaliDatePicker value={expiresAt} onChange={setExpiresAt} min="" placeholder="بدون تاریخ انقضا" />
          </div>
          <Button type="submit" className="w-full" disabled={saving}>{saving ? "در حال ذخیره…" : "ذخیره کد"}</Button>
        </form>

        <div className="overflow-x-auto rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
          <h2 className="text-sm font-bold">کدهای ثبت‌شده</h2>
          {loading ? (
            <div className="mt-3 space-y-2" aria-busy="true">{[1, 2, 3].map((item) => <div key={item} className="h-10 animate-pulse rounded-xl bg-muted" />)}</div>
          ) : rows.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-border px-4 py-8 text-center text-xs text-muted-foreground">هنوز کد تخفیفی ثبت نشده است.</p>
          ) : (
            <table className="mt-3 w-full min-w-[420px] text-right text-[11px]">
              <thead className="text-muted-foreground">
                <tr className="border-b border-border/60">
                  <th className="px-2 py-2 font-medium">کد</th>
                  <th className="px-2 py-2 font-medium">مقدار</th>
                  <th className="px-2 py-2 font-medium">انقضا</th>
                  <th className="px-2 py-2 font-medium">وضعیت</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-b border-border/40 last:border-0">
                    <td className="px-2 py-2.5 font-mono font-bold" dir="ltr">{row.code}</td>
                    <td className="px-2 py-2.5 tabular-nums">{row.kind === "PERCENT" ? `${fa(row.value)}٪` : toman(row.value)}</td>
                    <td className="px-2 py-2.5 text-muted-foreground">{row.expiresAt ? formatJalali(row.expiresAt, { withYear: false }) : "بدون انقضا"}</td>
                    <td className="px-2 py-2.5"><Badge variant={row.active ? "success" : "secondary"}>{row.active ? "فعال" : "غیرفعال"}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

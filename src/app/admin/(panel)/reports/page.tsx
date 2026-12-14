"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, RefreshCw, TrendingUp, Wallet } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatCard } from "@/components/admin/StatCard";
import { AreaChart, DonutChart, HBarChart } from "@/components/charts/Charts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { apiGet, errorMessage } from "@/lib/api-client";
import { fa, formatJalali, toman, todayIso } from "@/lib/utils";

type Report = {
  range: { from: string; to: string };
  summary: { revenue: number; refunded: number; netRevenue: number; commission: number; rent: number; expenses: number; netProfit: number; outstandingCommission: number };
  finance: { ledger: Array<{ id: string; kind: string; amount: number; status: string; description: string; created_at: string }> };
  bySource: Array<{ source: string; count: number; revenue: number }>;
  byService: Array<{ serviceName: string; count: number; revenue: number }>;
  byBarber: Array<{ barberName: string; barberId: string; kind: string; amount: number }>;
};

const SOURCE_LABEL: Record<string, string> = { WALK_IN: "گذری", PERSONAL: "شخصی آرایشگر", REFERRAL: "معرفی‌شده", ONLINE: "آنلاین" };

export default function ReportsPage() {
  const [data, setData] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [period, setPeriod] = useState("month");
  const [from, setFrom] = useState(`${todayIso().slice(0, 7)}-01`);
  const [to, setTo] = useState(todayIso());

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const params = new URLSearchParams({ period });
      if (period === "custom") { params.set("from", from); params.set("to", to); }
      setData(await apiGet<Report>(`/api/v1/reports?${params.toString()}`));
    } catch (reason) { setError(errorMessage(reason, "گزارش دریافت نشد.")); }
    finally { setLoading(false); }
  }, [period, from, to]);

  useEffect(() => { void load(); }, [load]);

  const revenueSeries = useMemo(() => {
    const byDay = new Map<string, number>();
    for (const entry of data?.finance.ledger || []) {
      if (entry.kind !== "SERVICE_REVENUE" || entry.status !== "PAID") continue;
      const day = String(entry.created_at || "").slice(0, 10);
      if (day) byDay.set(day, (byDay.get(day) || 0) + Number(entry.amount || 0));
    }
    return Array.from(byDay.entries()).sort(([a], [b]) => a < b ? -1 : 1).map(([day, value]) => ({ label: formatJalali(day, { withYear: false }), value }));
  }, [data]);

  const barberRows = useMemo(() => {
    const map = new Map<string, { revenue: number; commission: number }>();
    for (const row of data?.byBarber || []) {
      const current = map.get(row.barberName) || { revenue: 0, commission: 0 };
      if (row.kind === "SERVICE_REVENUE") current.revenue += Number(row.amount || 0);
      if (row.kind === "BARBER_COMMISSION") current.commission += Number(row.amount || 0);
      map.set(row.barberName, current);
    }
    return Array.from(map, ([name, value]) => ({ name, ...value })).sort((a, b) => b.revenue - a.revenue);
  }, [data]);

  function exportCsv() {
    if (!data) return;
    const lines = [
      `بازه,${data.range.from},${data.range.to}`,
      `درآمد,پورسانت,اجاره,هزینه,سود خالص`,
      `${data.summary.revenue},${data.summary.commission},${data.summary.rent},${data.summary.expenses},${data.summary.netProfit}`,
      "",
      "خدمت,تعداد,درآمد",
      ...data.byService.map((row) => `"${row.serviceName}",${row.count},${row.revenue}`),
      "",
      "آرایشگر,درآمد,پورسانت,سهم سالن",
      ...barberRows.map((row) => `"${row.name}",${row.revenue},${row.commission},${row.revenue - row.commission}`)
    ];
    const blob = new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `tiyma-report-${data.range.from}-${data.range.to}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  const summary = data?.summary;

  return (
    <div className="space-y-4" dir="rtl">
      <PageHeader
        title="گزارش عملکرد"
        description="درآمد، پورسانت، اجاره، هزینه و سود خالص در بازه انتخابی."
        actions={
          <>
            <Button size="sm" variant="outline" onClick={() => void load()} disabled={loading}><RefreshCw className={loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} /> تازه‌سازی</Button>
            <Button size="sm" variant="outline" onClick={exportCsv} disabled={!data}><Download className="h-3.5 w-3.5" /> خروجی CSV</Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border/60 bg-card p-2">
        <Select value={period} onChange={(event) => setPeriod(event.target.value)} className="h-9 w-36 text-[11px]">
          <option value="today">امروز</option>
          <option value="week">این هفته</option>
          <option value="month">این ماه</option>
          <option value="custom">بازه دلخواه</option>
        </Select>
        {period === "custom" ? <>
          <Input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="h-9 w-36 text-[11px]" aria-label="از تاریخ" />
          <Input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="h-9 w-36 text-[11px]" aria-label="تا تاریخ" />
        </> : null}
        <span className="mr-auto text-[10px] text-muted-foreground">{data ? `${formatJalali(data.range.from)} تا ${formatJalali(data.range.to)}` : ""}</span>
      </div>

      {error ? <p role="alert" className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p> : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="درآمد خدمات" value={toman(summary?.revenue)} hint={`برگشتی: ${toman(summary?.refunded)}`} icon={TrendingUp} tone="bg-emerald-500/10 text-emerald-600 dark:text-emerald-300" loading={loading} />
        <StatCard label="پورسانت آرایشگران" value={toman(summary?.commission)} hint={`پرداخت‌نشده: ${toman(summary?.outstandingCommission)}`} icon={Wallet} tone="bg-violet-500/10 text-violet-600 dark:text-violet-300" loading={loading} />
        <StatCard label="اجاره و هزینه" value={toman(Number(summary?.rent || 0) + Number(summary?.expenses || 0))} hint={`اجاره ${toman(summary?.rent)}`} icon={Wallet} tone="bg-amber-500/10 text-amber-600 dark:text-amber-300" loading={loading} />
        <StatCard label="سود خالص" value={toman(summary?.netProfit)} hint="درآمد − پورسانت − اجاره − هزینه" icon={Wallet} loading={loading} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm lg:col-span-2">
          <h2 className="text-sm font-bold">درآمد روزانه</h2>
          <div className="mt-4">{loading ? <div className="h-44 animate-pulse rounded-xl bg-muted" /> : <AreaChart data={revenueSeries} />}</div>
        </section>
        <section className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
          <h2 className="text-sm font-bold">درآمد به تفکیک منبع</h2>
          <div className="mt-4">{loading ? <div className="h-36 animate-pulse rounded-xl bg-muted" /> : <DonutChart data={(data?.bySource || []).filter((row) => row.revenue > 0).map((row) => ({ label: SOURCE_LABEL[row.source] || row.source, value: row.revenue }))} centerLabel="بر اساس درآمد" />}</div>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
          <h2 className="text-sm font-bold">درآمد هر خدمت</h2>
          <div className="mt-4">{loading ? <div className="h-40 animate-pulse rounded-xl bg-muted" /> : <HBarChart data={(data?.byService || []).filter((row) => row.revenue > 0).map((row) => ({ label: row.serviceName, value: row.revenue }))} emptyText="درآمدی برای نمایش نیست." />}</div>
        </section>
        <section className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
          <h2 className="text-sm font-bold">درآمد هر آرایشگر</h2>
          <div className="mt-4">{loading ? <div className="h-40 animate-pulse rounded-xl bg-muted" /> : <HBarChart data={barberRows.map((row) => ({ label: row.name, value: row.revenue }))} emptyText="درآمدی برای نمایش نیست." />}</div>
        </section>
      </div>

      <section className="overflow-x-auto rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
        <h2 className="text-sm font-bold">تسویه با آرایشگران</h2>
        {barberRows.length === 0 ? <p className="mt-4 rounded-xl border border-dashed border-border px-4 py-8 text-center text-xs text-muted-foreground">در این بازه تسویه‌ای ثبت نشده است.</p> : (
          <table className="mt-3 w-full text-right text-[11px]">
            <thead className="text-muted-foreground"><tr className="border-b border-border/60"><th className="px-2 py-2 font-medium">آرایشگر</th><th className="px-2 py-2 font-medium">درآمد</th><th className="px-2 py-2 font-medium">پورسانت</th><th className="px-2 py-2 font-medium">سهم سالن</th></tr></thead>
            <tbody>{barberRows.map((row) => (
              <tr key={row.name} className="border-b border-border/40 last:border-0">
                <td className="px-2 py-2.5 font-medium">{row.name}</td>
                <td className="px-2 py-2.5 tabular-nums">{toman(row.revenue)}</td>
                <td className="px-2 py-2.5 tabular-nums text-amber-600 dark:text-amber-300">{toman(row.commission)}</td>
                <td className="px-2 py-2.5 font-semibold tabular-nums text-emerald-600 dark:text-emerald-300">{toman(row.revenue - row.commission)}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
        <p className="mt-3 text-[10px] text-muted-foreground">{data ? `${fa(data.finance.ledger.length)} گردش مالی در این بازه` : ""}</p>
      </section>
    </div>
  );
}

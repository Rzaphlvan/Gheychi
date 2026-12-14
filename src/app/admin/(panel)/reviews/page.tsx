"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, EyeOff, RefreshCw, Star } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatCard } from "@/components/admin/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiGet, apiPost, errorMessage } from "@/lib/api-client";
import { fa, formatJalali } from "@/lib/utils";

type Review = {
  id: string; customerName: string; barberName: string; rating: number;
  text: string; published: boolean; createdAt: string;
};

function Stars({ count }: { count: number }) {
  return (
    <span className="flex items-center gap-0.5" aria-label={`${fa(count)} از ۵`}>
      {Array.from({ length: 5 }, (_, index) => (
        <Star key={index} className={"h-3 w-3 " + (index < count ? "fill-amber-400 text-amber-400" : "text-neutral-300")} aria-hidden="true" />
      ))}
    </span>
  );
}

export default function ReviewsPage() {
  const [rows, setRows] = useState<Review[]>([]);
  const [filter, setFilter] = useState<"ALL" | "PENDING" | "PUBLISHED">("ALL");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiGet<{ reviews: Review[] }>("/api/v1/customers");
      setRows(data.reviews || []);
    } catch (reason) {
      setError(errorMessage(reason, "نظرات دریافت نشد."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function togglePublish(review: Review) {
    setBusyId(review.id);
    setError("");
    try {
      await apiPost("/api/v1/customers", { type: "reviewModeration", reviewId: review.id, published: !review.published });
      setRows((current) => current.map((row) => (row.id === review.id ? { ...row, published: !row.published } : row)));
    } catch (reason) {
      setError(errorMessage(reason, "تغییر وضعیت انتشار انجام نشد."));
    } finally {
      setBusyId("");
    }
  }

  const filtered = rows.filter((row) => (filter === "ALL" ? true : filter === "PENDING" ? !row.published : row.published));
  const average = useMemo(() => (rows.length ? (rows.reduce((sum, row) => sum + row.rating, 0) / rows.length).toFixed(1) : "—"), [rows]);

  return (
    <div className="space-y-4" dir="rtl">
      <PageHeader
        title="نظرات مشتریان"
        description="نظرات ثبت‌شده را ببینید و تصمیم بگیرید کدام در سایت مشتری منتشر شود."
        actions={
          <Button size="sm" variant="outline" onClick={() => void load()} disabled={loading}>
            <RefreshCw className={loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} /> تازه‌سازی
          </Button>
        }
      />

      {error ? <p role="alert" className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p> : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="میانگین امتیاز" value={fa(average)} icon={Star} tone="bg-amber-500/10 text-amber-600 dark:text-amber-300" loading={loading} />
        <StatCard label="کل نظرات" value={fa(rows.length)} icon={Star} loading={loading} />
        <StatCard label="در انتظار انتشار" value={fa(rows.filter((row) => !row.published).length)} icon={EyeOff} tone="bg-sky-500/10 text-sky-600 dark:text-sky-300" loading={loading} />
        <StatCard label="امتیاز ۴ به بالا" value={fa(rows.filter((row) => row.rating >= 4).length)} icon={Check} tone="bg-emerald-500/10 text-emerald-600 dark:text-emerald-300" loading={loading} />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {([
          { value: "ALL", label: "همه" },
          { value: "PENDING", label: "در انتظار انتشار" },
          { value: "PUBLISHED", label: "منتشرشده" }
        ] as const).map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setFilter(item.value)}
            className={"rounded-full px-3.5 py-1.5 text-[11px] transition-colors " + (filter === item.value ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/70")}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {loading ? (
          [1, 2, 3].map((item) => <div key={item} className="h-28 animate-pulse rounded-2xl bg-muted" aria-busy="true" />)
        ) : filtered.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">نظری با این فیلتر وجود ندارد.</p>
        ) : (
          filtered.map((row) => (
            <article key={row.id} className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brass-soft text-[11px] font-bold text-brass-deep">{row.customerName.slice(0, 1)}</span>
                  <div>
                    <p className="text-xs font-bold">{row.customerName}</p>
                    <p className="text-[10px] text-muted-foreground">برای {row.barberName} · {formatJalali(row.createdAt.slice(0, 10), { withYear: false })}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Stars count={row.rating} />
                  <Badge variant={row.published ? "success" : "warning"}>{row.published ? "منتشرشده" : "در انتظار"}</Badge>
                </div>
              </div>
              <p className="mt-3 rounded-xl bg-muted/40 px-3 py-2.5 text-[11px] leading-6 text-muted-foreground">{row.text || "بدون متن"}</p>
              <div className="mt-3">
                <Button size="sm" variant={row.published ? "outline" : "default"} className="h-8 px-3 text-[10px]" disabled={busyId === row.id} onClick={() => void togglePublish(row)}>
                  {row.published ? <><EyeOff className="h-3 w-3" /> پنهان کردن</> : <><Check className="h-3 w-3" /> انتشار</>}
                </Button>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}

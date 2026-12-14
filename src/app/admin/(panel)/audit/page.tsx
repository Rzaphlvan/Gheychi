"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ClipboardList, Download, RefreshCw, Search } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { apiGet, errorMessage } from "@/lib/api-client";
import { fa, formatJalali } from "@/lib/utils";

type AuditRow = { id: string; action: string; entity: string; entityId: string; actor?: string; createdAt: string; details?: unknown };

const ENTITY_LABEL: Record<string, string> = {
  booking: "نوبت", customer: "مشتری", service: "خدمت", branch: "شعبه", user: "کاربر",
  contract: "قرارداد", expense: "هزینه", settlement: "تسویه", rent: "اجاره", coupon: "کد تخفیف",
  review: "نظر", loyalty: "امتیاز", organization: "مجموعه", salon: "سالن", servicePrice: "قیمت خدمت"
};

const ACTION_LABEL: Record<string, string> = {
  CREATE: "ثبت", UPDATE: "ویرایش", STATUS: "تغییر وضعیت", UPSERT: "ذخیره", MODERATE: "بررسی",
  PAY: "پرداخت", ADJUST: "تغییر امتیاز"
};

export default function AuditPage() {
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [entity, setEntity] = useState("ALL");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiGet<{ audit: AuditRow[] }>("/api/v1/reports");
      setRows(data.audit || []);
    } catch (reason) {
      setError(errorMessage(reason, "گزارش رویدادها دریافت نشد."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const entities = useMemo(() => Array.from(new Set(rows.map((row) => row.entity))), [rows]);
  const filtered = rows
    .filter((row) => (entity === "ALL" ? true : row.entity === entity))
    .filter((row) => (query ? (row.actor || "").includes(query) || row.action.includes(query) || row.entityId.includes(query) : true));

  function download() {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "tiyma-audit.json";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <div className="space-y-4" dir="rtl">
      <PageHeader
        title="گزارش رویدادها"
        description="چه کسی، چه وقتی، چه تغییری در داده‌ها داد. این فهرست از پایگاه‌داده خوانده می‌شود."
        actions={
          <>
            <Button size="sm" variant="outline" onClick={() => void load()} disabled={loading}>
              <RefreshCw className={loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} /> تازه‌سازی
            </Button>
            <Button size="sm" variant="outline" onClick={download} disabled={!filtered.length}>
              <Download className="h-3.5 w-3.5" /> خروجی JSON
            </Button>
          </>
        }
      />

      {error ? <p role="alert" className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p> : null}

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="جستجوی کاربر، عملیات یا شناسه…" className="h-9 pr-9 text-xs" />
        </div>
        <Select value={entity} onChange={(event) => setEntity(event.target.value)} className="h-9 w-44 text-xs">
          <option value="ALL">همه بخش‌ها</option>
          {entities.map((item) => <option key={item} value={item}>{ENTITY_LABEL[item] || item}</option>)}
        </Select>
        <span className="text-[11px] text-muted-foreground">{fa(filtered.length)} رویداد</span>
      </div>

      <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
        <div className="mb-2 flex items-center gap-1.5 text-sm font-bold">
          <ClipboardList className="h-4 w-4 text-primary" aria-hidden="true" /> رویدادها
        </div>
        {loading ? (
          <div className="space-y-2" aria-busy="true">{[1, 2, 3, 4].map((item) => <div key={item} className="h-12 animate-pulse rounded-xl bg-muted" />)}</div>
        ) : filtered.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">رویدادی با این فیلتر وجود ندارد.</p>
        ) : (
          <ul className="divide-y divide-border/50">
            {filtered.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center gap-2 py-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-[10px] font-bold">{(row.actor || "س").slice(0, 1)}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px]">
                    <span className="font-bold">{row.actor || "سیستم"}</span>
                    <span className="text-muted-foreground"> · {ACTION_LABEL[row.action] || row.action} {ENTITY_LABEL[row.entity] || row.entity}</span>
                  </p>
                  <p className="mt-0.5 truncate text-[10px] text-muted-foreground" dir="ltr">{row.entityId}</p>
                </div>
                <span className="text-[10px] text-muted-foreground">{formatJalali(String(row.createdAt).slice(0, 10), { withYear: false })}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

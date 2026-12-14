"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, ArrowDownToLine, CalendarDays, CircleDollarSign, FileClock, RefreshCw, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { fa, formatJalali, todayIso, toman } from "@/lib/utils";
import { apiGet, apiPost, errorMessage } from "@/lib/api-client";
import { normalizeRole } from "@/lib/roles";

type Me = { user: { role: string; capabilities: string[]; name: string }; branches: Array<{ id: string; name: string }>; branchId: string | null; barbers: Array<{ id: string }> };
type Summary = { revenue: number; refunded: number; netRevenue: number; commission: number; rent: number; expenses: number; netProfit: number; outstandingCommission: number; outstandingRent: number };
type Report = { summary: Summary; finance: { ledger: Array<{ id: string; kind: string; amount: number; status: string; description: string; created_at: string }> } };
type Finance = {
  settlements: Array<{ id: string; period_type: string; amount: number; status: string; period_start: string; period_end: string }>;
  expenses: Array<{ id: string; category: string; description: string; amount: number; expense_date: string }>;
  wallets: Array<{ barberId: string; barberName: string; balance: number }>;
  rentDue: Array<{ id: string; barberName: string; branchName: string; amount: number; dueDate: string; periodStart: string }>;
  mine?: boolean;
};
type Contract = { id: string; model: string; barberName: string; branchName: string; terms: Record<string, unknown>; validFrom: string; status: string };

const kindLabels: Record<string, string> = {
  SERVICE_REVENUE: "درآمد خدمات", BARBER_COMMISSION: "پورسانت آرایشگر", SETTLEMENT: "تسویه حساب",
  FIXED_RENT: "اجاره ثابت", WALLET_CREDIT: "افزایش کیف پول", WALLET_DEBIT: "برداشت کیف پول"
};

export function AccountantFinanceDashboard() {
  const [me, setMe] = useState<Me | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [finance, setFinance] = useState<Finance | null>(null);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [staffBarbers, setStaffBarbers] = useState<Array<{ id: string; name: string }>>([]);
  const [period, setPeriod] = useState("month");
  const [from, setFrom] = useState(todayIso().slice(0, 8) + "01");
  const [to, setTo] = useState(todayIso());
  const [branchId, setBranchId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const role = normalizeRole(me?.user.role);
  const capabilities = me?.user.capabilities || [];
  const isBarber = role === "BARBER";
  const canCreate = role !== "BARBER" && (role !== "RECEPTIONIST" || capabilities.includes("FRONT_DESK"));
  const canManage = ["SUPER_ADMIN", "ORG_OWNER", "SALON_MANAGER", "ACCOUNTANT"].includes(role || "") || capabilities.includes("FINANCE");

  const query = useCallback(() => {
    const params = new URLSearchParams({ period });
    if (period === "custom") { params.set("from", from); params.set("to", to); }
    if (branchId) params.set("branchId", branchId);
    return params.toString();
  }, [period, from, to, branchId]);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [reportData, financeData] = await Promise.all([
        apiGet<Report>(`/api/v1/reports?${query()}`),
        apiGet<Finance>(`/api/v1/finance${branchId ? `?branchId=${branchId}` : ""}`)
      ]);
      setReport(reportData);
      setFinance(financeData);
      const contractData = await apiGet<{ contracts: Contract[] }>("/api/v1/contracts").catch(() => ({ contracts: [] }));
      setContracts(contractData.contracts || []);
      const platform = await apiGet<{ barbers: Array<{ id: string; name: string }> }>("/api/v1/platform").catch(() => ({ barbers: [] }));
      setStaffBarbers(platform.barbers || []);
    } catch (reason) {
      setError(errorMessage(reason, "گزارش مالی دریافت نشد."));
    } finally { setLoading(false); }
  }, [query, branchId]);

  useEffect(() => {
    apiGet<Me>("/api/v1/me").then((data) => {
      setMe(data);
      setBranchId(data.branchId || data.branches?.[0]?.id || "");
    }).catch(() => setError("نشست معتبر نیست. دوباره وارد شوید."));
  }, []);

  useEffect(() => { if (me) void load(); }, [me, load]);

  async function post(body: Record<string, unknown>, success: string) {
    setBusy(true); setError(""); setMessage("");
    try {
      await apiPost("/api/v1/finance", { ...body, branchId: branchId || undefined });
      setMessage(success);
      await load();
    } catch (reason) { setError(errorMessage(reason, "ثبت عملیات مالی انجام نشد.")); }
    finally { setBusy(false); }
  }

  const summary = report?.summary;
  const metrics = isBarber ? [
    { title: "درآمد خدمات من", value: summary?.revenue, tone: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300" },
    { title: "پورسانت من", value: summary?.commission, tone: "bg-violet-500/10 text-violet-600 dark:text-violet-300" },
    { title: "مانده حساب", value: finance?.wallets?.[0]?.balance, tone: "bg-amber-500/10 text-amber-600 dark:text-amber-300" },
    { title: "تسویه در این دوره", value: (finance?.settlements || []).reduce((sum, item) => sum + Number(item.amount || 0), 0), tone: "bg-sky-500/10 text-sky-600 dark:text-sky-300" }
  ] : [
    { title: "درآمد خدمات", value: summary?.revenue, tone: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300" },
    { title: "پورسانت آرایشگران", value: summary?.commission, tone: "bg-violet-500/10 text-violet-600 dark:text-violet-300" },
    { title: "اجاره ثبت‌شده", value: summary?.rent, tone: "bg-sky-500/10 text-sky-600 dark:text-sky-300" },
    { title: "سود خالص", value: summary?.netProfit, tone: "bg-brass/15 text-brass-deep dark:text-brass-light" }
  ];
  const heading = isBarber ? "مالی من" : role === "RECEPTIONIST" ? "صندوق شعبه" : "مالی و تسویه";

  return (
    <div className="space-y-4" dir="rtl">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-primary">فضای کاری مالی</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight">{heading}</h1>
          <p className="mt-1 text-xs text-muted-foreground">{isBarber ? "فقط پورسانت، تسویه و قرارداد خودتان." : "درآمد، پورسانت، اجاره، هزینه و سود خالص."}</p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => void load()} disabled={loading}><RefreshCw className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"} /> تازه‌سازی</Button>
      </header>

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border/60 bg-card p-2">
        <Select value={period} onChange={(event) => setPeriod(event.target.value)} className="h-9 w-36 text-[11px]">
          <option value="today">امروز</option>
          <option value="week">این هفته</option>
          <option value="month">این ماه</option>
          <option value="custom">بازه دلخواه</option>
        </Select>
        {period === "custom" ? (
          <>
            <Input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="h-9 w-36 text-[11px]" aria-label="از تاریخ" />
            <Input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="h-9 w-36 text-[11px]" aria-label="تا تاریخ" />
          </>
        ) : null}
        {(me?.branches?.length || 0) > 1 ? (
          <Select value={branchId} onChange={(event) => setBranchId(event.target.value)} className="h-9 w-40 text-[11px]">
            {me?.branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
          </Select>
        ) : null}
        <span className="mr-auto flex items-center gap-1 text-[10px] text-muted-foreground"><CalendarDays className="h-3.5 w-3.5" /> {report ? `${formatJalali(report.summary ? from : todayIso(), { withYear: false })}` : ""}</span>
      </div>

      {error ? <p role="alert" className="flex items-center gap-2 rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive"><AlertCircle className="h-4 w-4" />{error}</p> : null}
      {message ? <p role="status" className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">{message}</p> : null}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="خلاصه مالی">
        {metrics.map((metric) => (
          <article key={metric.title} className="rounded-3xl border border-border/60 bg-card p-4 shadow-card">
            <div className={`flex h-10 w-10 items-center justify-center rounded-2xl ${metric.tone}`}><CircleDollarSign className="h-5 w-5" /></div>
            <p className="mt-3 text-lg font-black tabular-nums">{loading ? "…" : toman(metric.value)}</p>
            <h2 className="mt-1 text-[11px] font-semibold text-muted-foreground">{metric.title}</h2>
          </article>
        ))}
      </section>

      {!isBarber ? (
        <section className="grid gap-2 rounded-2xl border border-border/60 bg-card p-3 text-[11px] sm:grid-cols-4">
          <div><span className="block text-muted-foreground">درآمد برگشتی</span><span className="font-bold tabular-nums text-destructive">{toman(summary?.refunded)}</span></div>
          <div><span className="block text-muted-foreground">درآمد خالص</span><span className="font-bold tabular-nums">{toman(summary?.netRevenue)}</span></div>
          <div><span className="block text-muted-foreground">هزینه‌ها</span><span className="font-bold tabular-nums">{toman(summary?.expenses)}</span></div>
          <div><span className="block text-muted-foreground">پورسانت پرداخت‌نشده</span><span className="font-bold tabular-nums text-amber-600 dark:text-amber-300">{toman(summary?.outstandingCommission)}</span></div>
        </section>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="rounded-3xl border border-border/60 bg-card p-4 shadow-card">
          <h2 className="font-bold">آخرین گردش‌های مالی</h2>
          {loading ? <div className="mt-3 space-y-2" aria-busy="true">{[1, 2, 3].map((item) => <div key={item} className="h-12 animate-pulse rounded-xl bg-muted" />)}</div>
            : report?.finance.ledger.length ? (
              <ul className="mt-3 divide-y divide-border/60">
                {report.finance.ledger.slice(0, 10).map((entry) => (
                  <li key={entry.id} className="flex items-center gap-2 py-2.5">
                    <Wallet className="h-4 w-4 text-primary" />
                    <div className="min-w-0 flex-1"><p className="truncate text-[11px] font-semibold">{kindLabels[entry.kind] || entry.description || entry.kind}</p><p className="text-[10px] text-muted-foreground">{entry.created_at ? formatJalali(entry.created_at.slice(0, 10)) : ""} · {entry.status}</p></div>
                    <span className="text-[11px] font-bold tabular-nums">{toman(entry.amount)}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-6 rounded-xl border border-dashed border-border py-8 text-center text-xs text-muted-foreground">گردشی در این بازه ثبت نشده است.</p>}
        </section>

        <section className="rounded-3xl border border-border/60 bg-card p-4 shadow-card">
          <h2 className="flex items-center gap-2 font-bold"><FileClock className="h-4 w-4 text-primary" /> اجاره‌های سررسیدشده</h2>
          {finance?.rentDue?.length ? (
            <ul className="mt-3 divide-y divide-border/60">
              {finance.rentDue.map((rent) => (
                <li key={rent.id} className="flex flex-wrap items-center gap-2 py-2.5 text-[11px]">
                  <div className="min-w-0 flex-1"><p className="truncate font-semibold">{rent.barberName || "سالن"} · {rent.branchName}</p><p className="text-[10px] text-muted-foreground">سررسید {formatJalali(rent.dueDate, { withYear: false })}</p></div>
                  <span className="font-bold tabular-nums">{toman(rent.amount)}</span>
                  {canManage ? <Button size="sm" variant="outline" className="h-7 text-[10px]" disabled={busy} onClick={() => void post({ type: "rentPayment", ledgerId: rent.id }, "پرداخت اجاره ثبت شد.")}>ثبت پرداخت</Button> : null}
                </li>
              ))}
            </ul>
          ) : <p className="mt-6 rounded-xl border border-dashed border-border py-8 text-center text-xs text-muted-foreground">اجاره سررسیدشده‌ای نیست.</p>}
          {canManage ? (
            <Button size="sm" variant="secondary" className="mt-3 w-full text-[11px]" disabled={busy} onClick={() => void post({ type: "rentAccrual", period: todayIso().slice(0, 7) }, "اجاره این ماه ثبت شد.")}>
              <ArrowDownToLine className="h-3.5 w-3.5" /> ثبت اجاره ماه جاری برای قراردادهای ثابت
            </Button>
          ) : null}
        </section>
      </div>

      {isBarber ? (
        <section className="rounded-3xl border border-border/60 bg-card p-4 shadow-card">
          <h2 className="font-bold">قرارداد من</h2>
          {contracts.length ? (
            <div className="mt-3 space-y-2">
              {contracts.map((contract) => (
                <div key={contract.id} className="rounded-xl border border-border/60 px-3 py-2 text-[11px]">
                  <div className="flex items-center justify-between gap-2"><span className="font-semibold">{contract.branchName}</span><span className="text-[10px] text-muted-foreground">{contract.model} · {contract.status}</span></div>
                  <p className="mt-1 text-[10px] text-muted-foreground">سهم آرایشگر: {fa(Number(contract.terms?.barberPercent ?? 0))}٪ · اجاره ماهانه: {toman(Number(contract.terms?.rentMonthly ?? 0))}</p>
                </div>
              ))}
            </div>
          ) : <p className="mt-4 rounded-xl border border-dashed border-border py-6 text-center text-xs text-muted-foreground">قراردادی برای شما ثبت نشده است.</p>}
        </section>
      ) : null}

      {canCreate && !isBarber ? (
        <section className="grid gap-3 lg:grid-cols-3">
          <FinanceForm title="ثبت هزینه" busy={busy} onSubmit={(form) => post({ type: "expense", category: form.category, description: form.description, amount: Number(form.amount), date: form.date }, "هزینه ثبت شد.")}
            fields={[{ name: "category", label: "دسته", placeholder: "اجاره، برق، مواد" }, { name: "description", label: "شرح" }, { name: "amount", label: "مبلغ (تومان)", type: "number" }, { name: "date", label: "تاریخ", type: "date", defaultValue: todayIso() }]} />

          {canManage ? <FinanceForm title="تسویه با آرایشگر" busy={busy} onSubmit={(form) => post({ type: "settlement", barberId: form.barberId || null, periodType: form.periodType, periodStart: form.periodStart, periodEnd: form.periodEnd || form.periodStart, amount: Number(form.amount), description: form.description }, "تسویه ثبت شد.")}
            fields={[{ name: "barberId", label: "آرایشگر", kind: "select", options: [{ value: "", label: "حساب سالن" }, ...staffBarbers.map((item) => ({ value: item.id, label: item.name }))] }, { name: "periodType", label: "دوره", kind: "select", options: [{ value: "DAILY", label: "روزانه" }, { value: "WEEKLY", label: "هفتگی" }, { value: "MONTHLY", label: "ماهانه" }] }, { name: "periodStart", label: "از", type: "date", defaultValue: todayIso() }, { name: "periodEnd", label: "تا", type: "date", defaultValue: todayIso() }, { name: "amount", label: "مبلغ (تومان)", type: "number" }, { name: "description", label: "توضیح" }]} /> : null}

          <section className="rounded-3xl border border-border/60 bg-card p-4 text-[11px] shadow-card">
            <h2 className="font-bold">هزینه‌های ثبت‌شده</h2>
            {finance?.expenses?.length ? <ul className="mt-2 max-h-56 space-y-1 overflow-auto">{finance.expenses.slice(0, 20).map((expense) => (
              <li key={expense.id} className="flex items-center justify-between gap-2 rounded-lg bg-muted/40 px-2 py-1.5">
                <span className="truncate">{expense.category}: {expense.description || "—"}</span>
                <span className="shrink-0 font-bold tabular-nums">{toman(expense.amount)}</span>
              </li>
            ))}</ul> : <p className="mt-4 rounded-xl border border-dashed border-border py-6 text-center text-xs text-muted-foreground">هزینه‌ای ثبت نشده است.</p>}
          </section>
        </section>
      ) : null}
    </div>
  );
}

type Field = { name: string; label: string; type?: string; placeholder?: string; defaultValue?: string; kind?: "select"; options?: Array<{ value: string; label: string }> };

function FinanceForm({ title, fields, onSubmit, busy }: { title: string; fields: Field[]; onSubmit: (values: Record<string, string>) => void; busy: boolean }) {
  const [values, setValues] = useState<Record<string, string>>(Object.fromEntries(fields.map((field) => [field.name, field.defaultValue || ""])));
  return (
    <form
      className="space-y-2 rounded-3xl border border-border/60 bg-card p-4 shadow-card"
      onSubmit={(event) => { event.preventDefault(); onSubmit(values); }}
    >
      <h2 className="font-bold">{title}</h2>
      {fields.map((field) => (
        <label key={field.name} className="block space-y-1 text-[11px] text-muted-foreground">
          {field.label}
          {field.kind === "select" ? (
            <Select value={values[field.name] || ""} onChange={(event) => setValues({ ...values, [field.name]: event.target.value })} className="h-9 text-[11px]">
              {(field.options || [{ value: "", label: "حساب سالن" }]).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </Select>
          ) : (
            <Input type={field.type || "text"} value={values[field.name] || ""} placeholder={field.placeholder} onChange={(event) => setValues({ ...values, [field.name]: event.target.value })} className="h-9 text-[11px]" required={field.name === "amount"} />
          )}
        </label>
      ))}
      <Button type="submit" size="sm" className="w-full text-[11px]" disabled={busy}>ذخیره</Button>
    </form>
  );
}

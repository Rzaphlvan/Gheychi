"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Building2, CalendarDays, RefreshCw, ShieldCheck, Users, Wallet } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatCard } from "@/components/admin/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { apiGet, apiPost, errorMessage } from "@/lib/api-client";
import { fa, formatJalali, toman } from "@/lib/utils";

type Organization = {
  id: string; name: string; createdAt: string; ownerName: string | null; ownerPhone: string | null;
  branches: number; employees: number; customers: number; bookings: number;
  planName: string | null; subscriptionStatus: string | null;
};
type Plan = { id: string; name: string; priceMonthly: number; branchLimit: number; employeeLimit: number; smsQuota: number; active: boolean };
type Subscription = { id: string; organizationName: string; planName: string; status: string; startsAt: string; endsAt: string | null };
type ConsoleData = {
  organizations: Organization[]; plans: Plan[]; subscriptions: Subscription[];
  health: { organizations: number; activeSubscriptions: number; users: number; bookingsToday: number; failedNotifications: number; failedLogins: number; revenue: number };
  recentErrors: Array<{ id: string; action: string; entity: string; createdAt: string }>;
};

export default function ConsolePage() {
  const [data, setData] = useState<ConsoleData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [plan, setPlan] = useState({ name: "", priceMonthly: "0", branchLimit: "1", employeeLimit: "5", smsQuota: "200" });
  const [subscription, setSubscription] = useState({ organizationId: "", planId: "", status: "ACTIVE" });

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const result = await apiGet<ConsoleData>("/api/v1/console");
      setData(result);
      setSubscription((current) => ({ ...current, organizationId: current.organizationId || result.organizations[0]?.id || "", planId: current.planId || result.plans[0]?.id || "" }));
    } catch (reason) { setError(errorMessage(reason, "کنسول پلتفرم دریافت نشد.")); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function post(body: Record<string, unknown>, success: string) {
    setBusy(true); setError(""); setMessage("");
    try { await apiPost("/api/v1/console", body); setMessage(success); await load(); }
    catch (reason) { setError(errorMessage(reason, "ذخیره انجام نشد.")); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-4" dir="rtl">
      <PageHeader
        title="کنسول پلتفرم"
        description="مجموعه‌ها، پلن‌ها، مصرف و سلامت سامانه. این صفحه فقط برای مدیر پلتفرم است."
        actions={<Button size="sm" variant="outline" onClick={() => void load()} disabled={loading}><RefreshCw className={loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} /> تازه‌سازی</Button>}
      />

      {error ? <p role="alert" className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p> : null}
      {message ? <p role="status" className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">{message}</p> : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="مجموعه‌ها" value={`${fa(data?.health.organizations || 0)} مجموعه`} hint={`${fa(data?.health.activeSubscriptions || 0)} اشتراک فعال`} icon={Building2} loading={loading} />
        <StatCard label="کاربران" value={`${fa(data?.health.users || 0)} نفر`} hint={`${fa(data?.health.bookingsToday || 0)} نوبت امروز`} icon={Users} loading={loading} />
        <StatCard label="درآمد ثبت‌شده کل" value={toman(data?.health.revenue)} icon={Wallet} tone="bg-emerald-500/10 text-emerald-600 dark:text-emerald-300" loading={loading} />
        <StatCard label="خطاهای اخیر" value={`${fa((data?.health.failedNotifications || 0) + (data?.health.failedLogins || 0))} مورد`} hint="پیامک و ورود ناموفق" icon={AlertTriangle} tone="bg-amber-500/10 text-amber-600 dark:text-amber-300" loading={loading} />
      </div>

      <section className="overflow-x-auto rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
        <h2 className="flex items-center gap-1.5 text-sm font-bold"><ShieldCheck className="h-4 w-4 text-primary" /> مجموعه‌ها</h2>
        {loading ? <div className="mt-3 h-24 animate-pulse rounded-xl bg-muted" /> : (
          <table className="mt-3 w-full min-w-[720px] text-right text-[10px]">
            <thead className="text-muted-foreground"><tr className="border-b border-border/60">
              <th className="px-2 py-2 font-medium">مجموعه</th><th className="px-2 py-2 font-medium">مالک</th><th className="px-2 py-2 font-medium">شعبه</th><th className="px-2 py-2 font-medium">کارمند</th><th className="px-2 py-2 font-medium">مشتری</th><th className="px-2 py-2 font-medium">نوبت</th><th className="px-2 py-2 font-medium">پلن</th><th className="px-2 py-2 font-medium">ثبت</th>
            </tr></thead>
            <tbody>
              {(data?.organizations || []).map((org) => (
                <tr key={org.id} className="border-b border-border/40 last:border-0">
                  <td className="px-2 py-2.5 font-semibold">{org.name}</td>
                  <td className="px-2 py-2.5">{org.ownerName || "—"}<span className="block text-muted-foreground" dir="ltr">{fa(org.ownerPhone || "")}</span></td>
                  <td className="px-2 py-2.5 tabular-nums">{fa(org.branches)}</td>
                  <td className="px-2 py-2.5 tabular-nums">{fa(org.employees)}</td>
                  <td className="px-2 py-2.5 tabular-nums">{fa(org.customers)}</td>
                  <td className="px-2 py-2.5 tabular-nums">{fa(org.bookings)}</td>
                  <td className="px-2 py-2.5">{org.planName ? <Badge variant={org.subscriptionStatus === "ACTIVE" ? "success" : "warning"}>{org.planName}</Badge> : <span className="text-muted-foreground">بدون پلن</span>}</td>
                  <td className="px-2 py-2.5 text-muted-foreground">{formatJalali(org.createdAt.slice(0, 10), { withYear: false })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="space-y-2 rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
          <h2 className="text-sm font-bold">اشتراک و پلن</h2>
          <div className="grid gap-2 sm:grid-cols-3">
            <label className="space-y-1 text-[10px] text-muted-foreground">مجموعه
              <Select value={subscription.organizationId} onChange={(event) => setSubscription({ ...subscription, organizationId: event.target.value })} className="h-9 text-[11px]">
                {(data?.organizations || []).map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}
              </Select>
            </label>
            <label className="space-y-1 text-[10px] text-muted-foreground">پلن
              <Select value={subscription.planId} onChange={(event) => setSubscription({ ...subscription, planId: event.target.value })} className="h-9 text-[11px]">
                {(data?.plans || []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </Select>
            </label>
            <label className="space-y-1 text-[10px] text-muted-foreground">وضعیت
              <Select value={subscription.status} onChange={(event) => setSubscription({ ...subscription, status: event.target.value })} className="h-9 text-[11px]">
                <option value="ACTIVE">فعال</option><option value="SUSPENDED">معلق</option><option value="CANCELED">لغو</option>
              </Select>
            </label>
          </div>
          <Button size="sm" className="w-full text-[11px]" disabled={busy || !subscription.organizationId || !subscription.planId} onClick={() => void post({ type: "subscription", ...subscription }, "اشتراک ثبت شد.")}>ثبت اشتراک</Button>

          <div className="mt-3 space-y-1 text-[10px]">
            {(data?.subscriptions || []).slice(0, 6).map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-2 rounded-lg bg-muted/40 px-2 py-1.5">
                <span className="truncate">{item.organizationName}</span>
                <span className="shrink-0 text-muted-foreground">{item.planName}</span>
                <Badge variant={item.status === "ACTIVE" ? "success" : "secondary"}>{item.status}</Badge>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-2 rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
          <h2 className="text-sm font-bold">پلن جدید</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="space-y-1 text-[10px] text-muted-foreground">نام<Input value={plan.name} onChange={(event) => setPlan({ ...plan, name: event.target.value })} className="h-9 text-[11px]" /></label>
            <label className="space-y-1 text-[10px] text-muted-foreground">قیمت ماهانه (تومان)<Input type="number" value={plan.priceMonthly} onChange={(event) => setPlan({ ...plan, priceMonthly: event.target.value })} className="h-9 text-[11px]" /></label>
            <label className="space-y-1 text-[10px] text-muted-foreground">سقف شعبه<Input type="number" value={plan.branchLimit} onChange={(event) => setPlan({ ...plan, branchLimit: event.target.value })} className="h-9 text-[11px]" /></label>
            <label className="space-y-1 text-[10px] text-muted-foreground">سقف کارمند<Input type="number" value={plan.employeeLimit} onChange={(event) => setPlan({ ...plan, employeeLimit: event.target.value })} className="h-9 text-[11px]" /></label>
            <label className="space-y-1 text-[10px] text-muted-foreground">سهمیه پیامک<Input type="number" value={plan.smsQuota} onChange={(event) => setPlan({ ...plan, smsQuota: event.target.value })} className="h-9 text-[11px]" /></label>
          </div>
          <Button size="sm" className="w-full text-[11px]" disabled={busy || plan.name.trim().length < 2} onClick={() => void post({ type: "plan", ...plan }, "پلن ساخته شد.")}>ساخت پلن</Button>
          <div className="mt-2 space-y-1 text-[10px]">
            {(data?.plans || []).map((item) => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/40 px-2 py-1.5">
                <span className="font-semibold">{item.name}</span>
                <span className="text-muted-foreground">{fa(item.branchLimit)} شعبه · {fa(item.employeeLimit)} کارمند · {fa(item.smsQuota)} پیامک</span>
                <Badge variant={item.active ? "success" : "secondary"}>{item.active ? "فعال" : "غیرفعال"}</Badge>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
        <h2 className="flex items-center gap-1.5 text-sm font-bold"><CalendarDays className="h-4 w-4 text-primary" /> آخرین خطاهای ورود</h2>
        {data?.recentErrors.length ? (
          <ul className="mt-2 space-y-1 text-[10px]">
            {data.recentErrors.map((item) => <li key={item.id} className="flex justify-between gap-2 rounded-lg bg-muted/40 px-2 py-1.5"><span>{item.action} · {item.entity}</span><span className="text-muted-foreground">{formatJalali(item.createdAt.slice(0, 10), { withYear: false })}</span></li>)}
          </ul>
        ) : <p className="mt-2 text-[10px] text-muted-foreground">خطای ورودی ثبت نشده است.</p>}
      </section>
    </div>
  );
}

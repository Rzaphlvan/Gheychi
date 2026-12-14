"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Award, BadgeCheck, Building2, Plus, RefreshCw, ShieldCheck, UserMinus, UserRound, Users } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatCard } from "@/components/admin/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { apiGet, apiPost, errorMessage } from "@/lib/api-client";
import { fa } from "@/lib/utils";
import { CAPABILITIES, MODULES, ROLE_HINT, ROLE_LABEL, permissionsFor, type Capability } from "@/lib/roles";

type Employee = {
  id: string; membershipId: string; name: string; phone: string; email: string | null;
  role: string; branchId: string | null; salonId: string | null; capabilities: Capability[]; active: boolean;
};
type Branch = { id: string; name: string; salonId: string };
type PlatformData = {
  users: Employee[]; branches: Branch[]; salons: Array<{ id: string; name: string }>;
  subscription: { planName: string; employeeLimit: number; branchLimit: number } | null;
  limits: { employees: number; branches: number };
};

const ROLE_OPTIONS = [
  { id: "BARBER", label: "آرایشگر", hint: "کار پشت صندلی و نوبت شخصی" },
  { id: "RECEPTIONIST", label: "پذیرش", hint: "نوبت‌گذاری، مشتری و صندوق" },
  { id: "SALON_MANAGER", label: "مدیر شعبه", hint: "همه کارهای شعبه" },
  { id: "ACCOUNTANT", label: "حسابدار", hint: "مالی و گزارش" }
];

export default function StaffPage() {
  const [data, setData] = useState<PlatformData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [wizardOpen, setWizardOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const result = await apiGet<PlatformData>("/api/v1/platform");
      setData(result);
    } catch (reason) {
      setError(errorMessage(reason, "فهرست کارکنان دریافت نشد."));
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const employees = useMemo(() => (data?.users || []).filter((user) => user.role !== "CLIENT"), [data]);
  const branchName = (id: string | null) => data?.branches.find((branch) => branch.id === id)?.name || "همه شعب";

  async function submit(url: string, body: unknown, success: string) {
    setError(""); setMessage("");
    try {
      await apiPost(url, body);
      setMessage(success);
      setWizardOpen(false);
      setEditing(null);
      await load();
    } catch (reason) {
      setError(errorMessage(reason, "ذخیره تغییر انجام نشد."));
    }
  }

  return (
    <div className="space-y-4" dir="rtl">
      <PageHeader
        title="کارکنان و دسترسی"
        description="یک حساب برای هر نفر. نقش اصلی و مسئولیت‌های اضافه را همین‌جا تعیین کنید."
        actions={
          <>
            <Button size="sm" variant="outline" onClick={() => void load()} disabled={loading}>
              <RefreshCw className={loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} /> تازه‌سازی
            </Button>
            <Button size="sm" onClick={() => setWizardOpen(true)}><Plus className="h-3.5 w-3.5" /> افزودن کارمند</Button>
          </>
        }
      />

      {error ? <p role="alert" className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p> : null}
      {message ? <p role="status" className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">{message}</p> : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="کارکنان فعال" value={`${fa(employees.filter((item) => item.active).length)} نفر`} hint={`از ${fa(employees.length)} نفر`} icon={Users} loading={loading} />
        <StatCard label="شعبه‌ها" value={`${fa(data?.limits.branches || 0)} شعبه`} icon={Building2} loading={loading} tone="bg-sky-500/10 text-sky-600 dark:text-sky-300" />
        <StatCard label="پلن فعلی" value={data?.subscription?.planName || "بدون پلن"} hint={data?.subscription ? `سقف ${fa(data.subscription.employeeLimit)} کارمند` : "پلن ثبت نشده"} icon={ShieldCheck} loading={loading} tone="bg-emerald-500/10 text-emerald-600 dark:text-emerald-300" />
        <StatCard label="مسئولیت‌های ترکیبی" value={`${fa(employees.filter((item) => item.capabilities.length > 0).length)} نفر`} hint="بیش از یک نقش" icon={Award} loading={loading} tone="bg-violet-500/10 text-violet-600 dark:text-violet-300" />
      </div>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">{[1, 2, 3].map((item) => <div key={item} className="h-40 animate-pulse rounded-2xl bg-muted" />)}</div>
      ) : employees.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">هنوز کارمندی ثبت نشده است. با دکمه «افزودن کارمند» شروع کنید.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {employees.map((employee) => (
            <article key={employee.membershipId} className={"rounded-2xl border border-border/60 bg-card p-4 shadow-sm" + (employee.active ? "" : " opacity-70")}>
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-base font-bold text-primary-foreground">{employee.name.slice(0, 1)}</span>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-sm font-bold">{employee.name}</h2>
                  <p className="text-[10px] text-muted-foreground" dir="ltr">{fa(employee.phone)}</p>
                </div>
                <Badge variant={employee.active ? "success" : "secondary"}>{employee.active ? "فعال" : "غیرفعال"}</Badge>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Badge variant="outline">{ROLE_LABEL[employee.role] || employee.role}</Badge>
                <Badge variant="secondary">{branchName(employee.branchId)}</Badge>
                {employee.capabilities.map((capability) => (
                  <Badge key={capability} variant="brass">{CAPABILITIES.find((item) => item.id === capability)?.label || capability}</Badge>
                ))}
              </div>
              <p className="mt-3 min-h-8 rounded-xl bg-muted/40 px-2.5 py-2 text-[10px] leading-5 text-muted-foreground">{ROLE_HINT[employee.role] || ""}</p>
              <Button size="sm" variant="outline" className="mt-3 h-8 w-full text-[10px]" onClick={() => setEditing(employee)}>ویرایش نقش و دسترسی</Button>
            </article>
          ))}
        </div>
      )}

      <Dialog open={wizardOpen} onClose={() => setWizardOpen(false)}>
        <DialogHeader>
          <DialogTitle>افزودن کارمند</DialogTitle>
          <DialogDescription>چهار قدم کوتاه: شعبه، نقش، مسئولیت اضافه، اطلاعات ورود.</DialogDescription>
        </DialogHeader>
        <EmployeeWizard
          branches={data?.branches || []}
          salons={data?.salons || []}
          onSubmit={(body) => submit("/api/v1/platform", { type: "user", ...body }, "کارمند جدید ساخته شد.")}
          onCancel={() => setWizardOpen(false)}
        />
      </Dialog>

      <Dialog open={editing !== null} onClose={() => setEditing(null)}>
        {editing ? (
          <>
            <DialogHeader>
              <DialogTitle>ویرایش {editing.name}</DialogTitle>
              <DialogDescription>نقش اصلی، مسئولیت‌ها و وضعیت حساب را تغییر دهید. داده تاریخی حذف نمی‌شود.</DialogDescription>
            </DialogHeader>
            <EditEmployee
              employee={editing}
              branches={data?.branches || []}
              onSave={(body) => submit("/api/v1/platform", { type: "userUpdate", userId: editing.id, ...body }, "تغییرات کارمند ذخیره شد.")}
              onAddBranch={(branchId, role) => submit("/api/v1/platform", { type: "membership", userId: editing.id, branchId, role }, "دسترسی شعبه اضافه شد.")}
              onRemoveMembership={(membershipId) => submit("/api/v1/platform", { type: "membershipRemove", membershipId }, "دسترسی شعبه حذف شد.")}
            />
          </>
        ) : null}
      </Dialog>
    </div>
  );
}

function CapabilityPicker({ value, onChange, allowed }: { value: Capability[]; onChange: (next: Capability[]) => void; allowed: Capability[] }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {CAPABILITIES.filter((item) => allowed.includes(item.id)).map((item) => {
        const checked = value.includes(item.id);
        return (
          <label key={item.id} className={"flex cursor-pointer items-start gap-2 rounded-xl border px-3 py-2 text-[11px] " + (checked ? "border-primary/40 bg-primary/5" : "border-border/60 bg-card")}>
            <input type="checkbox" checked={checked} onChange={() => onChange(checked ? value.filter((id) => id !== item.id) : [...value, item.id])} className="mt-0.5 h-4 w-4 accent-[var(--primary)]" />
            <span><span className="block font-semibold">{item.label}</span><span className="mt-0.5 block text-[10px] text-muted-foreground">{item.hint}</span></span>
          </label>
        );
      })}
    </div>
  );
}

function allowedCapabilities(role: string): Capability[] {
  if (role === "BARBER") return ["SERVE_CLIENTS"];
  if (role === "RECEPTIONIST") return ["FRONT_DESK", "FINANCE"];
  return ["SERVE_CLIENTS", "FRONT_DESK", "FINANCE", "REPORTS"];
}

function EmployeeWizard({ branches, salons, onSubmit, onCancel }: {
  branches: Branch[]; salons: Array<{ id: string; name: string }>;
  onSubmit: (body: Record<string, unknown>) => void; onCancel: () => void;
}) {
  const [step, setStep] = useState(1);
  const [branchId, setBranchId] = useState(branches[0]?.id || "");
  const [role, setRole] = useState("BARBER");
  const [capabilities, setCapabilities] = useState<Capability[]>([]);
  const [form, setForm] = useState({ name: "", phone: "", password: "", specialty: "", email: "", username: "" });
  const [localError, setLocalError] = useState("");
  const salonId = branches.find((branch) => branch.id === branchId)?.salonId || salons[0]?.id || "";

  function next() {
    setLocalError("");
    if (step === 1 && !branchId) return setLocalError("شعبه را انتخاب کنید.");
    if (step === 2 && !role) return setLocalError("نقش را انتخاب کنید.");
    if (step === 4) {
      if (form.name.trim().length < 2) return setLocalError("نام کامل را وارد کنید.");
      if (!/^\+?\d{10,15}$/.test(form.phone.trim())) return setLocalError("شماره همراه معتبر وارد کنید.");
      if (form.password.length < 8) return setLocalError("گذرواژه باید دست‌کم ۸ نویسه باشد.");
      onSubmit({ name: form.name, phone: form.phone, password: form.password, role, capabilities, branchId, salonId, specialty: form.specialty, email: form.email || undefined, username: form.username || undefined });
      return;
    }
    setStep((value) => Math.min(4, value + 1));
  }

  return (
    <div className="space-y-3">
      <ol className="flex items-center gap-1 text-[10px] text-muted-foreground">
        {["شعبه", "نقش", "مسئولیت", "اطلاعات"].map((label, index) => (
          <li key={label} className={"flex-1 rounded-full px-2 py-1 text-center " + (step === index + 1 ? "bg-primary text-primary-foreground" : step > index + 1 ? "bg-primary/10 text-primary" : "bg-muted")}>{label}</li>
        ))}
      </ol>

      {step === 1 ? (
        <label className="block space-y-1 text-xs text-muted-foreground">شعبه محل کار
          <Select value={branchId} onChange={(event) => setBranchId(event.target.value)}>
            {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
          </Select>
        </label>
      ) : null}

      {step === 2 ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {ROLE_OPTIONS.map((option) => (
            <button key={option.id} type="button" onClick={() => { setRole(option.id); setCapabilities([]); }} className={"rounded-xl border p-3 text-right text-[11px] " + (role === option.id ? "border-primary/50 bg-primary/5" : "border-border/60 bg-card")}>
              <span className="block font-bold">{option.label}</span>
              <span className="mt-1 block text-[10px] text-muted-foreground">{option.hint}</span>
            </button>
          ))}
        </div>
      ) : null}

      {step === 3 ? (
        <div className="space-y-2">
          <p className="text-[11px] text-muted-foreground">کارهای اضافه این فرد روی همان حساب. لازم نیست حساب دوم بسازید.</p>
          <CapabilityPicker value={capabilities} onChange={setCapabilities} allowed={allowedCapabilities(role)} />
        </div>
      ) : null}

      {step === 4 ? (
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="space-y-1 text-[11px] text-muted-foreground">نام کامل<Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
          <label className="space-y-1 text-[11px] text-muted-foreground">شماره همراه<Input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} dir="ltr" /></label>
          <label className="space-y-1 text-[11px] text-muted-foreground">گذرواژه ورود<Input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>
          <label className="space-y-1 text-[11px] text-muted-foreground">تخصص (اختیاری)<Input value={form.specialty} onChange={(event) => setForm({ ...form, specialty: event.target.value })} /></label>
          <label className="space-y-1 text-[11px] text-muted-foreground">ایمیل (اختیاری)<Input value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} dir="ltr" /></label>
          <label className="space-y-1 text-[11px] text-muted-foreground">نام کاربری (اختیاری)<Input value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} dir="ltr" /></label>
          <p className="sm:col-span-2 rounded-xl bg-muted/50 px-3 py-2 text-[10px] text-muted-foreground">
            دسترسی این فرد: {ROLE_LABEL[role]} {capabilities.length ? `+ ${capabilities.map((item) => CAPABILITIES.find((cap) => cap.id === item)?.label).join(" + ")}` : ""}
          </p>
        </div>
      ) : null}

      {localError ? <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-[11px] text-destructive">{localError}</p> : null}

      <div className="flex items-center justify-between gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => step === 1 ? onCancel() : setStep(step - 1)}>{step === 1 ? "انصراف" : "قبلی"}</Button>
        <Button type="button" size="sm" onClick={next}>{step === 4 ? "ساخت حساب" : "بعدی"}</Button>
      </div>
    </div>
  );
}

function EditEmployee({ employee, branches, onSave, onAddBranch, onRemoveMembership }: {
  employee: Employee; branches: Branch[];
  onSave: (body: Record<string, unknown>) => void;
  onAddBranch: (branchId: string, role: string) => void;
  onRemoveMembership: (membershipId: string) => void;
}) {
  const [role, setRole] = useState(employee.role);
  const [capabilities, setCapabilities] = useState<Capability[]>(employee.capabilities);
  const [active, setActive] = useState(employee.active);
  const [name, setName] = useState(employee.name);
  const [phone, setPhone] = useState(employee.phone);
  const [showPermissions, setShowPermissions] = useState(false);
  const [extraBranch, setExtraBranch] = useState("");
  const [extraRole, setExtraRole] = useState(employee.role);
  const inherited = permissionsFor(role, capabilities);

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="space-y-1 text-[11px] text-muted-foreground">نام<Input value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label className="space-y-1 text-[11px] text-muted-foreground">شماره همراه<Input value={phone} onChange={(event) => setPhone(event.target.value)} dir="ltr" /></label>
        <label className="space-y-1 text-[11px] text-muted-foreground">نقش اصلی
          <Select value={role} onChange={(event) => setRole(event.target.value)}>
            {ROLE_OPTIONS.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
          </Select>
        </label>
        <label className="flex items-end gap-2 text-[11px] text-muted-foreground">
          <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} className="mb-3 h-4 w-4" />
          حساب فعال است (غیرفعال‌سازی داده را حذف نمی‌کند)
        </label>
      </div>

      <CapabilityPicker value={capabilities} onChange={setCapabilities} allowed={allowedCapabilities(role)} />

      <button type="button" onClick={() => setShowPermissions((value) => !value)} className="text-[11px] font-semibold text-primary underline-offset-4 hover:underline">
        {showPermissions ? "پنهان کردن مجوزهای پیشرفته" : "نمایش مجوزهای پیشرفته (از پیش تعیین‌شده)"}
      </button>

      {showPermissions ? (
        <div className="max-h-56 overflow-auto rounded-xl border border-border/60 bg-muted/30 p-2">
          <p className="mb-2 px-1 text-[10px] text-muted-foreground">این دسترسی‌ها از نقش و مسئولیت‌ها ساخته می‌شوند. برای تغییر، نقش یا مسئولیت را عوض کنید.</p>
          {MODULES.map((module) => (
            <div key={module.id} className="flex items-center justify-between gap-2 border-b border-border/40 px-1 py-1 text-[10px] last:border-0">
              <span>{module.label}</span>
              <span className="flex flex-wrap justify-end gap-1">
                {["view", "create", "edit", "delete", "manage"].map((action) => {
                  const key = `${module.id}.${action}` as never;
                  const granted = inherited.includes(key);
                  return <span key={action} className={"rounded px-1.5 py-0.5 " + (granted ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-muted text-muted-foreground/60")}>{action === "view" ? "مشاهده" : action === "create" ? "ایجاد" : action === "edit" ? "ویرایش" : action === "delete" ? "حذف" : "مدیریت"}</span>;
                })}
              </span>
            </div>
          ))}
        </div>
      ) : null}

      <div className="rounded-xl border border-border/60 p-2.5">
        <p className="mb-2 flex items-center gap-1 text-[11px] font-semibold"><Building2 className="h-3.5 w-3.5" /> دسترسی شعبه‌های دیگر</p>
        <div className="flex flex-wrap items-end gap-2">
          <Select value={extraBranch} onChange={(event) => setExtraBranch(event.target.value)} className="h-9 min-w-40 text-[11px]">
            <option value="">انتخاب شعبه</option>
            {branches.filter((branch) => branch.id !== employee.branchId).map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
          </Select>
          <Select value={extraRole} onChange={(event) => setExtraRole(event.target.value)} className="h-9 min-w-32 text-[11px]">
            {ROLE_OPTIONS.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
          </Select>
          <Button type="button" size="sm" variant="outline" className="h-9 text-[10px]" disabled={!extraBranch} onClick={() => { onAddBranch(extraBranch, extraRole); setExtraBranch(""); }}>افزودن</Button>
        </div>
        <p className="mt-2 text-[10px] text-muted-foreground">هر نفر می‌تواند در چند شعبه کار کند. حذف یک دسترسی، حساب را حذف نمی‌کند.</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" size="sm" variant="outline" className="text-destructive" onClick={() => onRemoveMembership(employee.membershipId)}><UserMinus className="h-3.5 w-3.5" /> حذف این دسترسی</Button>
        <Button type="button" size="sm" onClick={() => onSave({ name, phone, role, capabilities, active })}><BadgeCheck className="h-3.5 w-3.5" /> ذخیره تغییرات</Button>
      </div>
    </div>
  );
}

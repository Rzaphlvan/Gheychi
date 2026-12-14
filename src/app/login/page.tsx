"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarCheck2,
  Eye,
  EyeOff,
  LockKeyhole,
  Phone,
  ShieldCheck,
  UserRound,
  UsersRound,
} from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { HOME_PATH, normalizeRole, type StaffRole } from "@/lib/roles";

const ADMIN_ROLES = [
  "SUPER_ADMIN",
  "ORG_OWNER",
  "SALON_MANAGER",
  "BARBER",
  "RECEPTIONIST",
  "ACCOUNTANT",
  "SUPER",
  "OWNER",
  "MANAGER",
];

type Tab = "client" | "staff";

/** One login page for everyone: clients use a phone code, staff use a password. */
export default function LoginPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("client");

  /* Client side */
  const [signup, setSignup] = useState(false);
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState("");
  const [clientBusy, setClientBusy] = useState(false);
  const [clientError, setClientError] = useState("");

  /* Staff side */
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [staffBusy, setStaffBusy] = useState(false);
  const [staffError, setStaffError] = useState("");

  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("tab");
    if (wanted === "staff" || wanted === "client") {
      setTab(wanted);
      setSignup(wanted === "staff" ? false : new URLSearchParams(window.location.search).get("signup") === "1");
    }
  }, []);

  async function post(path: string, body: unknown) {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "درخواست انجام نشد.");
    return data;
  }

  async function requestCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (clientBusy) return;
    if (signup && name.trim().length < 2) return setClientError("نام خود را کامل بنویسید.");
    if (!/^\+?\d{10,15}$/.test(phone.trim())) return setClientError("شماره همراه را درست وارد کنید. مثال: 09121234567");
    setClientBusy(true);
    setClientError("");
    try {
      const data = await post("/api/v1/auth/otp", { phase: "request", phone: phone.trim() });
      setDevCode(String(data.devCode || ""));
      setStep("code");
    } catch (reason) {
      setClientError(reason instanceof Error ? reason.message : "ارسال کد انجام نشد.");
    } finally {
      setClientBusy(false);
    }
  }

  async function verifyCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (clientBusy) return;
    setClientBusy(true);
    setClientError("");
    try {
      await post("/api/v1/auth/otp", {
        phase: "verify",
        phone: phone.trim(),
        code: code.trim(),
        name: signup ? name.trim() : "",
      });
      /* The client session lives in the cookie, not in the staff token. */
      localStorage.removeItem("tiyma_session");
      localStorage.removeItem("tiyma_user");
      router.replace("/account");
    } catch (reason) {
      setClientError(reason instanceof Error ? reason.message : "کد درست نیست.");
    } finally {
      setClientBusy(false);
    }
  }

  async function staffLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (staffBusy) return;
    setStaffBusy(true);
    setStaffError("");
    try {
      const result = await post("/api/v1/auth", { identifier: identifier.trim(), password });
      const role = String(result.user?.role || "");
      if (!ADMIN_ROLES.includes(role)) {
        throw new Error("این حساب حساب کارکنان نیست. از تب «مشتری» با شماره همراه وارد شوید.");
      }
      localStorage.setItem("tiyma_session", result.token);
      const me = await fetch("/api/v1/me", { headers: { Authorization: `Bearer ${result.token}` }, cache: "no-store" })
        .then((response) => (response.ok ? response.json() : null))
        .catch(() => null);
      const resolvedRole = String(me?.user?.role || role);
      localStorage.setItem(
        "tiyma_user",
        JSON.stringify({ ...result.user, role: resolvedRole, capabilities: me?.user?.capabilities || [] })
      );
      if (me?.branchId) localStorage.setItem("tiyma_branch", me.branchId);
      router.replace(HOME_PATH[normalizeRole(resolvedRole) as StaffRole] || "/admin");
    } catch (reason) {
      setStaffError(reason instanceof Error ? reason.message : "ارتباط با سرور برقرار نشد.");
    } finally {
      setStaffBusy(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground" dir="rtl">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="aurora">
          <span className="aurora-blob aurora-a" />
          <span className="aurora-blob aurora-b" />
          <span className="aurora-blob aurora-c" />
          <span className="aurora-grid" />
        </div>
      </div>

      <header className="relative z-10 mx-auto flex min-h-[72px] w-full max-w-5xl items-center justify-between gap-3 px-5 sm:px-8">
        <Link href="/" aria-label="صفحه‌ی اصلی تایما" className="flex items-center rounded-2xl">
          <BrandMark priority />
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/book"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border/60 bg-card/60 px-4 text-sm font-semibold text-muted-foreground backdrop-blur transition-colors hover:bg-muted hover:text-foreground"
          >
            <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
            رزرو نوبت
          </Link>
        </div>
      </header>

      <div className="relative mx-auto w-full max-w-md px-5 pb-14 pt-4">
        <div className="mb-6 text-center">
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-brass-deep dark:text-brass-light">
            <span className="h-px w-7 bg-brass" aria-hidden="true" />
            ورود به تایما
          </p>
          <h1 className="display-title mt-3 text-3xl sm:text-4xl">خوش آمدید.</h1>
          <p className="fa-body mt-2 text-sm leading-7 text-muted-foreground">
            مشتری هستید؟ با شماره همراه وارد شوید. کارمند آرایشگاه هستید؟ تب کارکنان را باز کنید.
          </p>
        </div>

        <section className="rounded-3xl border border-border/60 bg-card/85 p-5 shadow-lift backdrop-blur-xl sm:p-6">
          <div className="segmented w-full" role="tablist" aria-label="نوع حساب">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "client"}
              data-active={tab === "client"}
              onClick={() => setTab("client")}
              className="flex flex-1 items-center justify-center gap-1.5 px-3 py-2 text-sm font-semibold text-muted-foreground"
            >
              <UserRound className="h-4 w-4" aria-hidden="true" />
              مشتری
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "staff"}
              data-active={tab === "staff"}
              onClick={() => setTab("staff")}
              className="flex flex-1 items-center justify-center gap-1.5 px-3 py-2 text-sm font-semibold text-muted-foreground"
            >
              <UsersRound className="h-4 w-4" aria-hidden="true" />
              کارکنان
            </button>
          </div>

          {tab === "client" ? (
            <div className="mt-5">
              <h2 className="text-sm font-bold">
                {step === "code" ? "کد پیامک‌شده را وارد کنید" : signup ? "ساخت حساب مشتری" : "ورود مشتری"}
              </h2>
              <p className="mt-1 text-xs leading-6 text-muted-foreground">
                {step === "code"
                  ? "کد ۶ رقمی به شماره شما پیامک شد."
                  : signup
                    ? "نام و شماره همراه خود را بنویسید. حساب شما با کد پیامکی ساخته می‌شود."
                    : "شماره همراه خود را بنویسید تا کد ورود برای شما ارسال شود."}
              </p>

              {step === "phone" ? (
                <form className="mt-4 space-y-3" onSubmit={requestCode}>
                  {signup ? (
                    <label className="block space-y-1.5 text-xs font-semibold">
                      نام و نام خانوادگی
                      <Input
                        value={name}
                        onChange={(event) => {
                          setName(event.target.value);
                          if (clientError) setClientError("");
                        }}
                        placeholder="مثلا رضا محمدی"
                        autoComplete="name"
                      />
                    </label>
                  ) : null}
                  <label className="block space-y-1.5 text-xs font-semibold">
                    شماره همراه
                    <div className="relative">
                      <Phone className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                      <Input
                        value={phone}
                        onChange={(event) => {
                          setPhone(event.target.value);
                          if (clientError) setClientError("");
                        }}
                        inputMode="tel"
                        dir="ltr"
                        autoComplete="tel"
                        placeholder="09121234567"
                        className="pr-11 text-left"
                      />
                    </div>
                  </label>

                  {clientError ? (
                    <p role="alert" className="rounded-2xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-xs leading-6 text-destructive">
                      {clientError}
                    </p>
                  ) : null}

                  <Button type="submit" className="w-full" disabled={clientBusy}>
                    {clientBusy ? "در حال ارسال…" : "دریافت کد ورود"}
                  </Button>

                  <button
                    type="button"
                    onClick={() => {
                      setSignup((value) => !value);
                      setClientError("");
                    }}
                    className="w-full text-center text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                  >
                    {signup ? "حساب دارم؛ فقط وارد شوم" : "حساب ندارم؛ ثبت‌نام می‌کنم"}
                  </button>
                </form>
              ) : (
                <form className="mt-4 space-y-3" onSubmit={verifyCode}>
                  <label className="block space-y-1.5 text-xs font-semibold">
                    کد ۶ رقمی
                    <Input
                      value={code}
                      onChange={(event) => {
                        setCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                        if (clientError) setClientError("");
                      }}
                      inputMode="numeric"
                      dir="ltr"
                      autoComplete="one-time-code"
                      placeholder="۱۲۳۴۵۶"
                      className="text-center tracking-[0.4em]"
                    />
                  </label>

                  {devCode ? (
                    <p className="rounded-2xl bg-amber-500/10 px-4 py-2.5 text-xs text-amber-700 dark:text-amber-300">
                      حالت آزمایشی: کد شما {devCode}
                    </p>
                  ) : null}

                  {clientError ? (
                    <p role="alert" className="rounded-2xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-xs leading-6 text-destructive">
                      {clientError}
                    </p>
                  ) : null}

                  <Button type="submit" className="w-full" disabled={clientBusy || code.length < 6}>
                    {clientBusy ? "در حال بررسی…" : signup ? "ساخت حساب و ورود" : "ورود به حساب"}
                  </Button>

                  <button
                    type="button"
                    onClick={() => {
                      setStep("phone");
                      setCode("");
                      setDevCode("");
                      setClientError("");
                    }}
                    className="w-full text-center text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                  >
                    تغییر شماره همراه
                  </button>
                </form>
              )}
            </div>
          ) : (
            <form className="mt-5 space-y-3" onSubmit={staffLogin}>
              <h2 className="text-sm font-bold">ورود کارکنان</h2>
              <p className="text-xs leading-6 text-muted-foreground">با حساب کارکنان آرایشگاه وارد شوید.</p>

              <label className="block space-y-1.5 text-xs font-semibold">
                شماره، ایمیل یا نام کاربری
                <div className="relative">
                  <UserRound className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input
                    value={identifier}
                    onChange={(event) => {
                      setIdentifier(event.target.value);
                      if (staffError) setStaffError("");
                    }}
                    autoComplete="username"
                    placeholder="شماره موبایل یا نام کاربری"
                    className="pr-11"
                  />
                </div>
              </label>

              <label className="block space-y-1.5 text-xs font-semibold">
                گذرواژه
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      if (staffError) setStaffError("");
                    }}
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="گذرواژه‌ی حساب"
                    className="pl-12 pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? "پنهان کردن گذرواژه" : "نمایش گذرواژه"}
                    aria-pressed={showPassword}
                    className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              </label>

              {staffError ? (
                <p role="alert" className="rounded-2xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-xs leading-6 text-destructive">
                  {staffError}
                </p>
              ) : null}

              <Button type="submit" className="w-full" disabled={staffBusy}>
                {staffBusy ? "در حال بررسی…" : "ورود به پنل"}
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </Button>
            </form>
          )}

          <p className="mt-4 flex items-center justify-center gap-1.5 border-t border-border/50 pt-4 text-[11px] text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            ورود امن، بدون ذخیره‌ی گذرواژه در مرورگر.
          </p>
        </section>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs">
          <Link href="/book" className="font-semibold text-primary underline-offset-4 hover:underline dark:text-brass-light">
            رزرو سریع نوبت
          </Link>
          <Link href="/track" className="text-muted-foreground underline-offset-4 hover:underline">
            پیگیری نوبت
          </Link>
          <Link href="/" className="text-muted-foreground underline-offset-4 hover:underline">
            صفحه اصلی
          </Link>
        </div>
      </div>
    </main>
  );
}

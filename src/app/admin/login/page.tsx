"use client";

import Image from "next/image";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarCheck2,
  Check,
  Eye,
  EyeOff,
  LockKeyhole,
  UserRound,
  Scissors,
  ShieldCheck,
  UsersRound,
} from "lucide-react";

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

export default function AdminLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function login(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/v1/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "ورود انجام نشد. اطلاعات را بررسی کنید.");
      }

      const role = String(result.user?.role || "");
      if (!ADMIN_ROLES.includes(role)) {
        throw new Error("این حساب دسترسی پنل کارکنان را ندارد. مشتریان برای رزرو از اپلیکیشن قیچی استفاده می‌کنند.");
      }

      localStorage.setItem("gheychi_session", result.token);
      localStorage.setItem("gheychi_user", JSON.stringify(result.user));
      router.replace("/admin/platform");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "ارتباط با سرور برقرار نشد. دوباره تلاش کنید.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f1f2eb] text-[#1c2b22] dark:bg-[#101713] dark:text-[#f1f1e9]" dir="rtl">
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-48 h-[34rem] w-[34rem] rounded-full border border-[#315842]/10 dark:border-white/[.06]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-28 h-[24rem] w-[24rem] rounded-full border border-[#315842]/10 dark:border-white/[.06]" />

      <header className="relative z-10 mx-auto flex min-h-[76px] w-full max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link href="/" aria-label="بازگشت به صفحه‌ی اصلی قیچی" className="group inline-flex min-h-11 items-center gap-3 rounded-lg">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#18372c] text-[#e0bb72] transition-transform duration-300 group-hover:rotate-[-8deg] dark:bg-[#d8b66f] dark:text-[#1b261f]">
            <Scissors className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <span>
            <span className="block font-display text-2xl font-bold leading-none">قیچی</span>
            <span dir="ltr" className="mt-1 block text-[9px] font-semibold tracking-[.18em] text-[#69776c] dark:text-[#aeb8ad]">GHEYCHI</span>
          </span>
        </Link>
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-[#536359] transition-colors hover:text-[#9b7134] dark:text-[#c1c9c0]">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          بازگشت به سایت
        </Link>
      </header>

      <div className="relative mx-auto grid w-full max-w-6xl items-stretch gap-8 px-5 pb-8 pt-3 sm:px-8 sm:pb-12 md:min-h-[calc(100vh-76px)] md:grid-cols-2 md:gap-12 md:py-8 lg:gap-20">
        <section aria-labelledby="login-title" className="flex animate-fade-up items-center justify-center py-5 md:py-10">
          <div className="w-full max-w-[440px]">
            <div className="mb-7">
              <p className="inline-flex items-center gap-2 text-sm font-bold text-[#8a6938] dark:text-[#d8b774]">
                <span className="h-px w-7 bg-[#b38748]" aria-hidden="true" />
                فضای کاری آرایشگاه
              </p>
              <h1 id="login-title" className="mt-4 font-display text-4xl font-bold leading-tight sm:text-[2.7rem]">خوش برگشتید.</h1>
              <p className="fa-body mt-3 max-w-md text-sm leading-7 text-[#5f6b61] dark:text-[#c0c8bf]">
                با حساب کارکنان وارد شوید تا برنامه و کارهای مجموعه را ببینید.
              </p>
            </div>

            <form onSubmit={login} className="space-y-5 rounded-[1.35rem] border border-[#18372c]/10 bg-[#fbfaf6] p-5 shadow-[0_24px_65px_-42px_rgba(18,38,25,.55)] dark:border-white/10 dark:bg-[#1b2620] sm:p-7">
              <div>
                <label htmlFor="staff-identifier" className="mb-2 block text-sm font-semibold">شماره، ایمیل یا نام کاربری</label>
                <div className="relative">
                  <UserRound className="pointer-events-none absolute right-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#7b897d] dark:text-[#aab5aa]" aria-hidden="true" />
                  <input
                    id="staff-identifier"
                    name="identifier"
                    type="text"
                    dir="auto"
                    inputMode="text"
                    autoComplete="username"
                    autoFocus
                    required
                    value={identifier}
                    onChange={(event) => { setIdentifier(event.target.value); if (error) setError(""); }}
                    placeholder="شماره موبایل، ایمیل یا نام کاربری"
                    aria-describedby="identifier-hint"
                    className="min-h-[54px] w-full rounded-xl border border-[#18372c]/15 bg-white px-12 text-left text-base text-[#1c2b22] outline-none transition-[border-color,box-shadow] placeholder:text-[#9ca69d] hover:border-[#315842]/35 focus:border-[#315842] focus:ring-4 focus:ring-[#315842]/10 dark:border-white/15 dark:bg-[#141c17] dark:text-[#f1f1e9] dark:placeholder:text-[#879389] dark:focus:border-[#d8b66f] dark:focus:ring-[#d8b66f]/10"
                  />
                </div>
                <p id="identifier-hint" className="mt-2 text-xs leading-5 text-[#788379] dark:text-[#aab4aa]">می‌توانید با هرکدام از اطلاعات حساب وارد شوید.</p>
              </div>

              <div>
                <label htmlFor="staff-password" className="mb-2 block text-sm font-semibold">گذرواژه</label>
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute right-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#7b897d] dark:text-[#aab5aa]" aria-hidden="true" />
                  <input
                    id="staff-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    dir="auto"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) => { setPassword(event.target.value); if (error) setError(""); }}
                    placeholder="گذرواژه‌ی حساب شما"
                    className="min-h-[54px] w-full rounded-xl border border-[#18372c]/15 bg-white px-12 pl-14 text-base text-[#1c2b22] outline-none transition-[border-color,box-shadow] placeholder:text-sm placeholder:text-[#9ca69d] hover:border-[#315842]/35 focus:border-[#315842] focus:ring-4 focus:ring-[#315842]/10 dark:border-white/15 dark:bg-[#141c17] dark:text-[#f1f1e9] dark:placeholder:text-[#879389] dark:focus:border-[#d8b66f] dark:focus:ring-[#d8b66f]/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? "پنهان کردن گذرواژه" : "نمایش گذرواژه"}
                    aria-pressed={showPassword}
                    className="absolute left-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-[#738075] transition-colors hover:bg-[#edf0e9] hover:text-[#18372c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315842] dark:text-[#b1bbb1] dark:hover:bg-white/10 dark:hover:text-white dark:focus-visible:ring-[#d8b66f]"
                  >
                    {showPassword ? <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" /> : <Eye className="h-[18px] w-[18px]" aria-hidden="true" />}
                  </button>
                </div>
              </div>

              {error ? (
                <p role="alert" className="rounded-xl border border-red-700/15 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800 dark:border-red-300/15 dark:bg-red-950/30 dark:text-red-200">
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={loading}
                className="group inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#18372c] px-6 text-sm font-bold text-white transition-[background-color,transform,opacity] duration-200 hover:bg-[#285343] active:scale-[.99] disabled:cursor-wait disabled:opacity-70 dark:bg-[#d8b66f] dark:text-[#1b261f] dark:hover:bg-[#e8ca8b]"
              >
                {loading ? (
                  <><span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-current border-l-transparent motion-reduce:animate-none" />در حال بررسی اطلاعات…</>
                ) : (
                  <>ورود به پنل <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-1" aria-hidden="true" /></>
                )}
              </button>

              <p className="flex items-center justify-center gap-2 text-xs leading-6 text-[#79857b] dark:text-[#aeb8ae]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#54745b] dark:text-[#d8b66f]" aria-hidden="true" />
                اطلاعات ورود فقط برای بررسی حساب شما ارسال می‌شود.
              </p>
            </form>

            <p className="mt-6 text-center text-sm text-[#667369] dark:text-[#b9c2b8]">
              مشتری هستید؟{" "}
              <Link href="/" className="font-bold text-[#315842] underline-offset-4 hover:underline dark:text-[#dfbd7b]">به صفحه‌ی اصلی قیچی بروید</Link>
            </p>
          </div>
        </section>

        <aside aria-label="درباره‌ی پنل قیچی" className="relative hidden min-h-[620px] animate-fade-up overflow-hidden rounded-[1.6rem] bg-[#15251c] md:block [animation-delay:120ms]">
          <Image
            src="/images/barber.webp"
            alt="پیرایش ریش در یک آرایشگاه مردانه"
            fill
            priority
            sizes="(max-width: 1100px) 45vw, 540px"
            className="object-cover object-[55%_center] opacity-80"
          />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#101a14] via-[#101a14]/35 to-[#101a14]/10" />
          <div aria-hidden="true" className="absolute inset-0 bg-[#1d3528]/15 mix-blend-color" />

          <div className="absolute inset-x-7 top-7 flex items-center justify-between gap-4 text-white sm:inset-x-9 sm:top-9">
            <span className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/25 bg-[#102017]/50 px-4 text-xs font-semibold backdrop-blur-sm">
              <span className="h-2 w-2 rounded-full bg-[#dfbd7b]" aria-hidden="true" />
              پنل ویژه‌ی تیم آرایشگاه
            </span>
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 text-[#e3bf79] backdrop-blur-sm">
              <Scissors className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>

          <div className="absolute inset-x-7 bottom-7 text-white sm:inset-x-9 sm:bottom-9">
            <div className="mb-5 h-px w-12 bg-[#dfbd7b]" aria-hidden="true" />
            <h2 className="max-w-sm font-display text-3xl font-bold leading-[1.5] sm:text-4xl">وقتِ مشتری،<br />نظمِ کارِ شما.</h2>
            <p className="fa-body mt-3 max-w-sm text-sm leading-7 text-white/75">نوبت‌ها، ساعت کاری شعبه و برنامه‌ی تیم را در یک فضای فارسی دنبال کنید.</p>
            <div className="mt-7 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-white/15 bg-[#142119]/65 p-4 backdrop-blur-sm">
                <CalendarCheck2 className="h-5 w-5 text-[#dfbd7b]" aria-hidden="true" />
                <p className="mt-3 text-sm font-bold">برنامه‌ی نوبت‌ها</p>
                <p className="mt-1 text-xs leading-5 text-white/65">از ثبت تا پایان مراجعه</p>
              </div>
              <div className="rounded-xl border border-white/15 bg-[#142119]/65 p-4 backdrop-blur-sm">
                <UsersRound className="h-5 w-5 text-[#dfbd7b]" aria-hidden="true" />
                <p className="mt-3 text-sm font-bold">همراهِ تیم شما</p>
                <p className="mt-1 text-xs leading-5 text-white/65">دسترسی متناسب با نقش‌ها</p>
              </div>
            </div>
            <p className="mt-6 inline-flex items-center gap-2 text-xs text-white/65">
              <Check className="h-4 w-4 text-[#dfbd7b]" aria-hidden="true" />
              طراحی‌شده برای کار روزانه‌ی آرایشگاه مردانه
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}

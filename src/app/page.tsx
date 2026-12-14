import Link from "next/link";
import {
  ArrowLeft,
  CalendarCheck2,
  Check,
  Clock3,
  Globe,
  Scissors,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  TrendingUp,
  UsersRound,
  WalletCards,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BrandMark } from "@/components/BrandMark";

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://tiyma.ir/#org",
      name: "تایما",
      alternateName: "Tiyma",
      url: "https://tiyma.ir",
      logo: "https://tiyma.ir/icon.svg",
      slogan: "مدیریت نوبت و کار روزانه‌ی آرایشگاه مردانه",
      areaServed: "IR",
      inLanguage: "fa",
    },
    {
      "@type": "SoftwareApplication",
      name: "تایما",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web, Android",
      url: "https://tiyma.ir",
      inLanguage: "fa",
      description: "ابزار فارسی مدیریت نوبت‌ها، خدمات، تیم و کار روزمره‌ی آرایشگاه‌های مردانه.",
    },
  ],
};

const features = [
  {
    icon: CalendarCheck2,
    title: "نوبت‌ها، بدون دفتر شلوغ",
    description: "برنامه‌ی روز را یک‌جا ببینید؛ از ثبت نوبت تا وضعیت مراجعه و پایان کار.",
  },
  {
    icon: Clock3,
    title: "ساعت کاری به انتخاب شما",
    description: "روزهای کاری و ساعت هر شعبه را تنظیم کنید تا نوبت خارج از برنامه ثبت نشود.",
  },
  {
    icon: UsersRound,
    title: "تیم با دسترسی روشن",
    description: "اعضای مجموعه و مشتریان را مرتب نگه دارید و دسترسی هر نقش را جدا مدیریت کنید.",
  },
  {
    icon: WalletCards,
    title: "دید بهتر به دخل‌وخرج",
    description: "گزارش‌ها و گردش مالی ثبت‌شده را کنار برنامه‌ی روزانه‌ی آرایشگاه دنبال کنید.",
  },
];

const steps = [
  { title: "مجموعه را بسازید", description: "شعبه، ساعت کاری و خدمات آرایشگاه را وارد کنید." },
  { title: "برنامه را بچینید", description: "اعضای تیم و ساعت‌های کاری هر نفر را تنظیم کنید." },
  { title: "روز را مدیریت کنید", description: "نوبت‌ها و وضعیت مراجعه‌ها را از پنل پیگیری کنید." },
];

const trust = ["فارسی و راست‌چین", "وب و اندروید", "تنظیم ساعت هر شعبه"];

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-background text-foreground">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <a
        href="#main-content"
        className="sr-only z-[60] rounded-full bg-primary px-4 py-3 text-white focus:not-sr-only focus:fixed focus:right-4 focus:top-4"
      >
        رفتن به محتوای اصلی
      </a>

      {/* ── Frosted navigation ─────────────────────────────── */}
      <header className="sticky top-0 z-50 glass-strong hairline-b">
        <div className="container flex min-h-[68px] items-center justify-between gap-4">
          <Link href="/" aria-label="صفحه‌ی اصلی تایما" className="flex shrink-0 items-center rounded-2xl">
            <BrandMark idSuffix="nav" priority />
          </Link>

          <nav aria-label="ناوبری اصلی" className="hidden items-center gap-1 text-sm font-medium text-muted-foreground md:flex">
            {[
              { href: "#features", label: "امکانات" },
              { href: "#how-it-works", label: "شروع کار" },
              { href: "#platforms", label: "وب و اندروید" },
              { href: "#about-version", label: "وضعیت محصول" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-full px-4 py-2 transition-colors hover:bg-muted hover:text-foreground"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/book"
              className="hidden min-h-10 items-center justify-center rounded-full border border-border/60 bg-card/70 px-4 text-sm font-semibold text-foreground shadow-card backdrop-blur transition-colors hover:bg-muted sm:inline-flex"
            >
              رزرو نوبت
            </Link>
            <ThemeToggle compact />
            <Link
              href="/login"
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-card transition-all duration-200 hover:brightness-110 active:scale-[.97]"
            >
              ورود
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1}>
        {/* ── Hero ─────────────────────────────────────────── */}
        <section aria-labelledby="hero-title" className="relative isolate overflow-hidden ambient-glow">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-px bg-gradient-to-l from-transparent via-border to-transparent" />
          <div className="container pb-10 pt-14 sm:pt-20 md:pb-16 md:pt-24">
            <div className="mx-auto max-w-3xl text-center">
              <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/70 px-4 py-1.5 text-xs font-semibold text-muted-foreground shadow-card backdrop-blur">
                <Sparkles className="h-3.5 w-3.5 text-brass" aria-hidden="true" />
                ابزار کارِ آرایشگاه مردانه
              </p>
              <h1 id="hero-title" className="display-hero mt-6 text-balance text-[2.6rem] sm:text-6xl md:text-[4.5rem]">
                نوبت‌ها سرِ وقت؛
                <span className="block text-gradient">کارها روی روال.</span>
              </h1>
              <p className="fa-body mx-auto mt-6 max-w-2xl text-pretty text-base text-muted-foreground sm:text-lg">
                نوبت‌ها، ساعت کاری، خدمات و اعضای تیم را در یک پنل فارسی مدیریت کنید؛ برای آرایشگاهی که هر روز با
                مشتری و وقت‌های تازه سر و کار دارد.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  href="/book"
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground shadow-lift transition-all duration-200 hover:brightness-110 active:scale-[.97] sm:w-auto"
                >
                  رزرو سریع نوبت
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-border bg-card/70 px-7 text-sm font-semibold text-foreground backdrop-blur transition-colors hover:bg-muted sm:w-auto"
                >
                  ورود به پنل
                </Link>
              </div>
              <ul className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-muted-foreground">
                {trust.map((item) => (
                  <li key={item} className="inline-flex items-center gap-2">
                    <Check className="h-4 w-4 text-primary dark:text-brass-light" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Product window mock */}
            <div className="relative mx-auto mt-14 max-w-5xl animate-fade-up [animation-delay:120ms]">
              <div className="overflow-hidden rounded-4xl border border-border/60 bg-card shadow-float">
                <div className="flex items-center gap-3 border-b border-border/60 bg-muted/40 px-5 py-3.5">
                  <div className="flex gap-1.5" aria-hidden="true">
                    <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
                    <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
                    <span className="h-3 w-3 rounded-full bg-[#28c840]" />
                  </div>
                  <div dir="ltr" className="mx-auto hidden rounded-full bg-background/80 px-4 py-1 text-[11px] font-medium text-muted-foreground sm:block">
                    tiyma.ir / admin
                  </div>
                </div>

                <div className="grid gap-4 p-4 sm:p-6 md:grid-cols-[200px_1fr]">
                  <aside className="hidden flex-col gap-1.5 rounded-2xl bg-muted/40 p-3 md:flex" aria-hidden="true">
                    <div className="mb-2 flex items-center gap-2 px-2 py-1">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                        <Scissors className="h-4 w-4" />
                      </span>
                      <span className="text-sm font-bold">تایما سعادت‌آباد</span>
                    </div>
                    {["داشبورد", "نوبت‌ها", "مشتریان", "آرایشگران", "گزارش‌ها"].map((label, i) => (
                      <div
                        key={label}
                        className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs ${i === 0 ? "bg-primary/10 font-bold text-primary" : "text-muted-foreground"}`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
                        {label}
                      </div>
                    ))}
                  </aside>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[11px] text-muted-foreground">خوش آمدی، مدیر</p>
                        <p className="text-base font-bold">برنامه‌ی امروز</p>
                      </div>
                      <span className="rounded-full bg-primary/10 px-3 py-1.5 text-[11px] font-semibold text-primary">
                        امروز · شیفت صبح
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { label: "نوبت امروز", value: "۱۲", icon: CalendarCheck2 },
                        { label: "درآمد ۳۰ روز", value: "۴۸٫۲م", icon: TrendingUp },
                        { label: "رضایت مشتری", value: "۴٫۹", icon: Star },
                      ].map((stat) => (
                        <div key={stat.label} className="rounded-2xl border border-border/60 bg-background/60 p-3">
                          <stat.icon className="h-4 w-4 text-primary dark:text-brass-light" aria-hidden="true" />
                          <p className="mt-2 text-lg font-extrabold tracking-tight">{stat.value}</p>
                          <p className="text-[10px] text-muted-foreground">{stat.label}</p>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-2xl border border-border/60 bg-background/60 p-3">
                      <div className="flex items-center justify-between px-1 pb-2">
                        <p className="text-xs font-bold">نوبت‌های امروز</p>
                        <span className="text-[10px] text-primary dark:text-brass-light">همه</span>
                      </div>
                      <div className="divide-y divide-border/50">
                        {[
                          { time: "۱۰:۳۰", name: "رضا محمدی", service: "اصلاح مو", state: "تایید شده" },
                          { time: "۱۱:۱۵", name: "امیر کریمی", service: "اصلاح ریش", state: "در صندلی" },
                          { time: "۱۲:۰۰", name: "سینا احمدی", service: "مو + ریش", state: "در انتظار" },
                        ].map((row) => (
                          <div key={row.time} className="flex items-center gap-3 py-2">
                            <span className="w-12 text-[11px] font-bold text-muted-foreground">{row.time}</span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold">{row.name}</p>
                              <p className="text-[10px] text-muted-foreground">{row.service}</p>
                            </div>
                            <span className="rounded-full bg-muted px-2 py-0.5 text-[9px] text-muted-foreground">{row.state}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="absolute -left-3 top-24 hidden animate-float items-center gap-2 rounded-2xl border border-border/60 bg-card/90 px-4 py-3 shadow-lift backdrop-blur sm:flex">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-300">
                  <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[10px] text-muted-foreground">نوبت بعدی</p>
                  <p className="text-xs font-bold">۱۰:۳۰ · رضا محمدی</p>
                </div>
              </div>
              <div className="absolute -right-3 bottom-16 hidden animate-float items-center gap-2 rounded-2xl border border-border/60 bg-card/90 px-4 py-3 shadow-lift backdrop-blur [animation-delay:1.5s] sm:flex">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brass/15 text-brass-deep dark:text-brass-light">
                  <Star className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[10px] text-muted-foreground">امتیاز امروز</p>
                  <p className="text-xs font-bold">۴٫۹ از ۵</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Features bento ───────────────────────────────── */}
        <section id="features" aria-labelledby="features-title" className="container scroll-mt-24 py-16 sm:py-20 md:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold text-brass-deep dark:text-brass-light">کارهای مهم، یک‌جا</p>
            <h2 id="features-title" className="display-title mt-3 text-balance text-3xl sm:text-4xl md:text-5xl">
              پنل باید به کارِ روزانه بیاید.
            </h2>
            <p className="fa-body mt-4 text-pretty text-sm text-muted-foreground sm:text-base">
              تایما برای مدیریت کارهای اصلی آرایشگاه ساخته شده؛ نه برای شلوغ‌کردن روز با ابزارهای اضافه.
            </p>
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-3">
            <article className="group relative overflow-hidden rounded-3xl border border-border/60 bg-card p-7 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift md:col-span-2">
              <div className="absolute -left-16 -top-16 h-48 w-48 rounded-full bg-primary/10 blur-2xl transition-transform duration-500 group-hover:scale-125" aria-hidden="true" />
              <div className="relative flex h-full flex-col justify-between gap-8 sm:flex-row sm:items-center">
                <div className="max-w-sm">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary dark:text-brass-light">
                    <CalendarCheck2 className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-xl font-bold tracking-tight">{features[0].title}</h3>
                  <p className="fa-body mt-2 text-sm leading-7 text-muted-foreground">{features[0].description}</p>
                </div>
                <div className="relative w-full max-w-[240px] shrink-0 rounded-2xl border border-border/60 bg-background/60 p-3">
                  {[
                    { t: "۱۰:۳۰", n: "رضا محمدی", c: "bg-emerald-500" },
                    { t: "۱۱:۱۵", n: "امیر کریمی", c: "bg-sky-500" },
                    { t: "۱۲:۰۰", n: "سینا احمدی", c: "bg-amber-500" },
                  ].map((row) => (
                    <div key={row.t} className="flex items-center gap-2.5 rounded-xl px-2 py-2">
                      <span className={`h-2 w-2 rounded-full ${row.c}`} />
                      <span className="text-[11px] font-bold text-muted-foreground">{row.t}</span>
                      <span className="truncate text-xs font-semibold">{row.n}</span>
                    </div>
                  ))}
                </div>
              </div>
            </article>

            {[features[1], features[2]].map((feature) => (
              <article
                key={feature.title}
                className="group rounded-3xl border border-border/60 bg-card p-7 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brass/15 text-brass-deep transition-transform duration-300 group-hover:scale-110 dark:text-brass-light">
                  <feature.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-lg font-bold tracking-tight">{feature.title}</h3>
                <p className="fa-body mt-2 text-sm leading-7 text-muted-foreground">{feature.description}</p>
              </article>
            ))}

            <article className="group rounded-3xl border border-border/60 bg-card p-7 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift md:col-span-3">
              <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary dark:text-brass-light">
                    <WalletCards className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-lg font-bold tracking-tight">{features[3].title}</h3>
                    <p className="fa-body mt-2 max-w-2xl text-sm leading-7 text-muted-foreground">{features[3].description}</p>
                  </div>
                </div>
                <div className="flex w-full gap-2 sm:w-auto">
                  {["۱۴ روز", "۳۰ روز", "سال"].map((label, i) => (
                    <span
                      key={label}
                      className={`flex-1 rounded-full px-4 py-2 text-center text-xs font-semibold sm:flex-none ${i === 1 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
                    >
                      {label}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* ── How it works (dark showcase) ─────────────────── */}
        <section id="how-it-works" aria-labelledby="how-title" className="container scroll-mt-24 pb-16 sm:pb-20 md:pb-24">
          <div className="surface-ink relative overflow-hidden rounded-4xl px-6 py-12 shadow-float sm:px-10 md:px-14 md:py-16">
            <div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brass/20 blur-3xl" />
            <div className="relative grid gap-10 md:grid-cols-[.85fr_1.15fr] md:items-center md:gap-14">
              <div>
                <p className="inline-flex items-center gap-2 text-sm font-semibold text-brass-light">
                  <span className="h-px w-7 bg-brass-light" aria-hidden="true" />
                  شروع ساده و مرحله‌به‌مرحله
                </p>
                <h2 id="how-title" className="display-title mt-4 text-balance text-3xl sm:text-4xl">
                  اول مجموعه را بسازید؛ بعد نوبت بگیرید.
                </h2>
                <p className="fa-body mt-4 max-w-sm text-sm leading-7 text-white/70">
                  تنظیم‌های اولیه را انجام دهید و برنامه‌ی واقعی آرایشگاه را در پنل دنبال کنید.
                </p>
                <Link
                  href="/login"
                  className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-tonic-deep transition-transform duration-200 hover:scale-[1.02] active:scale-[.98]"
                >
                  شروع کنید
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              <ol className="grid gap-3 sm:grid-cols-3">
                {steps.map((step, index) => (
                  <li
                    key={step.title}
                    className="rounded-2xl border border-white/12 bg-white/[.06] p-5 backdrop-blur-sm transition-colors hover:bg-white/10"
                  >
                    <span className="text-3xl font-extrabold text-brass-light">{["۰۱", "۰۲", "۰۳"][index]}</span>
                    <h3 className="mt-3 text-sm font-bold leading-6">{step.title}</h3>
                    <p className="fa-body mt-2 text-xs leading-6 text-white/65">{step.description}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* ── Platforms ─────────────────────────────────────── */}
        <section id="platforms" aria-labelledby="platforms-title" className="container scroll-mt-24 pb-16 sm:pb-20 md:pb-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold text-brass-deep dark:text-brass-light">یک تجربه، دو دستگاه</p>
            <h2 id="platforms-title" className="display-title mt-3 text-balance text-3xl sm:text-4xl">
              همیشه همراهِ آرایشگاه.
            </h2>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            <article className="group relative overflow-hidden rounded-3xl border border-border/60 bg-card p-8 shadow-card transition-all duration-300 hover:shadow-lift">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary dark:text-brass-light">
                  <Globe className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="text-lg font-bold tracking-tight">پنل وب مدیریت</h3>
              </div>
              <p className="fa-body mt-3 text-sm leading-7 text-muted-foreground">
                داشبورد کامل برای مالک و مدیر شعبه؛ نوبت‌ها، تیم، خدمات، گزارش‌ها و تنظیمات در مرورگر.
              </p>
              <div className="mt-6 overflow-hidden rounded-2xl border border-border/60 bg-muted/40 p-4">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span className="text-[11px] font-semibold text-muted-foreground">فعال روی مرورگر</span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {[48, 64, 40].map((h, i) => (
                    <div key={i} className="flex items-end rounded-xl bg-card p-2">
                      <span className="w-full rounded-md bg-gradient-to-t from-primary/40 to-primary" style={{ height: `${h}px` }} />
                    </div>
                  ))}
                </div>
              </div>
            </article>

            <article className="group relative overflow-hidden rounded-3xl border border-border/60 bg-card p-8 shadow-card transition-all duration-300 hover:shadow-lift">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brass/15 text-brass-deep dark:text-brass-light">
                  <Smartphone className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="text-lg font-bold tracking-tight">اپلیکیشن اندروید</h3>
              </div>
              <p className="fa-body mt-3 text-sm leading-7 text-muted-foreground">
                نسخه‌ی همراه با Jetpack Compose؛ رزرو، پیگیری نوبت و دسترسی سریع کارکنان از موبایل.
              </p>
              <div className="mt-6 flex justify-center">
                <div className="w-36 rounded-[1.6rem] border-4 border-foreground/80 bg-background p-2 shadow-lift">
                  <div className="mx-auto mb-2 h-1 w-8 rounded-full bg-foreground/30" />
                  <div className="space-y-1.5 rounded-xl bg-muted/50 p-2">
                    <div className="h-8 rounded-lg bg-gradient-to-br from-tonic to-tonic-deep" />
                    <div className="h-2 w-3/4 rounded-full bg-foreground/15" />
                    <div className="h-2 w-1/2 rounded-full bg-foreground/10" />
                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                      <div className="h-8 rounded-lg bg-card" />
                      <div className="h-8 rounded-lg bg-card" />
                    </div>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* ── Product status ───────────────────────────────── */}
        <section id="about-version" aria-labelledby="version-title" className="container scroll-mt-24 pb-16 sm:pb-20">
          <div className="grid gap-6 rounded-3xl border border-border/60 bg-card p-7 shadow-card sm:grid-cols-[auto_1fr_auto] sm:items-center sm:gap-7 sm:p-9">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary dark:text-brass-light">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-brass-deep dark:text-brass-light">شفاف درباره‌ی محصول</p>
              <h2 id="version-title" className="mt-1.5 text-xl font-bold tracking-tight">تایما در حال توسعه است.</h2>
              <p className="fa-body mt-2 max-w-3xl text-sm leading-7 text-muted-foreground">
                بخش‌های اصلی مدیریت در نسخه‌ی MVP آماده‌ی ارزیابی‌اند، اما بعضی صفحه‌ها هنوز نمونه‌ای هستند. درگاه
                پرداخت و پیامک تولیدی به سرویس واقعی وصل نشده‌اند؛ پیش از استفاده‌ی عملیاتی، تکمیل و امن‌سازی
                زیرساخت لازم است.
              </p>
            </div>
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border bg-background px-5 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
            >
              ورود به تایما
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* ── CTA ──────────────────────────────────────────── */}
        <section className="container pb-20">
          <div className="relative overflow-hidden rounded-4xl border border-border/60 bg-card px-6 py-14 text-center shadow-float sm:px-12">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 ambient-glow opacity-80" />
            <div className="relative mx-auto max-w-xl">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-3xl bg-gradient-to-br from-tonic to-tonic-deep text-brass-light shadow-lift">
                <Scissors className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2 className="display-title mt-6 text-balance text-3xl sm:text-4xl">وقتِ مشتری، نظمِ کارِ شما.</h2>
              <p className="fa-body mx-auto mt-3 max-w-md text-sm leading-7 text-muted-foreground">
                امروز شروع کنید و برنامه‌ی آرایشگاه را از یک فضای فارسی و ساده مدیریت کنید.
              </p>
              <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  href="/login"
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground shadow-lift transition-all duration-200 hover:brightness-110 active:scale-[.97] sm:w-auto"
                >
                  ورود به پنل
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#features"
                  className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-border bg-background/70 px-7 text-sm font-semibold backdrop-blur transition-colors hover:bg-muted sm:w-auto"
                >
                  مرور امکانات
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60 bg-card/40">
        <div className="container flex flex-col gap-5 py-8 sm:flex-row sm:items-center sm:justify-between">
          <Link href="/" className="inline-flex min-h-11 items-center rounded-2xl" aria-label="تایما، صفحه‌ی اصلی">
            <BrandMark compact idSuffix="footer" />
          </Link>
          <nav aria-label="پیوندهای پایین صفحه" className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
            <a href="#features" className="inline-flex min-h-11 items-center rounded transition-colors hover:text-foreground">امکانات</a>
            <a href="#about-version" className="inline-flex min-h-11 items-center rounded transition-colors hover:text-foreground">وضعیت محصول</a>
            <Link href="/book" className="inline-flex min-h-11 items-center rounded transition-colors hover:text-foreground">رزرو نوبت</Link>
            <Link href="/login" className="inline-flex min-h-11 items-center rounded transition-colors hover:text-foreground">ورود</Link>
          </nav>
          <div className="flex flex-col items-start gap-1 sm:items-end">
            <p className="text-xs text-muted-foreground">© تایما — نسخه‌ی توسعه</p>
            <a href="https://tiyma.ir" dir="ltr" className="text-[11px] font-semibold tracking-[.18em] text-muted-foreground/80 transition-colors hover:text-foreground">
              TIYMA.IR
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

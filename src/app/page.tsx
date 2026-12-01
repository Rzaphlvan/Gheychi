import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarCheck2,
  Check,
  Clock3,
  Scissors,
  ShieldCheck,
  UsersRound,
  WalletCards,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://gheychi.app/#org",
      name: "قیچی",
      alternateName: "Gheychi",
      url: "https://gheychi.app",
      logo: "https://gheychi.app/icon.svg",
      slogan: "مدیریت نوبت و کار روزانه‌ی آرایشگاه مردانه",
      areaServed: "IR",
      inLanguage: "fa",
    },
    {
      "@type": "SoftwareApplication",
      name: "قیچی",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web, Android",
      url: "https://gheychi.app",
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

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-[#f3f2ec] text-[#202820] dark:bg-[#101713] dark:text-[#f0f0e9]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <a href="#main-content" className="sr-only z-50 rounded-lg bg-[#18372c] px-4 py-3 text-white focus:not-sr-only focus:fixed focus:right-4 focus:top-4">
        رفتن به محتوای اصلی
      </a>

      <header className="relative z-20 border-b border-[#18372c]/10 bg-[#f3f2ec]/95 dark:border-white/10 dark:bg-[#101713]/95">
        <div className="container flex min-h-[76px] items-center justify-between gap-4">
          <Link href="/" aria-label="صفحه‌ی اصلی قیچی" className="flex shrink-0 items-center gap-3 rounded-md">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#18372c] text-[#e2bd78] dark:bg-[#d7b46f] dark:text-[#1b261f]">
              <Scissors className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block font-display text-[1.75rem] font-bold leading-none">قیچی</span>
              <span dir="ltr" className="mt-1 block text-[10px] font-semibold tracking-[.18em] text-[#6c776e] dark:text-[#b1b9af]">GHEYCHI</span>
            </span>
          </Link>

          <nav aria-label="ناوبری اصلی" className="hidden items-center gap-8 text-sm text-[#526056] dark:text-[#c1c9c0] md:flex">
            <a href="#features" className="rounded py-2 transition-colors hover:text-[#9b7134]">امکانات</a>
            <a href="#how-it-works" className="rounded py-2 transition-colors hover:text-[#9b7134]">شروع کار</a>
            <a href="#about-version" className="rounded py-2 transition-colors hover:text-[#9b7134]">وضعیت محصول</a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle compact />
            <Link href="/admin/login" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#18372c] px-5 text-sm font-bold text-white transition-colors hover:bg-[#285343] dark:bg-[#d7b46f] dark:text-[#1b261f] dark:hover:bg-[#e6c987]">
              ورود کارکنان <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1}>
        <section aria-labelledby="hero-title" className="relative isolate overflow-hidden bg-[#e8e9df] dark:bg-[#17221c]">
          <div aria-hidden="true" className="pointer-events-none absolute -right-36 -top-48 -z-10 h-[34rem] w-[34rem] rounded-full border border-[#18372c]/10 dark:border-white/10" />
          <div className="container grid items-center gap-10 py-10 sm:py-14 md:min-h-[650px] md:grid-cols-[.96fr_1.04fr] md:gap-12 md:py-16 lg:gap-20">
            <div className="relative order-2 min-w-0 md:order-1">
              <div className="relative aspect-[1.12/1] overflow-hidden rounded-[1.35rem] bg-[#24231f] shadow-[0_28px_65px_-34px_rgba(13,25,18,.6)] sm:aspect-[1.2/1] md:aspect-[.94/1]">
                <Image
                  src="/images/barber.webp"
                  alt="پیرایش ریش در یک آرایشگاه مردانه"
                  fill
                  priority
                  sizes="(max-width: 767px) 92vw, (max-width: 1100px) 48vw, 540px"
                  className="object-cover object-[54%_48%]"
                />
                <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#111914]/85 via-[#111914]/15 to-[#111914]/5" />
                <div className="absolute right-5 top-5 inline-flex min-h-9 items-center gap-2 rounded-full border border-white/25 bg-[#132019]/50 px-3 text-xs font-medium text-white backdrop-blur-sm sm:right-7 sm:top-7">
                  <span className="h-2 w-2 rounded-full bg-[#d9b56f]" aria-hidden="true" />
                  برای آرایشگاه مردانه
                </div>
                <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-3 text-white sm:inset-x-7 sm:bottom-7">
                  <div>
                    <p className="text-xs text-white/75">وقت مشتری، نظم مجموعه</p>
                    <p className="mt-1 font-display text-2xl font-bold sm:text-3xl">روزِ کاری، سرِ وقت</p>
                  </div>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/10 backdrop-blur-sm">
                    <Scissors className="h-5 w-5 text-[#e4c27f]" aria-hidden="true" />
                  </span>
                </div>
              </div>

              <div className="relative mx-auto -mt-5 w-[91%] rounded-xl border border-[#18372c]/10 bg-[#fbfaf6] p-4 shadow-[0_15px_35px_-22px_rgba(12,28,18,.45)] dark:border-white/10 dark:bg-[#202b24] sm:-mt-7 sm:w-[86%] sm:p-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#68746a] dark:text-[#b1bbb1]">یک نگاه به برنامه‌ی امروز</p>
                    <p className="mt-1 text-sm font-bold">نوبت‌ها و وضعیت مراجعه</p>
                  </div>
                  <div className="flex -space-x-2 space-x-reverse" aria-label="سه نوبت ثبت‌شده">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#fbfaf6] bg-[#d9e2d8] text-xs font-bold text-[#294a38] dark:border-[#202b24] dark:bg-[#35483b] dark:text-[#e2bd78]">۱۰</span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#fbfaf6] bg-[#e9ddc7] text-xs font-bold text-[#725833] dark:border-[#202b24] dark:bg-[#514631] dark:text-[#f2d89e]">۱۲</span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#fbfaf6] bg-[#dce1e6] text-xs font-bold text-[#384c59] dark:border-[#202b24] dark:bg-[#35434b] dark:text-[#d6e7ed]">۱۴</span>
                  </div>
                </div>
                <div className="mt-4 h-px bg-[#18372c]/10 dark:bg-white/10" />
                <div className="mt-3 flex items-center justify-between gap-3 text-xs">
                  <span className="inline-flex items-center gap-2 text-[#526056] dark:text-[#c1c9c0]"><span className="h-2 w-2 rounded-full bg-[#5e8c6b]" />برنامه‌ی مرتب‌تر</span>
                  <span className="font-semibold text-[#9a7137] dark:text-[#dfbd7b]">از پنل قیچی</span>
                </div>
              </div>
            </div>

            <div className="order-1 md:order-2 md:py-8">
              <p className="inline-flex items-center gap-2 text-sm font-bold text-[#536b58] dark:text-[#c2cebd]">
                <span className="h-px w-8 bg-[#b38748]" aria-hidden="true" />
                ابزار کارِ آرایشگاه مردانه
              </p>
              <h1 id="hero-title" className="mt-5 max-w-none font-display text-[2.8rem] font-bold leading-[1.35] tracking-tight sm:text-6xl md:text-[4rem] lg:text-[4.35rem]">
                نوبت‌ها سرِ وقت؛
                <span className="block text-[#315842] dark:text-[#d5b36f]">کارها روی روال.</span>
              </h1>
              <p className="fa-body mt-5 max-w-xl text-base leading-8 text-[#59645b] dark:text-[#c2c9bf] sm:text-lg sm:leading-9">
                نوبت‌ها، ساعت کاری، خدمات و اعضای تیم را در یک پنل فارسی مدیریت کنید؛ برای آرایشگاهی که هر روز با مشتری و وقت‌های تازه سر و کار دارد.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link href="/admin/login" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#18372c] px-6 text-sm font-bold text-white transition-colors hover:bg-[#285343] dark:bg-[#d7b46f] dark:text-[#1b261f] dark:hover:bg-[#e6c987]">
                  ورود به پنل کارکنان <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a href="#features" className="inline-flex min-h-12 items-center justify-center rounded-full border border-[#18372c]/20 px-6 text-sm font-bold text-[#294233] transition-colors hover:bg-white/60 dark:border-white/20 dark:text-[#edf1e9] dark:hover:bg-white/5">
                  امکانات را ببینید
                </a>
              </div>
              <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#5a675c] dark:text-[#bac4b9]">
                <li className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-[#477254] dark:text-[#d8b774]" aria-hidden="true" />فارسی و راست‌چین</li>
                <li className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-[#477254] dark:text-[#d8b774]" aria-hidden="true" />وب و اندروید</li>
                <li className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-[#477254] dark:text-[#d8b774]" aria-hidden="true" />تنظیم ساعت هر شعبه</li>
              </ul>
            </div>
          </div>
          <div aria-hidden="true" className="h-1 bg-[repeating-linear-gradient(135deg,#b78946_0_9px,#b78946_9px,transparent_9px,transparent_18px,#28503d_18px,#28503d_27px,transparent_27px,transparent_36px)] opacity-50" />
        </section>

        <section id="features" aria-labelledby="features-title" className="container scroll-mt-24 py-16 sm:py-20 md:py-24">
          <div className="grid gap-7 md:grid-cols-[.78fr_1.22fr] md:gap-16">
            <div className="max-w-md">
              <p className="text-sm font-bold text-[#98703a] dark:text-[#d8b774]">کارهای مهم، یک‌جا</p>
              <h2 id="features-title" className="mt-3 font-display text-3xl font-bold leading-[1.5] sm:text-4xl">پنل باید به کارِ روزانه بیاید.</h2>
              <p className="fa-body mt-4 text-sm leading-7 text-[#606b61] dark:text-[#bbc4ba]">
                قیچی برای مدیریت کارهای اصلی آرایشگاه ساخته شده؛ نه برای شلوغ‌کردن روز با ابزارهای اضافه.
              </p>
            </div>
            <div className="grid gap-x-8 sm:grid-cols-2">
              {features.map((feature, index) => (
                <article key={feature.title} className={`border-t border-[#18372c]/15 py-5 dark:border-white/15 ${index > 1 ? "sm:border-t" : ""}`}>
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e0e7dc] text-[#315842] dark:bg-[#27382c] dark:text-[#dfbd7b]">
                      <feature.icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <h3 className="text-base font-bold leading-7">{feature.title}</h3>
                  </div>
                  <p className="fa-body mt-3 pr-[3.25rem] text-sm leading-7 text-[#606b61] dark:text-[#bbc4ba]">{feature.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" aria-labelledby="how-title" className="border-y border-white/10 bg-[#18372c] text-[#f3f2ec] dark:bg-[#1a2921]">
          <div className="container grid gap-9 py-14 sm:py-16 md:grid-cols-[.7fr_1.3fr] md:items-center md:py-20">
            <div>
              <p className="text-sm font-bold text-[#dfbd7b]">شروع ساده و مرحله‌به‌مرحله</p>
              <h2 id="how-title" className="mt-3 font-display text-3xl font-bold leading-[1.5] sm:text-4xl">اول مجموعه را بسازید؛ بعد نوبت بگیرید.</h2>
              <p className="fa-body mt-4 max-w-sm text-sm leading-7 text-white/70">تنظیم‌های اولیه را انجام دهید و برنامه‌ی واقعی آرایشگاه را در پنل دنبال کنید.</p>
            </div>
            <ol className="grid gap-0 sm:grid-cols-3">
              {steps.map((step, index) => (
                <li key={step.title} className="border-t border-white/20 py-5 sm:ml-5 sm:last:ml-0">
                  <span className="font-display text-3xl font-bold text-[#dfbd7b]">{["۰۱", "۰۲", "۰۳"][index]}</span>
                  <h3 className="mt-3 text-sm font-bold leading-6">{step.title}</h3>
                  <p className="fa-body mt-2 text-sm leading-7 text-white/70">{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="about-version" aria-labelledby="version-title" className="container scroll-mt-24 py-14 sm:py-16 md:py-20">
          <div className="grid gap-6 border-b border-[#18372c]/15 pb-10 dark:border-white/15 sm:grid-cols-[auto_1fr_auto] sm:items-start sm:gap-7 sm:pb-12">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#e4e8de] text-[#315842] dark:bg-[#27382c] dark:text-[#dfbd7b]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold text-[#98703a] dark:text-[#d8b774]">شفاف درباره‌ی محصول</p>
              <h2 id="version-title" className="mt-2 text-xl font-bold">قیچی در حال توسعه است.</h2>
              <p className="fa-body mt-2 max-w-3xl text-sm leading-7 text-[#606b61] dark:text-[#bbc4ba]">
                بخش‌های اصلی مدیریت در نسخه‌ی MVP آماده‌ی ارزیابی‌اند، اما بعضی صفحه‌ها هنوز نمونه‌ای هستند. درگاه پرداخت و پیامک تولیدی به سرویس واقعی وصل نشده‌اند؛ پیش از استفاده‌ی عملیاتی، تکمیل و امن‌سازی زیرساخت لازم است.
              </p>
            </div>
            <Link href="/admin/login" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#18372c]/20 px-5 text-sm font-bold text-[#294233] transition-colors hover:bg-[#e7ebe3] dark:border-white/20 dark:text-[#edf1e9] dark:hover:bg-white/5">
              ورود کارکنان <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="bg-[#111a15] text-[#f2f1e9] dark:bg-[#0a100c]">
        <div className="container flex flex-col gap-5 py-7 sm:flex-row sm:items-center sm:justify-between">
          <Link href="/" className="inline-flex min-h-11 items-center gap-3 rounded-md" aria-label="قیچی، صفحه‌ی اصلی">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#d7b46f] text-[#1b261f]"><Scissors className="h-4 w-4" aria-hidden="true" /></span>
            <span><span className="block font-display text-lg font-bold">قیچی</span><span className="block text-xs text-white/60">مدیریت آرایشگاه مردانه</span></span>
          </Link>
          <nav aria-label="پیوندهای پایین صفحه" className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-white/70">
            <a href="#features" className="inline-flex min-h-11 items-center rounded hover:text-white">امکانات</a>
            <a href="#about-version" className="inline-flex min-h-11 items-center rounded hover:text-white">وضعیت محصول</a>
            <Link href="/admin/login" className="inline-flex min-h-11 items-center rounded hover:text-white">ورود کارکنان</Link>
          </nav>
          <p className="text-xs text-white/50">© قیچی — نسخه‌ی توسعه</p>
        </div>
      </footer>
    </div>
  );
}

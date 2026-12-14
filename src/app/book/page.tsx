"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarCheck2, MapPin, Search, Star } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { Input } from "@/components/ui/input";
import { fa, toman } from "@/lib/utils";

type Barber = {
  id: string;
  name: string;
  specialty: string;
  rating: number;
  photoUrl: string | null;
  displayTitle: string;
  experienceYears: number;
};
type Branch = { id: string; name: string; address: string; phone: string };
type Salon = {
  id: string;
  name: string;
  organizationName: string;
  serviceCount: number;
  minPrice: number | null;
  barbers: Barber[];
  branches: Branch[];
};

export default function BookPage() {
  const [salons, setSalons] = useState<Salon[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/v1/public/salons", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "فهرست آرایشگاه‌ها بارگیری نشد.");
        return data as { salons: Salon[] };
      })
      .then((data) => setSalons(data.salons || []))
      .catch((reason) => setError(reason instanceof Error ? reason.message : "فهرست آرایشگاه‌ها بارگیری نشد."))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const needle = query.trim();
    if (!needle) return salons;
    return salons
      .map((salon) => {
        if (salon.name.includes(needle) || salon.organizationName.includes(needle)) return salon;
        const barbers = salon.barbers.filter(
          (barber) => barber.name.includes(needle) || barber.specialty.includes(needle) || barber.displayTitle.includes(needle)
        );
        return barbers.length ? { ...salon, barbers } : null;
      })
      .filter((salon): salon is Salon => Boolean(salon));
  }, [salons, query]);

  return (
    <main className="min-h-screen bg-background text-foreground" dir="rtl">
      <header className="sticky top-0 z-20 glass-strong hairline-b">
        <div className="mx-auto flex min-h-[68px] w-full max-w-3xl items-center justify-between gap-3 px-4">
          <Link href="/" aria-label="صفحه‌ی اصلی تایما" className="flex items-center rounded-2xl">
            <BrandMark priority />
          </Link>
          <Link
            href="/login"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border/60 bg-card/70 px-4 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            ورود
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-6">
        <section className="rounded-3xl border border-border/60 bg-card p-5 shadow-card">
          <p className="inline-flex items-center gap-2 text-xs font-semibold text-brass-deep dark:text-brass-light">
            <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
            رزرو سریع
          </p>
          <h1 className="display-title mt-2 text-2xl sm:text-3xl">آرایشگر را انتخاب کنید.</h1>
          <p className="fa-body mt-2 text-sm leading-7 text-muted-foreground">
            نام آرایشگاه یا آرایشگر را بنویسید، بعد خدمت و ساعت را در دو مرحله انتخاب کنید. پرداخت در محل انجام می‌شود.
          </p>

          <div className="relative mt-4">
            <Search className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="جست‌وجوی آرایشگاه یا آرایشگر"
              className="pr-11"
              aria-label="جست‌وجوی آرایشگاه یا آرایشگر"
            />
          </div>
        </section>

        {error ? (
          <p role="alert" className="rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {error}
          </p>
        ) : null}

        {loading ? (
          <div className="space-y-3" aria-busy="true">
            {[1, 2].map((item) => (
              <div key={item} className="h-40 animate-pulse rounded-3xl bg-muted" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
            {salons.length === 0
              ? "هنوز آرایشگر عمومی ثبت نشده است. کمی بعد دوباره سر بزنید."
              : "نتیجه‌ای پیدا نشد. نام دیگری را امتحان کنید."}
          </p>
        ) : (
          <div className="space-y-3">
            {filtered.map((salon) => (
              <article key={salon.id} className="rounded-3xl border border-border/60 bg-card p-4 shadow-card sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold">{salon.name}</h2>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      {salon.branches[0] ? (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                          {salon.branches[0].name}
                          {salon.branches.length > 1 ? ` و ${fa(salon.branches.length - 1)} شعبه‌ی دیگر` : ""}
                        </span>
                      ) : null}
                      {salon.serviceCount ? <span>{fa(salon.serviceCount)} خدمت</span> : null}
                    </p>
                  </div>
                  {salon.minPrice ? (
                    <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">
                      از {toman(salon.minPrice)}
                    </span>
                  ) : null}
                </div>

                <ul className="mt-3 space-y-2">
                  {salon.barbers.map((barber) => (
                    <li key={barber.id}>
                      <Link
                        href={`/b/${barber.id}`}
                        className="flex items-center gap-3 rounded-2xl border border-border/60 px-3 py-2.5 transition-colors hover:border-primary/40 hover:bg-primary/5"
                      >
                        {barber.photoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={barber.photoUrl} alt={barber.name} className="h-11 w-11 rounded-xl object-cover" />
                        ) : (
                          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-sm font-bold text-primary">
                            {barber.name.slice(0, 1)}
                          </span>
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{barber.name}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {barber.displayTitle || barber.specialty || "آرایشگر"}
                          </span>
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-muted-foreground">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                          {fa(Number(barber.rating || 0).toFixed(1))}
                        </span>
                        <ArrowLeft className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        )}

        <p className="text-center text-xs text-muted-foreground">
          نوبت گرفته‌اید؟{" "}
          <Link href="/track" className="font-semibold text-primary underline-offset-4 hover:underline dark:text-brass-light">
            وضعیت آن را ببینید
          </Link>
        </p>
      </div>
    </main>
  );
}

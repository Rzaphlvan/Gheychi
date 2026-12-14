"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { cn, fa } from "@/lib/utils";
import { JALALI_MONTHS, firstDayOfJalaliMonth, holidayFor, isWeekend } from "@/lib/jalali-holidays";

type PersianParts = { year: number; month: number; day: number };
const partsFormatter = new Intl.DateTimeFormat("en-u-ca-persian-nu-latn", {
  calendar: "persian", timeZone: "UTC", year: "numeric", month: "numeric", day: "numeric"
});
const fullDateFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { timeZone: "UTC", dateStyle: "full" });
const weekdayLabels = ["ش", "ی", "د", "س", "چ", "پ", "ج"];
const weekdayNames = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];

function isoDate(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

function fromIso(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day, 12));
}

function persianParts(date: Date): PersianParts {
  const values = Object.fromEntries(partsFormatter.formatToParts(date).map((part) => [part.type, part.value]));
  return { year: Number(values.year), month: Number(values.month), day: Number(values.day) };
}

function sameMonth(a: PersianParts, b: PersianParts) {
  return a.year === b.year && a.month === b.month;
}

function firstDayOfPersianMonth(anchor: Date) {
  const parts = persianParts(anchor);
  const cursor = new Date(anchor);
  for (let i = 0; i < 31; i++) {
    const previous = new Date(cursor);
    previous.setUTCDate(previous.getUTCDate() - 1);
    if (!sameMonth(parts, persianParts(previous))) break;
    cursor.setTime(previous.getTime());
  }
  return cursor;
}

/** ۱۴۰۵/۱۱/۲۲ — numeric Jalali date for the input and the button. */
function numericDate(iso: string) {
  const parts = persianParts(fromIso(iso));
  return `${fa(String(parts.year))}/${fa(String(parts.month).padStart(2, "0"))}/${fa(String(parts.day).padStart(2, "0"))}`;
}

function weekdayName(iso: string) {
  return weekdayNames[(fromIso(iso).getUTCDay() + 1) % 7];
}

function todayTehranIso() {
  const values = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(new Date()).map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function JalaliDatePicker({
  value,
  onChange,
  min = todayTehranIso(),
  placeholder = "انتخاب تاریخ شمسی",
  inputName,
  className,
  allowClear = false,
  invalid = false,
  labelId,
  ariaLabel = "انتخاب تاریخ شمسی",
  blockHolidays = false
}: {
  value: string;
  onChange: (value: string) => void;
  min?: string;
  placeholder?: string;
  inputName?: string;
  className?: string;
  allowClear?: boolean;
  invalid?: boolean;
  labelId?: string;
  ariaLabel?: string;
  /** When true, official holidays cannot be picked (for booking dates). */
  blockHolidays?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selectedDate = value ? fromIso(value) : fromIso(min || todayTehranIso());
  const [visibleMonth, setVisibleMonth] = useState(() => firstDayOfPersianMonth(selectedDate));
  const start = firstDayOfPersianMonth(visibleMonth);
  const currentParts = persianParts(start);
  const today = todayTehranIso();

  const monthDays = useMemo(() => {
    const result: Date[] = [];
    for (let i = 0; i < 31; i++) {
      const date = new Date(start);
      date.setUTCDate(start.getUTCDate() + i);
      if (!sameMonth(currentParts, persianParts(date))) break;
      result.push(date);
    }
    return result;
  }, [start.getTime(), currentParts.year, currentParts.month]);

  const offset = (start.getUTCDay() + 1) % 7;
  const cells = [...Array(offset).fill(null), ...monthDays, ...Array(Math.max(0, 42 - offset - monthDays.length)).fill(null)];

  const currentYear = persianParts(fromIso(today)).year;
  const years = useMemo(() => {
    const list: number[] = [];
    for (let year = currentYear - 4; year <= currentYear + 4; year++) list.push(year);
    if (!list.includes(currentParts.year)) list.push(currentParts.year);
    return list.sort((a, b) => a - b);
  }, [currentYear, currentParts.year]);

  const selectedHoliday = value ? holidayFor(value) : null;

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  function moveMonth(direction: -1 | 1) {
    const adjacent = new Date(start);
    adjacent.setUTCDate(adjacent.getUTCDate() + (direction < 0 ? -1 : 35));
    setVisibleMonth(firstDayOfPersianMonth(adjacent));
  }

  function goTo(year: number, month: number) {
    setVisibleMonth(firstDayOfJalaliMonth(year, month));
  }

  function choose(date: Date) {
    const next = isoDate(date);
    if (next < min) return;
    if (blockHolidays && holidayFor(next)) return;
    onChange(next);
    setOpen(false);
  }

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      {inputName ? <input type="hidden" name={inputName} value={value} /> : null}
      <button
        type="button"
        onClick={() => {
          setVisibleMonth(firstDayOfPersianMonth(selectedDate));
          setOpen((current) => !current);
        }}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-labelledby={labelId}
        aria-label={labelId ? undefined : ariaLabel}
        aria-invalid={invalid || undefined}
        className={cn("flex min-h-11 w-full items-center justify-between gap-3 rounded-2xl border bg-card px-3.5 text-right text-sm shadow-sm transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40", invalid ? "border-destructive ring-2 ring-destructive/10" : "border-border/70")}
      >
        {value ? (
          <span className="flex min-w-0 items-center gap-2">
            <span className="text-sm font-bold tabular-nums tracking-tight text-foreground" dir="ltr">{numericDate(value)}</span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">{weekdayName(value)}</span>
            {selectedHoliday ? (
              <span className="rounded-full bg-rose-500/10 px-2 py-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-300">تعطیل</span>
            ) : null}
          </span>
        ) : (
          <span className="text-muted-foreground">{placeholder}</span>
        )}
        <CalendarDays className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
      </button>

      {open ? (
        <div role="dialog" aria-label="انتخاب تاریخ شمسی" className="absolute right-0 top-[calc(100%+0.5rem)] z-[70] max-h-[calc(100vh-2rem)] w-[min(21rem,calc(100vw-2.5rem))] overflow-y-auto rounded-3xl border border-border/70 bg-card p-3.5 shadow-2xl shadow-primary/10 animate-in fade-in zoom-in-95 duration-150">
          <div className="mb-3 flex items-center gap-1.5">
            <button type="button" onClick={() => moveMonth(-1)} aria-label="ماه قبل" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border/60 text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="flex flex-1 items-center gap-1.5">
              <div className="relative min-w-0 flex-1">
                <label className="sr-only" htmlFor="jalali-month">ماه</label>
                <select
                  id="jalali-month"
                  value={currentParts.month}
                  onChange={(event) => goTo(currentParts.year, Number(event.target.value))}
                  className="h-9 w-full appearance-none rounded-xl border border-border/70 bg-background pr-2.5 pl-7 text-xs font-bold text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  {JALALI_MONTHS.map((name, index) => (
                    <option key={name} value={index + 1}>{name}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              </div>

              <div className="relative w-24 shrink-0">
                <label className="sr-only" htmlFor="jalali-year">سال</label>
                <select
                  id="jalali-year"
                  value={currentParts.year}
                  onChange={(event) => goTo(Number(event.target.value), currentParts.month)}
                  className="h-9 w-full appearance-none rounded-xl border border-border/70 bg-background pr-2.5 pl-7 text-xs font-bold tabular-nums text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  {years.map((year) => (
                    <option key={year} value={year}>{fa(year)}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              </div>
            </div>

            <button type="button" onClick={() => moveMonth(1)} aria-label="ماه بعد" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border/60 text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1" role="group" aria-label={`${JALALI_MONTHS[currentParts.month - 1]} ${fa(currentParts.year)}`}>
            {weekdayLabels.map((label, index) => (
              <div key={label + index} aria-label={weekdayNames[index]} className={cn("flex h-8 items-center justify-center text-[11px] font-bold", index === 6 ? "text-rose-500/80" : "text-muted-foreground")}>{label}</div>
            ))}
            {cells.map((date, index) => {
              if (!date) return <span key={`blank-${index}`} aria-hidden="true" className="h-9" />;
              const dateIso = isoDate(date);
              const isSelected = dateIso === value;
              const isToday = dateIso === today;
              const holiday = holidayFor(dateIso);
              const weekend = isWeekend(dateIso);
              const blocked = dateIso < min || (blockHolidays && !!holiday);
              return (
                <button
                  key={dateIso}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`${fullDateFormatter.format(date)}${holiday ? `، تعطیل رسمی: ${holiday}` : ""}`}
                  title={holiday || undefined}
                  disabled={blocked}
                  onClick={() => choose(date)}
                  className={cn(
                    "relative flex h-10 items-center justify-center rounded-xl text-xs font-medium tabular-nums transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
                    isSelected
                      ? "scale-105 bg-primary font-extrabold text-primary-foreground shadow-md shadow-primary/25"
                      : holiday
                        ? "font-bold text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                        : weekend
                          ? "text-muted-foreground hover:bg-primary/10 hover:text-primary"
                          : "text-foreground hover:bg-primary/10 hover:text-primary",
                    isToday && !isSelected && "ring-1 ring-primary/40",
                    blocked && "cursor-not-allowed text-muted-foreground/30 line-through hover:bg-transparent hover:text-muted-foreground/30"
                  )}
                >
                  {fa(persianParts(date).day)}
                  {holiday && !isSelected ? <span className="absolute bottom-1 h-1 w-1 rounded-full bg-rose-500" aria-hidden="true" /> : null}
                  {isToday && !isSelected ? <span className="absolute top-1 h-1 w-1 rounded-full bg-primary" aria-hidden="true" /> : null}
                </button>
              );
            })}
          </div>

          <div className="mt-3 space-y-2 border-t border-border/60 pt-3">
            <p className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden="true" />
              روزهای قرمز تعطیل رسمی هستند{blockHolidays ? " و قابل انتخاب نیستند" : ""}.
            </p>
            {selectedHoliday ? (
              <p className="rounded-xl bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                {selectedHoliday}
              </p>
            ) : null}
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-muted-foreground">تقویم رسمی ایران</span>
              <div className="flex items-center gap-1">
                {allowClear && value ? <button type="button" onClick={() => { onChange(""); setOpen(false); }} className="rounded-full px-2.5 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">پاک‌کردن</button> : null}
                <button type="button" onClick={() => { if (!min || today >= min) { onChange(today); setVisibleMonth(firstDayOfPersianMonth(fromIso(today))); setOpen(false); } }} className="rounded-full px-3 py-1.5 text-xs font-bold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">امروز</button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

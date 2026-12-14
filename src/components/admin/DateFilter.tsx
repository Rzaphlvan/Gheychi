"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { addDaysIso } from "@/lib/utils";
import { JalaliDatePicker } from "@/components/admin/JalaliDatePicker";

/** Date range stepper used on reports/bookings — mirrors DateFilter. */
export function DateFilter({ date, onChange, label }: { date: string; onChange: (d: string) => void; label?: string }) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => onChange(addDaysIso(date, -1))}
        className="flex h-8 w-8 items-center justify-center rounded-lg border border-border/60 text-muted-foreground hover:bg-muted"
        aria-label="روز قبل"
      >
        <ChevronRight className="h-3.5 w-3.5" />
      </button>
      <div className="min-w-[180px] flex-1"><JalaliDatePicker value={date} onChange={onChange} min="" placeholder="انتخاب تاریخ شمسی" /></div>
      <button
        type="button"
        onClick={() => onChange(addDaysIso(date, 1))}
        className="flex h-8 w-8 items-center justify-center rounded-lg border border-border/60 text-muted-foreground hover:bg-muted"
        aria-label="روز بعد"
      >
        <ChevronLeft className="h-3.5 w-3.5" />
      </button>
      {label && <span className="text-[9px] text-muted-foreground">{label}</span>}
    </div>
  );
}

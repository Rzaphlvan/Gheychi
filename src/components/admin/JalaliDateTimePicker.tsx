"use client";

import { useEffect, useMemo, useState } from "react";
import { Clock3 } from "lucide-react";
import { JalaliDatePicker } from "@/components/admin/JalaliDatePicker";
import { cn, fa } from "@/lib/utils";

type PickerMode = "date" | "time" | "datetime";

/** Persian calendar and 24-hour time controls. Form values stay ISO/HH:mm for the API. */
export function JalaliDateTimePicker({
  mode = "datetime",
  date,
  time,
  onDateChange,
  onTimeChange,
  dateName,
  timeName,
  minDate,
  placeholder,
  required = false,
  allowClear = false,
  invalid = false,
  error,
  timeLabel = "ساعت",
  labelId,
  className,
  blockHolidays = false
}: {
  mode?: PickerMode;
  date?: string;
  time?: string;
  onDateChange?: (value: string) => void;
  onTimeChange?: (value: string) => void;
  dateName?: string;
  timeName?: string;
  minDate?: string;
  placeholder?: string;
  required?: boolean;
  allowClear?: boolean;
  invalid?: boolean;
  error?: string;
  timeLabel?: string;
  labelId?: string;
  className?: string;
  /** Block official holidays, for booking dates. */
  blockHolidays?: boolean;
}) {
  const [hour = "", minute = ""] = (time || "").split(":");
  const [parts, setParts] = useState({ hour, minute });
  const hours = useMemo(() => Array.from({ length: 24 }, (_, value) => String(value).padStart(2, "0")), []);
  const minutes = useMemo(() => Array.from({ length: 60 }, (_, value) => String(value).padStart(2, "0")), []);
  const showDate = mode !== "time";
  const showTime = mode !== "date";
  useEffect(() => setParts({ hour, minute }), [hour, minute]);
  const nextTime = (next: { hour: string; minute: string }) => {
    setParts(next);
    if (next.hour && next.minute) onTimeChange?.(`${next.hour}:${next.minute}`);
    else onTimeChange?.("");
  };

  return (
    <div className={cn("space-y-2", className)}>
      {showDate ? (
        <JalaliDatePicker
          value={date || ""}
          onChange={(value) => onDateChange?.(value)}
          min={minDate}
          inputName={dateName}
          allowClear={allowClear}
          invalid={invalid && !date}
          labelId={labelId}
          blockHolidays={blockHolidays}
          placeholder={placeholder || (required ? "انتخاب تاریخ شمسی · الزامی" : "انتخاب تاریخ شمسی")}
        />
      ) : null}

      {showTime ? (
        <div className={cn("flex min-h-11 w-full items-center gap-2 rounded-2xl border bg-card px-3.5 shadow-sm transition-colors focus-within:ring-2 focus-within:ring-primary/30", invalid && !time ? "border-destructive" : "border-border/70")}>
          {timeName ? <input type="hidden" name={timeName} value={time || ""} /> : null}
          <Clock3 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <span className="text-[11px] font-medium text-muted-foreground">ساعت</span>
          <div className="mr-auto flex items-center gap-1" dir="ltr">
            <select
              aria-label={`${timeLabel}، ساعت`}
              value={parts.hour}
              required={required}
              onChange={(event) => nextTime({ ...parts, hour: event.target.value })}
              className="h-8 min-w-14 appearance-none rounded-lg bg-muted/55 px-2 text-center text-sm font-semibold tabular-nums text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              {!parts.hour ? <option value="">—</option> : null}
              {hours.map((value) => <option key={value} value={value}>{fa(value)}</option>)}
            </select>
            <span className="text-sm font-bold text-muted-foreground">:</span>
            <select
              aria-label={`${timeLabel}، دقیقه`}
              value={parts.minute}
              required={required}
              onChange={(event) => nextTime({ ...parts, minute: event.target.value })}
              className="h-8 min-w-14 appearance-none rounded-lg bg-muted/55 px-2 text-center text-sm font-semibold tabular-nums text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              {!parts.minute ? <option value="">—</option> : null}
              {minutes.map((value) => <option key={value} value={value}>{fa(value)}</option>)}
            </select>
          </div>
          <span className="sr-only" aria-live="polite">{time ? `ساعت ${fa(hour)} و ${fa(minute)} دقیقه` : "ساعت انتخاب نشده"}</span>
        </div>
      ) : null}
      {error ? <p role="alert" className="text-[11px] text-destructive">{error}</p> : null}
    </div>
  );
}

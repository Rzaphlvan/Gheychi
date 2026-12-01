"use client";

import { fa, toman } from "@/lib/utils";

type Point = { label: string; value: number };

/** Simple CSS bar chart (no chart lib) — mirrors RevenueBars from the reference. */
export function RevenueBars({ data, height = 160, showValues = true }: { data: Point[]; height?: number; showValues?: boolean }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div>
      <div className="flex items-end gap-1.5" style={{ height }}>
        {data.map((d, i) => (
          <div key={i} className="group flex flex-1 flex-col items-center justify-end gap-1">
            {showValues && (
              <span className="text-[7px] text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                {Math.round(d.value / 1_000_000)}M
              </span>
            )}
            <div
              className="w-full rounded-t-lg bg-primary/80 transition-all group-hover:bg-brass"
              style={{ height: `${Math.max(6, (d.value / max) * 100)}%` }}
              title={toman(d.value)}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-1.5">
        {data.map((d, i) => (
          <div key={i} className="flex-1 text-center text-[8px] text-muted-foreground">{d.label}</div>
        ))}
      </div>
    </div>
  );
}

/** Horizontal progress row used in reports (barber/service share). */
export function ShareBar({ label, value, total, color = "bg-brass" }: { label: string; value: number; total: number; color?: string }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="flex items-center gap-2">
      <span className="w-24 truncate text-[10px] text-muted-foreground">{label}</span>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
        <div className={"h-full rounded-full " + color} style={{ width: `${pct}%` }} />
      </div>
      <span className="w-16 text-left text-[9px] font-semibold">{fa(pct)}٪</span>
    </div>
  );
}

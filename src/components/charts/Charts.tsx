"use client";

import { useId } from "react";
import { fa, toman } from "@/lib/utils";

/**
 * Small SVG charts built with no extra dependency.
 * Every chart takes real numbers and shows the value on hover.
 */
export type ChartPoint = { label: string; value: number };

const PALETTE = ["#6D5BF6", "#22C55E", "#F59E0B", "#38BDF8", "#F43F5E", "#A855F7", "#14B8A6"];

export function AreaChart({
  data,
  height = 170,
  format = (value: number) => toman(value)
}: {
  data: ChartPoint[];
  height?: number;
  format?: (value: number) => string;
}) {
  const gradientId = useId().replace(/:/g, "");
  const max = Math.max(...data.map((point) => point.value), 1);
  const width = 600;
  const top = 12;
  const bottom = 150;
  const step = data.length > 1 ? width / (data.length - 1) : width;
  const points = data.map((point, index) => ({
    x: index * step,
    y: bottom - (point.value / max) * (bottom - top),
    ...point
  }));
  const line = points.map((point, index) => `${index ? "L" : "M"}${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" ");
  const area = `${line} L${width},${bottom} L0,${bottom} Z`;

  if (!data.length) return <EmptyChart />;

  return (
    <div>
      <div className="relative" style={{ height }}>
        <svg viewBox={`0 0 ${width} 160`} preserveAspectRatio="none" className="h-full w-full" role="img" aria-label="نمودار روند درآمد">
          <defs>
            <linearGradient id={`area-${gradientId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6D5BF6" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#6D5BF6" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <path d={area} fill={`url(#area-${gradientId})`} />
          <path d={line} fill="none" stroke="#6D5BF6" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          {points.map((point) => (
            <circle key={point.label} cx={point.x} cy={point.y} r="2.5" fill="#6D5BF6" vectorEffect="non-scaling-stroke">
              <title>{`${point.label}: ${format(point.value)}`}</title>
            </circle>
          ))}
        </svg>
      </div>
      <div className="mt-2 flex gap-1">
        {data.map((point, index) => (
          <span key={point.label} className={"flex-1 truncate text-center text-[9px] text-muted-foreground " + (index % 2 ? "hidden sm:block" : "")}>{point.label}</span>
        ))}
      </div>
    </div>
  );
}

export function BarChart({ data, height = 170 }: { data: ChartPoint[]; height?: number }) {
  const max = Math.max(...data.map((point) => point.value), 1);
  if (!data.length) return <EmptyChart />;
  return (
    <div>
      <div className="flex items-end gap-1.5" style={{ height }}>
        {data.map((point) => (
          <div key={point.label} className="group flex h-full flex-1 flex-col justify-end">
            <div
              className="w-full rounded-t-lg bg-primary/80 transition-colors group-hover:bg-primary"
              style={{ height: `${Math.max(4, (point.value / max) * 100)}%` }}
              title={`${point.label}: ${toman(point.value)}`}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-1.5">
        {data.map((point, index) => (
          <span key={point.label} className={"flex-1 truncate text-center text-[9px] text-muted-foreground " + (index % 2 ? "hidden sm:block" : "")}>{point.label}</span>
        ))}
      </div>
    </div>
  );
}

export function HBarChart({
  data,
  format = (value: number) => toman(value),
  emptyText = "داده‌ای ثبت نشده است."
}: {
  data: ChartPoint[];
  format?: (value: number) => string;
  emptyText?: string;
}) {
  const max = Math.max(...data.map((point) => point.value), 1);
  if (!data.length) return <p className="py-6 text-center text-xs text-muted-foreground">{emptyText}</p>;
  return (
    <ul className="space-y-3">
      {data.map((point, index) => (
        <li key={point.label}>
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="truncate font-medium">{point.label}</span>
            <span className="shrink-0 tabular-nums text-muted-foreground">{format(point.value)}</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full"
              style={{ width: `${Math.max(3, (point.value / max) * 100)}%`, backgroundColor: PALETTE[index % PALETTE.length] }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function DonutChart({
  data,
  centerLabel,
  centerValue,
  format = (value: number) => toman(value)
}: {
  data: ChartPoint[];
  centerLabel?: string;
  centerValue?: string;
  format?: (value: number) => string;
}) {
  const total = data.reduce((sum, point) => sum + point.value, 0);
  if (!data.length || total <= 0) return <EmptyChart />;
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-wrap items-center gap-5">
      <svg viewBox="0 0 120 120" className="h-32 w-32 shrink-0 -rotate-90 sm:h-36 sm:w-36" role="img" aria-label="نمودار سهم بخش‌ها">
        {data.map((point, index) => {
          const length = (point.value / total) * circumference;
          const dash = `${length} ${circumference - length}`;
          const circle = (
            <circle
              key={point.label}
              cx="60" cy="60" r={radius}
              fill="none"
              stroke={PALETTE[index % PALETTE.length]}
              strokeWidth="14"
              strokeDasharray={dash}
              strokeDashoffset={-offset}
            >
              <title>{`${point.label}: ${format(point.value)}`}</title>
            </circle>
          );
          offset += length;
          return circle;
        })}
        {centerValue ? (
          <text x="60" y="64" textAnchor="middle" className="rotate-90" style={{ transformOrigin: "60px 60px" }} fill="currentColor" fontSize="13" fontWeight="700">
            {centerValue}
          </text>
        ) : null}
      </svg>
      <ul className="min-w-0 flex-1 space-y-2">
        {data.map((point, index) => (
          <li key={point.label} className="flex items-center gap-2 text-[11px]">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: PALETTE[index % PALETTE.length] }} aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate">{point.label}</span>
            <span className="shrink-0 tabular-nums text-muted-foreground">{fa(Math.round((point.value / total) * 100))}٪</span>
          </li>
        ))}
        {centerLabel ? <li className="pt-1 text-[10px] text-muted-foreground">{centerLabel}</li> : null}
      </ul>
    </div>
  );
}

function EmptyChart() {
  return <p className="py-10 text-center text-xs text-muted-foreground">هنوز داده‌ای برای نمودار وجود ندارد.</p>;
}

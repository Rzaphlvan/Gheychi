import * as React from "react";
import { cn } from "@/lib/utils";

/** One metric card used on every admin page. */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "bg-primary/10 text-primary",
  loading = false
}: {
  label: string;
  value: string;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: string;
  loading?: boolean;
}) {
  return (
    <article className="rounded-3xl border border-border/60 bg-card p-4 shadow-card">
      <div className={cn("flex h-10 w-10 items-center justify-center rounded-2xl", tone)}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <p className="mt-3 text-lg font-extrabold tabular-nums tracking-tight">{loading ? "…" : value}</p>
      <p className="mt-0.5 text-xs font-medium text-muted-foreground">{label}</p>
      {hint ? <p className="mt-1 text-[11px] text-muted-foreground/80">{hint}</p> : null}
    </article>
  );
}

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * One page header for every admin page.
 * Same size, spacing and description style everywhere, so the user always
 * knows which page is open and what it does.
 */
export function PageHeader({
  title,
  description,
  actions,
  badge,
  className
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  badge?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "flex flex-wrap items-end justify-between gap-x-4 gap-y-3 border-b border-border/50 pb-4",
        className
      )}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-black tracking-tight sm:text-2xl">{title}</h1>
          {badge}
        </div>
        {description ? (
          <p className="mt-1.5 max-w-2xl text-xs leading-6 text-muted-foreground sm:text-sm">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">{actions}</div> : null}
    </header>
  );
}

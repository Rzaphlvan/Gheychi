import * as React from "react";
import { cn } from "@/lib/utils";

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "animate-shimmer rounded-2xl bg-gradient-to-l from-muted via-secondary/80 to-muted bg-[length:200%_100%]",
        className
      )}
      {...props}
    />
  );
}

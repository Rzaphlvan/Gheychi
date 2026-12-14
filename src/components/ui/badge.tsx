import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none tracking-tight transition-colors",
  {
    variants: {
      variant: {
        default: "bg-primary/10 text-primary dark:bg-brass/15 dark:text-brass-light",
        secondary: "bg-secondary text-secondary-foreground",
        destructive: "bg-destructive/10 text-destructive",
        outline: "border border-border text-muted-foreground",
        brass: "bg-brass-soft text-brass-deep",
        success: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
        warning: "bg-amber-500/12 text-amber-700 dark:text-amber-300",
        info: "bg-sky-500/12 text-sky-700 dark:text-sky-300"
      }
    },
    defaultVariants: { variant: "default" }
  }
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

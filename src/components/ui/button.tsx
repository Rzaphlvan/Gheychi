import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold tracking-apple transition-[background-color,color,box-shadow,transform,filter] duration-200 ease-apple focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none active:scale-[.98]",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-[0_10px_24px_-14px_hsl(var(--primary)/0.85)] hover:brightness-[1.06] active:brightness-95",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        outline: "border border-border/70 bg-card text-foreground shadow-[0_1px_2px_rgba(16,18,60,0.06)] hover:border-border hover:bg-muted",
        glass: "border border-white/50 bg-white/55 text-foreground shadow-card backdrop-blur-xl hover:bg-white/75 dark:border-white/10 dark:bg-white/10 dark:hover:bg-white/15",
        ghost: "text-foreground hover:bg-muted active:bg-secondary",
        destructive: "bg-destructive text-destructive-foreground shadow-[0_10px_24px_-14px_hsl(var(--destructive)/0.85)] hover:brightness-[1.06]",
        brass: "bg-brass text-white shadow-[0_10px_24px_-14px_hsl(var(--brand-brass)/0.85)] hover:brightness-[1.06]",
        link: "rounded-md text-primary underline-offset-4 hover:underline dark:text-brass-light"
      },
      size: {
        default: "h-11 px-5",
        sm: "h-9 px-4 text-xs",
        lg: "h-12 px-7 text-[0.95rem]",
        icon: "h-11 w-11"
      }
    },
    defaultVariants: { variant: "default", size: "default" }
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, ...props }, ref) => (
  <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
));
Button.displayName = "Button";

export { Button, buttonVariants };

"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const HOLD_MS = 900;

export function MagicHoldButton({
  children,
  onConfirm,
  disabled = false,
  busy = false,
  className,
  variant = "primary",
  holdLabel = "برای تأیید نگه دارید",
  size = "default",
  actionLabel
}: {
  children: React.ReactNode;
  onConfirm: () => void | boolean | Promise<void | boolean>;
  disabled?: boolean;
  busy?: boolean;
  className?: string;
  variant?: "primary" | "success" | "danger" | "neutral";
  holdLabel?: string;
  size?: "default" | "compact";
  actionLabel?: string;
}) {
  const [progress, setProgress] = useState(0);
  const interval = useRef<ReturnType<typeof setInterval> | null>(null);
  const beganAt = useRef(0);
  const pointerStarted = useRef(false);
  const completed = useRef(false);
  const unavailable = disabled || busy;

  function clearHold(reset = true) {
    if (interval.current) clearInterval(interval.current);
    interval.current = null;
    if (reset && !completed.current) setProgress(0);
  }

  function startHold(event: React.PointerEvent<HTMLButtonElement>) {
    if (unavailable || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.preventDefault();
    pointerStarted.current = true;
    completed.current = false;
    beganAt.current = Date.now();
    setProgress(0);
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* capture can be unavailable in older browsers */ }
    interval.current = setInterval(async () => {
      const next = Math.min(100, Math.round(((Date.now() - beganAt.current) / HOLD_MS) * 100));
      setProgress(next);
      if (next >= 100) {
        clearHold(false);
        const accepted = await onConfirm();
        if (accepted === false) {
          completed.current = false;
          setProgress(0);
          return;
        }
        completed.current = true;
        setProgress(100);
      }
    }, 24);
  }

  function endHold() {
    clearHold();
    // Keep the pointer flag through the browser's synthetic click event.
    window.setTimeout(() => { pointerStarted.current = false; }, 0);
  }

  useEffect(() => () => {
    if (interval.current) clearInterval(interval.current);
  }, []);

  const tone = {
    primary: { button: "bg-primary text-primary-foreground shadow-primary/20", fill: "bg-violet-300/35", icon: "text-primary-foreground" },
    success: { button: "bg-emerald-600 text-white shadow-emerald-600/20", fill: "bg-emerald-200/40", icon: "text-white" },
    danger: { button: "bg-rose-600 text-white shadow-rose-600/20", fill: "bg-rose-200/40", icon: "text-white" },
    neutral: { button: "bg-card text-foreground border border-border", fill: "bg-primary/15", icon: "text-primary" }
  }[variant];
  const progressFill = progress >= 80 ? "bg-white/20" : progress >= 35 ? "bg-white/14" : tone.fill;
  const buttonTone = progress >= 100 && variant === "primary" ? "bg-emerald-600 text-white shadow-emerald-600/25" : tone.button;

  return (
    <button
      type="button"
      disabled={unavailable}
      aria-label={`${holdLabel}: ${actionLabel || (typeof children === "string" ? children : "اقدام")}`}
      onPointerDown={startHold}
      onPointerUp={endHold}
      onPointerCancel={endHold}
      onPointerLeave={() => { if (pointerStarted.current) endHold(); }}
      onClick={(event) => {
        if (pointerStarted.current || event.detail !== 0 || unavailable) return;
        // Keyboard and assistive-technology activation remains a normal accessible action.
        onConfirm();
      }}
      className={cn(
        "group relative isolate inline-flex whitespace-nowrap select-none touch-none items-center justify-center gap-2 overflow-hidden rounded-[14px] font-semibold tracking-[-0.01em] shadow-sm transition-[transform,box-shadow,background-color,color] duration-300 ease-out hover:-translate-y-px hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/45 focus-visible:ring-offset-2 active:scale-[0.985] disabled:pointer-events-none disabled:opacity-55",
        size === "compact" ? "min-h-11 px-4 text-[13px]" : "min-h-[52px] px-6 text-sm",
        buttonTone,
        className
      )}
    >
      <span className={cn("absolute inset-y-0 right-0 -z-10 rounded-[14px] transition-[width,background-color] duration-100 ease-linear", progressFill)} style={{ width: `${progress}%` }} aria-hidden="true" />
      {busy ? <LoaderCircle className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" /> : progress >= 100 ? <Check className="h-4 w-4 shrink-0" aria-hidden="true" /> : <ArrowUpRight className={cn("h-4 w-4 shrink-0 transition-transform duration-300", progress > 0 ? "translate-x-0.5 -translate-y-0.5" : "group-hover:translate-x-0.5 group-hover:-translate-y-0.5")} aria-hidden="true" />}
      <span>{busy ? "در حال انجام…" : progress >= 100 ? "انجام شد" : progress > 0 ? holdLabel : children}</span>
      {progress > 0 ? <span className="sr-only" role="progressbar" aria-label="پیشرفت نگه‌داشتن دکمه" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} /> : null}
      {progress === 100 ? <span className="sr-only" aria-live="polite">تأیید شد</span> : null}
    </button>
  );
}

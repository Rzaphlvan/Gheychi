"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Moon, Palette, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

type Mode = "light" | "dark";
type Accent = "violet" | "blue" | "green" | "orange" | "rose";

const ACCENTS: { id: Accent; label: string; swatch: string }[] = [
  { id: "violet", label: "بنفش", swatch: "#7A2BFF" },
  { id: "blue", label: "آبی", swatch: "#2563EB" },
  { id: "green", label: "سبز", swatch: "#0E9F6E" },
  { id: "orange", label: "نارنجی", swatch: "#EA6A0B" },
  { id: "rose", label: "صورتی", swatch: "#E11D74" },
];

const isAccent = (value: string | null): value is Accent =>
  Boolean(value && ACCENTS.some((item) => item.id === value));

function readMode(): Mode {
  if (typeof document === "undefined") return "light";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function readAccent(): Accent {
  if (typeof document === "undefined") return "violet";
  const value = document.documentElement.getAttribute("data-accent");
  return isAccent(value) ? value : "violet";
}

/** One control for the mode (light/dark) and the brand colour. */
export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const [mode, setMode] = useState<Mode>("light");
  const [accent, setAccent] = useState<Accent>("violet");
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMode(readMode());
    setAccent(readAccent());
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent | TouchEvent) {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("touchstart", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("touchstart", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function applyMode(next: Mode) {
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      localStorage.setItem("tiyma-theme", next);
    } catch {}
    setMode(next);
  }

  function applyAccent(next: Accent) {
    document.documentElement.setAttribute("data-accent", next);
    try {
      localStorage.setItem("tiyma-accent", next);
    } catch {}
    setAccent(next);
  }

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="تنظیم رنگ و حالت نمایش"
        className={cn(
          "group relative flex items-center justify-center rounded-full border border-border/60 bg-card/70 text-muted-foreground shadow-card backdrop-blur transition-all duration-200 hover:bg-muted hover:text-foreground active:scale-95",
          compact ? "h-10 w-10" : "h-11 w-11"
        )}
      >
        {open ? (
          <Palette className="h-[18px] w-[18px]" aria-hidden="true" />
        ) : (
          <>
            <Sun
              className={cn(
                "absolute h-[18px] w-[18px] transition-all duration-300",
                mounted && mode === "dark" ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0"
              )}
              aria-hidden="true"
            />
            <Moon
              className={cn(
                "absolute h-[18px] w-[18px] transition-all duration-300",
                mounted && mode === "dark" ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"
              )}
              aria-hidden="true"
            />
          </>
        )}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="رنگ و حالت نمایش"
          dir="rtl"
          className="absolute left-0 top-[calc(100%+8px)] z-50 w-60 animate-scale-in rounded-2xl border border-border/70 bg-popover p-3 text-popover-foreground shadow-float"
        >
          <p className="px-1 text-[11px] font-semibold text-muted-foreground">حالت نمایش</p>
          <div className="segmented mt-1.5 w-full">
            <button
              type="button"
              data-active={mode === "light"}
              onClick={() => applyMode("light")}
              className="flex flex-1 items-center justify-center gap-1.5 px-2 py-1.5 text-xs font-semibold text-muted-foreground"
            >
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              روشن
            </button>
            <button
              type="button"
              data-active={mode === "dark"}
              onClick={() => applyMode("dark")}
              className="flex flex-1 items-center justify-center gap-1.5 px-2 py-1.5 text-xs font-semibold text-muted-foreground"
            >
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              تاریک
            </button>
          </div>

          <p className="mt-3 px-1 text-[11px] font-semibold text-muted-foreground">رنگ اصلی</p>
          <div className="mt-1.5 space-y-0.5">
            {ACCENTS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => applyAccent(item.id)}
                aria-pressed={accent === item.id}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-xs font-semibold transition-colors",
                  accent === item.id ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                )}
              >
                <span
                  className="h-4 w-4 shrink-0 rounded-full ring-1 ring-black/10"
                  style={{ backgroundColor: item.swatch }}
                  aria-hidden="true"
                />
                <span className="flex-1 text-right">{item.label}</span>
                {accent === item.id ? <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> : null}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

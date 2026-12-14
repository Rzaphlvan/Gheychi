"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, CornerDownLeft, Search, UserRound } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { quickLinks, searchMenu } from "@/lib/menu";
import { formatJalali, minutesToTime } from "@/lib/utils";

type SearchResult = {
  customers: Array<{ id: string; name: string; phone: string; walletBalance: number }>;
  bookings: Array<{ id: string; code: string; date: string; startMin: number; status: string; customerName: string; phone: string }>;
};

const EMPTY: SearchResult = { customers: [], bookings: [] };

export function CommandPalette({ open, role, capabilities, onClose }: { open: boolean; role: string; capabilities: string[]; onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [data, setData] = useState<SearchResult>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const typed = Boolean(query.trim());
  const pages = typed ? searchMenu(role, capabilities, query).slice(0, 6) : quickLinks(role, capabilities).slice(0, 6);
  const rows = pages.length + data.customers.length + data.bookings.length;

  useEffect(() => {
    if (!open) { setQuery(""); setData(EMPTY); setActive(0); return; }
    const timer = setTimeout(() => inputRef.current?.focus(), 50);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open || query.trim().length < 2) { setData(EMPTY); return; }
    const controller = new AbortController();
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/v1/search?q=${encodeURIComponent(query.trim())}`, { signal: controller.signal });
        if (!response.ok) throw new Error("search failed");
        setData(await response.json());
      } catch {
        if (!controller.signal.aborted) setData(EMPTY);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 220);
    return () => { controller.abort(); clearTimeout(timer); };
  }, [open, query]);

  const go = useCallback((href: string) => {
    onClose();
    router.push(href);
  }, [onClose, router]);

  function targets(): string[] {
    return [
      ...pages.map((page) => page.href),
      ...data.customers.map((customer) => `/admin/customers?q=${encodeURIComponent(customer.phone)}`),
      ...data.bookings.map((booking) => `/admin/bookings?date=${booking.date}&q=${encodeURIComponent(booking.code)}`)
    ];
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") { event.preventDefault(); setActive((current) => Math.min(current + 1, Math.max(0, rows - 1))); }
    if (event.key === "ArrowUp") { event.preventDefault(); setActive((current) => Math.max(0, current - 1)); }
    if (event.key === "Enter") {
      event.preventDefault();
      const list = targets();
      const href = list[active] || list[0];
      if (href) go(href);
    }
  }

  return (
    <Dialog open={open} onClose={onClose}>
      <div className="-mx-2 flex items-center gap-2 border-b border-border/60 px-1">
        <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <Input
          ref={inputRef}
          value={query}
          onChange={(event) => { setQuery(event.target.value); setActive(0); }}
          onKeyDown={onKeyDown}
          placeholder="نام مشتری، شماره، کد نوبت یا نام بخش…"
          aria-label="جستجوی سریع"
          className="h-12 border-0 bg-transparent px-0 text-sm focus-visible:ring-0"
        />
        {loading ? <span className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-primary border-l-transparent" aria-hidden="true" /> : null}
      </div>

      <div className="max-h-[65vh] overflow-y-auto p-2" role="listbox" aria-label="نتایج جستجو">
        {query.trim().length >= 2 && !rows ? <p className="px-3 py-8 text-center text-xs text-muted-foreground">نتیجه‌ای پیدا نشد.</p> : null}

        {pages.length ? (
          <section className="mb-1">
            <h3 className="px-2 py-1 text-[10px] font-bold text-muted-foreground">{typed ? "بخش‌ها" : "دسترسی سریع"}</h3>
            {pages.map((page, index) => (
              <button key={page.href} type="button" role="option" aria-selected={active === index} onMouseEnter={() => setActive(index)} onClick={() => go(page.href)} className={`flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-right text-xs ${active === index ? "bg-primary/10 font-semibold text-primary" : "hover:bg-muted"}`}>
                <Search className="h-3.5 w-3.5 shrink-0 opacity-60" />
                <span className="flex-1 truncate">{page.label}</span>
                <span className="text-[9px] text-muted-foreground">{page.group}</span>
              </button>
            ))}
          </section>
        ) : null}

        {data.customers.length ? (
          <section className="mb-1">
            <h3 className="px-2 py-1 text-[10px] font-bold text-muted-foreground">مشتریان</h3>
            {data.customers.map((customer, index) => {
              const slot = pages.length + index;
              return (
                <button key={customer.id} type="button" role="option" aria-selected={active === slot} onMouseEnter={() => setActive(slot)} onClick={() => go(`/admin/customers?q=${encodeURIComponent(customer.phone)}`)} className={`flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-right text-xs ${active === slot ? "bg-primary/10 font-semibold text-primary" : "hover:bg-muted"}`}>
                  <UserRound className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="truncate">{customer.name}</span>
                  <span className="mr-auto shrink-0 text-[10px] text-muted-foreground" dir="ltr">{customer.phone}</span>
                </button>
              );
            })}
          </section>
        ) : null}

        {data.bookings.length ? (
          <section>
            <h3 className="px-2 py-1 text-[10px] font-bold text-muted-foreground">نوبت‌ها</h3>
            {data.bookings.map((booking, index) => {
              const slot = pages.length + data.customers.length + index;
              return (
                <button key={booking.id} type="button" role="option" aria-selected={active === slot} onMouseEnter={() => setActive(slot)} onClick={() => go(`/admin/bookings?date=${booking.date}&q=${encodeURIComponent(booking.code)}`)} className={`flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-right text-xs ${active === slot ? "bg-primary/10 font-semibold text-primary" : "hover:bg-muted"}`}>
                  <CalendarDays className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="truncate">{booking.customerName}</span>
                  <span className="mr-auto shrink-0 text-[10px] text-muted-foreground">{booking.code} · {formatJalali(booking.date, { withYear: false })} · {minutesToTime(booking.startMin)}</span>
                </button>
              );
            })}
          </section>
        ) : null}

        {!typed ? <p className="px-3 py-4 text-center text-[11px] text-muted-foreground">نام بخش، نام مشتری، شماره تلفن یا کد نوبت را بنویسید.</p> : null}
      </div>

      <div className="flex items-center justify-between border-t border-border/60 px-3 py-2 text-[10px] text-muted-foreground">
        <span className="flex items-center gap-1"><CornerDownLeft className="h-3 w-3" /> انتخاب</span>
        <span>↑ ↓ جابه‌جایی · Esc بستن</span>
      </div>
    </Dialog>
  );
}

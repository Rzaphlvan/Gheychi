"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award, BarChart3, Building2, CalendarDays, ChevronDown, ClipboardList, Clock3,
  LayoutDashboard, LogOut, Menu, Pin, Scissors, Search, ShieldCheck, Star, Store, Ticket, UserRound, Users, Wallet, X
} from "lucide-react";
import { cn, fa, minutesToTime } from "@/lib/utils";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BrandMark } from "@/components/BrandMark";
import { CommandPalette } from "@/components/admin/CommandPalette";
import { ROLE_LABEL } from "@/lib/roles";
import { groupForPath, quickLinks, searchMenu, visibleGroups, type MenuIcon, type MenuLink } from "@/lib/menu";
import { apiGet } from "@/lib/api-client";

type Me = {
  user: { name: string; role: string; capabilities: string[] };
  branches: Array<{ id: string; name: string }>;
  branchId: string | null;
};

type Find = {
  customers: Array<{ id: string; name: string; phone: string }>;
  bookings: Array<{ id: string; code: string; date: string; startMin: number; customerName: string }>;
};

const EMPTY_FIND: Find = { customers: [], bookings: [] };

const ICONS: Record<MenuIcon, typeof LayoutDashboard> = {
  dashboard: LayoutDashboard,
  calendar: CalendarDays,
  clock: Clock3,
  customers: Users,
  star: Star,
  staff: Award,
  services: Scissors,
  branches: Store,
  coupon: Ticket,
  finance: Wallet,
  reports: BarChart3,
  audit: ClipboardList,
  my: UserRound,
  platform: Building2,
  console: ShieldCheck
};

const OPEN_KEY = "tiyma_nav_open";
const PINS_KEY = "tiyma_pins";

function readUser() {
  const fallback = { role: "", name: "", capabilities: [] as string[] };
  if (typeof window === "undefined") return fallback;
  try {
    const user = JSON.parse(localStorage.getItem("tiyma_user") || "{}");
    return { role: String(user.role || ""), name: String(user.name || ""), capabilities: Array.isArray(user.capabilities) ? user.capabilities.map(String) : [] };
  } catch {
    return fallback;
  }
}

function readList(key: string): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value.map(String) : [];
  } catch {
    return [];
  }
}

function linkIsActive(href: string, pathname: string, query: string) {
  const [path, search = ""] = href.split("?");
  if (path !== pathname) return false;
  const expectedTab = new URLSearchParams(search).get("tab");
  const currentTab = new URLSearchParams(query).get("tab");
  return expectedTab ? expectedTab === currentTab : true;
}

const customerHref = (phone: string) => `/admin/customers?q=${encodeURIComponent(phone)}`;
const bookingHref = (booking: Find["bookings"][number]) => `/admin/bookings?date=${booking.date}&q=${encodeURIComponent(booking.code)}`;

export function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [branches, setBranches] = useState<Array<{ id: string; name: string }>>([]);
  const [branch, setBranch] = useState("");
  const [user, setUser] = useState({ role: "", name: "", capabilities: [] as string[] });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const [openGroups, setOpenGroups] = useState<string[]>([]);
  const [pins, setPins] = useState<string[]>([]);
  const [badges, setBadges] = useState<Record<string, number>>({});
  const [find, setFind] = useState<Find>(EMPTY_FIND);

  useEffect(() => { setUser(readUser()); }, []);
  useEffect(() => { setMobileMenuOpen(false); setFilter(""); }, [pathname]);

  useEffect(() => {
    const updateQuery = () => setQuery(window.location.search.slice(1));
    updateQuery();
    window.addEventListener("popstate", updateQuery);
    return () => window.removeEventListener("popstate", updateQuery);
  }, [pathname]);

  useEffect(() => {
    const active = groupForPath(pathname);
    const next = Array.from(new Set([...readList(OPEN_KEY), active].filter(Boolean)));
    setOpenGroups(next);
    setPins(readList(PINS_KEY));
  }, [pathname]);

  useEffect(() => {
    let cancelled = false;
    const pull = () => apiGet<Record<string, number>>("/api/v1/badges").then((data) => { if (!cancelled) setBadges(data || {}); }).catch(() => {});
    void pull();
    const timer = setInterval(() => void pull(), 60000);
    return () => { cancelled = true; clearInterval(timer); };
  }, [pathname]);

  /** One search box for pages, customers and bookings. */
  useEffect(() => {
    const term = filter.trim();
    if (term.length < 2) { setFind(EMPTY_FIND); return; }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/v1/search?q=${encodeURIComponent(term)}`, { signal: controller.signal })
        .then((response) => (response.ok ? response.json() : EMPTY_FIND))
        .then((data: Find) => setFind({ customers: data.customers || [], bookings: data.bookings || [] }))
        .catch(() => {});
    }, 200);
    return () => { controller.abort(); clearTimeout(timer); };
  }, [filter]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiGet<Me>("/api/v1/me").then((me) => {
      if (cancelled) return;
      setUser({ role: me.user.role, name: me.user.name, capabilities: me.user.capabilities });
      localStorage.setItem("tiyma_user", JSON.stringify({ role: me.user.role, name: me.user.name, capabilities: me.user.capabilities }));
      setBranches(me.branches || []);
      const saved = localStorage.getItem("tiyma_branch");
      const valid = me.branches?.find((item) => item.id === saved);
      setBranch(valid?.id || me.branchId || me.branches?.[0]?.id || "");
    }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (branch) localStorage.setItem("tiyma_branch", branch);
  }, [branch]);

  const groups = useMemo(() => visibleGroups(user.role, user.capabilities), [user]);
  const quick = useMemo(() => quickLinks(user.role, user.capabilities, pins), [user, pins]);
  const pages = useMemo(() => (filter.trim() ? searchMenu(user.role, user.capabilities, filter).slice(0, 6) : []), [filter, user]);
  const activeGroup = groupForPath(pathname);
  const branchName = branches.find((item) => item.id === branch)?.name || "";
  const searching = Boolean(filter.trim());
  const hitCustomers = filter.trim().length >= 2 ? find.customers.slice(0, 4) : [];
  const hitBookings = filter.trim().length >= 2 ? find.bookings.slice(0, 4) : [];
  const noHits = searching && !pages.length && !hitCustomers.length && !hitBookings.length;

  function togglePin(href: string) {
    setPins((current) => {
      const next = current.includes(href) ? current.filter((item) => item !== href) : [...current, href].slice(0, 6);
      localStorage.setItem(PINS_KEY, JSON.stringify(next));
      return next;
    });
  }

  function toggleGroup(id: string) {
    setOpenGroups((current) => {
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
      localStorage.setItem(OPEN_KEY, JSON.stringify(next));
      return next;
    });
  }

  function badgeFor(href: string) {
    if (href === "/admin/bookings") return Number(badges.pending || 0);
    if (href === "/admin/my") return Number(badges.leaves || 0);
    if (href === "/admin/finance") return Number(badges.refunds || 0);
    return 0;
  }

  function pick(href: string) {
    setFilter("");
    setMobileMenuOpen(false);
    router.push(href);
  }

  function onSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") { setFilter(""); return; }
    if (event.key !== "Enter") return;
    const href = pages[0]?.href
      || (hitCustomers[0] ? customerHref(hitCustomers[0].phone) : "")
      || (hitBookings[0] ? bookingHref(hitBookings[0]) : "");
    if (href) { event.preventDefault(); pick(href); }
  }

  async function logout() {
    await fetch("/api/v1/auth", { method: "DELETE" }).catch(() => {});
    localStorage.removeItem("tiyma_session");
    localStorage.removeItem("tiyma_user");
    router.push("/login?tab=staff");
  }

  const searchResults = (
    <div className="max-h-[45vh] space-y-2 overflow-y-auto pb-2">
      {pages.length ? (
        <section>
          <h3 className="px-2 py-1 text-[10px] font-bold text-muted-foreground">صفحه‌ها</h3>
          {pages.map((page) => {
            const Icon = ICONS[page.icon];
            return (
              <Link key={page.href} href={page.href} onClick={() => setFilter("")} className="flex min-h-9 items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs hover:bg-muted">
                <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="truncate">{page.label}</span>
                <span className="mr-auto shrink-0 text-[9px] text-muted-foreground">{page.group}</span>
              </Link>
            );
          })}
        </section>
      ) : null}

      {hitCustomers.length ? (
        <section>
          <h3 className="px-2 py-1 text-[10px] font-bold text-muted-foreground">مشتریان</h3>
          {hitCustomers.map((customer) => (
            <Link key={customer.id} href={customerHref(customer.phone)} onClick={() => setFilter("")} className="flex min-h-9 items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs hover:bg-muted">
              <UserRound className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="truncate">{customer.name}</span>
              <span className="mr-auto shrink-0 text-[10px] text-muted-foreground" dir="ltr">{customer.phone}</span>
            </Link>
          ))}
        </section>
      ) : null}

      {hitBookings.length ? (
        <section>
          <h3 className="px-2 py-1 text-[10px] font-bold text-muted-foreground">نوبت‌ها</h3>
          {hitBookings.map((booking) => (
            <Link key={booking.id} href={bookingHref(booking)} onClick={() => setFilter("")} className="flex min-h-9 items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs hover:bg-muted">
              <CalendarDays className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="truncate">{booking.customerName}</span>
              <span className="mr-auto shrink-0 text-[9px] text-muted-foreground">{minutesToTime(booking.startMin)} · {booking.code}</span>
            </Link>
          ))}
        </section>
      ) : null}

      {noHits ? <p className="px-3 py-6 text-center text-xs text-muted-foreground">چیزی با این نام پیدا نشد.</p> : null}
      {!noHits && searching && filter.trim().length < 2 ? <p className="px-3 py-4 text-center text-[11px] text-muted-foreground">برای جستجوی مشتری و نوبت، دو حرف یا بیشتر بنویسید.</p> : null}
    </div>
  );

  function searchField(id: string, placeholder = "صفحه، مشتری یا نوبت…") {
    return (
      <div className="relative">
        <Search className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          id={id}
          type="search"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          onKeyDown={onSearchKeyDown}
          placeholder={placeholder}
          aria-label="جستجوی صفحه، مشتری یا نوبت"
          className="min-h-10 w-full rounded-xl border border-border/60 bg-card pr-9 pl-3 text-xs placeholder:text-muted-foreground/80 focus:border-primary/40 focus:outline-none"
        />
      </div>
    );
  }

  function renderLink(link: MenuLink) {
    const active = linkIsActive(link.href, pathname, query);
    const Icon = ICONS[link.icon];
    const pinned = pins.includes(link.href);
    const count = badgeFor(link.href);
    return (
      <div key={link.href} className="group/link relative">
        <Link
          href={link.href}
          aria-current={active ? "page" : undefined}
          onClick={() => setQuery(link.href.split("?")[1] || "")}
          className={cn(
            "relative flex min-h-9 items-center gap-2.5 rounded-xl py-1.5 pl-8 pr-3 text-[13px] leading-6 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
            active ? "bg-primary/10 font-semibold text-primary dark:bg-brass/15 dark:text-brass-light" : "text-muted-foreground hover:bg-muted hover:text-foreground"
          )}
        >
          {active ? (
            <span aria-hidden="true" className="absolute right-1 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-full bg-primary dark:bg-brass-light" />
          ) : null}
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{link.label}</span>
          {count > 0 ? <span className="mr-auto rounded-full bg-primary/15 px-1.5 py-0.5 text-[9px] font-bold tabular-nums text-primary dark:bg-brass/20 dark:text-brass-light" aria-label={`${fa(count)} مورد در انتظار`}>{fa(count)}</span> : null}
        </Link>
        <button
          type="button"
          onClick={() => togglePin(link.href)}
          aria-label={pinned ? `برداشتن ${link.label} از دسترسی سریع` : `افزودن ${link.label} به دسترسی سریع`}
          aria-pressed={pinned}
          className={cn("absolute left-1 top-1/2 -translate-y-1/2 rounded-md p-1 transition-opacity focus-visible:opacity-100", pinned ? "text-primary opacity-100 dark:text-brass-light" : "text-muted-foreground opacity-0 hover:text-primary group-hover/link:opacity-100")}
        >
          <Pin className="h-3 w-3" fill={pinned ? "currentColor" : "none"} aria-hidden="true" />
        </button>
      </div>
    );
  }

  function renderMobileLink(link: MenuLink) {
    const active = linkIsActive(link.href, pathname, query);
    const Icon = ICONS[link.icon];
    return (
      <Link
        key={link.href}
        href={link.href}
        aria-current={active ? "page" : undefined}
        onClick={() => { setQuery(link.href.split("?")[1] || ""); setMobileMenuOpen(false); setFilter(""); }}
        className={cn("flex min-h-12 items-center gap-3 border-b border-border/40 px-3.5 text-sm last:border-b-0", active ? "bg-primary/10 font-bold text-primary dark:bg-brass/15 dark:text-brass-light" : "text-foreground active:bg-muted")}
      >
        <Icon className="h-[18px] w-[18px] shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="flex-1 truncate">{link.label}</span>
      </Link>
    );
  }

  const quickAccess = quick.length ? (
    <section className="px-3 pb-2">
      <div className="mb-1 flex items-center justify-between px-1">
        <h2 className="text-[10px] font-bold tracking-wide text-muted-foreground">دسترسی سریع</h2>
        <span className="text-[9px] text-muted-foreground/70">{pins.length ? "پین‌های شما" : "پرکاربردها"}</span>
      </div>
      <div className="grid grid-cols-3 gap-1">
        {quick.map((link) => {
          const Icon = ICONS[link.icon];
          const active = linkIsActive(link.href, pathname, query);
          const count = badgeFor(link.href);
          return (
            <div key={link.href} className="group/tile relative">
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setQuery(link.href.split("?")[1] || "")}
                className={cn(
                  "flex flex-col items-center gap-1.5 rounded-2xl px-1 py-2.5 text-[10px] font-semibold transition-colors",
                  active
                    ? "bg-primary/10 text-primary dark:bg-brass/15 dark:text-brass-light"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <span
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-xl transition-colors",
                    active ? "bg-primary/15 dark:bg-brass/20" : "bg-muted/70 group-hover/tile:bg-card"
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="max-w-full truncate">{link.short}</span>
              </Link>
              {count > 0 ? <span aria-hidden="true" className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-destructive" /> : null}
              {pins.includes(link.href) ? (
                <button
                  type="button"
                  onClick={() => togglePin(link.href)}
                  aria-label={`برداشتن ${link.short} از دسترسی سریع`}
                  className="absolute left-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-card/80 text-muted-foreground/70 opacity-0 transition-opacity hover:text-destructive focus-visible:opacity-100 group-hover/tile:opacity-100"
                >
                  <X className="h-2.5 w-2.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  ) : null;

  const branchField = (id: string) => branches.length > 1 ? (
    <label className="block text-[10px] font-semibold text-muted-foreground">
      شعبه فعال
      <span className="relative mt-1 block">
        <select id={id} value={branch} onChange={(event) => setBranch(event.target.value)} className="min-h-9 w-full appearance-none rounded-xl border border-border/60 bg-card px-2.5 pl-8 text-xs font-medium text-foreground">
          {branches.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <ChevronDown className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      </span>
    </label>
  ) : branchName ? (
    <p className="flex items-center gap-1.5 truncate text-[11px] font-medium text-muted-foreground"><Store className="h-3 w-3 shrink-0" aria-hidden="true" /> {branchName}</p>
  ) : null;

  return <>
    <aside className="fixed inset-y-0 right-0 z-40 hidden w-72 flex-col border-l border-border/60 glass-strong md:flex" aria-label="پنل مدیریت تایما">
      <div className="flex items-center justify-between gap-2 px-4 pb-3 pt-4">
        <BrandMark />
        <ThemeToggle compact />
      </div>
      <div className="space-y-2 px-4 pb-3">
        {branchField("admin-branch")}
        <p className="flex items-baseline justify-between gap-2 text-[11px] text-muted-foreground">
          <span className="truncate font-semibold text-foreground">{user.name || "کاربر پنل"}</span>
          {user.role && ROLE_LABEL[user.role] ? <span className="shrink-0">{ROLE_LABEL[user.role]}</span> : null}
        </p>
      </div>
      <div className="px-4 pb-2">{searchField("admin-menu-filter")}</div>
      {searching ? null : quickAccess}
      <nav className="no-scrollbar flex-1 overflow-y-auto px-3 pb-4" aria-label="منوی اصلی مدیریت">
        {searching ? searchResults : groups.map((group) => {
          const open = openGroups.includes(group.id) || group.id === activeGroup;
          return (
            <section key={group.id} className="mb-0.5">
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                aria-expanded={open}
                aria-controls={`nav-${group.id}`}
                title={group.hint}
                className={cn("flex min-h-8 w-full items-center gap-1.5 rounded-lg px-2.5 text-right transition-colors hover:bg-muted/60", open ? "text-foreground" : "text-muted-foreground")}
              >
                <span className="flex-1 truncate text-[11px] font-bold tracking-wide">{group.label}</span>
                <ChevronDown className={cn("h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-200", open ? "rotate-180" : "")} aria-hidden="true" />
              </button>
              {open ? (
                <div id={`nav-${group.id}`} className="mb-1.5 space-y-0.5 pt-0.5">
                  {group.links.map((link) => renderLink(link))}
                </div>
              ) : null}
            </section>
          );
        })}
      </nav>
      <div className="grid grid-cols-2 gap-2 border-t border-border/60 px-3 py-3">
        <Link href="/" target="_blank" className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-primary/10 px-2 text-[11px] font-semibold text-primary transition-colors hover:bg-primary/15 dark:bg-brass/15 dark:text-brass-light dark:hover:bg-brass/20">
          <Store className="h-3.5 w-3.5" aria-hidden="true" /> سایت مشتری
        </Link>
        <button type="button" onClick={logout} className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-border/60 px-2 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive">
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> خروج
        </button>
      </div>
    </aside>

    <div className="sticky top-0 z-40 border-b border-border/60 glass-strong md:hidden">
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <BrandMark compact />
        <div className="flex items-center gap-1">
          <button type="button" aria-label="جستجوی سریع" onClick={() => setPaletteOpen(true)} className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"><Search className="h-5 w-5" aria-hidden="true" /></button>
          <ThemeToggle compact />
          <button type="button" aria-expanded={mobileMenuOpen} aria-controls="admin-mobile-all" aria-label="باز کردن منو" onClick={() => setMobileMenuOpen(true)} className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted">
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>

    {mobileMenuOpen ? (
      <div className="fixed inset-0 z-50 flex flex-col bg-background md:hidden" role="dialog" aria-modal="true" aria-label="منوی مدیریت">
        <div className="flex items-center justify-between border-b border-border/60 px-3 py-2">
          <BrandMark compact />
          <button type="button" aria-label="بستن منو" onClick={() => setMobileMenuOpen(false)} className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <nav id="admin-mobile-all" className="flex-1 overflow-y-auto overscroll-contain px-3 py-3" aria-label="همه بخش‌های مدیریت">
          <div className="pb-3">{searchField("admin-menu-filter-mobile")}</div>
          {branchName || branches.length > 1 ? <div className="pb-3">{branchField("admin-branch-mobile")}</div> : null}
          {searching ? searchResults : (
            <div className="space-y-3">
              {groups.map((group) => (
                <section key={group.id}>
                  <h2 className="px-2 pb-1 text-[11px] font-bold text-muted-foreground">{group.label}</h2>
                  <div className="overflow-hidden rounded-2xl border border-border/60 bg-card">{group.links.map((link) => renderMobileLink(link))}</div>
                </section>
              ))}
            </div>
          )}
        </nav>
        <div className="grid grid-cols-2 gap-2 border-t border-border/60 px-3 py-3">
          <Link href="/" target="_blank" className="flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-primary/10 px-3 text-xs font-semibold text-primary dark:bg-brass/15 dark:text-brass-light"><Store className="h-4 w-4" /> سایت مشتری</Link>
          <button type="button" onClick={logout} className="flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-border/60 px-3 text-xs font-semibold text-muted-foreground"><LogOut className="h-4 w-4" /> خروج</button>
        </div>
      </div>
    ) : null}

    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 glass-strong pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="ناوبری موبایل">
      <div className="flex items-stretch">
        {quick.slice(0, 4).map((link) => {
          const active = linkIsActive(link.href, pathname, query);
          const Icon = ICONS[link.icon];
          return (
            <Link key={link.href} href={link.href} aria-current={active ? "page" : undefined} className={cn("flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-semibold", active ? "text-primary dark:text-brass-light" : "text-muted-foreground")}>
              <Icon className="h-5 w-5" aria-hidden="true" />
              {link.short}
            </Link>
          );
        })}
        <button type="button" aria-expanded={mobileMenuOpen} aria-controls="admin-mobile-all" onClick={() => setMobileMenuOpen(true)} className="flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-semibold text-muted-foreground">
          <Menu className="h-5 w-5" aria-hidden="true" /> بیشتر
        </button>
      </div>
    </nav>

    <CommandPalette open={paletteOpen} role={user.role} capabilities={user.capabilities} onClose={() => setPaletteOpen(false)} />
  </>;
}

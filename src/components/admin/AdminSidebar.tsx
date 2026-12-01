"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award, BarChart3, Building2, CalendarDays, ChevronDown, ClipboardList, Clock3,
  FileClock, Gift, Images, LayoutDashboard, ListOrdered, LogOut, Package,
  Scissors, Settings, ShoppingBag, Star, Store, Ticket, Users, Wallet
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ADMIN, SHOP } from "@/lib/data";

const ROLE_LABEL: Record<string, string> = {
  SUPER: "مدیر پلتفرم", OWNER: "مالک", MANAGER: "مدیر شعبه", RECEPTIONIST: "پذیرش", BARBER: "آرایشگر", ACCOUNTANT: "حسابدار",
  SUPER_ADMIN: "مدیر پلتفرم", ORG_OWNER: "مالک مجموعه", SALON_MANAGER: "مدیر سالن", CLIENT: "مشتری"
};

type MenuLink = { href: string; label: string; icon: typeof LayoutDashboard; manage?: boolean };
type MenuGroup = { id: string; label: string; links: MenuLink[] };

const MENU_GROUPS: MenuGroup[] = [
  {
    id: "overview", label: "نمای کلی", links: [
      { href: "/admin", label: "داشبورد", icon: LayoutDashboard }
    ]
  },
  {
    id: "appointments", label: "نوبت و مشتریان", links: [
      { href: "/admin/bookings", label: "نوبت‌ها", icon: CalendarDays },
      { href: "/admin/waitlist", label: "لیست انتظار و صف", icon: ListOrdered },
      { href: "/admin/customers", label: "مشتریان و باشگاه", icon: Users },
      { href: "/admin/reviews", label: "نظرات مشتریان", icon: Star }
    ]
  },
  {
    id: "salon", label: "مدیریت سالن", links: [
      { href: "/admin/platform", label: "مدیریت یکپارچه", icon: Building2, manage: true },
      { href: "/admin/branches", label: "شعبه‌ها", icon: Store, manage: true },
      { href: "/admin/services", label: "خدمات", icon: Scissors, manage: true },
      { href: "/admin/staff", label: "آرایشگران", icon: Award, manage: true },
      { href: "/admin/settings", label: "ساعت کاری و استراحت", icon: CalendarDays, manage: true },
      { href: "/admin/platform?tab=schedule", label: "تقویم و مرخصی", icon: FileClock, manage: true },
      { href: "/admin/platform?tab=contracts", label: "قراردادها و پورسانت", icon: FileClock, manage: true }
    ]
  },
  {
    id: "growth", label: "فروش و بازاریابی", links: [
      { href: "/admin/portfolio", label: "گالری و نمونه‌کار", icon: Images, manage: true },
      { href: "/admin/packages", label: "پکیج‌ها", icon: Ticket, manage: true },
      { href: "/admin/products", label: "فروشگاه", icon: ShoppingBag, manage: true },
      { href: "/admin/marketing", label: "کمپین و کد تخفیف", icon: Gift, manage: true }
    ]
  },
  {
    id: "reports", label: "مالی و گزارش‌ها", links: [
      { href: "/admin/platform?tab=finance", label: "مالی و تسویه", icon: Wallet, manage: true },
      { href: "/admin/reports", label: "گزارش‌های عملکرد", icon: BarChart3, manage: true },
      { href: "/admin/audit", label: "گزارش رویدادها", icon: ClipboardList, manage: true }
    ]
  },
  {
    id: "settings", label: "تنظیمات", links: [
      { href: "/admin/settings", label: "تنظیمات پنل", icon: Settings, manage: true }
    ]
  }
];

function readUser() {
  if (typeof window === "undefined") return { role: ADMIN.role, name: ADMIN.name };
  try {
    const user = JSON.parse(localStorage.getItem("gheychi_user") || "{}");
    return { role: user.role || ADMIN.role, name: user.name || ADMIN.name };
  } catch {
    return { role: ADMIN.role, name: ADMIN.name };
  }
}

function linkIsActive(href: string, pathname: string, query: string) {
  const [path, search = ""] = href.split("?");
  if (href === "/admin/settings" && pathname === "/admin/settings") return new URLSearchParams(query).get("section") !== "general";
  if (path !== pathname) return false;
  const expectedTab = new URLSearchParams(search).get("tab");
  const currentTab = new URLSearchParams(query).get("tab");
  return expectedTab ? expectedTab === currentTab : path !== "/admin/platform" || !currentTab;
}

export function AdminSidebar() {
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const router = useRouter();
  const [branches, setBranches] = useState<Array<{ id: string; name: string }>>([{ id: "branch_tehran", name: "قیچی سعادت‌آباد" }]);
  const [branch, setBranch] = useState("branch_tehran");
  const [user, setUser] = useState({ role: ADMIN.role, name: ADMIN.name });
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ overview: true });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => setUser(readUser()), []);
  useEffect(() => {
    const updateQuery = () => setQuery(window.location.search.slice(1));
    updateQuery();
    window.addEventListener("popstate", updateQuery);
    return () => window.removeEventListener("popstate", updateQuery);
  }, [pathname]);
  useEffect(() => {
    localStorage.setItem("gheychi_branch", branch);
  }, [branch]);
  useEffect(() => {
    const token = localStorage.getItem("gheychi_session");
    if (!token) return;
    fetch("/api/v1/platform", { headers: { Authorization: `Bearer ${token}` } })
      .then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error); return data; })
      .then((data) => {
        const values = (data.branches || []).map((item: { id: string; name: string }) => ({ id: item.id, name: item.name }));
        if (values.length) {
          setBranches(values);
          const saved = localStorage.getItem("gheychi_branch");
          setBranch(values.some((item: { id: string }) => item.id === saved) ? saved! : values[0].id);
        }
      })
      .catch(() => {});
  }, []);

  const isManager = ["SUPER", "OWNER", "MANAGER", "SUPER_ADMIN", "ORG_OWNER", "SALON_MANAGER", "ACCOUNTANT"].includes(user.role);
  const visibleGroups = MENU_GROUPS.map((group) => ({
    ...group,
    links: group.links.filter((link) => !link.manage || isManager)
  })).filter((group) => group.links.length > 0);
  const activeGroup = visibleGroups.find((group) => group.links.some((link) => linkIsActive(link.href, pathname, query)));

  useEffect(() => {
    if (!activeGroup) return;
    setExpanded((current) => current[activeGroup.id] ? current : { ...current, [activeGroup.id]: true });
  }, [activeGroup?.id, pathname, query]);

  async function logout() {
    const token = localStorage.getItem("gheychi_session");
    await fetch("/api/v1/auth", { method: "DELETE", headers: token ? { Authorization: `Bearer ${token}` } : {} }).catch(() => {});
    localStorage.removeItem("gheychi_session");
    localStorage.removeItem("gheychi_user");
    router.push("/admin/login");
  }

  function renderLink(link: MenuLink, mobile = false) {
    const active = linkIsActive(link.href, pathname, query);
    const Icon = link.icon;
    return (
      <Link
        key={link.href}
        href={link.href}
        aria-current={active ? "page" : undefined}
        onClick={() => setQuery(link.href.split("?")[1] || "")}
        className={cn(
          "flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm leading-6 transition-colors",
          mobile && "min-h-10 shrink-0 whitespace-nowrap px-4 py-2 text-[13px]",
          active
            ? "bg-primary/10 font-bold text-primary"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        )}
      >
        <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
        <span>{link.label}</span>
      </Link>
    );
  }

  return <>
    <aside className="fixed inset-y-0 right-0 z-40 hidden w-72 flex-col border-l border-border/70 bg-card md:flex" aria-label="پنل مدیریت قیچی">
      <div className="flex items-center gap-3 px-5 py-5">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-xl text-primary-foreground" aria-hidden="true">✂️</span>
        <div className="min-w-0">
          <p className="truncate text-base font-extrabold">{SHOP.name}</p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{ROLE_LABEL[user.role] ?? user.role} · {user.name}</p>
        </div>
      </div>

      <div className="px-4 pb-4">
        <label htmlFor="admin-branch" className="mb-1.5 block px-1 text-xs font-semibold text-muted-foreground">شعبه فعال</label>
        <select id="admin-branch" value={branch} onChange={(event) => setBranch(event.target.value)} className="min-h-11 w-full rounded-xl border border-border/70 bg-card px-3 py-2 text-sm outline-none focus:border-primary">
          {branches.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </div>

      <nav className="no-scrollbar flex-1 space-y-2 overflow-y-auto px-3 pb-4" aria-label="منوی اصلی مدیریت">
        {visibleGroups.map((group) => {
          const isOpen = !!expanded[group.id];
          const groupActive = group.links.some((link) => linkIsActive(link.href, pathname, query));
          return (
            <section key={group.id} className="border-b border-border/50 pb-2 last:border-b-0">
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`admin-menu-${group.id}`}
                onClick={() => setExpanded((current) => ({ ...current, [group.id]: !current[group.id] }))}
                className={cn(
                  "flex min-h-11 w-full items-center justify-between rounded-xl px-3 text-sm font-bold transition-colors hover:bg-muted",
                  groupActive ? "text-foreground" : "text-muted-foreground"
                )}
              >
                <span>{group.label}</span>
                <ChevronDown className={cn("h-4 w-4 transition-transform", isOpen && "rotate-180")} aria-hidden="true" />
              </button>
              {isOpen && (
                <div id={`admin-menu-${group.id}`} className="mr-2 space-y-1 border-r border-border/70 pr-2">
                  {group.links.map((link) => renderLink(link))}
                </div>
              )}
            </section>
          );
        })}
      </nav>

      <div className="space-y-2 px-4 pb-4 pt-2">
        <Link href="/" target="_blank" className="flex min-h-11 items-center justify-center rounded-xl bg-secondary px-3 py-2 text-sm font-semibold text-secondary-foreground">مشاهده وب‌سایت مشتری</Link>
        <Link href="/" className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border/60 px-3 py-2 text-sm text-muted-foreground hover:bg-muted">
          <Store className="h-4 w-4" aria-hidden="true" /> صفحه اصلی
        </Link>
        <div className="flex items-center justify-between px-1">
          <span className="text-xs text-muted-foreground">حالت نمایش</span>
          <ThemeToggle />
        </div>
        <button type="button" onClick={logout} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
          <LogOut className="h-[18px] w-[18px]" aria-hidden="true" /> خروج از پنل
        </button>
      </div>
    </aside>

    <div className="sticky top-0 z-40 border-b border-border/70 bg-card/95 backdrop-blur md:hidden">
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-base text-primary-foreground" aria-hidden="true">✂️</span>
          <div>
            <p className="text-sm font-extrabold">{SHOP.name}</p>
            <p className="text-xs text-muted-foreground">{ROLE_LABEL[user.role] ?? user.role}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <ThemeToggle compact />
          <Link href="/" target="_blank" aria-label="مشاهده وب‌سایت مشتری" className="rounded-lg p-2 text-muted-foreground"><Store className="h-5 w-5" /></Link>
          <button type="button" aria-label="خروج از پنل" onClick={logout} className="rounded-lg p-2 text-muted-foreground"><LogOut className="h-5 w-5" /></button>
        </div>
      </div>
      <nav className="no-scrollbar flex gap-2 overflow-x-auto px-3 pb-3" aria-label="دسترسی سریع">
        {[
          { href: "/admin", label: "داشبورد", icon: LayoutDashboard },
          { href: "/admin/bookings", label: "نوبت‌ها", icon: CalendarDays },
          { href: "/admin/settings", label: "ساعت کاری", icon: Clock3 },
          { href: "/admin/branches", label: "شعبه‌ها", icon: Store },
        ].filter((link) => !link.href.startsWith("/admin/settings") || isManager).map((link) => renderLink(link, true))}
        <button type="button" aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen((open) => !open)} className="min-h-10 shrink-0 rounded-xl bg-muted px-4 py-2 text-sm font-semibold text-foreground">
          {mobileMenuOpen ? "بستن منو" : "همه بخش‌ها"}
        </button>
      </nav>
      {mobileMenuOpen && <nav className="no-scrollbar max-h-[55vh] overflow-y-auto px-3 pb-3" aria-label="همه بخش‌های مدیریت">
        <div className="grid gap-2">
          {visibleGroups.map((group) => <section key={group.id} className="rounded-xl border border-border/60 p-2">
            <h2 className="px-2 py-1 text-xs font-bold text-muted-foreground">{group.label}</h2>
            <div className="grid grid-cols-2 gap-1">{group.links.map((link) => renderLink(link, true))}</div>
          </section>)}
        </div>
      </nav>}
    </div>
  </>;
}

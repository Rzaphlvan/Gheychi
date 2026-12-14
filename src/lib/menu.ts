import { can, normalizeRole, type Permission } from "./permissions.ts";

/**
 * The one navigation model for the panel. Groups follow the way a salon
 * owner thinks, not the database modules. Icons stay as names so this file
 * has no React dependency and can be unit tested.
 *
 * Rules for this file:
 * - 6 groups at most, each with a clear Persian name and a short hint.
 * - A group must be understandable on its own; no "other" or "advanced" pile.
 * - Keywords hold the words a Persian user types in the search box.
 */
export type MenuIcon =
  | "dashboard" | "calendar" | "clock" | "customers" | "star" | "staff"
  | "services" | "branches" | "coupon" | "finance" | "reports" | "audit"
  | "my" | "platform" | "console";

export type MenuLink = {
  href: string;
  label: string;
  short: string;
  icon: MenuIcon;
  permission: Permission;
  keywords: string;
};

export type NavGroup = { id: string; label: string; hint: string; links: MenuLink[] };

export const NAV_GROUPS: NavGroup[] = [
  {
    id: "schedule",
    label: "نوبت و برنامه",
    hint: "داشبورد، فهرست نوبت‌ها و تقویم روز",
    links: [
      { href: "/admin", label: "داشبورد", short: "داشبورد", icon: "dashboard", permission: "booking.view", keywords: "خانه خلاصه وضعیت امروز گزارش روز" },
      { href: "/admin/bookings", label: "نوبت‌ها", short: "نوبت‌ها", icon: "calendar", permission: "booking.view", keywords: "نوبت رزرو فهرست وقت لیست مشتری" },
      { href: "/admin/timeline", label: "برنامه روز", short: "برنامه روز", icon: "clock", permission: "calendar.view", keywords: "تقویم صف ساعت جدول روز" }
    ]
  },
  {
    id: "customers",
    label: "مشتریان",
    hint: "پرونده، باشگاه مشتریان، نظرات و تخفیف",
    links: [
      { href: "/admin/customers", label: "مشتریان و باشگاه", short: "مشتریان", icon: "customers", permission: "customer.view", keywords: "مشتری پرونده تلفن موبایل کیف پول باشگاه وفاداری" },
      { href: "/admin/reviews", label: "نظرات مشتریان", short: "نظرات", icon: "star", permission: "customer.view", keywords: "امتیاز بازخورد نظر ستاره رضایت" },
      { href: "/admin/coupons", label: "کد تخفیف", short: "تخفیف", icon: "coupon", permission: "settings.edit", keywords: "تخفیف کمپین بن کد معرفی" }
    ]
  },
  {
    id: "team",
    label: "تیم و خدمات",
    hint: "کارکنان، خدمات، ساعت کاری و شعبه‌ها",
    links: [
      { href: "/admin/staff", label: "کارکنان و دسترسی", short: "کارکنان", icon: "staff", permission: "employee.view", keywords: "آرایشگر کارمند نقش مجوز تیم پرسنل" },
      { href: "/admin/services", label: "خدمات و قیمت", short: "خدمات", icon: "services", permission: "service.edit", keywords: "خدمت تعرفه لیست قیمت مدت زمان" },
      { href: "/admin/settings", label: "ساعت کاری سالن", short: "ساعت کاری", icon: "clock", permission: "settings.view", keywords: "ساعت کاری تعطیلی استراحت شیفت" },
      { href: "/admin/branches", label: "شعبه‌ها", short: "شعبه‌ها", icon: "branches", permission: "branch.view", keywords: "شعبه صندلی آدرس سالن" }
    ]
  },
  {
    id: "money",
    label: "مالی و گزارش",
    hint: "درآمد، تسویه و رویدادها",
    links: [
      { href: "/admin/finance", label: "مالی و تسویه", short: "مالی", icon: "finance", permission: "finance.view", keywords: "مالی درآمد تسویه هزینه اجاره پورسانت پرداخت" },
      { href: "/admin/reports", label: "گزارش عملکرد", short: "گزارش", icon: "reports", permission: "report.view", keywords: "گزارش آمار نمودار خروجی عملکرد" },
      { href: "/admin/audit", label: "گزارش رویدادها", short: "رویدادها", icon: "audit", permission: "report.view", keywords: "رویداد لاگ تغییرات سابقه" }
    ]
  },
  {
    id: "my",
    label: "کار من",
    hint: "ساعت کاری، نمونه‌کار و لینک رزرو",
    links: [
      { href: "/admin/my", label: "میز کار من", short: "کار من", icon: "my", permission: "portfolio.view", keywords: "من پروفایل نمونه‌کار مرخصی لینک رزرو درآمد" }
    ]
  },
  {
    id: "system",
    label: "تنظیمات",
    hint: "پیکربندی سالن و پلتفرم",
    links: [
      { href: "/admin/platform", label: "تنظیمات پیشرفته", short: "تنظیمات", icon: "platform", permission: "settings.view", keywords: "تنظیمات پیشرفته مجموعه سالن داده پیکربندی" },
      { href: "/admin/console", label: "کنسول پلتفرم", short: "کنسول", icon: "console", permission: "platform.manage", keywords: "کنسول پلتفرم پلن اشتراک مجموعه‌ها" }
    ]
  }
];

/** Pages a role reaches most often. They fill the quick access grid until the user pins its own. */
export const QUICK_LINKS: Record<string, string[]> = {
  SUPER_ADMIN: ["/admin/console", "/admin", "/admin/bookings", "/admin/finance", "/admin/reports", "/admin/audit"],
  ORG_OWNER: ["/admin/bookings", "/admin/customers", "/admin/finance", "/admin/staff", "/admin/services", "/admin/reports"],
  SALON_MANAGER: ["/admin/bookings", "/admin/customers", "/admin/finance", "/admin/staff", "/admin/timeline", "/admin/services"],
  BARBER: ["/admin/bookings", "/admin/timeline", "/admin/customers", "/admin/my"],
  RECEPTIONIST: ["/admin/bookings", "/admin/customers", "/admin/timeline", "/admin/finance"],
  ACCOUNTANT: ["/admin/finance", "/admin/reports", "/admin/bookings", "/admin/audit"],
  CLIENT: []
};

export function visibleGroups(role: string | null | undefined, capabilities: readonly string[] = []): NavGroup[] {
  return NAV_GROUPS
    .map((group) => ({ ...group, links: group.links.filter((link) => can(role, capabilities, link.permission)) }))
    .filter((group) => group.links.length > 0);
}

export function visibleLinks(role: string | null | undefined, capabilities: readonly string[] = []) {
  return visibleGroups(role, capabilities).flatMap((group) => group.links.map((link) => ({ ...link, group: group.label })));
}

/**
 * The quick access row: the user's pins first, then the role defaults.
 * Only links the role may open are returned, so the menu never shows a locked page.
 */
export function quickLinks(role: string | null | undefined, capabilities: readonly string[] = [], pins: readonly string[] = [], limit = 6) {
  const links = visibleLinks(role, capabilities);
  const byHref = new Map(links.map((link) => [link.href, link]));
  const preferred = [...pins, ...(QUICK_LINKS[normalizeRole(role) || ""] || [])];
  const picked: Array<MenuLink & { group: string }> = [];
  for (const href of preferred) {
    const link = byHref.get(href);
    if (link && !picked.some((item) => item.href === href)) picked.push(link);
    if (picked.length >= limit) break;
  }
  return picked;
}

/** Simple Persian-aware match for the sidebar filter and the command palette. */
export function searchMenu(role: string | null | undefined, capabilities: readonly string[], query: string) {
  const term = query.trim().toLowerCase();
  const links = visibleLinks(role, capabilities);
  if (!term) return links;
  return links.filter((link) => `${link.label} ${link.short} ${link.keywords} ${link.group}`.toLowerCase().includes(term));
}

export function groupForPath(pathname: string) {
  return NAV_GROUPS.find((group) => group.links.some((link) => link.href === pathname))?.id || "";
}

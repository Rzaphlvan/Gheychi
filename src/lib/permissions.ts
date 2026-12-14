/**
 * One source of truth for roles, responsibilities and permissions.
 * The server and the sidebar both read this file. Do not duplicate role lists.
 */

export type StaffRole = "SUPER_ADMIN" | "ORG_OWNER" | "SALON_MANAGER" | "BARBER" | "RECEPTIONIST" | "ACCOUNTANT" | "CLIENT";

export const STAFF_ROLES: StaffRole[] = ["SUPER_ADMIN", "ORG_OWNER", "SALON_MANAGER", "BARBER", "RECEPTIONIST", "ACCOUNTANT"];
export const ALL_ROLES: StaffRole[] = [...STAFF_ROLES, "CLIENT"];

const ROLE_ALIAS: Record<string, StaffRole> = {
  SUPER: "SUPER_ADMIN",
  SUPER_ADMIN: "SUPER_ADMIN",
  OWNER: "ORG_OWNER",
  ORG_OWNER: "ORG_OWNER",
  MANAGER: "SALON_MANAGER",
  SALON_MANAGER: "SALON_MANAGER",
  BRANCH_MANAGER: "SALON_MANAGER",
  BARBER: "BARBER",
  RECEPTIONIST: "RECEPTIONIST",
  ACCOUNTANT: "ACCOUNTANT",
  CLIENT: "CLIENT",
  CUSTOMER: "CLIENT"
};

export function normalizeRole(role?: string | null): StaffRole | "" {
  if (!role) return "";
  return ROLE_ALIAS[String(role).toUpperCase()] || "";
}

export const ROLE_LABEL: Record<string, string> = {
  SUPER_ADMIN: "مدیر پلتفرم",
  ORG_OWNER: "مالک مجموعه",
  SALON_MANAGER: "مدیر شعبه",
  BARBER: "آرایشگر",
  RECEPTIONIST: "پذیرش",
  ACCOUNTANT: "حسابدار",
  CLIENT: "مشتری"
};

export const ROLE_HINT: Record<string, string> = {
  ORG_OWNER: "همه شعبه‌ها، کارکنان و مالی مجموعه",
  SALON_MANAGER: "یک یا چند شعبه، کارکنان و نوبت‌های همان شعبه",
  BARBER: "نوبت‌ها، ساعت کاری و درآمد خودش",
  RECEPTIONIST: "میز پذیرش، نوبت‌گذاری و مشتریان شعبه",
  ACCOUNTANT: "مالی و گزارش‌ها، بدون تغییر نوبت",
  CLIENT: "رزرو و پیگیری نوبت‌های خودش"
};

export const MANAGER_ROLES: StaffRole[] = ["SUPER_ADMIN", "ORG_OWNER", "SALON_MANAGER"];

export function isManagerRole(role?: string | null) {
  return MANAGER_ROLES.includes(normalizeRole(role) as StaffRole);
}

/* ---------- Responsibilities (extra jobs on the same account) ---------- */

export type Capability = "SERVE_CLIENTS" | "FRONT_DESK" | "FINANCE" | "REPORTS";

export const CAPABILITIES: Array<{ id: Capability; label: string; hint: string }> = [
  { id: "SERVE_CLIENTS", label: "پشت صندلی کار می‌کند", hint: "نوبت شخصی و ساعت کاری آرایشگری" },
  { id: "FRONT_DESK", label: "مسئول پذیرش هم هست", hint: "ثبت نوبت و مدیریت مشتریان شعبه" },
  { id: "FINANCE", label: "دسترسی مالی دارد", hint: "ثبت هزینه، تسویه و اجاره" },
  { id: "REPORTS", label: "گزارش‌ها را می‌بیند", hint: "گزارش درآمد، خدمات و رویدادها" }
];

export function normalizeCapabilities(value: unknown): Capability[] {
  const allowed = new Set(CAPABILITIES.map((item) => item.id));
  const list = Array.isArray(value) ? value : typeof value === "string" ? safeArray(value) : [];
  return Array.from(new Set(list.map((item) => String(item).toUpperCase()).filter((item): item is Capability => allowed.has(item as Capability))));
}

function safeArray(value: string): unknown[] {
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function canServeClients(role?: string | null, capabilities: readonly string[] = []) {
  const value = normalizeRole(role);
  return value === "BARBER" || isManagerRole(value) && (value !== "SALON_MANAGER" || capabilities.includes("SERVE_CLIENTS"));
}

/* ---------- Permission keys ---------- */

export type Module =
  | "booking" | "calendar" | "employee" | "service" | "customer"
  | "branch" | "finance" | "report" | "settings" | "portfolio" | "platform";

export type Action = "view" | "create" | "edit" | "delete" | "manage";
export type Permission = `${Module}.${Action}`;

export const MODULES: Array<{ id: Module; label: string }> = [
  { id: "booking", label: "نوبت‌ها" },
  { id: "calendar", label: "تقویم و ساعت کاری" },
  { id: "employee", label: "کارکنان" },
  { id: "service", label: "خدمات" },
  { id: "customer", label: "مشتریان" },
  { id: "branch", label: "شعبه‌ها" },
  { id: "finance", label: "مالی" },
  { id: "report", label: "گزارش‌ها" },
  { id: "settings", label: "تنظیمات کسب‌وکار" },
  { id: "portfolio", label: "پروفایل و نمونه‌کار" },
  { id: "platform", label: "پلتفرم" }
];

export const ACTIONS: Array<{ id: Action; label: string }> = [
  { id: "view", label: "مشاهده" },
  { id: "create", label: "ایجاد" },
  { id: "edit", label: "ویرایش" },
  { id: "delete", label: "حذف" },
  { id: "manage", label: "مدیریت" }
];

export const MODULE_LABEL: Record<string, string> = Object.fromEntries(MODULES.map((item) => [item.id, item.label]));
export const ACTION_LABEL: Record<string, string> = Object.fromEntries(ACTIONS.map((item) => [item.id, item.label]));

const ALL: Permission[] = MODULES.flatMap((module) => ACTIONS.map((action) => `${module.id}.${action}` as Permission));
const of = (...modules: Module[]): Permission[] =>
  modules.flatMap((module) => ACTIONS.map((action) => `${module}.${action.id}` as Permission));

export const ROLE_PERMISSIONS: Record<StaffRole, Permission[] | "*"> = {
  SUPER_ADMIN: "*",
  ORG_OWNER: of("booking", "calendar", "employee", "service", "customer", "branch", "finance", "report", "settings", "portfolio"),
  SALON_MANAGER: of("booking", "calendar", "service", "customer", "portfolio", "employee", "branch", "finance", "report").concat(["employee.delete", "settings.view", "settings.edit", "platform.view"]),
  BARBER: of("booking", "calendar", "portfolio").concat(["booking.delete", "service.view", "customer.view", "customer.create", "finance.view"]),
  RECEPTIONIST: of("booking", "customer").concat(["calendar.view", "service.view", "finance.view", "finance.create", "portfolio.view"]),
  ACCOUNTANT: of("finance", "report").concat(["booking.view", "employee.view", "settings.view", "service.view"]),
  CLIENT: ["booking.view", "booking.create", "booking.delete", "customer.view", "portfolio.view"]
};

export const CAPABILITY_PERMISSIONS: Record<Capability, Permission[]> = {
  SERVE_CLIENTS: of("booking", "calendar", "portfolio").concat(["customer.view", "customer.create", "finance.view", "service.view"]),
  FRONT_DESK: of("booking", "customer").concat(["calendar.view", "finance.view", "finance.create", "service.view", "portfolio.view"]),
  FINANCE: of("finance").concat(["report.view", "booking.view"]),
  REPORTS: ["report.view"]
};

export function permissionsFor(role?: string | null, capabilities: readonly string[] = []): Permission[] {
  const value = normalizeRole(role);
  if (!value) return [];
  const base = ROLE_PERMISSIONS[value];
  const perms = new Set<Permission>(base === "*" ? ALL : base);
  for (const capability of normalizeCapabilities(capabilities)) {
    for (const permission of CAPABILITY_PERMISSIONS[capability]) perms.add(permission);
  }
  return Array.from(perms);
}

export function can(role: string | null | undefined, capabilities: readonly string[], permission: Permission): boolean {
  const value = normalizeRole(role);
  if (!value) return false;
  if (ROLE_PERMISSIONS[value] === "*") return true;
  return permissionsFor(value, capabilities).includes(permission);
}

/* ---------- Pages ---------- */

export const PAGE_PERMISSION: Record<string, Permission[]> = {
  "/admin": ["booking.view", "finance.view", "platform.view"],
  "/admin/bookings": ["booking.view"],
  "/admin/timeline": ["calendar.view", "booking.view"],
  "/admin/customers": ["customer.view"],
  "/admin/reviews": ["customer.view", "customer.edit"],
  "/admin/services": ["service.view"],
  "/admin/staff": ["employee.view"],
  "/admin/team": ["employee.view"],
  "/admin/settings": ["settings.view"],
  "/admin/branches": ["branch.view", "settings.view"],
  "/admin/coupons": ["settings.edit"],
  "/admin/finance": ["finance.view"],
  "/admin/reports": ["report.view"],
  "/admin/audit": ["report.view"],
  "/admin/platform": ["settings.view", "platform.view"],
  "/admin/my": ["calendar.view", "portfolio.view"],
  "/admin/console": ["platform.manage"]
};

export function canOpenPath(role: string | null | undefined, pathname: string, capabilities: readonly string[] = []): boolean {
  const value = normalizeRole(role);
  if (!value) return false;
  const required = PAGE_PERMISSION[pathname];
  if (!required) return false;
  return required.some((permission) => can(value, capabilities, permission));
}

export const HOME_PATH: Record<StaffRole, string> = {
  SUPER_ADMIN: "/admin/console",
  ORG_OWNER: "/admin",
  SALON_MANAGER: "/admin",
  BARBER: "/admin",
  RECEPTIONIST: "/admin/bookings",
  ACCOUNTANT: "/admin/finance",
  CLIENT: "/"
};

/** Backward-compatible view of the pages each role may open. */
export const ALLOWED_PATHS: Record<StaffRole, string[]> = Object.fromEntries(
  ALL_ROLES.map((role) => [role, Object.keys(PAGE_PERMISSION).filter((path) => canOpenPath(role, path))])
) as Record<StaffRole, string[]>;

export const PERMISSION_LABEL: Record<string, string> = Object.fromEntries(
  ALL.map((permission) => {
    const [module, action] = permission.split(".");
    return [permission, `${MODULE_LABEL[module]} · ${ACTION_LABEL[action]}`];
  })
);

export const totalPermissionCount = ALL.length;

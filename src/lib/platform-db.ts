import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

// Node's built-in SQLite keeps the app portable without an external database service.
// Requires Node >=22.5; SQLite persists to data/gheychi.sqlite across restarts.
const { DatabaseSync } = require("node:sqlite") as { DatabaseSync: new (path: string) => any };
const globalDb = globalThis as typeof globalThis & { __gheychiDb?: any };

function hashPassword(password: string, salt = randomBytes(16).toString("hex")) {
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}
function verifyPassword(password: string, stored: string) {
  const [salt, digest] = stored.split(":");
  if (!salt || !digest) return false;
  const actual = scryptSync(password, salt, 64);
  const expected = Buffer.from(digest, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
const uid = (prefix: string) => `${prefix}_${randomBytes(9).toString("hex")}`;
const isoNow = () => new Date().toISOString();

function createDatabase() {
  const filename = process.env.GHEYCHI_DB_PATH || join(process.cwd(), "data", "gheychi.sqlite");
  mkdirSync(dirname(filename), { recursive: true });
  const db = new DatabaseSync(filename);
  db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL UNIQUE, email TEXT, username TEXT, password_hash TEXT NOT NULL, platform_role TEXT NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS organizations (id TEXT PRIMARY KEY, name TEXT NOT NULL, owner_user_id TEXT REFERENCES users(id), settings_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS salons (id TEXT PRIMARY KEY, organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE, name TEXT NOT NULL, settings_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS branches (id TEXT PRIMARY KEY, salon_id TEXT NOT NULL REFERENCES salons(id) ON DELETE CASCADE, name TEXT NOT NULL, address TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '', chair_count INTEGER NOT NULL DEFAULT 1, is_open INTEGER NOT NULL DEFAULT 1, timezone TEXT NOT NULL DEFAULT 'Asia/Tehran', pricing_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS memberships (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE, salon_id TEXT REFERENCES salons(id) ON DELETE CASCADE, branch_id TEXT REFERENCES branches(id) ON DELETE CASCADE, role TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, UNIQUE(user_id, organization_id, salon_id, branch_id, role));
    CREATE TABLE IF NOT EXISTS barbers (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), salon_id TEXT NOT NULL REFERENCES salons(id), specialty TEXT NOT NULL DEFAULT '', active INTEGER NOT NULL DEFAULT 1, rating REAL NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS services (id TEXT PRIMARY KEY, salon_id TEXT NOT NULL REFERENCES salons(id) ON DELETE CASCADE, name TEXT NOT NULL, category TEXT NOT NULL DEFAULT '', duration_min INTEGER NOT NULL, base_price INTEGER NOT NULL, active INTEGER NOT NULL DEFAULT 1, description TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS service_prices (id TEXT PRIMARY KEY, service_id TEXT NOT NULL REFERENCES services(id) ON DELETE CASCADE, branch_id TEXT NOT NULL REFERENCES branches(id) ON DELETE CASCADE, barber_id TEXT REFERENCES barbers(id) ON DELETE CASCADE, price INTEGER NOT NULL, UNIQUE(service_id, branch_id, barber_id));
    CREATE TABLE IF NOT EXISTS customers (id TEXT PRIMARY KEY, organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE, name TEXT NOT NULL, phone TEXT NOT NULL, source TEXT NOT NULL DEFAULT 'PERSONAL', preferences TEXT NOT NULL DEFAULT '', points INTEGER NOT NULL DEFAULT 0, wallet_balance INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, UNIQUE(organization_id, phone));
    CREATE TABLE IF NOT EXISTS contracts (id TEXT PRIMARY KEY, barber_id TEXT NOT NULL REFERENCES barbers(id), branch_id TEXT NOT NULL REFERENCES branches(id), model TEXT NOT NULL, terms_json TEXT NOT NULL, valid_from TEXT NOT NULL, valid_until TEXT, status TEXT NOT NULL DEFAULT 'ACTIVE', previous_contract_id TEXT REFERENCES contracts(id), created_by TEXT NOT NULL REFERENCES users(id), created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS bookings (id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, organization_id TEXT NOT NULL REFERENCES organizations(id), salon_id TEXT NOT NULL REFERENCES salons(id), branch_id TEXT NOT NULL REFERENCES branches(id), barber_id TEXT NOT NULL REFERENCES barbers(id), service_id TEXT NOT NULL REFERENCES services(id), customer_id TEXT NOT NULL REFERENCES customers(id), booking_date TEXT NOT NULL, start_min INTEGER NOT NULL, end_min INTEGER NOT NULL, source TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'PENDING', price INTEGER NOT NULL, discount INTEGER NOT NULL DEFAULT 0, paid INTEGER NOT NULL DEFAULT 0, refund_status TEXT NOT NULL DEFAULT 'NONE', note TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS booking_schedule_idx ON bookings(branch_id, barber_id, booking_date, start_min, end_min, status);
    CREATE TABLE IF NOT EXISTS work_schedules (id TEXT PRIMARY KEY, barber_id TEXT NOT NULL REFERENCES barbers(id) ON DELETE CASCADE, branch_id TEXT NOT NULL REFERENCES branches(id) ON DELETE CASCADE, weekday INTEGER NOT NULL, start_min INTEGER NOT NULL, end_min INTEGER NOT NULL, active INTEGER NOT NULL DEFAULT 1, UNIQUE(barber_id, branch_id, weekday));
    CREATE TABLE IF NOT EXISTS holidays (id TEXT PRIMARY KEY, organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE, branch_id TEXT REFERENCES branches(id) ON DELETE CASCADE, holiday_date TEXT NOT NULL, title TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'CUSTOM', shared INTEGER NOT NULL DEFAULT 0, created_by TEXT REFERENCES users(id), created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS leaves (id TEXT PRIMARY KEY, barber_id TEXT NOT NULL REFERENCES barbers(id) ON DELETE CASCADE, branch_id TEXT NOT NULL REFERENCES branches(id) ON DELETE CASCADE, leave_date TEXT NOT NULL, start_min INTEGER NOT NULL DEFAULT 0, end_min INTEGER NOT NULL DEFAULT 1440, reason TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'APPROVED', created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS ledger (id TEXT PRIMARY KEY, organization_id TEXT NOT NULL REFERENCES organizations(id), salon_id TEXT NOT NULL REFERENCES salons(id), branch_id TEXT NOT NULL REFERENCES branches(id), barber_id TEXT REFERENCES barbers(id), booking_id TEXT REFERENCES bookings(id), kind TEXT NOT NULL, amount INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'DUE', due_date TEXT, period_start TEXT, period_end TEXT, description TEXT NOT NULL DEFAULT '', metadata_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS expenses (id TEXT PRIMARY KEY, organization_id TEXT NOT NULL REFERENCES organizations(id), branch_id TEXT NOT NULL REFERENCES branches(id), category TEXT NOT NULL, description TEXT NOT NULL, amount INTEGER NOT NULL, expense_date TEXT NOT NULL, created_by TEXT NOT NULL REFERENCES users(id), created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS settlements (id TEXT PRIMARY KEY, organization_id TEXT NOT NULL REFERENCES organizations(id), branch_id TEXT NOT NULL REFERENCES branches(id), barber_id TEXT REFERENCES barbers(id), period_type TEXT NOT NULL, period_start TEXT NOT NULL, period_end TEXT NOT NULL, amount INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'PAID', created_by TEXT NOT NULL REFERENCES users(id), created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS coupons (id TEXT PRIMARY KEY, organization_id TEXT NOT NULL REFERENCES organizations(id), code TEXT NOT NULL, kind TEXT NOT NULL, value INTEGER NOT NULL, active INTEGER NOT NULL DEFAULT 1, expires_at TEXT, used_count INTEGER NOT NULL DEFAULT 0, UNIQUE(organization_id, code));
    CREATE TABLE IF NOT EXISTS reviews (id TEXT PRIMARY KEY, organization_id TEXT NOT NULL REFERENCES organizations(id), booking_id TEXT REFERENCES bookings(id), customer_id TEXT NOT NULL REFERENCES customers(id), barber_id TEXT NOT NULL REFERENCES barbers(id), rating INTEGER NOT NULL, text TEXT NOT NULL DEFAULT '', published INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS audit_log (id TEXT PRIMARY KEY, organization_id TEXT REFERENCES organizations(id), branch_id TEXT REFERENCES branches(id), actor_user_id TEXT REFERENCES users(id), action TEXT NOT NULL, entity TEXT NOT NULL, entity_id TEXT NOT NULL, details_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL);
  `);

  const userColumns = new Set(db.prepare("PRAGMA table_info(users)").all().map((column: any) => column.name));
  if (!userColumns.has("email")) db.exec("ALTER TABLE users ADD COLUMN email TEXT");
  if (!userColumns.has("username")) db.exec("ALTER TABLE users ADD COLUMN username TEXT");
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users(email COLLATE NOCASE) WHERE email IS NOT NULL AND email <> ''; CREATE UNIQUE INDEX IF NOT EXISTS users_username_unique ON users(username COLLATE NOCASE) WHERE username IS NOT NULL AND username <> '';");

  if (process.env.NODE_ENV !== "production") seedDemo(db);
  return db;
}

function seedDemoIdentifiers(db: any) {
  const accounts = [
    { id: "u_owner", username: "admin", email: "admin@gheychi.local" },
    { id: "u_client", username: "user", email: "user@gheychi.local" },
    { id: "u_barber", username: "barber", email: "barber@gheychi.local" },
  ];
  for (const account of accounts) {
    const user = db.prepare("SELECT id FROM users WHERE id=?").get(account.id);
    if (!user) continue;
    const usernameOwner = db.prepare("SELECT id FROM users WHERE username=? COLLATE NOCASE AND id<>?").get(account.username, account.id);
    const emailOwner = db.prepare("SELECT id FROM users WHERE email=? COLLATE NOCASE AND id<>?").get(account.email, account.id);
    db.prepare("UPDATE users SET username=?,email=? WHERE id=?")
      .run(usernameOwner ? null : account.username, emailOwner ? null : account.email, account.id);
  }
}

function seedDemo(db: any) {
  if (db.prepare("SELECT 1 FROM organizations LIMIT 1").get()) {
    seedDemoIdentifiers(db);
    return;
  }
  const now = isoNow();
  const demoUsers = [
    ["u_super", "مدیر پلتفرم", "09000000001", "SUPER_ADMIN"],
    ["u_owner", "رضا کریمی", "09120000001", "ORG_OWNER"],
    ["u_manager", "مدیر شعبه", "09120000002", "SALON_MANAGER"],
    ["u_barber", "آرایشگر نمونه", "09120000003", "BARBER"],
    ["u_reception", "پذیرش", "09120000004", "RECEPTIONIST"],
    ["u_accountant", "حسابدار", "09120000005", "ACCOUNTANT"],
    ["u_client", "مشتری نمونه", "09120000006", "CLIENT"],
  ];
  const pass = process.env.GHEYCHI_DEMO_PASSWORD || "GheychiDemo!1404";
  const userStmt = db.prepare("INSERT INTO users(id,name,phone,password_hash,platform_role,created_at) VALUES(?,?,?,?,?,?)");
  for (const [id, name, phone, role] of demoUsers) userStmt.run(id, name, phone, hashPassword(pass), role, now);
  db.prepare("INSERT INTO organizations(id,name,owner_user_id,settings_json,created_at) VALUES(?,?,?,?,?)").run("org_demo", "مجموعه قیچی", "u_owner", JSON.stringify({ currency: "IRR", locale: "fa-IR", timezone: "Asia/Tehran" }), now);
  db.prepare("INSERT INTO salons(id,organization_id,name,settings_json,created_at) VALUES(?,?,?,?,?)").run("salon_demo", "org_demo", "سالن قیچی", JSON.stringify({ approvalRequired: true, cancellationHours: 4, loyaltyPointPerToman: 0.001 }), now);
  db.prepare("INSERT INTO branches(id,salon_id,name,address,phone,chair_count,pricing_json,created_at) VALUES(?,?,?,?,?,?,?,?)").run("branch_tehran", "salon_demo", "قیچی سعادت‌آباد", "تهران، سعادت‌آباد", "021-22345678", 6, "{}", now);
  db.prepare("INSERT INTO branches(id,salon_id,name,address,phone,chair_count,pricing_json,created_at) VALUES(?,?,?,?,?,?,?,?)").run("branch_vanak", "salon_demo", "قیچی ونک", "تهران، ونک", "021-88776655", 4, "{}", now);
  const roles = ["ORG_OWNER", "SALON_MANAGER", "BARBER", "RECEPTIONIST", "ACCOUNTANT", "CLIENT"];
  const memberStmt = db.prepare("INSERT INTO memberships(id,user_id,organization_id,salon_id,branch_id,role) VALUES(?,?,?,?,?,?)");
  roles.forEach((role, i) => memberStmt.run(`m_${i}`, demoUsers[i + 1][0], "org_demo", "salon_demo", i === 3 ? "branch_tehran" : null, role));
  const barberStmt = db.prepare("INSERT INTO barbers(id,user_id,salon_id,specialty,rating,created_at) VALUES(?,?,?,?,?,?)");
  barberStmt.run("b1", "u_barber", "salon_demo", "فید و اصلاح کلاسیک", 4.9, now);
  const serviceStmt = db.prepare("INSERT INTO services(id,salon_id,name,category,duration_min,base_price,description,created_at) VALUES(?,?,?,?,?,?,?,?)");
  serviceStmt.run("s1", "salon_demo", "اصلاح مو کلاسیک", "مو", 30, 180000, "اصلاح کلاسیک با قیچی و ماشین", now);
  serviceStmt.run("s2", "salon_demo", "فید", "مو", 45, 250000, "فید تمیز و مدرن", now);
  serviceStmt.run("s3", "salon_demo", "اصلاح ریش", "ریش", 20, 120000, "اصلاح و مرتب‌سازی ریش", now);
  const scheduleStmt = db.prepare("INSERT INTO work_schedules(id,barber_id,branch_id,weekday,start_min,end_min) VALUES(?,?,?,?,?,?)");
  for (let weekday = 0; weekday < 7; weekday++) scheduleStmt.run(`shift_demo_${weekday}`, "b1", "branch_tehran", weekday, 540, 1260);
  db.prepare("INSERT INTO customers(id,organization_id,name,phone,source,preferences,created_at) VALUES(?,?,?,?,?,?,?)").run("customer_demo", "org_demo", "مشتری نمونه", "09121234567", "PERSONAL", "اصلاح کوتاه", now);
  const terms = { barberPercent: 50, sourcePercent: { WALK_IN: 50, PERSONAL: 70, REFERRAL: 60 }, servicePercent: {}, tiers: [], rentMonthly: 0, rentDueDay: 5 };
  db.prepare("INSERT INTO contracts(id,barber_id,branch_id,model,terms_json,valid_from,created_by,created_at) VALUES(?,?,?,?,?,?,?,?)").run("contract_demo", "b1", "branch_tehran", "PERCENTAGE", JSON.stringify(terms), new Date().toISOString().slice(0, 10), "u_owner", now);
  seedDemoIdentifiers(db);
  const year = new Date().getFullYear();
  // Shared Iranian calendar dates are editable by platform admins; fixed-date national holidays are preloaded.
  const holidayStmt = db.prepare("INSERT INTO holidays(id,holiday_date,title,kind,shared,created_at) VALUES(?,?,?,?,1,?)");
  for (const [month, day, title] of [[1, 1, "نوروز"], [1, 2, "تعطیلات نوروز"], [1, 3, "تعطیلات نوروز"], [1, 4, "تعطیلات نوروز"], [1, 12, "روز جمهوری اسلامی"], [1, 13, "روز طبیعت"], [11, 22, "پیروزی انقلاب اسلامی"]] as Array<[number, number, string]>) {
    const g = new Intl.DateTimeFormat("en-u-ca-persian", { year: "numeric", month: "numeric", day: "numeric" });
    for (const gy of [year, year + 1]) {
      const start = new Date(Date.UTC(gy, 2, 20));
      for (let i = 0; i < 370; i++) {
        const dt = new Date(start.getTime() + i * 86400000);
        const parts = Object.fromEntries(g.formatToParts(dt).map((p: any) => [p.type, p.value]));
        if (Number(parts.month) === month && Number(parts.day) === day) {
          holidayStmt.run(uid("holiday"), dt.toISOString().slice(0, 10), title, "IRANIAN_SHARED", now);
          break;
        }
      }
    }
  }
}

export const db = globalDb.__gheychiDb || (globalDb.__gheychiDb = createDatabase());
export const newId = uid;
export const nowIso = isoNow;
export const passwordHash = hashPassword;
export const passwordMatches = verifyPassword;
export function recordAudit(actor: string | null, action: string, entity: string, entityId: string, details: unknown = {}, organizationId: string | null = "org_demo", branchId: string | null = null) {
  db.prepare("INSERT INTO audit_log(id,organization_id,branch_id,actor_user_id,action,entity,entity_id,details_json,created_at) VALUES(?,?,?,?,?,?,?,?,?)")
    .run(uid("audit"), organizationId, branchId, actor, action, entity, entityId, JSON.stringify(details), isoNow());
}

export function authenticate(identifier: string, password: string) {
  const value = identifier.trim();
  const normalizedValue = value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[\u06F0-\u06F9]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
  const phone = normalizedValue.replace(/[\s()-]/g, "");
  let user: any;
  if (/^\+?\d{10,15}$/.test(phone)) {
    user = db.prepare("SELECT id,name,phone,email,username,password_hash,platform_role FROM users WHERE phone=?").get(phone);
  } else if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    user = db.prepare("SELECT id,name,phone,email,username,password_hash,platform_role FROM users WHERE email=? COLLATE NOCASE").get(value);
  } else if (/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,31}$/.test(value)) {
    user = db.prepare("SELECT id,name,phone,email,username,password_hash,platform_role FROM users WHERE username=? COLLATE NOCASE").get(value);
  }
  const demoCredentials = process.env.NODE_ENV !== "production"
    ? ({ admin: ["u_owner", "admin"], user: ["u_client", "user"], barber: ["u_barber", "barber"] } as Record<string, string[]>)
    : {};
  const demoMatch = demoCredentials[value.toLowerCase()];
  const acceptedDemoPassword = !!demoMatch && demoMatch[0] === user?.id && demoMatch[1] === password;
  if (!user || (!acceptedDemoPassword && !verifyPassword(password, user.password_hash))) return null;
  const token = randomBytes(32).toString("base64url");
  const tokenHash = require("node:crypto").createHash("sha256").update(token).digest("hex");
  const expires = new Date(Date.now() + 30 * 86400000).toISOString();
  db.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)").run(tokenHash, user.id, expires);
  return { token, expiresAt: expires, user: { id: user.id, name: user.name, phone: user.phone, email: user.email, username: user.username, role: user.platform_role } };
}
export function userFromRequest(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
  if (!token) return null;
  const tokenHash = require("node:crypto").createHash("sha256").update(token).digest("hex");
  const user = db.prepare("SELECT u.id,u.name,u.phone,u.email,u.username,u.platform_role AS role,s.expires_at FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=?").get(tokenHash);
  if (!user || user.expires_at <= isoNow()) return null;
  return { id: user.id as string, name: user.name as string, phone: user.phone as string, email: user.email as string | null, username: user.username as string | null, role: user.role as string };
}

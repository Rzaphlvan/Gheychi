import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { hashToken, readSession } from "@/lib/session";

// Node's built-in SQLite keeps the app portable without an external database service.
// Requires Node >=22.5; SQLite persists to data/tiyma.sqlite across restarts.
const { DatabaseSync } = require("node:sqlite") as { DatabaseSync: new (path: string) => any };
const globalDb = globalThis as typeof globalThis & { __tiymaDb?: any };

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
  const filename = process.env.TIYMA_DB_PATH || join(process.cwd(), "data", "tiyma.sqlite");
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
    CREATE TABLE IF NOT EXISTS portfolio_items (id TEXT PRIMARY KEY, barber_id TEXT NOT NULL REFERENCES barbers(id) ON DELETE CASCADE, image_url TEXT NOT NULL, caption TEXT NOT NULL DEFAULT '', published INTEGER NOT NULL DEFAULT 1, sort_order INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS notifications (id TEXT PRIMARY KEY, organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE, booking_id TEXT, channel TEXT NOT NULL DEFAULT 'SMS', phone TEXT NOT NULL, event TEXT NOT NULL, text TEXT NOT NULL, status TEXT NOT NULL, provider TEXT, error TEXT, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS otp_codes (id TEXT PRIMARY KEY, phone TEXT NOT NULL, code_hash TEXT NOT NULL, expires_at TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, used INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS plans (id TEXT PRIMARY KEY, name TEXT NOT NULL, price_monthly INTEGER NOT NULL DEFAULT 0, branch_limit INTEGER NOT NULL DEFAULT 1, employee_limit INTEGER NOT NULL DEFAULT 5, sms_quota INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS subscriptions (id TEXT PRIMARY KEY, organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE, plan_id TEXT NOT NULL REFERENCES plans(id), status TEXT NOT NULL DEFAULT 'ACTIVE', starts_at TEXT NOT NULL, ends_at TEXT, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);
  `);

  const userColumns = new Set(db.prepare("PRAGMA table_info(users)").all().map((column: any) => column.name));
  if (!userColumns.has("email")) db.exec("ALTER TABLE users ADD COLUMN email TEXT");
  if (!userColumns.has("username")) db.exec("ALTER TABLE users ADD COLUMN username TEXT");
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users(email COLLATE NOCASE) WHERE email IS NOT NULL AND email <> ''; CREATE UNIQUE INDEX IF NOT EXISTS users_username_unique ON users(username COLLATE NOCASE) WHERE username IS NOT NULL AND username <> '';");

  runMigrations(db);

  if (process.env.NODE_ENV !== "production") { seedDemo(db); seedPlans(db); }
  return db;
}

function hasColumn(db: any, table: string, column: string) {
  try {
    return db.prepare(`PRAGMA table_info(${table})`).all().some((item: any) => item.name === column);
  } catch {
    return false;
  }
}

/**
 * Idempotent, additive migrations. Each step runs once and is recorded.
 * Existing rows are preserved; new columns have safe defaults.
 */
function runMigrations(db: any) {
  const applied = new Set<number>(db.prepare("SELECT version FROM schema_migrations").all().map((row: any) => Number(row.version)));
  const step = (version: number, work: () => void) => {
    if (applied.has(version)) return;
    db.exec("BEGIN IMMEDIATE");
    try {
      work();
      db.prepare("INSERT INTO schema_migrations(version,applied_at) VALUES(?,?)").run(version, isoNow());
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  };

  step(1, () => {
    if (!hasColumn(db, "memberships", "capabilities_json")) db.exec("ALTER TABLE memberships ADD COLUMN capabilities_json TEXT NOT NULL DEFAULT '[]'");
    if (!hasColumn(db, "customers", "notes")) db.exec("ALTER TABLE customers ADD COLUMN notes TEXT NOT NULL DEFAULT ''");
    if (!hasColumn(db, "customers", "tags_json")) db.exec("ALTER TABLE customers ADD COLUMN tags_json TEXT NOT NULL DEFAULT '[]'");
    if (!hasColumn(db, "bookings", "payment_method")) db.exec("ALTER TABLE bookings ADD COLUMN payment_method TEXT NOT NULL DEFAULT 'CASH'");
    if (!hasColumn(db, "bookings", "checked_in_at")) db.exec("ALTER TABLE bookings ADD COLUMN checked_in_at TEXT");
    if (!hasColumn(db, "bookings", "started_at")) db.exec("ALTER TABLE bookings ADD COLUMN started_at TEXT");
    if (!hasColumn(db, "bookings", "completed_at")) db.exec("ALTER TABLE bookings ADD COLUMN completed_at TEXT");
    if (!hasColumn(db, "barbers", "bio")) db.exec("ALTER TABLE barbers ADD COLUMN bio TEXT NOT NULL DEFAULT ''");
    if (!hasColumn(db, "barbers", "photo_url")) db.exec("ALTER TABLE barbers ADD COLUMN photo_url TEXT");
    if (!hasColumn(db, "barbers", "display_title")) db.exec("ALTER TABLE barbers ADD COLUMN display_title TEXT NOT NULL DEFAULT ''");
    if (!hasColumn(db, "barbers", "experience_years")) db.exec("ALTER TABLE barbers ADD COLUMN experience_years INTEGER NOT NULL DEFAULT 0");
    if (!hasColumn(db, "barbers", "is_public")) db.exec("ALTER TABLE barbers ADD COLUMN is_public INTEGER NOT NULL DEFAULT 1");
  });

  step(2, () => {
    db.exec(`
      CREATE INDEX IF NOT EXISTS bookings_org_date_idx ON bookings(organization_id, booking_date);
      CREATE INDEX IF NOT EXISTS bookings_customer_idx ON bookings(customer_id);
      CREATE INDEX IF NOT EXISTS ledger_scope_idx ON ledger(organization_id, branch_id, kind, status);
      CREATE INDEX IF NOT EXISTS ledger_barber_idx ON ledger(barber_id, kind, created_at);
      CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id);
      CREATE INDEX IF NOT EXISTS memberships_user_idx ON memberships(user_id, organization_id, active);
      CREATE INDEX IF NOT EXISTS portfolio_barber_idx ON portfolio_items(barber_id, published, sort_order);
      CREATE INDEX IF NOT EXISTS audit_org_idx ON audit_log(organization_id, created_at);
    `);
  });

  step(3, () => {
    db.exec("CREATE UNIQUE INDEX IF NOT EXISTS memberships_unique_branch ON memberships(user_id, organization_id, branch_id, role) WHERE branch_id IS NOT NULL");
  });
}

/** A plan row is needed before a subscription can exist; the console can add more. */
function seedPlans(db: any) {
  if (db.prepare("SELECT 1 FROM plans LIMIT 1").get()) return;
  const now = isoNow();
  db.prepare("INSERT INTO plans(id,name,price_monthly,branch_limit,employee_limit,sms_quota,active,created_at) VALUES(?,?,?,?,?,?,1,?)")
    .run("plan_basic", "پلن پایه", 0, 1, 5, 200, now);
  db.prepare("INSERT INTO plans(id,name,price_monthly,branch_limit,employee_limit,sms_quota,active,created_at) VALUES(?,?,?,?,?,?,1,?)")
    .run("plan_business", "پلن کسب‌وکار", 0, 5, 30, 2000, now);
  if (db.prepare("SELECT 1 FROM organizations WHERE id='org_demo'").get()) {
    db.prepare("INSERT INTO subscriptions(id,organization_id,plan_id,status,starts_at,created_at) VALUES(?,?,?,?,?,?)")
      .run("sub_demo", "org_demo", "plan_business", "ACTIVE", now.slice(0, 10), now);
  }
}

function seedDemoIdentifiers(db: any) {
  const accounts = [
    { id: "u_owner", username: "admin", email: "admin@tiyma.local" },
    { id: "u_client", username: "user", email: "user@tiyma.local" },
    { id: "u_barber", username: "barber", email: "barber@tiyma.local" },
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
    seedDemoActivity(db);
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
  const pass = process.env.TIYMA_DEMO_PASSWORD || "TiymaDemo!1404";
  const userStmt = db.prepare("INSERT INTO users(id,name,phone,password_hash,platform_role,created_at) VALUES(?,?,?,?,?,?)");
  for (const [id, name, phone, role] of demoUsers) userStmt.run(id, name, phone, hashPassword(pass), role, now);
  db.prepare("INSERT INTO organizations(id,name,owner_user_id,settings_json,created_at) VALUES(?,?,?,?,?)").run("org_demo", "مجموعه تایما", "u_owner", JSON.stringify({ currency: "IRR", locale: "fa-IR", timezone: "Asia/Tehran" }), now);
  db.prepare("INSERT INTO salons(id,organization_id,name,settings_json,created_at) VALUES(?,?,?,?,?)").run("salon_demo", "org_demo", "سالن تایما", JSON.stringify({ approvalRequired: true, cancellationHours: 4, loyaltyPointPerToman: 0.001 }), now);
  db.prepare("INSERT INTO branches(id,salon_id,name,address,phone,chair_count,pricing_json,created_at) VALUES(?,?,?,?,?,?,?,?)").run("branch_tehran", "salon_demo", "تایما سعادت‌آباد", "تهران، سعادت‌آباد", "021-22345678", 6, "{}", now);
  db.prepare("INSERT INTO branches(id,salon_id,name,address,phone,chair_count,pricing_json,created_at) VALUES(?,?,?,?,?,?,?,?)").run("branch_vanak", "salon_demo", "تایما ونک", "تهران، ونک", "021-88776655", 4, "{}", now);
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
  seedDemoActivity(db);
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

/** Supplies useful, role-linked appointments when a development database was only partly seeded. */
function seedDemoActivity(db: any) {
  if (db.prepare("SELECT 1 FROM bookings WHERE organization_id='org_demo' LIMIT 1").get()) return;

  const client = db.prepare("SELECT id,name,phone FROM users WHERE id='u_client'").get();
  const barber = db.prepare("SELECT id FROM barbers WHERE id='b1'").get();
  const services = db.prepare("SELECT id,duration_min AS durationMin,base_price AS price FROM services WHERE id IN ('s1','s2','s3') ORDER BY id").all();
  const branch = db.prepare("SELECT id,salon_id AS salonId FROM branches WHERE id='branch_tehran'").get();
  if (!client || !barber || services.length < 3 || !branch) return;

  const clientCustomer = db.prepare("SELECT id FROM customers WHERE organization_id='org_demo' AND phone=?").get(client.phone);
  const clientCustomerId = clientCustomer?.id || "customer_demo_client";
  if (!clientCustomer) {
    db.prepare("INSERT INTO customers(id,organization_id,name,phone,source,preferences,created_at) VALUES(?,?,?,?,?,?,?)")
      .run(clientCustomerId, "org_demo", client.name, client.phone, "PERSONAL", "", isoNow());
  }

  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tehran" }).format(new Date());
  const [year, month, day] = today.split("-").map(Number);
  const dateAt = (offset: number) => {
    const date = new Date(Date.UTC(year, month - 1, day + offset));
    return date.toISOString().slice(0, 10);
  };
  const customerId = "customer_demo";
  const records = [
    { date: dateAt(-7), startMin: 600, serviceId: "s1", customerId: clientCustomerId, status: "DONE", source: "ONLINE" },
    { date: dateAt(-2), startMin: 660, serviceId: "s2", customerId, status: "DONE", source: "WALK_IN" },
    { date: dateAt(0), startMin: 1020, serviceId: "s3", customerId: clientCustomerId, status: "CONFIRMED", source: "ONLINE" },
    { date: dateAt(1), startMin: 630, serviceId: "s1", customerId: clientCustomerId, status: "PENDING", source: "ONLINE" },
    { date: dateAt(2), startMin: 675, serviceId: "s2", customerId, status: "CONFIRMED", source: "PERSONAL" },
    { date: dateAt(3), startMin: 720, serviceId: "s3", customerId, status: "PENDING", source: "WALK_IN" }
  ];
  const serviceById = new Map(services.map((service: any) => [service.id, service]));
  const insertBooking = db.prepare("INSERT INTO bookings(id,code,organization_id,salon_id,branch_id,barber_id,service_id,customer_id,booking_date,start_min,end_min,source,status,price,discount,paid,note,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)");
  const insertLedger = db.prepare("INSERT INTO ledger(id,organization_id,salon_id,branch_id,barber_id,booking_id,kind,amount,status,description,metadata_json,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)");

  records.forEach((record, index) => {
    const service = serviceById.get(record.serviceId) as { durationMin: number; price: number };
    const bookingId = `booking_demo_${String(index + 1).padStart(2, "0")}`;
    const code = `TY-DEMO-${String(index + 1).padStart(3, "0")}`;
    const paid = record.status === "DONE" ? service.price : 0;
    insertBooking.run(bookingId, code, "org_demo", branch.salonId, branch.id, barber.id, record.serviceId, record.customerId, record.date, record.startMin, record.startMin + service.durationMin, record.source, record.status, service.price, 0, paid, "Demo appointment", isoNow());
    if (paid > 0) {
      const metadata = JSON.stringify({ source: "PERSONAL", channel: record.source, serviceId: record.serviceId, demo: true });
      insertLedger.run(`ledger_${bookingId}_revenue`, "org_demo", branch.salonId, branch.id, barber.id, bookingId, "SERVICE_REVENUE", paid, "PAID", "Demo service revenue", metadata, isoNow());
      insertLedger.run(`ledger_${bookingId}_commission`, "org_demo", branch.salonId, branch.id, barber.id, bookingId, "BARBER_COMMISSION", Math.round(paid / 2), "DUE", "Demo barber commission", JSON.stringify({ percent: 50, demo: true }), isoNow());
    }
  });
}

/**
 * The database opens lazily on the first query instead of at module import.
 * This keeps `next build` from touching SQLite while Next.js collects route
 * metadata in parallel workers (the old eager open caused "database is locked").
 */
function getDatabase() {
  if (!globalDb.__tiymaDb) globalDb.__tiymaDb = createDatabase();
  return globalDb.__tiymaDb;
}

export const db: any = new Proxy(
  {},
  {
    get(_target, property) {
      const instance = getDatabase();
      const value = instance[property];
      return typeof value === "function" ? value.bind(instance) : value;
    },
    has(_target, property) {
      return property in getDatabase();
    }
  }
);
export const newId = uid;
export const nowIso = isoNow;
export const passwordHash = hashPassword;
export const passwordMatches = verifyPassword;
export function recordAudit(actor: string | null, action: string, entity: string, entityId: string, details: unknown = {}, organizationId: string | null = "org_demo", branchId: string | null = null) {
  db.prepare("INSERT INTO audit_log(id,organization_id,branch_id,actor_user_id,action,entity,entity_id,details_json,created_at) VALUES(?,?,?,?,?,?,?,?,?)")
    .run(uid("audit"), organizationId, branchId, actor, action, entity, entityId, JSON.stringify(details), isoNow());
}

export function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + 30 * 86400000).toISOString();
  db.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)").run(hashToken(token), userId, expires);
  return { token, expiresAt: expires };
}

export function deleteSession(token: string) {
  if (token) db.prepare("DELETE FROM sessions WHERE token_hash=?").run(hashToken(token));
}

export function deleteUserSessions(userId: string) {
  db.prepare("DELETE FROM sessions WHERE user_id=?").run(userId);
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
  const session = createSession(user.id);
  return { ...session, user: { id: user.id, name: user.name, phone: user.phone, email: user.email, username: user.username, role: user.platform_role } };
}
export function userFromRequest(request: Request) {
  const { token, viaCookie } = readSession(request);
  if (!token) return null;
  const user = db.prepare("SELECT u.id,u.name,u.phone,u.email,u.username,u.platform_role AS role,s.expires_at FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=?").get(hashToken(token));
  if (!user || user.expires_at <= isoNow()) return null;
  return {
    id: user.id as string,
    name: user.name as string,
    phone: user.phone as string,
    email: user.email as string | null,
    username: user.username as string | null,
    role: user.role as string,
    viaCookie
  };
}

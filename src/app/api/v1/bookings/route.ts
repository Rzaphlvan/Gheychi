import { db, newId, nowIso, recordAudit, userFromRequest } from "@/lib/platform-db";
import { calcCommission, ensureBranchScope, fail, getScope, json, normalizeDigits, parseBody, salonWorkingHours, todayTehran, validateDate } from "@/lib/platform-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date");
  const scope = getScope(request, ["SUPER_ADMIN", "ORG_OWNER", "SALON_MANAGER", "BARBER", "RECEPTIONIST", "ACCOUNTANT", "CLIENT"]);
  if (scope.response) return scope.response;
  const orgId = scope.orgId || "org_demo";
  const requestedBranch = searchParams.get("branchId");
  if (requestedBranch && !ensureBranchScope(scope, requestedBranch)) return fail("به این شعبه دسترسی ندارید.", 403);
  // Customers must see their complete booking history across all branches in their organization.
  // Staff views stay scoped to the selected/authorized branch.
  const branchId = scope.user.role === "CLIENT" ? null : requestedBranch || scope.branchId;
  const bookingId = searchParams.get("id");
  if (bookingId && scope.user.role === "BARBER" && !db.prepare("SELECT 1 FROM barbers WHERE user_id=? AND salon_id=?").get(scope.user.id, scope.salonId)) return fail("پروفایل آرایشگر پیدا نشد.", 403);
  const barberFilter = scope.user.role === "BARBER" ? db.prepare("SELECT id FROM barbers WHERE user_id=? AND salon_id=?").get(scope.user.id, scope.salonId)?.id : null;
  if (scope.user.role === "BARBER" && !barberFilter) return fail("پروفایل آرایشگر پیدا نشد.", 403);
  const clientFilter = scope.user.role === "CLIENT";
  const rows = db.prepare(`SELECT bk.id,bk.code,bk.booking_date AS date,bk.start_min AS startMin,bk.end_min AS endMin,bk.status,bk.price,bk.discount,bk.paid,bk.source,bk.refund_status AS refundStatus,bk.note,bk.service_id AS serviceId,s.name AS serviceName,bk.barber_id AS barberId,u.name AS barberName,bk.customer_id AS customerId,c.name AS customerName,c.phone FROM bookings bk JOIN services s ON s.id=bk.service_id JOIN barbers b ON b.id=bk.barber_id JOIN users u ON u.id=b.user_id JOIN customers c ON c.id=bk.customer_id WHERE bk.organization_id=?${date ? " AND bk.booking_date=?" : ""}${branchId ? " AND bk.branch_id=?" : ""}${bookingId ? " AND bk.id=?" : ""}${barberFilter ? " AND bk.barber_id=?" : ""}${clientFilter ? " AND c.phone=?" : ""} ORDER BY bk.booking_date,bk.start_min`).all(...[orgId, ...(date ? [date] : []), ...(branchId ? [branchId] : []), ...(bookingId ? [bookingId] : []), ...(barberFilter ? [barberFilter] : []), ...(clientFilter ? [scope.user.phone] : [])]);
  return json({ bookings: rows });
}

export async function POST(request: Request) {
  try {
    const body = await parseBody<any>(request);
    const user = userFromRequest(request);
    const orgId = String(body.organizationId || request.headers.get("x-organization-id") || "org_demo");
    const salonId = String(body.salonId || request.headers.get("x-salon-id") || "salon_demo");
    const branchId = String(body.branchId || request.headers.get("x-branch-id") || "branch_tehran");
    const barberId = String(body.barberId || "b1");
    const serviceId = String(body.serviceId || "");
    const date = String(body.date || "");
    const startMin = Number(normalizeDigits(String(body.startMin ?? "")));
    const source = ["WALK_IN", "PERSONAL", "REFERRAL", "ONLINE"].includes(body.source) ? body.source : "ONLINE";
    let bookingScope: ReturnType<typeof getScope> | null = null;
    if (source === "ONLINE") {
      if (!user) return fail("برای رزرو آنلاین وارد حساب مشتری شوید.", 401);
      bookingScope = getScope(request, ["CLIENT"]);
      if (bookingScope.response) return bookingScope.response;
      if (bookingScope.orgId !== orgId || bookingScope.salonId !== salonId) return fail("مجموعه رزرو با حساب شما هم‌خوانی ندارد.", 403);
    } else {
      if (!user) return fail("ثبت نوبت حضوری فقط برای کارکنان مجاز است.", 401);
      const allowedRoles = source === "WALK_IN" ? ["SUPER_ADMIN", "ORG_OWNER", "SALON_MANAGER", "RECEPTIONIST"] : ["SUPER_ADMIN", "ORG_OWNER", "SALON_MANAGER", "BARBER", "RECEPTIONIST"];
      bookingScope = getScope(request, allowedRoles);
      if (bookingScope.response) return bookingScope.response;
      if (bookingScope.orgId !== orgId || bookingScope.salonId !== salonId || !ensureBranchScope(bookingScope, branchId)) return fail("به این شعبه دسترسی ندارید.", 403);
      if (source === "PERSONAL" && bookingScope.user.role === "BARBER" && !db.prepare("SELECT 1 FROM barbers WHERE id=? AND user_id=? AND salon_id=?").get(barberId, user.id, salonId)) return fail("فقط برای مشتریان خودتان نوبت شخصی ثبت کنید.", 403);
    }
    const branch = db.prepare("SELECT b.id,b.salon_id AS salonId,b.is_open AS isOpen,s.organization_id AS organizationId,s.settings_json AS settings FROM branches b JOIN salons s ON s.id=b.salon_id WHERE b.id=? AND b.salon_id=? AND s.organization_id=?").get(branchId, salonId, orgId);
    if (!branch || !branch.isOpen) return fail("شعبه انتخاب‌شده فعال نیست.", 404);
    if (user) {
      const owner = db.prepare("SELECT 1 FROM organizations WHERE id=? AND owner_user_id=?").get(orgId, user.id);
      const member = db.prepare("SELECT 1 FROM memberships WHERE user_id=? AND organization_id=? AND active=1 AND (salon_id IS NULL OR salon_id=?) AND (branch_id IS NULL OR branch_id=?)").get(user.id, orgId, salonId, branchId);
      if (!owner && !member && source !== "ONLINE") return fail("به این مجموعه دسترسی ندارید.", 403);
      if (source === "ONLINE" && member && ["BARBER", "RECEPTIONIST", "ACCOUNTANT", "SALON_MANAGER", "ORG_OWNER"].some((role) => db.prepare("SELECT 1 FROM memberships WHERE user_id=? AND organization_id=? AND role=? AND active=1").get(user.id, orgId, role))) return fail("ثبت رزرو مشتری با حساب کارکنان مجاز نیست.", 403);
    }
    if (!validateDate(date) || date < todayTehran()) return fail("تاریخ رزرو معتبر نیست.");
    if (!Number.isInteger(startMin) || startMin < 0 || startMin >= 1440) return fail("زمان شروع معتبر نیست.");
    const service = db.prepare("SELECT id,duration_min AS durationMin,base_price AS basePrice,name FROM services WHERE id=? AND salon_id=? AND active=1").get(serviceId, salonId);
    const barber = db.prepare("SELECT b.id,b.user_id AS userId FROM barbers b JOIN users u ON u.id=b.user_id WHERE b.id=? AND b.salon_id=? AND b.active=1").get(barberId, salonId);
    if (!service || !barber) return fail("خدمت یا آرایشگر انتخاب‌شده در دسترس نیست.");
    const duration = Number(service.durationMin);
    const endMin = startMin + duration;
    if (endMin > 1440) return fail("زمان خدمت از پایان روز عبور می‌کند.");
    const weekday = (new Date(`${date}T12:00:00Z`).getUTCDay() + 1) % 7;
    const salonHoursRow = db.prepare("SELECT settings_json AS settings FROM salons WHERE id=?").get(salonId);
    const salonDay = salonWorkingHours(salonHoursRow?.settings)[String(weekday)];
    if (!salonDay.open) return fail("آرایشگاه در این روز تعطیل است.");
    const shift = db.prepare("SELECT start_min AS startMin,end_min AS endMin FROM work_schedules WHERE barber_id=? AND branch_id=? AND weekday=? AND active=1").get(barberId, branchId, weekday);
    const tehranNow = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tehran", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
    const currentTehranMinute = Number(tehranNow.find((part) => part.type === "hour")?.value || 0) * 60 + Number(tehranNow.find((part) => part.type === "minute")?.value || 0);
    if (date === todayTehran() && startMin <= currentTehranMinute) return fail("زمان رزرو باید در آینده باشد.", 409);
    const fitsWorkingWindow = salonDay.intervals.some((interval) => startMin >= Math.max(Number(shift?.startMin ?? 1440), interval.startMin) && endMin <= Math.min(Number(shift?.endMin ?? 0), interval.endMin));
    if (!shift || !fitsWorkingWindow) return fail("این زمان خارج از ساعت کاری آرایشگاه، زمان استراحت یا برنامه آرایشگر است.");
    const holiday = db.prepare("SELECT title FROM holidays WHERE holiday_date=? AND (shared=1 OR organization_id=? OR branch_id=?) LIMIT 1").get(date, orgId, branchId);
    if (holiday) return fail(`سالن در این تاریخ تعطیل است: ${holiday.title}`);
    const leave = db.prepare("SELECT 1 FROM leaves WHERE barber_id=? AND branch_id=? AND leave_date=? AND status='APPROVED' AND start_min<? AND end_min>? LIMIT 1").get(barberId, branchId, date, endMin, startMin);
    if (leave) return fail("آرایشگر در این بازه مرخصی است.");
    const overlap = db.prepare("SELECT 1 FROM bookings WHERE branch_id=? AND barber_id=? AND booking_date=? AND status NOT IN ('CANCELED','CANCELLED','NO_SHOW') AND start_min<? AND end_min>? LIMIT 1").get(branchId, barberId, date, endMin, startMin);
    if (overlap) return fail("این زمان به‌تازگی رزرو شده؛ زمان دیگری انتخاب کنید.", 409);
    const barberPrice = db.prepare("SELECT price FROM service_prices WHERE service_id=? AND branch_id=? AND barber_id=?").get(serviceId, branchId, barberId);
    const branchPrice = barberPrice || db.prepare("SELECT price FROM service_prices WHERE service_id=? AND branch_id=? AND barber_id IS NULL").get(serviceId, branchId);
    const price = Math.max(0, Number(branchPrice?.price ?? service.basePrice));
    const couponCode = normalizeDigits(String(body.couponCode || "").trim()).toUpperCase();
    let coupon: any = null;
    if (couponCode) {
      coupon = db.prepare("SELECT id,kind,value,expires_at AS expiresAt,used_count AS usedCount FROM coupons WHERE organization_id=? AND code=? AND active=1").get(orgId, couponCode);
      if (!coupon || (coupon.expiresAt && coupon.expiresAt < date)) return fail("کد تخفیف معتبر یا فعال نیست.", 400);
      const maxUsage = Number(db.prepare("SELECT json_extract(settings_json,'$.maxCouponUses') AS maxUses FROM organizations WHERE id=?").get(orgId)?.maxUses || 0);
      if (maxUsage > 0 && Number(coupon.usedCount) >= maxUsage) return fail("ظرفیت استفاده از این کد تخفیف تکمیل شده است.", 409);
      if ((coupon.kind === "PERCENT" && (Number(coupon.value) < 0 || Number(coupon.value) > 100)) || (coupon.kind !== "PERCENT" && Number(coupon.value) < 0)) return fail("مقدار کد تخفیف معتبر نیست.", 400);
    }
    const couponDiscount = coupon ? (coupon.kind === "PERCENT" ? Math.round(price * Number(coupon.value) / 100) : Number(coupon.value)) : 0;
    const manualDiscount = Math.max(0, Number(body.discount) || 0);
    if (source === "ONLINE" && manualDiscount > 0) return fail("تخفیف رزرو آنلاین باید از کد تخفیف معتبر استفاده کند.", 403);
    const discount = Math.min(price, couponDiscount + manualDiscount);
    const customerName = String(body.customerName || "").trim();
    const phone = normalizeDigits(String(body.phone || body.customerPhone || "").trim());
    if (customerName.length < 2 || !/^\+?\d{10,15}$/.test(phone)) return fail("نام و شماره همراه معتبر مشتری الزامی است.");
    const now = nowIso();
    const code = `GH-${Math.floor(100000 + Math.random() * 900000)}`;
    db.exec("BEGIN IMMEDIATE");
    try {
      // Repeat overlap check while holding an immediate write transaction to prevent concurrent double booking.
      const raced = db.prepare("SELECT 1 FROM bookings WHERE branch_id=? AND barber_id=? AND booking_date=? AND status NOT IN ('CANCELED','CANCELLED','NO_SHOW') AND start_min<? AND end_min>? LIMIT 1").get(branchId, barberId, date, endMin, startMin);
      if (raced) { db.exec("ROLLBACK"); return fail("این زمان به‌تازگی رزرو شده؛ زمان دیگری انتخاب کنید.", 409); }
      const existingCustomer = db.prepare("SELECT id,phone FROM customers WHERE organization_id=? AND phone=?").get(orgId, phone);
      if (user && source === "ONLINE" && phone !== user.phone) { db.exec("ROLLBACK"); return fail("رزرو فقط برای شماره موبایل حساب واردشده مجاز است.", 403); }
      if (user && source === "ONLINE" && existingCustomer && existingCustomer.phone !== user.phone) { db.exec("ROLLBACK"); return fail("به پرونده این مشتری دسترسی ندارید.", 403); }
      const customerId = existingCustomer?.id || newId("customer");
      if (!existingCustomer) db.prepare("INSERT INTO customers(id,organization_id,name,phone,source,preferences,created_at) VALUES(?,?,?,?,?,?,?)").run(customerId, orgId, customerName, phone, String(body.customerSource || (source === "ONLINE" ? "PERSONAL" : source)), String(body.preferences || ""), now);
      else db.prepare("UPDATE customers SET name=?,preferences=CASE WHEN ?='' THEN preferences ELSE ? END WHERE id=?").run(customerName, String(body.preferences || ""), String(body.preferences || ""), customerId);
      const bookingId = newId("booking");
      const status = "PENDING";
      if (coupon) {
        const consumed = db.prepare("UPDATE coupons SET used_count=COALESCE(used_count,0)+1 WHERE id=? AND active=1 AND (expires_at IS NULL OR expires_at>=?) AND used_count=?").run(coupon.id, date, coupon.usedCount);
        if (Number(consumed.changes) !== 1) { db.exec("ROLLBACK"); return fail("ظرفیت کد تخفیف هم‌زمان تکمیل شده است.", 409); }
      }
      db.prepare("INSERT INTO bookings(id,code,organization_id,salon_id,branch_id,barber_id,service_id,customer_id,booking_date,start_min,end_min,source,status,price,discount,paid,note,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").run(bookingId, code, orgId, salonId, branchId, barberId, serviceId, customerId, date, startMin, endMin, source, status, price, discount, 0, String(body.note || ""), now);
      recordAudit(user?.id || null, "CREATE", "booking", bookingId, { code, source, status, couponCode: coupon?.id || null }, orgId, branchId);
      db.exec("COMMIT");
      return json({ booking: { id: bookingId, code, date, startMin, endMin, status, serviceName: service.name, barberId, customerId, customerName, price, discount, source } }, 201);
    } catch (error) { db.exec("ROLLBACK"); throw error; }
  } catch (error) {
    console.error("booking create failed", error);
    return fail("رزرو ثبت نشد؛ اطلاعات را بررسی و دوباره تلاش کنید.", 500);
  }
}

export async function PATCH(request: Request) {
  const user = userFromRequest(request);
  if (!user) return fail("برای مدیریت نوبت وارد حساب شوید.", 401);
  const body = await parseBody<any>(request).catch(() => null);
  const requestedStatus = body?.status ? String(body.status) : null;
  const refundStatus = body?.refundStatus ? String(body.refundStatus) : null;
  if (!body?.id || (!requestedStatus && !refundStatus)) return fail("شناسه نوبت و تغییر موردنظر الزامی است.");
  const allowed = ["PENDING", "CONFIRMED", "IN_CHAIR", "DONE", "CANCELED", "NO_SHOW"];
  if (requestedStatus && !allowed.includes(requestedStatus)) return fail("وضعیت نوبت معتبر نیست.");
  if (refundStatus && !["PENDING", "REFUNDED", "REJECTED"].includes(refundStatus)) return fail("وضعیت بازپرداخت معتبر نیست.");
  const booking = db.prepare("SELECT * FROM bookings WHERE id=?").get(body.id);
  if (!booking) return fail("نوبت پیدا نشد.", 404);
  const membership = db.prepare("SELECT role FROM memberships WHERE user_id=? AND organization_id=? AND active=1 AND (salon_id IS NULL OR salon_id=?) AND (branch_id IS NULL OR branch_id=?) ORDER BY branch_id IS NOT NULL DESC LIMIT 1").get(user.id, booking.organization_id, db.prepare("SELECT salon_id FROM branches WHERE id=?").get(booking.branch_id)?.salon_id, booking.branch_id);
  const ownsOrg = db.prepare("SELECT 1 FROM organizations WHERE id=? AND owner_user_id=?").get(booking.organization_id, user.id);
  if (!ownsOrg && user.role !== "SUPER_ADMIN" && !membership) return fail("به این نوبت دسترسی ندارید.", 403);
  const effectiveRole = user.role === "SUPER_ADMIN" ? "SUPER_ADMIN" : ownsOrg ? "ORG_OWNER" : membership?.role;
  const staffRoles = ["SUPER_ADMIN", "ORG_OWNER", "SALON_MANAGER", "BARBER", "RECEPTIONIST"];
  const financeRoles = ["SUPER_ADMIN", "ORG_OWNER", "SALON_MANAGER", "ACCOUNTANT"];
  if (effectiveRole === "BARBER" && !db.prepare("SELECT 1 FROM barbers WHERE user_id=? AND id=?").get(user.id, booking.barber_id)) return fail("شما فقط می‌توانید نوبت‌های خودتان را مدیریت کنید.", 403);
  if (effectiveRole === "CLIENT" && !db.prepare("SELECT 1 FROM customers WHERE id=? AND phone=?").get(booking.customer_id, user.phone)) return fail("این نوبت متعلق به حساب شما نیست.", 403);
  if (!staffRoles.includes(effectiveRole) && effectiveRole !== "CLIENT" && !financeRoles.includes(effectiveRole)) return fail("به این نوبت دسترسی ندارید.", 403);
  if (requestedStatus === "CANCELED" && !staffRoles.includes(effectiveRole) && effectiveRole !== "CLIENT") return fail("دسترسی لغو نوبت ندارید.", 403);
  if (requestedStatus === "CANCELED" && effectiveRole === "CLIENT" && booking.status === "IN_CHAIR") return fail("لغو نوبت پس از شروع خدمت امکان‌پذیر نیست.", 409);
  if (refundStatus && booking.refund_status !== "PENDING") return fail("درخواستی برای بازپرداخت در انتظار رسیدگی نیست.", 409);
  if (requestedStatus) {
    const allowedTransitions: Record<string, string[]> = { PENDING: ["CONFIRMED", "CANCELED"], CONFIRMED: ["IN_CHAIR", "CANCELED", "NO_SHOW"], IN_CHAIR: ["DONE", "CANCELED"], DONE: [], CANCELED: [], NO_SHOW: [] };
    if (!allowedTransitions[booking.status]?.includes(requestedStatus)) return fail("این تغییر وضعیت مجاز نیست.", 409);
    if (effectiveRole === "CLIENT" && requestedStatus !== "CANCELED") return fail("مشتری فقط می‌تواند نوبت خود را لغو کند.", 403);
    if (requestedStatus !== "CANCELED" && !staffRoles.includes(effectiveRole)) return fail("دسترسی تغییر وضعیت ندارید.", 403);
    if (requestedStatus === "DONE" && !["SUPER_ADMIN", "ORG_OWNER", "SALON_MANAGER", "RECEPTIONIST", "BARBER"].includes(effectiveRole)) return fail("دسترسی ثبت پایان خدمت ندارید.", 403);
  }
  if (refundStatus && !financeRoles.includes(effectiveRole)) return fail("دسترسی بازپرداخت ندارید.", 403);
  if (refundStatus && booking.refund_status === "REFUNDED") return fail("این نوبت قبلاً بازپرداخت شده است.", 409);
  if (refundStatus && booking.status !== "CANCELED" && requestedStatus !== "CANCELED") return fail("بازپرداخت فقط برای نوبت لغوشده ممکن است.", 409);
  if (refundStatus === "REFUNDED" && Number(booking.paid) <= 0) return fail("برای این نوبت پرداختی ثبت نشده است.", 409);
  if (requestedStatus === "CANCELED" && effectiveRole === "CLIENT") {
    const settings = db.prepare("SELECT settings_json AS settings FROM salons WHERE id=?").get(booking.salon_id);
    const cancellationHours = Math.max(0, Number(JSON.parse(settings?.settings || "{}").cancellationHours ?? 4));
    const startAt = new Date(`${booking.booking_date}T${String(Math.floor(booking.start_min / 60)).padStart(2,"0")}:${String(booking.start_min % 60).padStart(2,"0")}:00+03:30`).getTime();
    if (startAt - Date.now() < cancellationHours * 3600000) return fail(`لغو نوبت باید دست‌کم ${cancellationHours} ساعت پیش از شروع انجام شود.`, 409);
  }
  const now = nowIso();
  db.exec("BEGIN IMMEDIATE");
  try {
    const current = db.prepare("SELECT status,refund_status FROM bookings WHERE id=?").get(body.id);
    if (!current || current.status !== booking.status || (refundStatus && current.refund_status !== booking.refund_status)) { db.exec("ROLLBACK"); return fail("نوبت هم‌زمان تغییر کرده است؛ فهرست را تازه‌سازی کنید.", 409); }
    if (requestedStatus && !({ PENDING: ["CONFIRMED", "CANCELED"], CONFIRMED: ["IN_CHAIR", "CANCELED", "NO_SHOW"], IN_CHAIR: ["DONE", "CANCELED"], DONE: [], CANCELED: [], NO_SHOW: [] } as Record<string, string[]>)[current.status]?.includes(requestedStatus)) { db.exec("ROLLBACK"); return fail("این تغییر وضعیت مجاز نیست.", 409); }
    if (refundStatus && current.refund_status === "REFUNDED") { db.exec("ROLLBACK"); return fail("این نوبت قبلاً بازپرداخت شده است.", 409); }
    if (requestedStatus) db.prepare("UPDATE bookings SET status=?,paid=CASE WHEN ?='DONE' THEN price-discount ELSE paid END,refund_status=CASE WHEN ?='CANCELED' AND paid>0 THEN 'PENDING' ELSE refund_status END WHERE id=?").run(requestedStatus, requestedStatus, requestedStatus, body.id);
    if (requestedStatus === "DONE") {
      if (db.prepare("SELECT 1 FROM ledger WHERE booking_id=? AND kind='SERVICE_REVENUE'").get(body.id)) { db.exec("ROLLBACK"); return fail("درآمد این نوبت قبلاً ثبت شده است.", 409); }
      const contract = db.prepare("SELECT terms_json AS terms,model FROM contracts WHERE barber_id=? AND branch_id=? AND valid_from<=? AND (valid_until IS NULL OR valid_until>=?) AND status IN ('ACTIVE','RENEWED') ORDER BY valid_from DESC LIMIT 1").get(booking.barber_id, booking.branch_id, booking.booking_date, booking.booking_date);
      const terms = contract ? JSON.parse(contract.terms) : { barberPercent: 50 };
      const paid = Number(booking.price) - Number(booking.discount);
      const prior = Number(db.prepare("SELECT COALESCE(SUM(amount),0) AS total FROM ledger WHERE barber_id=? AND kind='SERVICE_REVENUE'").get(booking.barber_id)?.total || 0);
      const customerSource = db.prepare("SELECT source FROM customers WHERE id=?").get(booking.customer_id)?.source || booking.source;
      const commission = contract?.model === "FIXED_RENT" ? 0 : calcCommission(paid, customerSource, booking.service_id, terms, prior);
      const income = db.prepare("SELECT id,salon_id AS salonId FROM bookings WHERE id=?").get(body.id);
      db.prepare("INSERT INTO ledger(id,organization_id,salon_id,branch_id,barber_id,booking_id,kind,amount,status,description,metadata_json,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)").run(newId("ledger"), booking.organization_id, income.salonId, booking.branch_id, booking.barber_id, body.id, "SERVICE_REVENUE", paid, "PAID", "درآمد خدمت", JSON.stringify({ source: customerSource, channel: booking.source, serviceId: booking.service_id }), now);
      if (commission > 0) db.prepare("INSERT INTO ledger(id,organization_id,salon_id,branch_id,barber_id,booking_id,kind,amount,status,description,metadata_json,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)").run(newId("ledger"), booking.organization_id, income.salonId, booking.branch_id, booking.barber_id, body.id, "BARBER_COMMISSION", commission, "DUE", "پورسانت خدمت", JSON.stringify({ percent: paid ? Math.round(commission * 100 / paid) : 0 }), now);
      const points = Math.floor(paid / 10000);
      db.prepare("UPDATE customers SET points=points+? WHERE id=?").run(points, booking.customer_id);
    }
    if (requestedStatus === "CANCELED" && Number(booking.paid) > 0) db.prepare("UPDATE ledger SET status='REFUND_DUE' WHERE booking_id=? AND kind='SERVICE_REVENUE'").run(body.id);
    if (refundStatus) {
      db.prepare("UPDATE bookings SET refund_status=? WHERE id=? AND status='CANCELED'").run(refundStatus, body.id);
      if (refundStatus === "REFUNDED") db.prepare("UPDATE ledger SET status='REFUNDED' WHERE booking_id=? AND kind='SERVICE_REVENUE'").run(body.id);
      if (refundStatus === "REJECTED") db.prepare("UPDATE ledger SET status='PAID' WHERE booking_id=? AND kind='SERVICE_REVENUE' AND status='REFUND_DUE'").run(body.id);
    }
    recordAudit(user.id, "STATUS", "booking", body.id, { from: booking.status, to: requestedStatus || booking.status, refundStatus }, booking.organization_id, booking.branch_id);
    db.exec("COMMIT");
    return json({ ok: true });
  } catch (error) { db.exec("ROLLBACK"); console.error("booking status update failed", error); return fail("به‌روزرسانی نوبت انجام نشد.", 500); }
}

import { db, newId, nowIso, recordAudit, userFromRequest } from "@/lib/platform-db";
import { calcCommission, ensureBranchScope, fail, getScope, json, normalizeDigits, parseBody, salonWorkingHours, todayTehran, validateDate } from "@/lib/platform-api";
import { can } from "@/lib/permissions";
import { bookingMessage, sendSms } from "@/lib/notifications";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ACTIVE_STATUSES = ["PENDING", "CONFIRMED", "IN_CHAIR", "DONE"];
const TRANSITIONS: Record<string, string[]> = {
  PENDING: ["CONFIRMED", "CANCELED"],
  CONFIRMED: ["IN_CHAIR", "CANCELED", "NO_SHOW"],
  IN_CHAIR: ["DONE", "CANCELED"],
  DONE: [],
  CANCELED: [],
  NO_SHOW: []
};

function jalali(date: string) {
  return new Intl.DateTimeFormat("fa-IR", { dateStyle: "full", timeZone: "Asia/Tehran" }).format(new Date(`${date}T12:00:00+03:30`));
}

function minuteLabel(minute: number) {
  return `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
}

async function notifyCustomer(input: { orgId: string; bookingId: string; phone: string; event: "CREATED" | "CONFIRMED" | "CANCELED" | "DONE"; customerName: string; date: string; startMin: number; serviceName: string; barberName: string; code: string }) {
  const text = bookingMessage({
    event: input.event,
    customerName: input.customerName,
    date: jalali(input.date),
    time: minuteLabel(input.startMin),
    serviceName: input.serviceName,
    barberName: input.barberName,
    code: input.code
  });
  const result = await sendSms(input.phone, text).catch((error) => ({ ok: false, provider: "none" as const, error: String(error) }));
  try {
    db.prepare("INSERT INTO notifications(id,organization_id,booking_id,channel,phone,event,text,status,provider,error,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)")
      .run(newId("notify"), input.orgId, input.bookingId, "SMS", input.phone, input.event, text, result.ok ? "SENT" : "FAILED", result.provider, result.error || null, nowIso());
  } catch (error) {
    console.error("notification log failed", error);
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date");
  const scope = getScope(request);
  if (scope.response) return scope.response;
  if (!can(scope.user.role, scope.user.capabilities, "booking.view")) return fail("دسترسی کافی ندارید.", 403);

  const requestedBranch = searchParams.get("branchId");
  if (requestedBranch && !ensureBranchScope(scope, requestedBranch)) return fail("به این شعبه دسترسی ندارید.", 403);

  const isClient = scope.user.role === "CLIENT";
  const onlyMine = searchParams.get("mine") === "1" && scope.barberId;
  const branchId = isClient ? null : requestedBranch || scope.branchId;

  if (!isClient && scope.user.role === "BARBER" && !scope.barberId) return fail("پروفایل آرایشگر پیدا نشد.", 403);

  const bookingId = searchParams.get("id");
  const clauses = ["bk.organization_id=?"];
  const params: any[] = [scope.orgId];
  if (date) { clauses.push("bk.booking_date=?"); params.push(date); }
  if (branchId) { clauses.push("bk.branch_id=?"); params.push(branchId); }
  if (bookingId) { clauses.push("bk.id=?"); params.push(bookingId); }
  if (isClient) { clauses.push("c.phone=?"); params.push(scope.user.phone); }
  const barberFilter = onlyMine ? scope.barberId : scope.user.role === "BARBER" ? scope.barberId : null;
  if (barberFilter) { clauses.push("bk.barber_id=?"); params.push(barberFilter); }
  if (!isClient && scope.salonId) { clauses.push("bk.salon_id=?"); params.push(scope.salonId); }

  const rows = db.prepare(`SELECT bk.id,bk.code,bk.booking_date AS date,bk.start_min AS startMin,bk.end_min AS endMin,bk.status,bk.price,bk.discount,bk.paid,bk.payment_method AS paymentMethod,bk.source,bk.refund_status AS refundStatus,bk.note,bk.checked_in_at AS checkedInAt,bk.started_at AS startedAt,bk.completed_at AS completedAt,bk.service_id AS serviceId,s.name AS serviceName,bk.barber_id AS barberId,u.name AS barberName,bk.customer_id AS customerId,bk.branch_id AS branchId,c.name AS customerName,c.phone FROM bookings bk JOIN services s ON s.id=bk.service_id JOIN barbers b ON b.id=bk.barber_id JOIN users u ON u.id=b.user_id JOIN customers c ON c.id=bk.customer_id WHERE ${clauses.join(" AND ")} ORDER BY bk.booking_date,bk.start_min`).all(...params);

  if (bookingId && !rows.length) return fail("نوبت پیدا نشد.", 404);
  return json({ bookings: rows });
}

export async function POST(request: Request) {
  try {
    const body = await parseBody<any>(request);
    const actor = userFromRequest(request);
    const source = ["WALK_IN", "PERSONAL", "REFERRAL", "ONLINE"].includes(body.source) ? String(body.source) : "ONLINE";
    const serviceId = String(body.serviceId || "");
    const barberId = String(body.barberId || "");
    const date = String(body.date || "");
    const startMin = Number(normalizeDigits(String(body.startMin ?? "")));
    const branchId = String(body.branchId || "");

    if (!branchId) return fail("شعبه انتخاب نشده است.", 400);
    const branch = db.prepare("SELECT b.id,b.salon_id AS salonId,b.chair_count AS chairCount,b.is_open AS isOpen,s.organization_id AS orgId,s.settings_json AS settings FROM branches b JOIN salons s ON s.id=b.salon_id WHERE b.id=?").get(branchId);
    if (!branch) return fail("شعبه پیدا نشد.", 404);
    const { orgId, salonId } = branch;

    let scope: Awaited<ReturnType<typeof getScope>> | null = null;
    if (source === "ONLINE" && !actor) {
      const limit = rateLimit(clientKey(request, "public-booking"), 12, 60 * 60 * 1000);
      if (!limit.ok) return fail("تعداد رزرو از این دستگاه زیاد بود. کمی بعد تلاش کنید.", 429);
      if (body.guest !== true) return fail("برای رزرو آنلاین وارد حساب مشتری شوید.", 401);
    } else {
      if (!actor) return fail("ثبت نوبت حضوری فقط برای کارکنان مجاز است.", 401);
      scope = getScope(request);
      if (scope.response) return scope.response;
      if (scope.orgId !== orgId || scope.salonId !== salonId) return fail("به این مجموعه دسترسی ندارید.", 403);
      if (!ensureBranchScope(scope, branchId)) return fail("به این شعبه دسترسی ندارید.", 403);
      if (!can(scope.user.role, scope.user.capabilities, "booking.create")) return fail("دسترسی ثبت نوبت ندارید.", 403);
      if (scope.user.role === "BARBER") {
        if (source !== "PERSONAL") return fail("آرایشگر فقط می‌تواند برای مشتری خودش نوبت شخصی ثبت کند.", 403);
        if (scope.barberId !== barberId) return fail("فقط برای صندلی خودتان نوبت ثبت کنید.", 403);
      }
      if (source === "ONLINE" && ["BARBER", "RECEPTIONIST", "ACCOUNTANT", "SALON_MANAGER", "ORG_OWNER"].includes(scope.user.role)) {
        return fail("ثبت رزرو مشتری با حساب کارکنان مجاز نیست.", 403);
      }
    }

    if (!branch.isOpen) return fail("شعبه انتخاب‌شده فعال نیست.", 404);
    if (!validateDate(date) || date < todayTehran()) return fail("تاریخ رزرو معتبر نیست.");
    if (!Number.isInteger(startMin) || startMin < 0 || startMin >= 1440) return fail("زمان شروع معتبر نیست.");

    const service = db.prepare("SELECT id,duration_min AS durationMin,base_price AS basePrice,name FROM services WHERE id=? AND salon_id=? AND active=1").get(serviceId, salonId);
    const barber = db.prepare("SELECT b.id,b.user_id AS userId,b.salon_id AS salonId FROM barbers b JOIN users u ON u.id=b.user_id WHERE b.id=? AND b.salon_id=? AND b.active=1 AND b.is_public=1").get(barberId, salonId);
    if (!service || !barber) return fail("خدمت یا آرایشگر انتخاب‌شده در دسترس نیست.");

    const duration = Number(service.durationMin);
    const endMin = startMin + duration;
    if (endMin > 1440) return fail("زمان خدمت از پایان روز عبور می‌کند.");

    const weekday = (new Date(`${date}T12:00:00Z`).getUTCDay() + 1) % 7;
    const salonDay = salonWorkingHours(branch.settings)[String(weekday)];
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

    const overlap = db.prepare("SELECT 1 FROM bookings WHERE branch_id=? AND barber_id=? AND booking_date=? AND status NOT IN ('CANCELED','NO_SHOW') AND start_min<? AND end_min>? LIMIT 1").get(branchId, barberId, date, endMin, startMin);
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
    if (source === "ONLINE" && actor && scope && scope.user.role === "CLIENT" && phone !== scope.user.phone) {
      return fail("رزرو فقط برای شماره موبایل حساب وارد‌شده مجاز است.", 403);
    }

    const now = nowIso();
    const code = `GH-${Math.floor(100000 + Math.random() * 900000)}`;
    db.exec("BEGIN IMMEDIATE");
    try {
      const raced = db.prepare("SELECT 1 FROM bookings WHERE branch_id=? AND barber_id=? AND booking_date=? AND status NOT IN ('CANCELED','NO_SHOW') AND start_min<? AND end_min>? LIMIT 1").get(branchId, barberId, date, endMin, startMin);
      if (raced) { db.exec("ROLLBACK"); return fail("این زمان به‌تازگی رزرو شده؛ زمان دیگری انتخاب کنید.", 409); }
      const seated = db.prepare(`SELECT COUNT(*) AS total FROM bookings WHERE branch_id=? AND booking_date=? AND status IN (${ACTIVE_STATUSES.map(() => "?").join(",")}) AND start_min<? AND end_min>?`).get(branchId, date, ...ACTIVE_STATUSES, startMin, endMin);
      if (Number(seated?.total || 0) >= Math.max(1, Number(branch.chairCount))) {
        db.exec("ROLLBACK");
        return fail("همه صندلی‌های این شعبه در این بازه پر است.", 409);
      }
      const existingCustomer = db.prepare("SELECT id,phone FROM customers WHERE organization_id=? AND phone=?").get(orgId, phone);
      if (actor && scope && source === "ONLINE" && existingCustomer && existingCustomer.phone !== scope.user.phone) {
        db.exec("ROLLBACK");
        return fail("به پرونده این مشتری دسترسی ندارید.", 403);
      }
      const customerId = existingCustomer?.id || newId("customer");
      if (!existingCustomer) db.prepare("INSERT INTO customers(id,organization_id,name,phone,source,preferences,created_at) VALUES(?,?,?,?,?,?,?)").run(customerId, orgId, customerName, phone, String(body.customerSource || (source === "ONLINE" ? "PERSONAL" : source)), String(body.preferences || ""), now);
      else db.prepare("UPDATE customers SET name=?,preferences=CASE WHEN ?='' THEN preferences ELSE ? END WHERE id=?").run(customerName, String(body.preferences || ""), String(body.preferences || ""), customerId);
      const bookingId = newId("booking");
      const status = "PENDING";
      if (coupon) {
        const consumed = db.prepare("UPDATE coupons SET used_count=COALESCE(used_count,0)+1 WHERE id=? AND active=1 AND (expires_at IS NULL OR expires_at>=?) AND used_count=?").run(coupon.id, date, coupon.usedCount);
        if (Number(consumed.changes) !== 1) { db.exec("ROLLBACK"); return fail("ظرفیت کد تخفیف هم‌زمان تکمیل شده است.", 409); }
      }
      db.prepare("INSERT INTO bookings(id,code,organization_id,salon_id,branch_id,barber_id,service_id,customer_id,booking_date,start_min,end_min,source,status,price,discount,paid,note,payment_method,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
        .run(bookingId, code, orgId, salonId, branchId, barberId, serviceId, customerId, date, startMin, endMin, source, status, price, discount, 0, String(body.note || ""), source === "ONLINE" ? "ONLINE" : "CASH", now);
      recordAudit(actor?.id || null, "CREATE", "booking", bookingId, { code, source, status, couponCode: coupon?.id || null }, orgId, branchId);
      db.exec("COMMIT");

      const barberName = db.prepare("SELECT u.name FROM barbers b JOIN users u ON u.id=b.user_id WHERE b.id=?").get(barberId)?.name || "";
      void notifyCustomer({ orgId, bookingId, phone, event: "CREATED", customerName, date, startMin, serviceName: service.name, barberName, code });

      return json({ booking: { id: bookingId, code, date, startMin, endMin, status, serviceName: service.name, barberId, customerId, customerName, price, discount, source } }, 201);
    } catch (error) { db.exec("ROLLBACK"); throw error; }
  } catch (error) {
    console.error("booking create failed", error);
    return fail("رزرو ثبت نشد؛ اطلاعات را بررسی و دوباره تلاش کنید.", 500);
  }
}

export async function PATCH(request: Request) {
  const scope = getScope(request);
  if (scope.response) return scope.response;
  const body = await parseBody<any>(request).catch(() => null);
  const requestedStatus = body?.status ? String(body.status) : null;
  const refundStatus = body?.refundStatus ? String(body.refundStatus) : null;
  const action = body?.action ? String(body.action) : "";
  const paymentMethod = body?.paymentMethod ? String(body.paymentMethod) : null;
  if (!body?.id || (!requestedStatus && !refundStatus && !action && !paymentMethod)) return fail("شناسه نوبت و تغییر موردنظر الزامی است.");

  const allowed = ["PENDING", "CONFIRMED", "IN_CHAIR", "DONE", "CANCELED", "NO_SHOW"];
  if (requestedStatus && !allowed.includes(requestedStatus)) return fail("وضعیت نوبت معتبر نیست.");
  if (refundStatus && !["PENDING", "REFUNDED", "REJECTED"].includes(refundStatus)) return fail("وضعیت بازپرداخت معتبر نیست.");
  if (paymentMethod && !["CASH", "CARD", "WALLET", "ONLINE"].includes(paymentMethod)) return fail("روش پرداخت معتبر نیست.");

  const booking = db.prepare("SELECT * FROM bookings WHERE id=?").get(body.id);
  if (!booking) return fail("نوبت پیدا نشد.", 404);
  if (booking.organization_id !== scope.orgId) return fail("نوبت پیدا نشد.", 404);

  const isOwnClientBooking = db.prepare("SELECT 1 FROM customers WHERE id=? AND phone=?").get(booking.customer_id, scope.user.phone);
  const isOwnBarberBooking = scope.barberId && booking.barber_id === scope.barberId;

  if (scope.user.role === "BARBER" && !isOwnBarberBooking) return fail("شما فقط می‌توانید نوبت‌های خودتان را مدیریت کنید.", 403);
  if (scope.user.role === "CLIENT") {
    if (!isOwnClientBooking) return fail("این نوبت متعلق به حساب شما نیست.", 403);
    const clientCancel = requestedStatus === "CANCELED";
    const clientRefund = action === "request_refund";
    if (!clientCancel && !clientRefund) return fail("مشتری فقط می‌تواند نوبت خود را لغو یا بازپرداخت درخواست کند.", 403);
  } else if (scope.user.role === "BARBER" && !scope.barberId) {
    return fail("پروفایل آرایشگر پیدا نشد.", 403);
  }
  if (action && !["check_in", "request_refund"].includes(action)) return fail("عملیات نوبت شناخته نشد.", 400);
  if (action === "check_in" && !can(scope.user.role, scope.user.capabilities, "booking.edit")) return fail("دسترسی ثبت ورود ندارید.", 403);
  if (action === "request_refund") {
    if (booking.status !== "CANCELED") return fail("بازپرداخت فقط برای نوبت لغو‌شده ممکن است.", 409);
    if (Number(booking.paid) <= 0) return fail("برای این نوبت پرداختی ثبت نشده است.", 400);
    if (booking.refund_status !== "PENDING") return fail("درخواستی برای بازپرداخت در انتظار رسیدگی نیست.", 409);
  }

  if (requestedStatus && scope.user.role !== "CLIENT" && !can(scope.user.role, scope.user.capabilities, "booking.edit")) return fail("دسترسی تغییر وضعیت ندارید.", 403);
  if (requestedStatus === "DONE" && !can(scope.user.role, scope.user.capabilities, "booking.edit")) return fail("دسترسی ثبت پایان خدمت ندارید.", 403);
  if (refundStatus && !can(scope.user.role, scope.user.capabilities, "finance.manage")) return fail("دسترسی بازپرداخت ندارید.", 403);
  if (paymentMethod && !can(scope.user.role, scope.user.capabilities, "booking.edit")) return fail("دسترسی ثبت پرداخت ندارید.", 403);

  if (requestedStatus === "CANCELED" && scope.user.role === "CLIENT" && booking.status === "IN_CHAIR") return fail("لغو نوبت پس از شروع خدمت امکان‌پذیر نیست.", 409);
  if ((requestedStatus === "DONE" || requestedStatus === "NO_SHOW") && scope.user.role !== "CLIENT") {
    const nowParts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tehran", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
    const nowMinute = Number(nowParts.find((part) => part.type === "hour")?.value || 0) * 60 + Number(nowParts.find((part) => part.type === "minute")?.value || 0);
    const hasStarted = booking.booking_date < todayTehran() || (booking.booking_date === todayTehran() && Number(booking.start_min) <= nowMinute);
    if (!hasStarted) return fail(requestedStatus === "DONE" ? "پایان خدمت پیش از زمان شروع نوبت مجاز نیست." : "ثبت مراجعه‌نکردن پیش از زمان نوبت مجاز نیست.", 409);
  }
  if (refundStatus && booking.refund_status !== "PENDING") return fail("درخواستی برای بازپرداخت در انتظار رسیدگی نیست.", 409);
  if (requestedStatus) {
    if (!TRANSITIONS[booking.status]?.includes(requestedStatus)) return fail("این تغییر وضعیت مجاز نیست.", 409);
  }
  if (refundStatus && booking.status !== "CANCELED" && requestedStatus !== "CANCELED") return fail("بازپرداخت فقط برای نوبت لغو‌شده ممکن است.", 409);
  if (refundStatus === "REFUNDED" && Number(booking.paid) <= 0) return fail("برای این نوبت پرداختی ثبت نشده است.", 409);
  if (requestedStatus === "CANCELED" && scope.user.role === "CLIENT") {
    const settings = db.prepare("SELECT settings_json AS settings FROM salons WHERE id=?").get(booking.salon_id);
    const cancellationHours = Math.max(0, Number(JSON.parse(settings?.settings || "{}").cancellationHours ?? 4));
    const startAt = new Date(`${booking.booking_date}T${String(Math.floor(booking.start_min / 60)).padStart(2, "0")}:${String(booking.start_min % 60).padStart(2, "0")}:00+03:30`).getTime();
    if (startAt - Date.now() < cancellationHours * 3600000) return fail(`لغو نوبت باید دست‌کم ${cancellationHours} ساعت پیش از شروع انجام شود.`, 409);
  }

  const now = nowIso();
  db.exec("BEGIN IMMEDIATE");
  try {
    const current = db.prepare("SELECT status,refund_status FROM bookings WHERE id=?").get(body.id);
    if (!current || current.status !== booking.status || (refundStatus && current.refund_status !== booking.refund_status)) { db.exec("ROLLBACK"); return fail("نوبت هم‌زمان تغییر کرده است؛ فهرست را تازه‌سازی کنید.", 409); }
    if (requestedStatus && !TRANSITIONS[current.status]?.includes(requestedStatus)) { db.exec("ROLLBACK"); return fail("این تغییر وضعیت مجاز نیست.", 409); }

    if (paymentMethod) db.prepare("UPDATE bookings SET payment_method=? WHERE id=?").run(paymentMethod, body.id);
    if (action === "check_in" && !booking.checked_in_at) db.prepare("UPDATE bookings SET checked_in_at=? WHERE id=?").run(now, body.id);

    if (requestedStatus) {
      db.prepare(`UPDATE bookings SET status=?,
        paid=CASE WHEN ?='DONE' THEN price-discount ELSE paid END,
        refund_status=CASE WHEN ?='CANCELED' AND paid>0 THEN 'PENDING' ELSE refund_status END,
        started_at=CASE WHEN ?='IN_CHAIR' THEN COALESCE(started_at,?) ELSE started_at END,
        completed_at=CASE WHEN ?='DONE' THEN ? ELSE completed_at END,
        checked_in_at=CASE WHEN ?='IN_CHAIR' THEN COALESCE(checked_in_at,?) ELSE checked_in_at END
        WHERE id=?`).run(requestedStatus, requestedStatus, requestedStatus, requestedStatus, now, requestedStatus, now, requestedStatus, now, body.id);
    }

    if (requestedStatus === "DONE") {
      if (db.prepare("SELECT 1 FROM ledger WHERE booking_id=? AND kind='SERVICE_REVENUE'").get(body.id)) { db.exec("ROLLBACK"); return fail("درآمد این نوبت قبلاً ثبت شده است.", 409); }
      const contract = db.prepare("SELECT terms_json AS terms,model FROM contracts WHERE barber_id=? AND branch_id=? AND valid_from<=? AND (valid_until IS NULL OR valid_until>=?) AND status IN ('ACTIVE','RENEWED') ORDER BY valid_from DESC LIMIT 1").get(booking.barber_id, booking.branch_id, booking.booking_date, booking.booking_date);
      const terms = contract ? JSON.parse(contract.terms) : { barberPercent: 50 };
      const paid = Number(booking.price) - Number(booking.discount);
      const periodStart = contract?.valid_from || `${booking.booking_date.slice(0, 7)}-01`;
      const prior = Number(db.prepare("SELECT COALESCE(SUM(amount),0) AS total FROM ledger WHERE barber_id=? AND kind='SERVICE_REVENUE' AND booking_id IN (SELECT id FROM bookings WHERE booking_date>=? AND booking_date<=?)").get(booking.barber_id, periodStart, booking.booking_date)?.total || 0);
      const customerSource = db.prepare("SELECT source FROM customers WHERE id=?").get(booking.customer_id)?.source || booking.source;
      const commission = contract?.model === "FIXED_RENT" ? 0 : calcCommission(paid, customerSource, booking.service_id, terms, prior);
      db.prepare("INSERT INTO ledger(id,organization_id,salon_id,branch_id,barber_id,booking_id,kind,amount,status,description,metadata_json,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)").run(newId("ledger"), booking.organization_id, booking.salon_id, booking.branch_id, booking.barber_id, body.id, "SERVICE_REVENUE", paid, "PAID", "درآمد خدمت", JSON.stringify({ source: customerSource, channel: booking.source, serviceId: booking.service_id }), now);
      if (commission > 0) db.prepare("INSERT INTO ledger(id,organization_id,salon_id,branch_id,barber_id,booking_id,kind,amount,status,description,metadata_json,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)").run(newId("ledger"), booking.organization_id, booking.salon_id, booking.branch_id, booking.barber_id, body.id, "BARBER_COMMISSION", commission, "DUE", "پورسانت خدمت", JSON.stringify({ percent: paid ? Math.round(commission * 100 / paid) : 0 }), now);
      db.prepare("UPDATE customers SET points=points+? WHERE id=?").run(Math.floor(paid / 10000), booking.customer_id);
    }
    if (requestedStatus === "CANCELED" && Number(booking.paid) > 0) db.prepare("UPDATE ledger SET status='REFUND_DUE' WHERE booking_id=? AND kind='SERVICE_REVENUE'").run(body.id);
    if (action === "request_refund" && booking.status === "CANCELED" && Number(booking.paid) > 0 && booking.refund_status !== "PENDING") {
      db.prepare("UPDATE bookings SET refund_status='PENDING' WHERE id=?").run(body.id);
    }
    if (refundStatus) {
      db.prepare("UPDATE bookings SET refund_status=? WHERE id=? AND status='CANCELED'").run(refundStatus, body.id);
      if (refundStatus === "REFUNDED") db.prepare("UPDATE ledger SET status='REFUNDED' WHERE booking_id=? AND kind='SERVICE_REVENUE'").run(body.id);
      if (refundStatus === "REJECTED") db.prepare("UPDATE ledger SET status='PAID' WHERE booking_id=? AND kind='SERVICE_REVENUE' AND status='REFUND_DUE'").run(body.id);
    }
    recordAudit(scope.user.id, "STATUS", "booking", body.id, { from: booking.status, to: requestedStatus || booking.status, refundStatus, action, paymentMethod }, booking.organization_id, booking.branch_id);
    db.exec("COMMIT");

    if (requestedStatus === "CONFIRMED" || requestedStatus === "CANCELED" || requestedStatus === "DONE") {
      const detail = db.prepare("SELECT c.name AS customerName,c.phone,s.name AS serviceName,u.name AS barberName FROM bookings bk JOIN customers c ON c.id=bk.customer_id JOIN services s ON s.id=bk.service_id JOIN barbers b ON b.id=bk.barber_id JOIN users u ON u.id=b.user_id WHERE bk.id=?").get(body.id);
      if (detail) void notifyCustomer({ orgId: booking.organization_id, bookingId: body.id, phone: detail.phone, event: requestedStatus, customerName: detail.customerName, date: booking.booking_date, startMin: booking.start_min, serviceName: detail.serviceName, barberName: detail.barberName, code: booking.code });
    }
    return json({ ok: true });
  } catch (error) {
    db.exec("ROLLBACK");
    console.error("booking status update failed", error);
    return fail("به‌روزرسانی نوبت انجام نشد.", 500);
  }
}

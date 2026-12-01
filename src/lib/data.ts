// Mock data layer for Gheychi (قیچی) — replace with Prisma/DB in production.
import { addDaysIso, todayIso } from "@/lib/utils";
import type {
  AuditDTO, BarberDTO, BookingDTO, BranchDTO, CouponDTO, CustomerDTO,
  GalleryItemDTO, PackageDTO, ProductDTO, ReviewDTO, ServiceDTO, WaitlistDTO
} from "@/lib/types";

const T = todayIso();

export const SHOP = {
  name: "قیچی",
  latin: "Gheychi",
  domain: "gheychi.app",
  tagline: "نوبت‌دهی هوشمند سلمانی‌ها",
  description: "پلتفرم نوبت‌دهی، مدیریت صندلی و باشگاه مشتریان برای سلمانی‌های ایران"
};

export const ADMIN = { name: "رضا کریمی", role: "OWNER" };

export const branches: BranchDTO[] = [
  { id: "b1", name: "قیچی سعادت‌آباد", address: "تهران، سعادت‌آباد، خیابان علامه شمالی", phone: "021-22345678", chairs: 6, revenue30d: 482_000_000, isOpen: true },
  { id: "b2", name: "قیچی ونک", address: "تهران، ونک، خیابان ملاصدرا", phone: "021-88776655", chairs: 4, revenue30d: 315_500_000, isOpen: true },
  { id: "b3", name: "قیچی اصفهان", address: "اصفهان، خیابان چهارباغ بالا", phone: "031-32224455", chairs: 5, revenue30d: 240_800_000, isOpen: false }
];

export const services: ServiceDTO[] = [
  { id: "s1", name: "اصلاح مو (کلاسیک)", category: "مو", durationMin: 30, priceToman: 180_000, color: "#c2884a", description: "کوتاهی کلاسیک با قیچی و ماشین", isActive: true },
  { id: "s2", name: "فید (Fade)", category: "مو", durationMin: 45, priceToman: 250_000, color: "#3b82f6", description: "فید تمیز و مدرن، تخصصی", isActive: true },
  { id: "s3", name: "اصلاح ریش", category: "ریش", durationMin: 20, priceToman: 120_000, color: "#10b981", description: "اصلاح و مرتب‌سازی ریش با تیغ", isActive: true },
  { id: "s4", name: "خط ریش و گردن", category: "ریش", durationMin: 15, priceToman: 90_000, color: "#8b5cf6", description: "خط‌اندازی دقیق ریش و گردن", isActive: true },
  { id: "s5", name: "مو + ریش (پکیج)", category: "ترکیبی", durationMin: 60, priceToman: 320_000, color: "#f59e0b", description: "اصلاح کامل مو و ریش", isActive: true },
  { id: "s6", name: "رنگ مو", category: "مو", durationMin: 60, priceToman: 350_000, color: "#ef4444", description: "رنگ حرفه‌ای با برندهای معتبر", isActive: true },
  { id: "s7", name: "بچه‌گانه (زیر ۱۲ سال)", category: "مو", durationMin: 25, priceToman: 140_000, color: "#06b6d4", description: "اصلاح مو کودکان", isActive: true },
  { id: "s8", name: "ماساژ سر و شانه", category: "ماساژ", durationMin: 20, priceToman: 160_000, color: "#ec4899", description: "ماساژ آرامش‌بخش بعد از اصلاح", isActive: true },
  { id: "s9", name: "ویتامینه و کراتینه", category: "مو", durationMin: 90, priceToman: 850_000, color: "#14b8a6", description: "احیای مو با ویتامینه", isActive: true },
  { id: "s10", name: "شیو کامل صورت", category: "ریش", durationMin: 25, priceToman: 150_000, color: "#64748b", description: "شیو تمیز با تیغ و افترشیو", isActive: true }
];

export const barbers: BarberDTO[] = [
  { id: "br1", name: "آقا رضا", title: "مدیر و آرایشگر ارشد", phone: "09121112233", photoUrl: null, commissionPercent: 40, specialty: "فید و کلاسیک", rating: 4.9, isActive: true, branchId: "b1" },
  { id: "br2", name: "آقا حسین", title: "آرایشگر ارشد", phone: "09124445566", photoUrl: null, commissionPercent: 35, specialty: "ریش و تیغ", rating: 4.8, isActive: true, branchId: "b1" },
  { id: "br3", name: "آقا امیر", title: "آرایشگر", phone: "09127778899", photoUrl: null, commissionPercent: 30, specialty: "رنگ و کراتینه", rating: 4.6, isActive: true, branchId: "b1" },
  { id: "br4", name: "آقا سامان", title: "آرایشگر", phone: "09120001122", photoUrl: null, commissionPercent: 30, specialty: "بچه‌گانه و فید", rating: 4.7, isActive: true, branchId: "b2" },
  { id: "br5", name: "آقا مهدی", title: "کارآموز ارشد", phone: "09123334455", photoUrl: null, commissionPercent: 25, specialty: "اصلاح کلاسیک", rating: 4.4, isActive: true, branchId: "b2" },
  { id: "br6", name: "آقا نیما", title: "آرایشگر", phone: "09126667788", photoUrl: null, commissionPercent: 30, specialty: "ماساژ و شیو", rating: 4.5, isActive: false, branchId: "b3" }
];

export const customers: CustomerDTO[] = [
  { id: "c1", name: "امیرحسین رضایی", phone: "09121234567", tier: "GOLD", visits: 24, totalSpentToman: 5_400_000, points: 540, walletToman: 320_000, favoriteBarber: "آقا رضا", lastVisit: addDaysIso(T, -3), marketingOptIn: true },
  { id: "c2", name: "محمد مهدوی", phone: "09129876543", tier: "SILVER", visits: 12, totalSpentToman: 2_100_000, points: 210, walletToman: 0, favoriteBarber: "آقا حسین", lastVisit: addDaysIso(T, -1), marketingOptIn: true },
  { id: "c3", name: "علی قنبری", phone: "09125554433", tier: "VIP", visits: 41, totalSpentToman: 11_200_000, points: 1120, walletToman: 850_000, favoriteBarber: "آقا رضا", lastVisit: T, marketingOptIn: true },
  { id: "c4", name: "سجاد نوروزی", phone: "09122223344", tier: "BRONZE", visits: 3, totalSpentToman: 540_000, points: 54, walletToman: 0, favoriteBarber: "آقا امیر", lastVisit: addDaysIso(T, -20), marketingOptIn: false },
  { id: "c5", name: "پارسا حسینی", phone: "09127776655", tier: "SILVER", visits: 15, totalSpentToman: 3_050_000, points: 305, walletToman: 120_000, favoriteBarber: "آقا سامان", lastVisit: addDaysIso(T, -7), marketingOptIn: true },
  { id: "c6", name: "رضا اکبری", phone: "09128889900", tier: "GOLD", visits: 27, totalSpentToman: 6_800_000, points: 680, walletToman: 0, favoriteBarber: "آقا حسین", lastVisit: addDaysIso(T, -2), marketingOptIn: true },
  { id: "c7", name: "مهدی شریفی", phone: "09124443322", tier: "BRONZE", visits: 2, totalSpentToman: 360_000, points: 36, walletToman: 50_000, favoriteBarber: "آقا مهدی", lastVisit: addDaysIso(T, -35), marketingOptIn: false },
  { id: "c8", name: "کیارش محمدی", phone: "09126661100", tier: "SILVER", visits: 10, totalSpentToman: 1_900_000, points: 190, walletToman: 0, favoriteBarber: "آقا رضا", lastVisit: addDaysIso(T, -5), marketingOptIn: true }
];

function booking(id: string, code: string, dayOffset: number, startMin: number, dur: number, status: BookingDTO["status"], service: ServiceDTO, barber: BarberDTO, cust: CustomerDTO, paidRatio = 1): BookingDTO {
  return {
    id, code,
    date: addDaysIso(T, dayOffset),
    startMin, endMin: startMin + dur,
    status,
    priceToman: service.priceToman,
    discountToman: cust.tier === "VIP" ? Math.round(service.priceToman * 0.1) : cust.tier === "GOLD" ? Math.round(service.priceToman * 0.05) : 0,
    paidToman: status === "DONE" || status === "IN_CHAIR" ? Math.round(service.priceToman * paidRatio) : 0,
    paymentMethod: status === "DONE" ? (cust.walletToman > 0 ? "WALLET" : "CARD") : "CASH",
    note: null,
    serviceName: service.name,
    serviceColor: service.color,
    barberName: barber.name,
    customerName: cust.name,
    phone: cust.phone,
    checkedInAt: status === "IN_CHAIR" || status === "DONE" ? "ثبت شده" : null,
    createdAt: addDaysIso(T, dayOffset - 2),
    rating: status === "DONE" ? [5, 4, 5, 3, 5][Number(id.replace(/\D/g, "")) % 5] : null
  };
}

export const bookings: BookingDTO[] = [
  // Today
  booking("bk1", "GH-2041", 0, 9 * 60, 30, "DONE", services[0], barbers[0], customers[0]),
  booking("bk2", "GH-2042", 0, 9 * 60 + 45, 45, "DONE", services[1], barbers[1], customers[1]),
  booking("bk3", "GH-2043", 0, 10 * 60 + 30, 20, "IN_CHAIR", services[2], barbers[1], customers[2]),
  booking("bk4", "GH-2044", 0, 11 * 60, 60, "CONFIRMED", services[4], barbers[0], customers[5]),
  booking("bk5", "GH-2045", 0, 12 * 60 + 30, 25, "CONFIRMED", services[6], barbers[3], customers[3]),
  booking("bk6", "GH-2046", 0, 14 * 60, 45, "PENDING", services[1], barbers[0], customers[4]),
  booking("bk7", "GH-2047", 0, 15 * 60, 20, "PENDING", services[3], barbers[1], customers[7]),
  booking("bk8", "GH-2048", 0, 16 * 60 + 30, 60, "CONFIRMED", services[5], barbers[2], customers[1]),
  booking("bk9", "GH-2049", 0, 18 * 60, 30, "CONFIRMED", services[0], barbers[0], customers[6]),
  // Yesterday & recent
  booking("bk10", "GH-2031", -1, 10 * 60, 45, "DONE", services[1], barbers[0], customers[2]),
  booking("bk11", "GH-2032", -1, 11 * 60 + 30, 30, "DONE", services[0], barbers[1], customers[0]),
  booking("bk12", "GH-2033", -1, 13 * 60, 20, "NO_SHOW", services[2], barbers[1], customers[3]),
  booking("bk13", "GH-2034", -1, 15 * 60, 60, "DONE", services[4], barbers[0], customers[5]),
  booking("bk14", "GH-2035", -1, 17 * 60, 30, "CANCELED", services[0], barbers[2], customers[4]),
  booking("bk15", "GH-2021", -2, 9 * 60 + 30, 45, "DONE", services[1], barbers[0], customers[7]),
  booking("bk16", "GH-2022", -2, 11 * 60, 25, "DONE", services[6], barbers[3], customers[1]),
  booking("bk17", "GH-2023", -2, 14 * 60, 60, "DONE", services[8], barbers[2], customers[2]),
  booking("bk18", "GH-2024", -2, 16 * 60, 20, "DONE", services[3], barbers[1], customers[5]),
  booking("bk19", "GH-2011", -3, 10 * 60, 30, "DONE", services[0], barbers[0], customers[0]),
  booking("bk20", "GH-2012", -3, 12 * 60, 45, "DONE", services[1], barbers[1], customers[4]),
  booking("bk21", "GH-2013", -3, 15 * 60 + 30, 60, "DONE", services[4], barbers[0], customers[6]),
  booking("bk22", "GH-2014", -4, 11 * 60, 20, "DONE", services[2], barbers[3], customers[3]),
  booking("bk23", "GH-2015", -4, 14 * 60, 90, "DONE", services[8], barbers[2], customers[2]),
  booking("bk24", "GH-2016", -5, 13 * 60, 30, "DONE", services[0], barbers[0], customers[5]),
  booking("bk25", "GH-2017", -5, 16 * 60, 25, "DONE", services[6], barbers[3], customers[7])
];

export const products: ProductDTO[] = [
  { id: "p1", name: "واکس مو مات", brand: "Gatsby", priceToman: 220_000, stock: 14, isActive: true, category: "حالت‌دهنده" },
  { id: "p2", name: "ژل مو قوی", brand: "L'Oreal", priceToman: 280_000, stock: 2, isActive: true, category: "حالت‌دهنده" },
  { id: "p3", name: "شامپو ضد ریزش", brand: "Alpecin", priceToman: 450_000, stock: 8, isActive: true, category: "شامپو" },
  { id: "p4", name: "افترشیو بدون الکل", brand: "Nivea", priceToman: 190_000, stock: 1, isActive: true, category: "اصلاح" },
  { id: "p5", name: "تیغ یکبارمصرف (۵ عددی)", brand: "Gillette", priceToman: 160_000, stock: 32, isActive: true, category: "اصلاح" },
  { id: "p6", name: "روغن ریش", brand: "Beardo", priceToman: 320_000, stock: 6, isActive: true, category: "ریش" },
  { id: "p7", name: "کرم مرطوب‌کننده صورت", brand: "Cetaphil", priceToman: 380_000, stock: 0, isActive: false, category: "پوست" },
  { id: "p8", name: "مسواک ذغالی", brand: "Curaprox", priceToman: 140_000, stock: 11, isActive: true, category: "بهداشتی" }
];

export const reviews: ReviewDTO[] = [
  { id: "r1", customerName: "علی قنبری", barberName: "آقا رضا", rating: 5, text: "بهترین فید عمرم رو زدید. تمیز و دقیق.", createdAt: addDaysIso(T, -1), isPublished: true },
  { id: "r2", customerName: "محمد مهدوی", barberName: "آقا حسین", rating: 4, text: "اصلاح ریش عالی بود، فقط کمی معطلی داشتم.", createdAt: addDaysIso(T, -2), isPublished: true },
  { id: "r3", customerName: "امیرحسین رضایی", barberName: "آقا رضا", rating: 5, text: "همیشه راضی‌ام. برخورد حرفه‌ای و محیط تمیز.", createdAt: addDaysIso(T, -3), isPublished: true },
  { id: "r4", customerName: "پارسا حسینی", barberName: "آقا سامان", rating: 3, text: "خوب بود ولی نوبت دقیق رعایت نشد.", createdAt: addDaysIso(T, -4), isPublished: false },
  { id: "r5", customerName: "رضا اکبری", barberName: "آقا حسین", rating: 5, text: "ماساژ سرشون عالیه، حتما دوباره میام.", createdAt: addDaysIso(T, -5), isPublished: false },
  { id: "r6", customerName: "کیارش محمدی", barberName: "آقا امیر", rating: 4, text: "رنگ مو دقیقا همون چیزی شد که خواستم.", createdAt: addDaysIso(T, -6), isPublished: true }
];

export const waitlist: WaitlistDTO[] = [
  { id: "w1", customerName: "سجاد نوروزی", phone: "09122223344", serviceName: "فید (Fade)", preferredDate: T, status: "WAITING", createdAt: addDaysIso(T, -1) },
  { id: "w2", customerName: "مهدی شریفی", phone: "09124443322", serviceName: "مو + ریش (پکیج)", preferredDate: addDaysIso(T, 1), status: "WAITING", createdAt: addDaysIso(T, -1) },
  { id: "w3", customerName: "بهرام صادقی", phone: "09121119988", serviceName: "اصلاح مو (کلاسیک)", preferredDate: T, status: "CALLED", createdAt: addDaysIso(T, -2) },
  { id: "w4", customerName: "نوید احمدی", phone: "09123332211", serviceName: "رنگ مو", preferredDate: addDaysIso(T, 2), status: "BOOKED", createdAt: addDaysIso(T, -3) },
  { id: "w5", customerName: "سعید کاظمی", phone: "09125556677", serviceName: "اصلاح ریش", preferredDate: addDaysIso(T, -1), status: "EXPIRED", createdAt: addDaysIso(T, -5) }
];

export const coupons: CouponDTO[] = [
  { id: "cp1", code: "GH1403", type: "PERCENT", value: 15, maxUsage: 200, usedCount: 87, expiresAt: addDaysIso(T, 45), isActive: true },
  { id: "cp2", code: "NEWHAIR", type: "AMOUNT", value: 50_000, maxUsage: 100, usedCount: 100, expiresAt: addDaysIso(T, -5), isActive: false },
  { id: "cp3", code: "FIDEMONDAY", type: "PERCENT", value: 20, maxUsage: 50, usedCount: 12, expiresAt: addDaysIso(T, 30), isActive: true },
  { id: "cp4", code: "VIP-LOYAL", type: "PERCENT", value: 10, maxUsage: 500, usedCount: 231, expiresAt: addDaysIso(T, 120), isActive: true }
];

export const packages: PackageDTO[] = [
  { id: "pk1", name: "اشتراک ماهانه اصلاح (۴ جلسه)", sessions: 4, priceToman: 600_000, validityDays: 35, soldCount: 42, isActive: true },
  { id: "pk2", name: "پکیج دامادی", sessions: 3, priceToman: 1_800_000, validityDays: 30, soldCount: 8, isActive: true },
  { id: "pk3", name: "اشتراک فصلی (۱۲ جلسه)", sessions: 12, priceToman: 1_650_000, validityDays: 95, soldCount: 17, isActive: true },
  { id: "pk4", name: "پکیج پدر و پسر", sessions: 2, priceToman: 380_000, validityDays: 20, soldCount: 25, isActive: false }
];

export const gallery: GalleryItemDTO[] = [
  { id: "g1", title: "فید تیپر", style: "Taper Fade", barberName: "آقا رضا", likes: 214, color: "#c2884a" },
  { id: "g2", title: "پومپادور کلاسیک", style: "Pompadour", barberName: "آقا حسین", likes: 187, color: "#3b82f6" },
  { id: "g3", title: "فرینج مدرن", style: "Crop Fringe", barberName: "آقا سامان", likes: 156, color: "#10b981" },
  { id: "g4", title: "خط ریش هندسی", style: "Geometric Line", barberName: "آقا حسین", likes: 245, color: "#8b5cf6" },
  { id: "g5", title: "کروپ بافت‌دار", style: "Textured Crop", barberName: "آقا رضا", likes: 132, color: "#f59e0b" },
  { id: "g6", title: "اصلاح کلاسیک", style: "Classic Cut", barberName: "آقا مهدی", likes: 98, color: "#64748b" }
];

export const auditLog: AuditDTO[] = [
  { id: "a1", actor: "رضا کریمی", action: "تغییر وضعیت نوبت", target: "GH-2043 → پشت صندلی", createdAt: "۱۰ دقیقه پیش" },
  { id: "a2", actor: "آقا حسین", action: "ثبت نوبت جدید", target: "GH-2047 · محمد مهدوی", createdAt: "۳۵ دقیقه پیش" },
  { id: "a3", actor: "رضا کریمی", action: "انتشار نظر", target: "نظر امیرحسین رضایی", createdAt: "۲ ساعت پیش" },
  { id: "a4", actor: "سیستم", action: "یادآوری پیامکی", target: "۹ نوبت فردا", createdAt: "۳ ساعت پیش" },
  { id: "a5", actor: "رضا کریمی", action: "ویرایش خدمت", target: "فید (Fade) · قیمت جدید", createdAt: "دیروز" },
  { id: "a6", actor: "آقا امیر", action: "انصراف از نوبت", target: "GH-2035 · پارسا حسینی", createdAt: "دیروز" },
  { id: "a7", actor: "رضا کریمی", action: "ایجاد کد تخفیف", target: "FIDEMONDAY", createdAt: "۳ روز پیش" }
];

/** Deterministic 14-day revenue series for charts. */
export const revenueSeries = Array.from({ length: 14 }, (_, i) => {
  const base = 11_500_000 + ((i * 2_750_000) % 9_000_000);
  const weekend = i % 7 === 5 || i % 7 === 6 ? 1.45 : 1;
  return { date: addDaysIso(T, i - 13), revenue: Math.round(base * weekend) };
});

/** Hourly booking density today (09:00 → 21:00). */
export const hourlyDensity = [
  { hour: "۹", count: 2 }, { hour: "۱۰", count: 3 }, { hour: "۱۱", count: 4 }, { hour: "۱۲", count: 2 },
  { hour: "۱۳", count: 1 }, { hour: "۱۴", count: 3 }, { hour: "۱۵", count: 4 }, { hour: "۱۶", count: 2 },
  { hour: "۱۷", count: 3 }, { hour: "۱۸", count: 4 }, { hour: "۱۹", count: 3 }, { hour: "۲۰", count: 2 }
];

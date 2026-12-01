// ---------- Domain types for Gheychi (قیچی) barber platform ----------

export type BookingStatus = "PENDING" | "CONFIRMED" | "IN_CHAIR" | "DONE" | "CANCELED" | "NO_SHOW";

export type ServiceDTO = {
  id: string;
  name: string;
  category: string;
  durationMin: number;
  priceToman: number;
  color: string;
  description: string | null;
  isActive: boolean;
};

export type BarberDTO = {
  id: string;
  name: string;
  title: string | null;
  phone: string;
  photoUrl: string | null;
  commissionPercent: number;
  specialty: string;
  rating: number;
  isActive: boolean;
  branchId: string;
};

export type CustomerDTO = {
  id: string;
  name: string;
  phone: string;
  tier: "BRONZE" | "SILVER" | "GOLD" | "VIP";
  visits: number;
  totalSpentToman: number;
  points: number;
  walletToman: number;
  favoriteBarber: string | null;
  lastVisit: string | null;
  marketingOptIn: boolean;
};

export type BookingDTO = {
  id: string;
  code: string;
  date: string; // ISO yyyy-mm-dd
  startMin: number;
  endMin: number;
  status: BookingStatus;
  priceToman: number;
  discountToman: number;
  paidToman: number;
  paymentMethod: "CASH" | "CARD" | "WALLET" | "ONLINE";
  note: string | null;
  serviceName: string;
  serviceColor: string;
  barberName: string;
  customerName: string;
  phone: string;
  checkedInAt: string | null;
  createdAt: string;
  rating: number | null;
};

export type ProductDTO = {
  id: string;
  name: string;
  brand: string;
  priceToman: number;
  stock: number;
  isActive: boolean;
  category: string;
};

export type ReviewDTO = {
  id: string;
  customerName: string;
  barberName: string;
  rating: number;
  text: string;
  createdAt: string;
  isPublished: boolean;
};

export type WaitlistDTO = {
  id: string;
  customerName: string;
  phone: string;
  serviceName: string;
  preferredDate: string;
  status: "WAITING" | "CALLED" | "BOOKED" | "EXPIRED";
  createdAt: string;
};

export type CouponDTO = {
  id: string;
  code: string;
  type: "PERCENT" | "AMOUNT";
  value: number;
  maxUsage: number;
  usedCount: number;
  expiresAt: string;
  isActive: boolean;
};

export type BranchDTO = {
  id: string;
  name: string;
  address: string;
  phone: string;
  chairs: number;
  revenue30d: number;
  isOpen: boolean;
};

export type AuditDTO = {
  id: string;
  actor: string;
  action: string;
  target: string;
  createdAt: string;
};

export type PackageDTO = {
  id: string;
  name: string;
  sessions: number;
  priceToman: number;
  validityDays: number;
  soldCount: number;
  isActive: boolean;
};

export type GalleryItemDTO = {
  id: string;
  title: string;
  style: string;
  barberName: string;
  likes: number;
  color: string;
};

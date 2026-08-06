/** أنواع البيانات المشتركة بين الواجهة والخادم */

export type OrderStatus = "pending" | "completed" | "cancelled";
export type TopupStatus = "pending" | "approved" | "rejected";
export type CouponType = "percentage" | "fixed";
export type Category = "games" | "apps" | "cards" | "social";

export interface Wallet {
  id: string;
  phone: string;
  balance: number;
  created_at: string;
}

export interface Product {
  id: string;
  slug?: string | null;
  name: string;
  category: Category;
  price: number;
  usd_price: number | null;
  old_price: number | null;
  description: string;
  image: string;
  badge: string;
  needs_player_id: boolean;
  player_id_label: string;
  active: boolean;
  sort_order: number;
}

export interface Order {
  id: string;
  phone: string;
  product_id: string | null;
  product_name: string;
  price: number;
  quantity: number;
  coupon_code: string | null;
  discount: number;
  total: number;
  payment_method: "wallet" | "manual";
  player_id: string;
  notes: string;
  status: OrderStatus;
  created_at: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: CouponType;
  value: number;
  min_order: number;
  expires_at: string | null;
  usage_limit: number | null;
  used_count: number;
  active: boolean;
  created_at: string;
}

export interface Topup {
  id: string;
  phone: string;
  amount: number;
  receipt_image: string;
  status: TopupStatus;
  admin_note: string;
  created_at: string;
}

export interface CouponCheckResult {
  valid: boolean;
  message: string;
  discount?: number;
  coupon?: Pick<Coupon, "code" | "type" | "value" | "min_order">;
}

export interface AdminStats {
  totalSales: number;
  ordersCount: number;
  pendingOrders: number;
  completedOrders: number;
  pendingTopups: number;
  walletsCount: number;
  totalWalletBalance: number;
  activeCoupons: number;
}

export const CATEGORY_LABELS: Record<Category, string> = {
  games: "شحن الألعاب",
  apps: "أرقام دولية وخدمات رقمية",
  cards: "بطاقات وخدمات مالية",
  social: "حسابات التواصل الاجتماعي",
};

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "قيد الانتظار",
  completed: "مكتمل",
  cancelled: "ملغي",
};

export const TOPUP_STATUS_LABELS: Record<TopupStatus, string> = {
  pending: "قيد المراجعة",
  approved: "تم الشحن",
  rejected: "مرفوض",
};

export function formatMoney(amount: number | string): string {
  const value = typeof amount === "string" ? Number(amount) : amount;
  return `${value.toLocaleString("en-US", { maximumFractionDigits: 2 })} ج.س`;
}

export function formatUsd(amount: number | string): string {
  const value = typeof amount === "string" ? Number(amount) : amount;
  return `$${value.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("ar-EG", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

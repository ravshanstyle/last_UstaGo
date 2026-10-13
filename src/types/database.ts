/**
 * UstaGO — ma'lumotlar bazasi tiplari (supabase/migrations bilan mos).
 */

export type UserRole = "customer" | "tasker" | "admin";

export type OrderStatus =
  | "created"
  | "searching"
  | "offers_received"
  | "tasker_selected"
  | "confirmed"
  | "in_progress"
  | "completed"
  | "reviewed"
  | "cancelled";

export type OfferStatus = "pending" | "accepted" | "rejected" | "withdrawn";
export type PriceType = "fixed" | "hourly";
export type PaymentStatus = "pending" | "held" | "released" | "refunded" | "failed";
export type Lang = "uz" | "ru";

export interface AppUser {
  id: string;
  name: string;
  surname: string;
  email: string;
  phone: string | null;
  avatar: string | null;
  role: UserRole;
  rating: number;
  language: Lang;
  is_blocked: boolean;
  created_at: string;
}

export interface Tasker {
  id: string;
  user_id: string;
  profession_uz: string;
  profession_ru: string;
  bio: string;
  experience: number;
  location: string;
  work_hours: string;
  verified: boolean;
  rating: number;
  reviews_count: number;
  completed_tasks: number;
  is_active: boolean;
  created_at: string;
}

export interface Category {
  id: string;
  parent_id: string | null;
  slug: string;
  name_uz: string;
  name_ru: string;
  icon: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface Service {
  id: string;
  tasker_id: string;
  category_id: string;
  title_uz: string;
  title_ru: string;
  description_uz: string;
  description_ru: string;
  price: number;
  price_type: PriceType;
  is_active: boolean;
  created_at: string;
}

export interface Order {
  id: string;
  customer_id: string;
  tasker_id: string | null;
  service_id: string | null;
  category_id: string;
  title: string;
  description: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  scheduled_date: string;
  scheduled_time: string | null;
  budget: number | null;
  photo_url: string | null;
  status: OrderStatus;
  final_price: number | null;
  created_at: string;
  updated_at: string;
}

export interface Offer {
  id: string;
  order_id: string;
  tasker_id: string;
  price: number;
  message: string;
  status: OfferStatus;
  created_at: string;
}

export interface Message {
  id: string;
  order_id: string;
  sender_id: string;
  message: string;
  created_at: string;
}

export interface Review {
  id: string;
  order_id: string;
  customer_id: string;
  tasker_id: string;
  rating: number;
  comment: string;
  is_hidden: boolean;
  created_at: string;
}

export interface Payment {
  id: string;
  order_id: string;
  amount: number;
  commission: number;
  tasker_payout: number;
  status: PaymentStatus;
  payment_method: string;
  created_at: string;
}

/** Joinlar bilan kengaytirilgan ko'rinishlar */
export type TaskerWithUser = Tasker & { user: AppUser | null };
export type ServiceWithRelations = Service & {
  category: Category | null;
  tasker: TaskerWithUser | null;
};
export type OrderWithRelations = Order & {
  category: Category | null;
  customer: AppUser | null;
  tasker: TaskerWithUser | null;
};
export type OfferWithTasker = Offer & { tasker: TaskerWithUser | null };
export type ReviewWithAuthor = Review & { customer: AppUser | null };

export const ORDER_FLOW: OrderStatus[] = [
  "created",
  "searching",
  "offers_received",
  "tasker_selected",
  "confirmed",
  "in_progress",
  "completed",
  "reviewed",
];

export const OPEN_ORDER_STATUSES: OrderStatus[] = ["created", "searching", "offers_received"];

/** Admin paneldagi asosiy ko'rsatkichlar (`admin_analytics()` RPC natijasi). */
export interface Analytics {
  users_total: number;
  customers_total: number;
  taskers_total: number;
  taskers_verified: number;
  orders_total: number;
  orders_open: number;
  orders_done: number;
  offers_total: number;
  reviews_total: number;
  avg_rating: number;
  gmv: number;
  commission: number;
}

export const EMPTY_ANALYTICS: Analytics = {
  users_total: 0,
  customers_total: 0,
  taskers_total: 0,
  taskers_verified: 0,
  orders_total: 0,
  orders_open: 0,
  orders_done: 0,
  offers_total: 0,
  reviews_total: 0,
  avg_rating: 0,
  gmv: 0,
  commission: 0,
};

/** Admin moderatsiya jadvali uchun sharh qatori. */
export type AdminReviewRow = Review & {
  customer: AppUser | null;
  tasker: TaskerWithUser | null;
};

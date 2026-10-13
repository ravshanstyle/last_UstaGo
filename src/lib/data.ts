import "server-only";

import { isSupabaseConfigured } from "./supabase/config";
import { createClient } from "./supabase/server";
import type {
  Category,
  OrderWithRelations,
  ReviewWithAuthor,
  ServiceWithRelations,
  TaskerWithUser,
} from "@/types/database";

const TASKER_SELECT = "*, user:users(*)";

export async function getCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createClient();
  const { data } = await supabase
    .from("categories")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  return (data as Category[]) ?? [];
}

/** Ota kategoriyalar va ularning bolalari (TZ 10). */
export async function getCategoryTree(): Promise<Array<Category & { children: Category[] }>> {
  const all = await getCategories();
  const parents = all.filter((c) => c.parent_id === null);
  return parents.map((parent) => ({
    ...parent,
    children: all.filter((c) => c.parent_id === parent.id),
  }));
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = createClient();
  const { data } = await supabase.from("categories").select("*").eq("slug", slug).maybeSingle();
  return (data as Category) ?? null;
}

export interface ServiceSearchParams {
  q?: string;
  categoryId?: string;
  categoryIds?: string[];
  location?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  sort?: "rating" | "price_asc" | "price_desc" | "newest";
  limit?: number;
}

/** TZ 3.1: Search, filter va sort. */
export async function searchServices(params: ServiceSearchParams): Promise<ServiceWithRelations[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createClient();

  let query = supabase
    .from("services")
    .select(`*, category:categories(*), tasker:taskers(${TASKER_SELECT})`)
    .eq("is_active", true)
    .limit(params.limit ?? 48);

  if (params.q) {
    const term = `%${params.q}%`;
    query = query.or(
      `title_uz.ilike.${term},title_ru.ilike.${term},description_uz.ilike.${term},description_ru.ilike.${term}`,
    );
  }
  if (params.categoryIds?.length) query = query.in("category_id", params.categoryIds);
  else if (params.categoryId) query = query.eq("category_id", params.categoryId);
  if (params.minPrice !== undefined) query = query.gte("price", params.minPrice);
  if (params.maxPrice !== undefined) query = query.lte("price", params.maxPrice);

  switch (params.sort) {
    case "price_asc":
      query = query.order("price", { ascending: true });
      break;
    case "price_desc":
      query = query.order("price", { ascending: false });
      break;
    case "newest":
      query = query.order("created_at", { ascending: false });
      break;
    default:
      query = query.order("created_at", { ascending: false });
  }

  const { data } = await query;
  let rows = ((data as ServiceWithRelations[]) ?? []).filter((s) => s.tasker?.is_active !== false);

  // Reyting va hudud bo'yicha filtrlash join qilingan jadvalda amalga oshiriladi.
  if (params.minRating) rows = rows.filter((s) => (s.tasker?.rating ?? 0) >= params.minRating!);
  if (params.location) {
    const needle = params.location.toLowerCase();
    rows = rows.filter((s) => (s.tasker?.location ?? "").toLowerCase().includes(needle));
  }
  if (params.sort === "rating") {
    rows = [...rows].sort((a, b) => (b.tasker?.rating ?? 0) - (a.tasker?.rating ?? 0));
  }

  return rows;
}

export async function getTopTaskers(limit = 6): Promise<TaskerWithUser[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createClient();
  const { data } = await supabase
    .from("taskers")
    .select(TASKER_SELECT)
    .eq("is_active", true)
    .order("rating", { ascending: false })
    .order("completed_tasks", { ascending: false })
    .limit(limit);
  return (data as TaskerWithUser[]) ?? [];
}

export async function getTaskers(filters: { q?: string; location?: string; minRating?: number } = {}) {
  if (!isSupabaseConfigured) return [];
  const supabase = createClient();
  let query = supabase.from("taskers").select(TASKER_SELECT).eq("is_active", true);
  if (filters.location) query = query.ilike("location", `%${filters.location}%`);
  if (filters.minRating) query = query.gte("rating", filters.minRating);
  const { data } = await query.order("rating", { ascending: false }).limit(60);

  let rows = (data as TaskerWithUser[]) ?? [];
  if (filters.q) {
    const needle = filters.q.toLowerCase();
    rows = rows.filter((t) =>
      `${t.user?.name ?? ""} ${t.user?.surname ?? ""} ${t.profession_uz} ${t.profession_ru} ${t.bio}`
        .toLowerCase()
        .includes(needle),
    );
  }
  return rows;
}

export async function getTaskerById(id: string): Promise<TaskerWithUser | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = createClient();
  const { data } = await supabase.from("taskers").select(TASKER_SELECT).eq("id", id).maybeSingle();
  return (data as TaskerWithUser) ?? null;
}

export async function getTaskerServices(taskerId: string): Promise<ServiceWithRelations[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createClient();
  const { data } = await supabase
    .from("services")
    .select("*, category:categories(*)")
    .eq("tasker_id", taskerId)
    .eq("is_active", true)
    .order("price", { ascending: true });
  return (data as ServiceWithRelations[]) ?? [];
}

export async function getTaskerReviews(taskerId: string): Promise<ReviewWithAuthor[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createClient();
  const { data } = await supabase
    .from("reviews")
    .select("*, customer:users!reviews_customer_id_fkey(*)")
    .eq("tasker_id", taskerId)
    .eq("is_hidden", false)
    .order("created_at", { ascending: false })
    .limit(30);
  return (data as ReviewWithAuthor[]) ?? [];
}

const ORDER_SELECT =
  "*, category:categories(*), customer:users!orders_customer_id_fkey(*), tasker:taskers(*, user:users(*))";

export async function getOrderById(id: string): Promise<OrderWithRelations | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = createClient();
  const { data } = await supabase.from("orders").select(ORDER_SELECT).eq("id", id).maybeSingle();
  return (data as OrderWithRelations) ?? null;
}

export async function getCustomerOrders(customerId: string): Promise<OrderWithRelations[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createClient();
  const { data } = await supabase
    .from("orders")
    .select(ORDER_SELECT)
    .eq("customer_id", customerId)
    .order("created_at", { ascending: false });
  return (data as OrderWithRelations[]) ?? [];
}

/** Ijrochi uchun ochiq buyurtmalar oqimi (TZ 2.2). */
export async function getOpenOrders(categoryIds?: string[]): Promise<OrderWithRelations[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createClient();
  let query = supabase
    .from("orders")
    .select(ORDER_SELECT)
    .in("status", ["created", "searching", "offers_received"])
    .order("created_at", { ascending: false })
    .limit(50);
  if (categoryIds?.length) query = query.in("category_id", categoryIds);
  const { data } = await query;
  return (data as OrderWithRelations[]) ?? [];
}

export async function getTaskerOrders(taskerId: string): Promise<OrderWithRelations[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createClient();
  const { data } = await supabase
    .from("orders")
    .select(ORDER_SELECT)
    .eq("tasker_id", taskerId)
    .order("created_at", { ascending: false });
  return (data as OrderWithRelations[]) ?? [];
}

export async function getPlatformStats() {
  if (!isSupabaseConfigured) return { orders: 0, taskers: 0, categories: 0 };
  const supabase = createClient();
  const [orders, taskers, categories] = await Promise.all([
    supabase.from("orders").select("id", { count: "exact", head: true }),
    supabase.from("taskers").select("id", { count: "exact", head: true }).eq("is_active", true),
    supabase.from("categories").select("id", { count: "exact", head: true }).not("parent_id", "is", null),
  ]);
  return {
    orders: orders.count ?? 0,
    taskers: taskers.count ?? 0,
    categories: categories.count ?? 0,
  };
}

export async function getCommissionPercent(): Promise<number> {
  if (!isSupabaseConfigured) return 10;
  const supabase = createClient();
  const { data } = await supabase
    .from("platform_settings")
    .select("value")
    .eq("key", "commission_percent")
    .maybeSingle();
  const value = Number(data?.value ?? 10);
  return Number.isFinite(value) ? value : 10;
}

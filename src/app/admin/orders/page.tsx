import { AdminOrders } from "@/components/admin/orders-view";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { OrderWithRelations } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  if (!isSupabaseConfigured) return <AdminOrders orders={[]} />;

  const supabase = createClient();
  const { data } = await supabase
    .from("orders")
    .select(
      "*, category:categories(*), customer:users!orders_customer_id_fkey(*), tasker:taskers(*, user:users(*))",
    )
    .order("created_at", { ascending: false })
    .limit(200);

  return <AdminOrders orders={(data as OrderWithRelations[]) ?? []} />;
}

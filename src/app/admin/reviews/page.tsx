import { AdminReviews } from "@/components/admin/reviews-view";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { AdminReviewRow } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  if (!isSupabaseConfigured) return <AdminReviews reviews={[]} />;

  const supabase = createClient();
  const { data } = await supabase
    .from("reviews")
    .select("*, customer:users!reviews_customer_id_fkey(*), tasker:taskers(*, user:users(*))")
    .order("created_at", { ascending: false })
    .limit(200);

  return <AdminReviews reviews={(data as AdminReviewRow[]) ?? []} />;
}

import { AdminTaskers } from "@/components/admin/taskers-view";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { TaskerWithUser } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminTaskersPage() {
  if (!isSupabaseConfigured) return <AdminTaskers taskers={[]} />;

  const supabase = createClient();
  const { data } = await supabase
    .from("taskers")
    .select("*, user:users(*)")
    .order("created_at", { ascending: false })
    .limit(200);

  return <AdminTaskers taskers={(data as TaskerWithUser[]) ?? []} />;
}

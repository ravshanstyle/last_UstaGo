import { AdminUsers } from "@/components/admin/users-view";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { AppUser } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  if (!isSupabaseConfigured) return <AdminUsers users={[]} />;

  const supabase = createClient();
  const { data } = await supabase
    .from("users")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  return <AdminUsers users={(data as AppUser[]) ?? []} />;
}

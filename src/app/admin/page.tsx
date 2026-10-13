import { AdminAnalytics } from "@/components/admin/analytics";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { EMPTY_ANALYTICS, type Analytics } from "@/types/database";

export const dynamic = "force-dynamic";

/** TZ 3.8: basic analytics. */
export default async function AdminAnalyticsPage() {
  if (!isSupabaseConfigured) return <AdminAnalytics data={EMPTY_ANALYTICS} />;

  const supabase = createClient();
  const { data } = await supabase.rpc("admin_analytics");

  return <AdminAnalytics data={{ ...EMPTY_ANALYTICS, ...((data as Partial<Analytics>) ?? {}) }} />;
}

import { redirect } from "next/navigation";

import { TaskerDashboard } from "@/components/dashboard/tasker-dashboard";
import { getCategoryTree, getOpenOrders, getTaskerOrders, getTaskerServices } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/supabase/queries";
import type { Offer } from "@/types/database";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ijrochi kabineti" };

export default async function TaskerDashboardPage() {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login?next=/dashboard/tasker");
  if (profile.user.role !== "tasker") redirect("/dashboard/customer");
  if (!profile.tasker) redirect("/profile");

  const supabase = createClient();
  const [openOrders, myOrders, services, categories, offersResult, paymentsResult] =
    await Promise.all([
      getOpenOrders(),
      getTaskerOrders(profile.tasker.id),
      getTaskerServices(profile.tasker.id),
      getCategoryTree(),
      supabase.from("offers").select("*").eq("tasker_id", profile.tasker.id),
      supabase.from("payments").select("tasker_payout, order_id"),
    ]);

  const myOrderIds = new Set(myOrders.map((order) => order.id));
  const earnings = ((paymentsResult.data as Array<{ tasker_payout: number; order_id: string }>) ?? [])
    .filter((payment) => myOrderIds.has(payment.order_id))
    .reduce((sum, payment) => sum + Number(payment.tasker_payout ?? 0), 0);

  return (
    <TaskerDashboard
      tasker={profile.tasker}
      openOrders={openOrders.filter((order) => order.customer_id !== profile.user.id)}
      myOrders={myOrders}
      myOffers={(offersResult.data as Offer[]) ?? []}
      services={services}
      categories={categories}
      earnings={earnings}
    />
  );
}

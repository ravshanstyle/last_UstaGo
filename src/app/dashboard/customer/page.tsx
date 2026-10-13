import { redirect } from "next/navigation";

import { CustomerDashboard } from "@/components/dashboard/customer-dashboard";
import { getCustomerOrders } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";
export const metadata = { title: "Buyurtmachi kabineti" };

export default async function CustomerDashboardPage() {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login?next=/dashboard/customer");

  const orders = await getCustomerOrders(profile.user.id);

  // Har bir buyurtma bo'yicha takliflar soni.
  const offerCounts: Record<string, number> = {};
  if (orders.length > 0) {
    const supabase = createClient();
    const { data } = await supabase
      .from("offers")
      .select("order_id")
      .in(
        "order_id",
        orders.map((order) => order.id),
      );
    for (const row of (data as Array<{ order_id: string }>) ?? []) {
      offerCounts[row.order_id] = (offerCounts[row.order_id] ?? 0) + 1;
    }
  }

  const totalSpent = orders
    .filter((order) => ["completed", "reviewed"].includes(order.status))
    .reduce((sum, order) => sum + Number(order.final_price ?? order.budget ?? 0), 0);

  return (
    <CustomerDashboard orders={orders} offerCounts={offerCounts} totalSpent={totalSpent} />
  );
}

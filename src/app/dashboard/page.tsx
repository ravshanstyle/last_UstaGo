import { redirect } from "next/navigation";

import { getSessionProfile } from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";

/** Rolga qarab tegishli kabinetga yo'naltirish. */
export default async function DashboardPage() {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login?next=/dashboard");

  if (profile.user.role === "admin") redirect("/admin");
  if (profile.user.role === "tasker") redirect("/dashboard/tasker");
  redirect("/dashboard/customer");
}

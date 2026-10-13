import { AdminSettings } from "@/components/admin/settings-view";
import { getCommissionPercent } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const commission = await getCommissionPercent();
  return <AdminSettings commission={commission} />;
}

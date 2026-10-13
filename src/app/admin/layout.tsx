import { redirect } from "next/navigation";

import { AdminNav } from "@/components/admin/admin-nav";
import { getServerT } from "@/lib/i18n/server";
import { getSessionProfile } from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin panel" };

/** TZ 17: admin bo'limi serverda tekshiriladi, RLS ikkinchi qatlam. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { t } = getServerT();
  const profile = await getSessionProfile();

  if (!profile) redirect("/login?next=/admin");
  if (profile.user.role !== "admin") {
    return (
      <div className="container py-20 text-center">
        <h1 className="text-xl font-semibold text-ink">{t("admin.accessDenied")}</h1>
      </div>
    );
  }

  return (
    <div className="container py-8 sm:py-10">
      <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{t("admin.title")}</h1>
      <div className="mt-6 grid gap-6 lg:grid-cols-[13rem_1fr]">
        <AdminNav />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}

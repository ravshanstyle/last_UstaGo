import { redirect } from "next/navigation";
import { Suspense } from "react";

import { CreateOrderForm } from "@/components/orders/create-order-form";
import { getCategoryTree } from "@/lib/data";
import { getServerT } from "@/lib/i18n/server";
import { getSessionProfile } from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";
export const metadata = { title: "Buyurtma yaratish" };

export default async function NewOrderPage() {
  const { t } = getServerT();
  const profile = await getSessionProfile();
  if (!profile) redirect("/login?next=/orders/new");

  const categories = await getCategoryTree();

  return (
    <div className="container max-w-3xl py-10">
      <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{t("order.create")}</h1>
      <p className="mt-1.5 text-ink-muted">{t("order.createSubtitle")}</p>

      <div className="mt-8">
        <Suspense fallback={null}>
          <CreateOrderForm categories={categories} userId={profile.user.id} />
        </Suspense>
      </div>
    </div>
  );
}

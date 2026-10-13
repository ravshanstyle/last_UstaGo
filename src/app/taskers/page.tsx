import { Users } from "lucide-react";

import { TaskersGrid } from "@/components/taskers-grid";
import { EmptyState } from "@/components/empty-state";
import { getTaskers } from "@/lib/data";
import { getServerT } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ijrochilar" };

export default async function TaskersPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const { t } = getServerT();
  const q = typeof searchParams.q === "string" ? searchParams.q : undefined;
  const location = typeof searchParams.location === "string" ? searchParams.location : undefined;

  const taskers = await getTaskers({ q, location });

  return (
    <div className="container py-10">
      <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{t("nav.taskers")}</h1>
      <p className="mt-1.5 text-ink-muted">{t("home.topTaskers")}</p>

      <div className="mt-8">
        {taskers.length === 0 ? (
          <EmptyState icon={<Users className="h-8 w-8" />} title={t("common.empty")} />
        ) : (
          <TaskersGrid taskers={taskers} />
        )}
      </div>
    </div>
  );
}

import { CategoryGroups } from "@/components/categories-view";
import { getCategoryTree } from "@/lib/data";
import { getServerT } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Xizmat kategoriyalari" };

export default async function CategoriesPage() {
  const { t } = getServerT();
  const tree = await getCategoryTree();

  return (
    <div className="container py-10">
      <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        {t("categories.title")}
      </h1>
      <p className="mt-1.5 text-ink-muted">{t("categories.subtitle")}</p>

      <div className="mt-8">
        <CategoryGroups tree={tree} />
      </div>
    </div>
  );
}

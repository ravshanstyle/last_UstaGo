import { Suspense } from "react";
import { SearchX } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { SearchFilters } from "@/components/search-filters";
import { SearchResults } from "@/components/search-results";
import { getCategories, searchServices } from "@/lib/data";
import { getServerT } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Qidiruv" };

interface SearchPageProps {
  searchParams: Record<string, string | string[] | undefined>;
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { t } = getServerT();

  const q = first(searchParams.q);
  const categorySlug = first(searchParams.category);
  const location = first(searchParams.location);
  const min = Number(first(searchParams.min));
  const max = Number(first(searchParams.max));
  const rating = Number(first(searchParams.rating));
  const sort = (first(searchParams.sort) ?? "rating") as "rating" | "price_asc" | "price_desc" | "newest";

  const categories = await getCategories();

  // Ota kategoriya tanlansa, uning barcha bolalari ham qamrab olinadi.
  let categoryIds: string[] | undefined;
  if (categorySlug) {
    const selected = categories.find((c) => c.slug === categorySlug);
    if (selected) {
      const children = categories.filter((c) => c.parent_id === selected.id).map((c) => c.id);
      categoryIds = [selected.id, ...children];
    }
  }

  const services = await searchServices({
    q,
    categoryIds,
    location,
    minPrice: Number.isFinite(min) && min > 0 ? min : undefined,
    maxPrice: Number.isFinite(max) && max > 0 ? max : undefined,
    minRating: Number.isFinite(rating) && rating > 0 ? rating : undefined,
    sort,
  });

  const leafCategories = categories.filter((c) => c.parent_id !== null);

  return (
    <div className="container py-8 sm:py-10">
      <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{t("search.title")}</h1>
      {q && (
        <p className="mt-1.5 text-ink-muted">
          {t("search.resultsFor")}: <span className="font-medium text-ink">“{q}”</span>
        </p>
      )}

      <div className="mt-6">
        <Suspense fallback={null}>
          <SearchFilters categories={leafCategories} />
        </Suspense>
      </div>

      <div className="mt-6">
        {services.length === 0 ? (
          <EmptyState
            icon={<SearchX className="h-8 w-8" />}
            title={t("search.nothingFound")}
            description={t("categories.subtitle")}
          />
        ) : (
          <SearchResults services={services} />
        )}
      </div>
    </div>
  );
}

"use client";

import { ServiceCard } from "@/components/cards";
import { useI18n } from "@/lib/i18n/provider";
import type { ServiceWithRelations } from "@/types/database";

export function SearchResults({ services }: { services: ServiceWithRelations[] }) {
  const { t } = useI18n();

  return (
    <>
      <p className="mb-4 text-sm text-ink-muted">
        {services.length} {t("search.found")}
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((service) => (
          <ServiceCard key={service.id} service={service} />
        ))}
      </div>
    </>
  );
}

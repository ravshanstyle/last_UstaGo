"use client";

import Link from "next/link";

import { CategoryIcon } from "@/components/category-icon";
import { EmptyState } from "@/components/empty-state";
import { useI18n } from "@/lib/i18n/provider";
import type { Category } from "@/types/database";

export function CategoryGroups({ tree }: { tree: Array<Category & { children: Category[] }> }) {
  const { loc, t } = useI18n();

  if (tree.length === 0) {
    return <EmptyState title={t("common.empty")} description={t("setup.text")} />;
  }

  return (
    <div className="space-y-10">
      {tree.map((group) => (
        <section key={group.id}>
          <div className="mb-4 flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-700">
              <CategoryIcon name={group.icon} className="h-4.5 w-4.5" />
            </span>
            <h2 className="text-lg font-semibold text-ink">{loc(group, "name")}</h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {group.children.map((child) => (
              <Link
                key={child.id}
                href={`/search?category=${child.slug}`}
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-card"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-ink-muted">
                  <CategoryIcon name={child.icon} className="h-4 w-4" />
                </span>
                <span className="truncate text-sm font-medium text-ink">{loc(child, "name")}</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

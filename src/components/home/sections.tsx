"use client";

import Link from "next/link";
import { ArrowRight, ClipboardList, MessageSquare, Star } from "lucide-react";

import { CategoryCard, TaskerCard } from "@/components/cards";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import { formatNumber } from "@/lib/utils";
import type { Category, TaskerWithUser } from "@/types/database";

export function HomeStats({
  stats,
}: {
  stats: { orders: number; taskers: number; categories: number };
}) {
  const { t, lang } = useI18n();
  const items = [
    { value: stats.orders, label: t("home.statsOrders") },
    { value: stats.taskers, label: t("home.statsTaskers") },
    { value: stats.categories, label: t("home.statsCategories") },
  ];

  return (
    <div className="grid grid-cols-3 gap-4">
      {items.map((item) => (
        <div key={item.label} className="rounded-2xl bg-white/10 px-4 py-3 text-center backdrop-blur">
          <p className="text-xl font-bold text-white sm:text-2xl">{formatNumber(item.value, lang)}</p>
          <p className="text-xs text-white/70">{item.label}</p>
        </div>
      ))}
    </div>
  );
}

export function CategoriesSection({
  categories,
}: {
  categories: Array<Category & { children: Category[] }>;
}) {
  const { t } = useI18n();

  return (
    <section className="container py-14">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {t("home.popularCategories")}
          </h2>
          <p className="mt-1 text-ink-muted">{t("categories.subtitle")}</p>
        </div>
        <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
          <Link href="/categories">
            {t("home.allCategories")} <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {categories.map((category) => (
          <CategoryCard key={category.id} category={category} />
        ))}
      </div>

      <Button asChild variant="outline" className="mt-6 w-full sm:hidden">
        <Link href="/categories">{t("home.allCategories")}</Link>
      </Button>
    </section>
  );
}

export function HowItWorks() {
  const { t } = useI18n();
  const steps = [
    { icon: ClipboardList, title: t("home.step1Title"), text: t("home.step1Text") },
    { icon: MessageSquare, title: t("home.step2Title"), text: t("home.step2Text") },
    { icon: Star, title: t("home.step3Title"), text: t("home.step3Text") },
  ];

  return (
    <section id="how" className="border-y border-slate-200 bg-slate-50 py-14">
      <div className="container">
        <h2 className="text-center text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {t("home.howTitle")}
        </h2>

        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="relative rounded-2xl bg-white p-6 shadow-card">
              <span className="absolute right-5 top-5 text-4xl font-black text-slate-100">
                {index + 1}
              </span>
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-600 text-white">
                <step.icon className="h-6 w-6" aria-hidden />
              </span>
              <h3 className="mt-4 font-semibold text-ink">{step.title}</h3>
              <p className="mt-1.5 text-sm text-ink-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function TopTaskersSection({ taskers }: { taskers: TaskerWithUser[] }) {
  const { t } = useI18n();
  if (taskers.length === 0) return null;

  return (
    <section className="container py-14">
      <div className="mb-6 flex items-end justify-between gap-4">
        <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {t("home.topTaskers")}
        </h2>
        <Button asChild variant="ghost" size="sm">
          <Link href="/taskers">
            {t("common.all")} <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {taskers.map((tasker) => (
          <TaskerCard key={tasker.id} tasker={tasker} />
        ))}
      </div>
    </section>
  );
}

export function TaskerCta() {
  const { t } = useI18n();

  return (
    <section className="container pb-16">
      <div className="flex flex-col items-start gap-5 rounded-2xl bg-ink px-6 py-10 sm:px-10 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-xl font-bold text-white sm:text-2xl">{t("home.forTaskersTitle")}</h2>
          <p className="mt-2 max-w-xl text-sm text-white/70">{t("home.forTaskersText")}</p>
        </div>
        <Button asChild size="lg" className="shrink-0">
          <Link href="/register?role=tasker">{t("home.forTaskersCta")}</Link>
        </Button>
      </div>
    </section>
  );
}

import { HeroSearch } from "@/components/home/hero-search";
import {
  CategoriesSection,
  HomeStats,
  HowItWorks,
  TaskerCta,
  TopTaskersSection,
} from "@/components/home/sections";
import { getCategoryTree, getPlatformStats, getTopTaskers } from "@/lib/data";
import { getServerT } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { t } = getServerT();
  const [categories, taskers, stats] = await Promise.all([
    getCategoryTree(),
    getTopTaskers(6),
    getPlatformStats(),
  ]);

  return (
    <>
      {/* Hero — katta search va aniq CTA (TZ 13) */}
      <section className="relative overflow-hidden bg-ink">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              "radial-gradient(60rem 30rem at 15% -10%, rgba(16,185,129,0.35), transparent), radial-gradient(45rem 25rem at 95% 10%, rgba(5,150,105,0.25), transparent)",
          }}
          aria-hidden
        />
        <div className="container relative py-16 sm:py-24">
          <div className="max-w-3xl">
            <p className="inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-brand-200">
              O‘zbekiston · UZ / RU
            </p>
            <h1 className="mt-4 text-3xl font-black leading-tight tracking-tight text-white sm:text-5xl">
              {t("home.heroTitle")}
            </h1>
            <p className="mt-4 max-w-2xl text-base text-white/70 sm:text-lg">
              {t("home.heroSubtitle")}
            </p>

            <div className="mt-8">
              <HeroSearch />
            </div>

            <div className="mt-8 max-w-md">
              <HomeStats stats={stats} />
            </div>
          </div>
        </div>
      </section>

      <CategoriesSection categories={categories} />
      <HowItWorks />
      <TopTaskersSection taskers={taskers} />
      <TaskerCta />
    </>
  );
}

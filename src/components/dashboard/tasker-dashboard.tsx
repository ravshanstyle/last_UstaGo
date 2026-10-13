"use client";

import Link from "next/link";
import { useState } from "react";
import { Briefcase, Inbox, Star, TrendingUp, UserCog } from "lucide-react";

import { OrderCard } from "@/components/cards";
import { EmptyState } from "@/components/empty-state";
import { StatTile } from "@/components/dashboard/stat-tile";
import { ServiceManager } from "@/components/dashboard/service-manager";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import { cn, formatMoney } from "@/lib/utils";
import type {
  Category,
  Offer,
  OrderWithRelations,
  ServiceWithRelations,
  Tasker,
} from "@/types/database";

type Tab = "feed" | "orders" | "services";

export function TaskerDashboard({
  tasker,
  openOrders,
  myOrders,
  myOffers,
  services,
  categories,
  earnings,
}: {
  tasker: Tasker;
  openOrders: OrderWithRelations[];
  myOrders: OrderWithRelations[];
  myOffers: Offer[];
  services: ServiceWithRelations[];
  categories: Array<Category & { children: Category[] }>;
  earnings: number;
}) {
  const { t, lang } = useI18n();
  const [tab, setTab] = useState<Tab>("feed");

  const offeredOrderIds = new Set(myOffers.map((offer) => offer.order_id));
  const feed = openOrders.filter((order) => !offeredOrderIds.has(order.id));
  const profileIncomplete = !tasker.bio || services.length === 0;

  const tabs: Array<{ id: Tab; label: string; count: number }> = [
    { id: "feed", label: t("order.openOrders"), count: feed.length },
    { id: "orders", label: t("order.myOrders"), count: myOrders.length },
    { id: "services", label: t("dashboard.myServices"), count: services.length },
  ];

  return (
    <div className="container py-8 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {t("dashboard.tasker")}
        </h1>
        <Button asChild variant="outline">
          <Link href="/profile">
            <UserCog className="h-4 w-4" />
            {t("dashboard.editProfile")}
          </Link>
        </Button>
      </div>

      {profileIncomplete && (
        <p className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {t("dashboard.profileIncomplete")}
        </p>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label={t("tasker.rating")}
          value={tasker.rating.toFixed(1)}
          hint={`${tasker.reviews_count} ${t("tasker.reviews").toLowerCase()}`}
          icon={<Star className="h-5 w-5" />}
        />
        <StatTile
          label={t("tasker.completedTasks")}
          value={String(tasker.completed_tasks)}
          icon={<Briefcase className="h-5 w-5" />}
        />
        <StatTile
          label={t("dashboard.myOffers")}
          value={String(myOffers.length)}
          icon={<Inbox className="h-5 w-5" />}
        />
        <StatTile
          label={t("dashboard.earnings")}
          value={formatMoney(earnings, lang)}
          icon={<TrendingUp className="h-5 w-5" />}
        />
      </div>

      <div className="mt-8 flex gap-1 overflow-x-auto border-b border-slate-200 scroll-thin">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            aria-selected={tab === item.id}
            role="tab"
            className={cn(
              "-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition-colors",
              tab === item.id
                ? "border-brand-600 text-brand-700"
                : "border-transparent text-ink-muted hover:text-ink",
            )}
          >
            {item.label}
            <span className="ml-1.5 text-xs text-ink-light">({item.count})</span>
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === "feed" &&
          (feed.length === 0 ? (
            <EmptyState icon={<Inbox className="h-8 w-8" />} title={t("common.empty")} />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {feed.map((order) => (
                <OrderCard key={order.id} order={order} href={`/orders/${order.id}`} />
              ))}
            </div>
          ))}

        {tab === "orders" &&
          (myOrders.length === 0 ? (
            <EmptyState icon={<Briefcase className="h-8 w-8" />} title={t("order.noOrders")} />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {myOrders.map((order) => (
                <OrderCard key={order.id} order={order} href={`/orders/${order.id}`} />
              ))}
            </div>
          ))}

        {tab === "services" && <ServiceManager services={services} categories={categories} />}
      </div>
    </div>
  );
}

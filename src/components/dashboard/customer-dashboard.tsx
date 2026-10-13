"use client";

import Link from "next/link";
import { CheckCircle2, ClipboardList, Plus, Wallet } from "lucide-react";

import { OrderCard } from "@/components/cards";
import { EmptyState } from "@/components/empty-state";
import { StatTile } from "@/components/dashboard/stat-tile";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import { formatMoney } from "@/lib/utils";
import type { OrderWithRelations } from "@/types/database";

export function CustomerDashboard({
  orders,
  offerCounts,
  totalSpent,
}: {
  orders: OrderWithRelations[];
  offerCounts: Record<string, number>;
  totalSpent: number;
}) {
  const { t, lang } = useI18n();

  const active = orders.filter(
    (order) => !["completed", "reviewed", "cancelled"].includes(order.status),
  );
  const done = orders.filter((order) => ["completed", "reviewed"].includes(order.status));

  return (
    <div className="container py-8 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {t("dashboard.customer")}
        </h1>
        <Button asChild>
          <Link href="/orders/new">
            <Plus className="h-4 w-4" />
            {t("order.create")}
          </Link>
        </Button>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatTile
          label={t("dashboard.activeOrders")}
          value={String(active.length)}
          icon={<ClipboardList className="h-5 w-5" />}
        />
        <StatTile
          label={t("dashboard.completedOrders")}
          value={String(done.length)}
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
        <StatTile
          label={t("dashboard.totalSpent")}
          value={formatMoney(totalSpent, lang)}
          icon={<Wallet className="h-5 w-5" />}
        />
      </div>

      <section className="mt-10">
        <h2 className="mb-4 text-lg font-semibold text-ink">{t("order.myOrders")}</h2>

        {orders.length === 0 ? (
          <EmptyState
            icon={<ClipboardList className="h-8 w-8" />}
            title={t("order.noOrders")}
            description={t("home.step1Text")}
            action={
              <Button asChild>
                <Link href="/orders/new">{t("order.create")}</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {orders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                href={`/orders/${order.id}`}
                offersCount={offerCounts[order.id] ?? 0}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

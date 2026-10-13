"use client";

import { BarChart3, ShoppingBag, Star, Users, Wallet } from "lucide-react";

import { StatTile } from "@/components/dashboard/stat-tile";
import { useI18n } from "@/lib/i18n/provider";
import { formatMoney, formatNumber } from "@/lib/utils";
import type { Analytics } from "@/types/database";

export function AdminAnalytics({ data }: { data: Analytics }) {
  const { t, lang } = useI18n();

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatTile
          label={t("admin.totalUsers")}
          value={formatNumber(data.users_total, lang)}
          hint={`${data.customers_total} · ${data.taskers_total}`}
          icon={<Users className="h-5 w-5" />}
        />
        <StatTile
          label={t("admin.taskers")}
          value={formatNumber(data.taskers_total, lang)}
          hint={`${data.taskers_verified} ${t("tasker.verified").toLowerCase()}`}
          icon={<Users className="h-5 w-5" />}
        />
        <StatTile
          label={t("admin.totalOrders")}
          value={formatNumber(data.orders_total, lang)}
          icon={<ShoppingBag className="h-5 w-5" />}
        />
        <StatTile
          label={t("admin.openOrders")}
          value={formatNumber(data.orders_open, lang)}
          icon={<BarChart3 className="h-5 w-5" />}
        />
        <StatTile
          label={t("admin.doneOrders")}
          value={formatNumber(data.orders_done, lang)}
          hint={`${data.offers_total} ${t("offer.title").toLowerCase()}`}
          icon={<ShoppingBag className="h-5 w-5" />}
        />
        <StatTile
          label={t("admin.avgRating")}
          value={Number(data.avg_rating).toFixed(2)}
          hint={`${data.reviews_total} ${t("tasker.reviews").toLowerCase()}`}
          icon={<Star className="h-5 w-5" />}
        />
        <StatTile
          label={t("admin.gmv")}
          value={formatMoney(data.gmv, lang)}
          icon={<Wallet className="h-5 w-5" />}
        />
        <StatTile
          label={t("admin.commissionEarned")}
          value={formatMoney(data.commission, lang)}
          icon={<Wallet className="h-5 w-5" />}
        />
      </div>
    </div>
  );
}

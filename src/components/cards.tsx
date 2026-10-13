"use client";

import Link from "next/link";
import { BadgeCheck, CalendarDays, MapPin } from "lucide-react";

import { CategoryIcon } from "@/components/category-icon";
import { StatusBadge } from "@/components/status-badge";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Stars } from "@/components/ui/stars";
import { useI18n } from "@/lib/i18n/provider";
import { formatDate, formatMoney, fullName, initials } from "@/lib/utils";
import type {
  Category,
  OrderWithRelations,
  ServiceWithRelations,
  TaskerWithUser,
} from "@/types/database";

export function CategoryCard({
  category,
  count,
}: {
  category: Category & { children?: Category[] };
  count?: number;
}) {
  const { loc, t } = useI18n();

  return (
    <Link
      href={`/search?category=${category.slug}`}
      className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-lift"
    >
      <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-700 transition-colors group-hover:bg-brand-600 group-hover:text-white">
        <CategoryIcon name={category.icon} className="h-5 w-5" />
      </span>
      <h3 className="mt-3 font-semibold text-ink">{loc(category, "name")}</h3>
      {category.children && category.children.length > 0 && (
        <p className="mt-1 line-clamp-2 text-sm text-ink-muted">
          {category.children.map((child) => loc(child, "name")).join(" · ")}
        </p>
      )}
      {count !== undefined && (
        <p className="mt-3 text-xs font-medium text-brand-700">
          {count} {t("categories.servicesCount")}
        </p>
      )}
    </Link>
  );
}

export function TaskerCard({ tasker }: { tasker: TaskerWithUser }) {
  const { loc, t, lang } = useI18n();
  const profession = loc(tasker, "profession");

  return (
    <Link
      href={`/taskers/${tasker.id}`}
      className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-lift"
    >
      <Avatar
        src={tasker.user?.avatar}
        fallback={initials(tasker.user?.name, tasker.user?.surname)}
        size={56}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <h3 className="truncate font-semibold text-ink">{fullName(tasker.user)}</h3>
          {tasker.verified && (
            <BadgeCheck className="h-4 w-4 shrink-0 text-brand-600" aria-label={t("tasker.verified")} />
          )}
        </div>
        {profession && <p className="truncate text-sm text-ink-muted">{profession}</p>}

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1">
            <Stars value={tasker.rating} size={13} />
            <span className="font-semibold text-ink">{tasker.rating.toFixed(1)}</span>
            <span>({tasker.reviews_count})</span>
          </span>
          <span>
            {tasker.completed_tasks} {t("tasker.completedTasks").toLowerCase()}
          </span>
          {tasker.location && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" /> {tasker.location}
            </span>
          )}
        </div>

        {tasker.experience > 0 && (
          <p className="mt-2 text-xs text-ink-light">
            {t("tasker.experience")}: {tasker.experience} {t("tasker.experienceYears")}
          </p>
        )}
      </div>
    </Link>
  );
}

export function ServiceCard({ service }: { service: ServiceWithRelations }) {
  const { loc, t, lang } = useI18n();
  const tasker = service.tasker;

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-lift">
      {service.category && (
        <Badge className="mb-3 self-start bg-brand-50 text-brand-700 ring-brand-100">
          <CategoryIcon name={service.category.icon} className="h-3.5 w-3.5" />
          {loc(service.category, "name")}
        </Badge>
      )}

      <h3 className="font-semibold leading-snug text-ink">{loc(service, "title")}</h3>
      <p className="mt-1.5 line-clamp-2 text-sm text-ink-muted">{loc(service, "description")}</p>

      {tasker && (
        <Link
          href={`/taskers/${tasker.id}`}
          className="mt-4 flex items-center gap-2.5 rounded-xl bg-slate-50 p-2.5 transition-colors hover:bg-slate-100"
        >
          <Avatar
            src={tasker.user?.avatar}
            fallback={initials(tasker.user?.name, tasker.user?.surname)}
            size={34}
          />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1">
              <span className="truncate text-sm font-medium text-ink">{fullName(tasker.user)}</span>
              {tasker.verified && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-brand-600" />}
            </span>
            <span className="flex items-center gap-1 text-xs text-ink-muted">
              <Stars value={tasker.rating} size={12} />
              {tasker.rating.toFixed(1)} · {tasker.completed_tasks}
            </span>
          </span>
        </Link>
      )}

      <div className="mt-4 flex items-end justify-between border-t border-slate-100 pt-4">
        <div>
          <p className="text-lg font-bold text-ink">{formatMoney(service.price, lang)}</p>
          <p className="text-xs text-ink-muted">
            {service.price_type === "hourly" ? t("common.perHour") : t("common.fixedPrice")}
          </p>
        </div>
        <Link
          href={`/orders/new?category=${service.category?.slug ?? ""}&service=${service.id}`}
          className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-700"
        >
          {t("tasker.contact")}
        </Link>
      </div>
    </div>
  );
}

export function OrderCard({
  order,
  href,
  offersCount,
}: {
  order: OrderWithRelations;
  href: string;
  offersCount?: number;
}) {
  const { loc, t, lang } = useI18n();

  return (
    <Link
      href={href}
      className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-lift"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-ink">{order.title}</h3>
          {order.category && (
            <p className="mt-0.5 text-sm text-ink-muted">{loc(order.category, "name")}</p>
          )}
        </div>
        <StatusBadge status={order.status} />
      </div>

      {order.description && (
        <p className="line-clamp-2 text-sm text-ink-muted">{order.description}</p>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-muted">
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5" /> {order.address}
        </span>
        <span className="inline-flex items-center gap-1">
          <CalendarDays className="h-3.5 w-3.5" /> {formatDate(order.scheduled_date, lang)}
        </span>
        {offersCount !== undefined && (
          <span className="font-medium text-brand-700">
            {offersCount} {t("order.offersCount")}
          </span>
        )}
      </div>

      {(order.final_price ?? order.budget) !== null && (
        <p className="text-sm font-semibold text-ink">
          {formatMoney(order.final_price ?? order.budget, lang)}
        </p>
      )}
    </Link>
  );
}

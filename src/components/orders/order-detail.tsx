"use client";

import Link from "next/link";
import { BadgeCheck, CalendarDays, Clock, MapPin, Wallet } from "lucide-react";

import { CategoryIcon } from "@/components/category-icon";
import { StatusBadge } from "@/components/status-badge";
import { OfferForm } from "@/components/orders/offer-form";
import { OfferList } from "@/components/orders/offer-list";
import { OrderChat } from "@/components/orders/order-chat";
import { ReviewForm } from "@/components/orders/review-form";
import { StatusActions } from "@/components/orders/status-actions";
import { StatusTimeline } from "@/components/orders/status-timeline";
import { Avatar } from "@/components/ui/avatar";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n/provider";
import { formatDate, formatMoney, formatTime, fullName, initials } from "@/lib/utils";
import { OPEN_ORDER_STATUSES } from "@/types/database";
import type {
  AppUser,
  Message,
  OfferWithTasker,
  OrderWithRelations,
  Review,
} from "@/types/database";

export function OrderDetail({
  order,
  offers,
  messages,
  review,
  currentUser,
  viewerTaskerId,
}: {
  order: OrderWithRelations;
  offers: OfferWithTasker[];
  messages: Message[];
  review: Review | null;
  currentUser: AppUser;
  viewerTaskerId: string | null;
}) {
  const { t, loc, lang } = useI18n();

  const isCustomer = order.customer_id === currentUser.id;
  const isAssignedTasker = viewerTaskerId !== null && order.tasker_id === viewerTaskerId;
  const isOpen = OPEN_ORDER_STATUSES.includes(order.status);

  const alreadyOffered = viewerTaskerId
    ? offers.some((offer) => offer.tasker_id === viewerTaskerId)
    : false;
  const canSendOffer = !isCustomer && viewerTaskerId !== null && isOpen && !alreadyOffered;

  const chatLocked = order.tasker_id === null;
  const canReview =
    isCustomer && order.tasker_id !== null && ["completed", "reviewed"].includes(order.status);

  const participants = [
    order.customer && {
      id: order.customer.id,
      name: order.customer.name,
      surname: order.customer.surname,
      avatar: order.customer.avatar,
    },
    order.tasker?.user && {
      id: order.tasker.user.id,
      name: order.tasker.user.name,
      surname: order.tasker.user.surname,
      avatar: order.tasker.user.avatar,
    },
  ].filter(Boolean) as Array<{ id: string; name: string; surname: string; avatar: string | null }>;

  return (
    <div className="container py-8 sm:py-10">
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <Card>
            <CardBody className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  {order.category && (
                    <p className="mb-1.5 inline-flex items-center gap-1.5 text-sm text-ink-muted">
                      <CategoryIcon name={order.category.icon} className="h-4 w-4" />
                      {loc(order.category, "name")}
                    </p>
                  )}
                  <h1 className="text-2xl font-bold tracking-tight text-ink">{order.title}</h1>
                </div>
                <StatusBadge status={order.status} />
              </div>

              <StatusTimeline status={order.status} />

              {order.description && (
                <p className="whitespace-pre-line text-sm leading-relaxed text-ink-muted">
                  {order.description}
                </p>
              )}

              {order.photo_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={order.photo_url}
                  alt=""
                  className="max-h-72 w-full rounded-xl object-cover"
                />
              )}

              <dl className="grid gap-4 sm:grid-cols-2">
                <Detail icon={<MapPin className="h-4 w-4" />} label={t("order.address")} value={order.address} />
                <Detail
                  icon={<CalendarDays className="h-4 w-4" />}
                  label={t("order.scheduledFor")}
                  value={`${formatDate(order.scheduled_date, lang)}${
                    order.scheduled_time ? ` · ${formatTime(order.scheduled_time)}` : ""
                  }`}
                />
                {order.budget !== null && (
                  <Detail
                    icon={<Wallet className="h-4 w-4" />}
                    label={t("order.budget")}
                    value={formatMoney(order.budget, lang)}
                  />
                )}
                {order.final_price !== null && (
                  <Detail
                    icon={<Clock className="h-4 w-4" />}
                    label={t("order.finalPrice")}
                    value={formatMoney(order.final_price, lang)}
                  />
                )}
              </dl>

              <StatusActions
                orderId={order.id}
                status={order.status}
                isCustomer={isCustomer}
                isTasker={isAssignedTasker}
              />
            </CardBody>
          </Card>

          {/* Takliflar — buyurtmachi hammasini, ijrochi o'zinikini ko'radi */}
          {(isCustomer || alreadyOffered) && (
            <OfferList offers={offers} canAccept={isCustomer && isOpen} />
          )}

          {canSendOffer && <OfferForm orderId={order.id} suggestedPrice={order.budget} />}

          {alreadyOffered && !isAssignedTasker && isOpen && (
            <p className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800">
              {t("offer.alreadySent")}
            </p>
          )}

          {/* Chat (TZ 3.6) */}
          {(isCustomer || isAssignedTasker) && (
            <OrderChat
              orderId={order.id}
              currentUser={currentUser}
              participants={participants}
              initialMessages={messages}
              locked={chatLocked}
            />
          )}

          {/* Baho va sharh (TZ 3.7) */}
          {canReview && <ReviewForm orderId={order.id} existing={review} />}
        </div>

        {/* Yon panel */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          {order.tasker && (
            <Card>
              <CardHeader>
                <CardTitle>{t("order.selectedTasker")}</CardTitle>
              </CardHeader>
              <CardBody>
                <Link href={`/taskers/${order.tasker.id}`} className="flex items-center gap-3">
                  <Avatar
                    src={order.tasker.user?.avatar}
                    fallback={initials(order.tasker.user?.name, order.tasker.user?.surname)}
                    size={48}
                  />
                  <div className="min-w-0">
                    <p className="flex items-center gap-1 truncate font-medium text-ink">
                      {fullName(order.tasker.user)}
                      {order.tasker.verified && (
                        <BadgeCheck className="h-4 w-4 shrink-0 text-brand-600" />
                      )}
                    </p>
                    <p className="text-xs text-ink-muted">
                      ★ {order.tasker.rating.toFixed(1)} · {order.tasker.completed_tasks}
                    </p>
                  </div>
                </Link>
              </CardBody>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>{t("nav.profile")}</CardTitle>
            </CardHeader>
            <CardBody>
              <div className="flex items-center gap-3">
                <Avatar
                  src={order.customer?.avatar}
                  fallback={initials(order.customer?.name, order.customer?.surname)}
                  size={40}
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">{fullName(order.customer)}</p>
                  <p className="text-xs text-ink-muted">{t("auth.asCustomer")}</p>
                </div>
              </div>
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function Detail({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 text-ink-light">{icon}</span>
      <div className="min-w-0">
        <dt className="text-xs text-ink-muted">{label}</dt>
        <dd className="text-sm font-medium text-ink">{value}</dd>
      </div>
    </div>
  );
}

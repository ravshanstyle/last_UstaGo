"use client";

import Link from "next/link";
import { BadgeCheck, Clock, MapPin, Star } from "lucide-react";

import { CategoryIcon } from "@/components/category-icon";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Stars } from "@/components/ui/stars";
import { useI18n } from "@/lib/i18n/provider";
import { formatDate, formatMoney, fullName, initials } from "@/lib/utils";
import type { ReviewWithAuthor, ServiceWithRelations, TaskerWithUser } from "@/types/database";

export function TaskerProfile({
  tasker,
  services,
  reviews,
}: {
  tasker: TaskerWithUser;
  services: ServiceWithRelations[];
  reviews: ReviewWithAuthor[];
}) {
  const { t, loc, lang } = useI18n();
  const profession = loc(tasker, "profession");

  return (
    <div className="container py-8 sm:py-10">
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          {/* Sarlavha bloki (TZ 11) */}
          <Card>
            <CardBody className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <Avatar
                src={tasker.user?.avatar}
                fallback={initials(tasker.user?.name, tasker.user?.surname)}
                size={88}
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold tracking-tight text-ink">
                    {fullName(tasker.user)}
                  </h1>
                  {tasker.verified && (
                    <Badge className="bg-brand-50 text-brand-700 ring-brand-100">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      {t("tasker.verified")}
                    </Badge>
                  )}
                </div>
                {profession && <p className="mt-1 text-ink-muted">{profession}</p>}

                <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <Stat
                    label={t("tasker.rating")}
                    value={tasker.rating.toFixed(1)}
                    icon={<Star className="h-4 w-4 fill-amber-400 text-amber-400" />}
                  />
                  <Stat label={t("tasker.reviews")} value={String(tasker.reviews_count)} />
                  <Stat label={t("tasker.completedTasks")} value={String(tasker.completed_tasks)} />
                  <Stat
                    label={t("tasker.experience")}
                    value={`${tasker.experience} ${t("tasker.experienceYears")}`}
                  />
                </div>
              </div>
            </CardBody>
          </Card>

          {tasker.bio && (
            <Card>
              <CardHeader>
                <CardTitle>{t("tasker.bio")}</CardTitle>
              </CardHeader>
              <CardBody>
                <p className="whitespace-pre-line text-sm leading-relaxed text-ink-muted">
                  {tasker.bio}
                </p>
              </CardBody>
            </Card>
          )}

          {/* Xizmatlar va narxlar */}
          <Card>
            <CardHeader>
              <CardTitle>{t("tasker.services")}</CardTitle>
            </CardHeader>
            <CardBody>
              {services.length === 0 ? (
                <p className="muted">{t("common.empty")}</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {services.map((service) => (
                    <li key={service.id} className="flex flex-wrap items-start justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          {service.category && (
                            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-100 text-ink-muted">
                              <CategoryIcon name={service.category.icon} className="h-3.5 w-3.5" />
                            </span>
                          )}
                          <p className="font-medium text-ink">{loc(service, "title")}</p>
                        </div>
                        {loc(service, "description") && (
                          <p className="mt-1 text-sm text-ink-muted">{loc(service, "description")}</p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-ink">{formatMoney(service.price, lang)}</p>
                        <p className="text-xs text-ink-muted">
                          {service.price_type === "hourly" ? t("common.perHour") : t("common.fixedPrice")}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          {/* Sharhlar */}
          <Card>
            <CardHeader>
              <CardTitle>
                {t("tasker.reviews")} ({reviews.length})
              </CardTitle>
            </CardHeader>
            <CardBody>
              {reviews.length === 0 ? (
                <p className="muted">{t("tasker.noReviews")}</p>
              ) : (
                <ul className="space-y-5">
                  {reviews.map((review) => (
                    <li key={review.id} className="flex gap-3">
                      <Avatar
                        src={review.customer?.avatar}
                        fallback={initials(review.customer?.name, review.customer?.surname)}
                        size={38}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-medium text-ink">{fullName(review.customer)}</p>
                          <Stars value={review.rating} size={13} />
                          <span className="text-xs text-ink-light">
                            {formatDate(review.created_at, lang)}
                          </span>
                        </div>
                        {review.comment && (
                          <p className="mt-1 text-sm text-ink-muted">{review.comment}</p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>

        {/* Yon panel */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Card>
            <CardBody className="space-y-4">
              {tasker.location && (
                <InfoRow icon={<MapPin className="h-4 w-4" />} label={t("tasker.location")} value={tasker.location} />
              )}
              {tasker.work_hours && (
                <InfoRow icon={<Clock className="h-4 w-4" />} label={t("tasker.workHours")} value={tasker.work_hours} />
              )}
              <Button asChild className="w-full" size="lg">
                <Link href="/orders/new">{t("tasker.contact")}</Link>
              </Button>
              <p className="text-center text-xs text-ink-light">{t("offer.compare")}</p>
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div>
      <p className="flex items-center gap-1 text-lg font-bold text-ink">
        {icon}
        {value}
      </p>
      <p className="text-xs text-ink-muted">{label}</p>
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 text-ink-light">{icon}</span>
      <div>
        <p className="text-xs text-ink-muted">{label}</p>
        <p className="text-sm font-medium text-ink">{value}</p>
      </div>
    </div>
  );
}

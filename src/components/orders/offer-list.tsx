"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BadgeCheck } from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Stars } from "@/components/ui/stars";
import { EmptyState } from "@/components/empty-state";
import { useI18n } from "@/lib/i18n/provider";
import { formatMoney, fullName, initials } from "@/lib/utils";
import type { OfferWithTasker } from "@/types/database";

/** TZ 3.4: buyurtmachi takliflarni solishtirib bittasini tanlaydi. */
export function OfferList({
  offers,
  canAccept,
}: {
  offers: OfferWithTasker[];
  canAccept: boolean;
}) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function accept(offerId: string) {
    setError(null);
    setPendingId(offerId);
    const response = await fetch(`/api/offers/${offerId}/accept`, { method: "POST" });
    setPendingId(null);

    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      setError(result.error ?? t("common.error"));
      return;
    }
    router.refresh();
  }

  return (
    <Card>
      <CardHeader className="flex items-center justify-between gap-3">
        <CardTitle>
          {t("offer.title")} ({offers.length})
        </CardTitle>
        {canAccept && offers.length > 1 && (
          <span className="text-xs text-ink-muted">{t("offer.compare")}</span>
        )}
      </CardHeader>
      <CardBody>
        {offers.length === 0 ? (
          <EmptyState title={t("offer.noOffers")} className="border-0 py-8" />
        ) : (
          <ul className="space-y-3">
            {offers.map((offer) => {
              const tasker = offer.tasker;
              return (
                <li
                  key={offer.id}
                  className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
                >
                  <Link href={tasker ? `/taskers/${tasker.id}` : "#"} className="flex min-w-0 flex-1 gap-3">
                    <Avatar
                      src={tasker?.user?.avatar}
                      fallback={initials(tasker?.user?.name, tasker?.user?.surname)}
                      size={44}
                    />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 truncate font-medium text-ink">
                        {fullName(tasker?.user)}
                        {tasker?.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-brand-600" />}
                      </p>
                      <p className="flex items-center gap-1.5 text-xs text-ink-muted">
                        <Stars value={tasker?.rating ?? 0} size={12} />
                        {(tasker?.rating ?? 0).toFixed(1)} · {tasker?.completed_tasks ?? 0}{" "}
                        {t("tasker.completedTasks").toLowerCase()}
                      </p>
                      {offer.message && (
                        <p className="mt-1.5 text-sm text-ink-muted">{offer.message}</p>
                      )}
                    </div>
                  </Link>

                  <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                    <p className="text-lg font-bold text-ink">{formatMoney(offer.price, lang)}</p>

                    {offer.status === "accepted" ? (
                      <Badge className="bg-brand-50 text-brand-700 ring-brand-100">
                        {t("offer.accepted")}
                      </Badge>
                    ) : offer.status === "rejected" ? (
                      <Badge>{t("offer.rejected")}</Badge>
                    ) : canAccept ? (
                      <Button
                        size="sm"
                        onClick={() => accept(offer.id)}
                        loading={pendingId === offer.id}
                      >
                        {t("offer.accept")}
                      </Button>
                    ) : (
                      <Badge>{t("offer.pending")}</Badge>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {error && <p className="mt-3 text-sm text-rose-600">{error}</p>}
      </CardBody>
    </Card>
  );
}

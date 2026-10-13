"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError, Textarea } from "@/components/ui/input";
import { StarPicker, Stars } from "@/components/ui/stars";
import { useI18n } from "@/lib/i18n/provider";
import { formatDate } from "@/lib/utils";
import type { Review } from "@/types/database";

/** TZ 3.7: buyurtma yakunlangach 1-5 yulduz va sharh. */
export function ReviewForm({
  orderId,
  existing,
}: {
  orderId: string;
  existing: Review | null;
}) {
  const { t, lang } = useI18n();
  const router = useRouter();

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (existing) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t("review.title")}</CardTitle>
        </CardHeader>
        <CardBody className="space-y-2">
          <Stars value={existing.rating} size={20} />
          {existing.comment && <p className="text-sm text-ink-muted">{existing.comment}</p>}
          <p className="text-xs text-ink-light">{formatDate(existing.created_at, lang)}</p>
        </CardBody>
      </Card>
    );
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (rating < 1) {
      setError(t("validation.rating"));
      return;
    }

    setLoading(true);
    const response = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order_id: orderId, rating, comment }),
    });
    const result = await response.json().catch(() => ({}));
    setLoading(false);

    if (!response.ok) {
      setError(result.error === "REVIEW_ALREADY_EXISTS" ? t("review.already") : (result.error ?? t("common.error")));
      return;
    }
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("review.leave")}</CardTitle>
      </CardHeader>
      <CardBody>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <p className="field-label">{t("review.yourRating")}</p>
            <StarPicker value={rating} onChange={setRating} disabled={loading} />
          </div>

          <div>
            <label className="field-label" htmlFor="review-comment">
              {t("review.comment")}
            </label>
            <Textarea
              id="review-comment"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t("review.commentPlaceholder")}
            />
          </div>

          <FieldError>{error}</FieldError>

          <Button type="submit" loading={loading}>
            {t("review.submit")}
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}

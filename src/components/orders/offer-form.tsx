"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError, Input, Label, Textarea } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n/provider";

/** TZ 3.4: ijrochi narx va izoh bilan taklif yuboradi. */
export function OfferForm({ orderId, suggestedPrice }: { orderId: string; suggestedPrice?: number | null }) {
  const { t } = useI18n();
  const router = useRouter();

  const [price, setPrice] = useState(suggestedPrice ? String(suggestedPrice) : "");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const response = await fetch("/api/offers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order_id: orderId, price: Number(price), message }),
    });
    const result = await response.json().catch(() => ({}));
    setLoading(false);

    if (!response.ok) {
      setError(result.error === "OFFER_ALREADY_SENT" ? t("offer.alreadySent") : (result.error ?? t("common.error")));
      return;
    }
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("offer.send")}</CardTitle>
      </CardHeader>
      <CardBody>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <Label htmlFor="offer-price">{t("offer.yourPrice")}</Label>
            <Input
              id="offer-price"
              type="number"
              min={0}
              step={1000}
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="300000"
            />
          </div>

          <div>
            <Label htmlFor="offer-message">{t("offer.yourMessage")}</Label>
            <Textarea
              id="offer-message"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t("offer.messagePlaceholder")}
            />
          </div>

          <FieldError>{error}</FieldError>

          <Button type="submit" className="w-full" loading={loading}>
            {t("offer.submit")}
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}

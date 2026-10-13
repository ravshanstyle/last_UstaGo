"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError, Input, Label } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n/provider";
import { formatMoney } from "@/lib/utils";
import { commissionSchema } from "@/lib/validation";

/** TZ 16: komissiya foizi admin sozlamasida o'zgartiriladigan parametr. */
export function AdminSettings({ commission }: { commission: number }) {
  const { t, lang } = useI18n();
  const router = useRouter();

  const [value, setValue] = useState(String(commission));
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  const example = 300_000;
  const percent = Number(value) || 0;
  const commissionAmount = Math.round((example * percent) / 100);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSaved(false);

    const parsed = commissionSchema.safeParse({ commission_percent: Number(value) });
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }

    setLoading(true);
    const response = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
    });
    setLoading(false);

    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      setError(result.error ?? t("common.error"));
      return;
    }
    setSaved(true);
    router.refresh();
  }

  return (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle>{t("admin.commission")}</CardTitle>
      </CardHeader>
      <CardBody>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <Label htmlFor="commission">{t("admin.commission")} (%)</Label>
            <Input
              id="commission"
              type="number"
              min={0}
              max={50}
              step={0.5}
              required
              value={value}
              onChange={(event) => setValue(event.target.value)}
            />
          </div>

          {/* TZ 16 misoli */}
          <dl className="space-y-1.5 rounded-xl bg-slate-50 p-4 text-sm">
            <Row label={t("order.budget")} value={formatMoney(example, lang)} />
            <Row
              label={`${t("admin.commissionEarned")} (${percent}%)`}
              value={formatMoney(commissionAmount, lang)}
            />
            <Row
              label={t("dashboard.earnings")}
              value={formatMoney(example - commissionAmount, lang)}
              strong
            />
          </dl>

          <FieldError>{error}</FieldError>
          {saved && <p className="text-sm text-brand-700">{t("common.save")} ✓</p>}

          <Button type="submit" loading={loading}>
            {t("common.save")}
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-ink-muted">{label}</dt>
      <dd className={strong ? "font-semibold text-ink" : "text-ink"}>{value}</dd>
    </div>
  );
}

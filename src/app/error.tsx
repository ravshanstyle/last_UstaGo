"use client";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  const { t } = useI18n();

  return (
    <div className="container grid place-items-center py-24 text-center">
      <h1 className="text-xl font-semibold text-ink">{t("common.error")}</h1>
      <Button className="mt-6" onClick={reset}>
        {t("common.retry")}
      </Button>
    </div>
  );
}

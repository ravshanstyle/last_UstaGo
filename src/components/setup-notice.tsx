"use client";

import { AlertTriangle } from "lucide-react";

import { useI18n } from "@/lib/i18n/provider";

/** Supabase sozlanmaganda ko'rsatiladigan ogohlantirish. */
export function SetupNotice() {
  const { t } = useI18n();

  return (
    <div className="border-b border-amber-200 bg-amber-50">
      <div className="container flex items-start gap-3 py-3 text-sm text-amber-900">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <p>
          <strong className="font-semibold">{t("setup.title")}.</strong> {t("setup.text")}{" "}
          {t("setup.readme")}
        </p>
      </div>
    </div>
  );
}

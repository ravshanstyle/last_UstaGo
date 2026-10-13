"use client";

import { Check } from "lucide-react";

import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";
import { ORDER_FLOW, type OrderStatus } from "@/types/database";

/** TZ 3.5: buyurtma statuslari zanjiri. */
export function StatusTimeline({ status }: { status: OrderStatus }) {
  const { t } = useI18n();

  if (status === "cancelled") {
    return (
      <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
        {t("status.cancelled")}
      </p>
    );
  }

  const currentIndex = ORDER_FLOW.indexOf(status);

  return (
    <ol className="flex gap-1 overflow-x-auto pb-1 scroll-thin">
      {ORDER_FLOW.map((step, index) => {
        const done = index < currentIndex;
        const active = index === currentIndex;

        return (
          <li key={step} className="flex min-w-[7.5rem] flex-1 flex-col gap-1.5">
            <span
              className={cn(
                "h-1.5 rounded-full",
                done ? "bg-brand-500" : active ? "bg-brand-600" : "bg-slate-200",
              )}
            />
            <span
              className={cn(
                "flex items-center gap-1 text-xs",
                active ? "font-semibold text-ink" : done ? "text-brand-700" : "text-ink-light",
              )}
            >
              {done && <Check className="h-3 w-3" aria-hidden />}
              {t(`status.${step}`)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

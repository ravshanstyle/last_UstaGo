"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import type { OrderStatus } from "@/types/database";

type Target = "searching" | "confirmed" | "in_progress" | "completed" | "cancelled";

/** TZ 3.5: rolga qarab ruxsat etilgan status o'tishlari. Server ham tekshiradi. */
export function StatusActions({
  orderId,
  status,
  isCustomer,
  isTasker,
}: {
  orderId: string;
  status: OrderStatus;
  isCustomer: boolean;
  isTasker: boolean;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, setPending] = useState<Target | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function advance(target: Target) {
    setError(null);
    setPending(target);
    const response = await fetch(`/api/orders/${orderId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: target }),
    });
    setPending(null);

    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      setError(result.error ?? t("common.error"));
      return;
    }
    router.refresh();
  }

  const actions: Array<{ target: Target; label: string; variant?: "default" | "outline" | "danger" }> = [];

  if (status === "created" && isCustomer) {
    actions.push({ target: "searching", label: t("order.publish") });
  }
  if (status === "tasker_selected" && (isTasker || isCustomer)) {
    actions.push({ target: "confirmed", label: t("order.confirm") });
  }
  if (status === "confirmed" && isTasker) {
    actions.push({ target: "in_progress", label: t("order.start") });
  }
  if (status === "in_progress" && (isTasker || isCustomer)) {
    actions.push({ target: "completed", label: t("order.complete") });
  }
  if (
    isCustomer &&
    ["created", "searching", "offers_received", "tasker_selected", "confirmed"].includes(status)
  ) {
    actions.push({ target: "cancelled", label: t("order.cancel"), variant: "outline" });
  }

  if (actions.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {actions.map((action) => (
          <Button
            key={action.target}
            variant={action.variant ?? "default"}
            onClick={() => advance(action.target)}
            loading={pending === action.target}
          >
            {action.label}
          </Button>
        ))}
      </div>
      {error && <p className="text-sm text-rose-600">{error}</p>}
    </div>
  );
}

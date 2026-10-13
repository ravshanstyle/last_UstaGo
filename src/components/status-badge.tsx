"use client";

import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n/provider";
import { STATUS_STYLES } from "@/lib/utils";
import type { OrderStatus } from "@/types/database";

export function StatusBadge({ status }: { status: OrderStatus }) {
  const { t } = useI18n();
  return <Badge className={STATUS_STYLES[status]}>{t(`status.${status}`)}</Badge>;
}

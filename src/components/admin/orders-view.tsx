"use client";

import Link from "next/link";

import { AdminTable, Td } from "@/components/admin/table";
import { StatusBadge } from "@/components/status-badge";
import { useI18n } from "@/lib/i18n/provider";
import { formatDate, formatMoney, fullName } from "@/lib/utils";
import type { OrderWithRelations } from "@/types/database";

export function AdminOrders({ orders }: { orders: OrderWithRelations[] }) {
  const { t, loc, lang } = useI18n();

  return (
    <AdminTable
      headers={[
        t("order.title"),
        t("admin.categories"),
        t("auth.asCustomer"),
        t("auth.asTasker"),
        t("order.status"),
        t("order.budget"),
        t("admin.registered"),
      ]}
    >
      {orders.map((order) => (
        <tr key={order.id}>
          <Td>
            <Link href={`/orders/${order.id}`} className="font-medium text-ink hover:text-brand-700">
              {order.title}
            </Link>
          </Td>
          <Td className="text-ink-muted">{order.category ? loc(order.category, "name") : "—"}</Td>
          <Td className="text-ink-muted">{fullName(order.customer)}</Td>
          <Td className="text-ink-muted">{order.tasker ? fullName(order.tasker.user) : "—"}</Td>
          <Td>
            <StatusBadge status={order.status} />
          </Td>
          <Td className="whitespace-nowrap text-ink-muted">
            {formatMoney(order.final_price ?? order.budget, lang)}
          </Td>
          <Td className="whitespace-nowrap text-ink-muted">{formatDate(order.created_at, lang)}</Td>
        </tr>
      ))}
    </AdminTable>
  );
}

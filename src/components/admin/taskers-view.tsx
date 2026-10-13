"use client";

import Link from "next/link";
import { BadgeCheck } from "lucide-react";

import { AdminAction } from "@/components/admin/actions";
import { AdminTable, Td } from "@/components/admin/table";
import { Avatar } from "@/components/ui/avatar";
import { Stars } from "@/components/ui/stars";
import { useI18n } from "@/lib/i18n/provider";
import { fullName, initials } from "@/lib/utils";
import type { TaskerWithUser } from "@/types/database";

export function AdminTaskers({ taskers }: { taskers: TaskerWithUser[] }) {
  const { t, loc } = useI18n();

  return (
    <AdminTable
      headers={[
        t("admin.taskers"),
        t("tasker.profession"),
        t("tasker.rating"),
        t("tasker.completedTasks"),
        "",
      ]}
    >
      {taskers.map((tasker) => (
        <tr key={tasker.id}>
          <Td>
            <Link href={`/taskers/${tasker.id}`} className="flex items-center gap-2.5">
              <Avatar
                src={tasker.user?.avatar}
                fallback={initials(tasker.user?.name, tasker.user?.surname)}
                size={32}
              />
              <span className="flex items-center gap-1 font-medium text-ink">
                {fullName(tasker.user)}
                {tasker.verified && <BadgeCheck className="h-3.5 w-3.5 text-brand-600" />}
              </span>
            </Link>
          </Td>
          <Td className="text-ink-muted">{loc(tasker, "profession") || "—"}</Td>
          <Td>
            <span className="flex items-center gap-1.5">
              <Stars value={tasker.rating} size={12} />
              {tasker.rating.toFixed(1)}
            </span>
          </Td>
          <Td className="text-ink-muted">{tasker.completed_tasks}</Td>
          <Td>
            <AdminAction
              endpoint={`/api/admin/taskers/${tasker.id}`}
              body={{ verified: !tasker.verified }}
              label={tasker.verified ? t("admin.unverify") : t("admin.verify")}
            />
          </Td>
        </tr>
      ))}
    </AdminTable>
  );
}

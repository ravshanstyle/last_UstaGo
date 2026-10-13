"use client";

import { AdminAction } from "@/components/admin/actions";
import { AdminTable, Td } from "@/components/admin/table";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n/provider";
import { formatDate, fullName, initials } from "@/lib/utils";
import type { AppUser } from "@/types/database";

const ROLE_STYLES: Record<string, string> = {
  admin: "bg-violet-50 text-violet-700 ring-violet-200",
  tasker: "bg-brand-50 text-brand-700 ring-brand-100",
  customer: "bg-slate-100 text-slate-700 ring-slate-200",
};

export function AdminUsers({ users }: { users: AppUser[] }) {
  const { t, lang } = useI18n();

  return (
    <AdminTable
      headers={[t("admin.users"), t("auth.email"), t("admin.role"), t("admin.registered"), ""]}
    >
      {users.map((user) => (
        <tr key={user.id}>
          <Td>
            <div className="flex items-center gap-2.5">
              <Avatar src={user.avatar} fallback={initials(user.name, user.surname)} size={32} />
              <div className="min-w-0">
                <p className="truncate font-medium text-ink">{fullName(user)}</p>
                {user.phone && <p className="text-xs text-ink-muted">{user.phone}</p>}
              </div>
            </div>
          </Td>
          <Td className="text-ink-muted">{user.email}</Td>
          <Td>
            <Badge className={ROLE_STYLES[user.role]}>{user.role}</Badge>
            {user.is_blocked && (
              <Badge className="ml-1.5 bg-rose-50 text-rose-700 ring-rose-200">blocked</Badge>
            )}
          </Td>
          <Td className="whitespace-nowrap text-ink-muted">{formatDate(user.created_at, lang)}</Td>
          <Td>
            <AdminAction
              endpoint={`/api/admin/users/${user.id}`}
              body={{ is_blocked: !user.is_blocked }}
              label={user.is_blocked ? t("admin.unblock") : t("admin.block")}
              variant={user.is_blocked ? "outline" : "danger"}
            />
          </Td>
        </tr>
      ))}
    </AdminTable>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, FolderTree, MessageSquareQuote, Settings, ShoppingBag, UserCheck, Users } from "lucide-react";

import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

export function AdminNav() {
  const { t } = useI18n();
  const pathname = usePathname();

  const items = [
    { href: "/admin", label: t("admin.analytics"), icon: BarChart3 },
    { href: "/admin/users", label: t("admin.users"), icon: Users },
    { href: "/admin/taskers", label: t("admin.taskers"), icon: UserCheck },
    { href: "/admin/categories", label: t("admin.categories"), icon: FolderTree },
    { href: "/admin/orders", label: t("admin.orders"), icon: ShoppingBag },
    { href: "/admin/reviews", label: t("admin.reviews"), icon: MessageSquareQuote },
    { href: "/admin/settings", label: t("admin.settings"), icon: Settings },
  ];

  return (
    <nav className="flex gap-1 overflow-x-auto pb-1 scroll-thin lg:flex-col lg:overflow-visible lg:pb-0">
      {items.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              active ? "bg-brand-50 text-brand-700" : "text-ink-muted hover:bg-slate-100 hover:text-ink",
            )}
          >
            <item.icon className="h-4 w-4" aria-hidden />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LayoutDashboard, LogOut, Menu, Plus, Shield, User as UserIcon, X } from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { useI18n } from "@/lib/i18n/provider";
import { createClient } from "@/lib/supabase/client";
import { cn, initials } from "@/lib/utils";
import type { AppUser } from "@/types/database";

export function SiteHeader({ user }: { user: AppUser | null }) {
  const { t } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const dashboardHref =
    user?.role === "admin"
      ? "/admin"
      : user?.role === "tasker"
        ? "/dashboard/tasker"
        : "/dashboard/customer";

  async function signOut() {
    setSigningOut(true);
    await createClient().auth.signOut();
    setOpen(false);
    router.push("/");
    router.refresh();
  }

  const navLinks = [
    { href: "/categories", label: t("nav.services") },
    { href: "/taskers", label: t("nav.taskers") },
    { href: "/#how", label: t("nav.howItWorks") },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="container flex h-16 items-center gap-4">
        <Link href="/" className="flex items-center gap-2" onClick={() => setOpen(false)}>
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-base font-black text-white">
            U
          </span>
          <span className="text-lg font-bold tracking-tight text-ink">
            Usta<span className="text-brand-600">GO</span>
          </span>
        </Link>

        <nav className="ml-4 hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-slate-100 hover:text-ink"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-2 md:flex">
          <LanguageSwitcher />
          {user ? (
            <>
              <Button asChild variant="outline" size="sm">
                <Link href="/orders/new">
                  <Plus className="h-4 w-4" />
                  {t("nav.createOrder")}
                </Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link href={dashboardHref} className="flex items-center gap-2">
                  <Avatar src={user.avatar} fallback={initials(user.name, user.surname)} size={28} />
                  <span className="max-w-[10rem] truncate">{user.name || t("nav.profile")}</span>
                </Link>
              </Button>
              <Button variant="ghost" size="icon" onClick={signOut} loading={signingOut} aria-label={t("nav.logout")}>
                {!signingOut && <LogOut className="h-4 w-4" />}
              </Button>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/login">{t("nav.login")}</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/register">{t("nav.register")}</Link>
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          className="ml-auto grid h-10 w-10 place-items-center rounded-xl hover:bg-slate-100 md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Menu"
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobil menyu */}
      <div className={cn("border-t border-slate-200 bg-white md:hidden", open ? "block" : "hidden")}>
        <div className="container flex flex-col gap-1 py-3">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink hover:bg-slate-100"
            >
              {link.label}
            </Link>
          ))}

          <div className="my-2 h-px bg-slate-200" />

          {user ? (
            <>
              <Link
                href="/orders/new"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-ink hover:bg-slate-100"
              >
                <Plus className="h-4 w-4" /> {t("nav.createOrder")}
              </Link>
              <Link
                href={dashboardHref}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-ink hover:bg-slate-100"
              >
                <LayoutDashboard className="h-4 w-4" /> {t("nav.dashboard")}
              </Link>
              <Link
                href="/profile"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-ink hover:bg-slate-100"
              >
                <UserIcon className="h-4 w-4" /> {t("nav.profile")}
              </Link>
              {user.role === "admin" && (
                <Link
                  href="/admin"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-ink hover:bg-slate-100"
                >
                  <Shield className="h-4 w-4" /> {t("nav.admin")}
                </Link>
              )}
              <button
                type="button"
                onClick={signOut}
                className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="h-4 w-4" /> {t("nav.logout")}
              </button>
            </>
          ) : (
            <div className="flex gap-2">
              <Button asChild variant="outline" className="flex-1">
                <Link href="/login" onClick={() => setOpen(false)}>
                  {t("nav.login")}
                </Link>
              </Button>
              <Button asChild className="flex-1">
                <Link href="/register" onClick={() => setOpen(false)}>
                  {t("nav.register")}
                </Link>
              </Button>
            </div>
          )}

          <div className="pt-2">
            <LanguageSwitcher />
          </div>
        </div>
      </div>
    </header>
  );
}

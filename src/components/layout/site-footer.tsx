"use client";

import Link from "next/link";

import { useI18n } from "@/lib/i18n/provider";

export function SiteFooter() {
  const { t } = useI18n();

  return (
    <footer className="mt-16 border-t border-slate-200 bg-slate-50">
      <div className="container grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-sm font-black text-white">
              U
            </span>
            <span className="font-bold text-ink">
              Usta<span className="text-brand-600">GO</span>
            </span>
          </div>
          <p className="mt-3 text-sm text-ink-muted">{t("common.tagline")}</p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-ink">{t("nav.services")}</h3>
          <ul className="mt-3 space-y-2 text-sm text-ink-muted">
            <li><Link href="/categories" className="hover:text-brand-700">{t("categories.title")}</Link></li>
            <li><Link href="/taskers" className="hover:text-brand-700">{t("nav.taskers")}</Link></li>
            <li><Link href="/orders/new" className="hover:text-brand-700">{t("nav.createOrder")}</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-ink">{t("home.forTaskersTitle")}</h3>
          <ul className="mt-3 space-y-2 text-sm text-ink-muted">
            <li><Link href="/register?role=tasker" className="hover:text-brand-700">{t("home.forTaskersCta")}</Link></li>
            <li><Link href="/dashboard/tasker" className="hover:text-brand-700">{t("dashboard.tasker")}</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-ink">{t("nav.profile")}</h3>
          <ul className="mt-3 space-y-2 text-sm text-ink-muted">
            <li><Link href="/login" className="hover:text-brand-700">{t("nav.login")}</Link></li>
            <li><Link href="/register" className="hover:text-brand-700">{t("nav.register")}</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-200 py-5">
        <p className="container text-center text-xs text-ink-light">
          © {new Date().getFullYear()} UstaGO · O‘zbekiston
        </p>
      </div>
    </footer>
  );
}

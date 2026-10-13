"use client";

import { Globe } from "lucide-react";

import { LANGS, LANG_SHORT } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

/** TZ 12: UZ | RU — istalgan vaqtda almashtirish. */
export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { lang, setLang, t } = useI18n();

  return (
    <div
      className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white p-0.5"
      role="group"
      aria-label={t("nav.language")}
    >
      {!compact && <Globe className="ml-2 h-4 w-4 text-ink-light" aria-hidden />}
      {LANGS.map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          className={cn(
            "rounded-full px-2.5 py-1 text-xs font-semibold transition-colors",
            lang === code ? "bg-brand-600 text-white" : "text-ink-muted hover:bg-slate-100",
          )}
        >
          {LANG_SHORT[code]}
        </button>
      ))}
    </div>
  );
}

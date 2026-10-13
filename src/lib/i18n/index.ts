import type { Lang } from "@/types/database";
import { dictionaries, type Dictionary } from "./dictionaries";

export const LANGS: Lang[] = ["uz", "ru"];
export const DEFAULT_LANG: Lang = "uz";
export const LANG_COOKIE = "ustago_lang";
export const LANG_STORAGE_KEY = "ustago_lang";

export const LANG_LABELS: Record<Lang, string> = { uz: "O'zbekcha", ru: "Русский" };
export const LANG_SHORT: Record<Lang, string> = { uz: "UZ", ru: "RU" };

export function isLang(value: unknown): value is Lang {
  return value === "uz" || value === "ru";
}

export function getDictionary(lang: Lang): Dictionary {
  return dictionaries[lang] as Dictionary;
}

/**
 * Nuqtali kalit bo'yicha tarjima: t("order.create").
 * Topilmasa kalitning o'zi qaytadi — sahifa buzilmaydi.
 */
export function translate(
  dict: Dictionary,
  key: string,
  vars?: Record<string, string | number>,
): string {
  const value = key
    .split(".")
    .reduce<unknown>((acc, part) => {
      if (acc && typeof acc === "object" && part in (acc as Record<string, unknown>)) {
        return (acc as Record<string, unknown>)[part];
      }
      return undefined;
    }, dict);

  if (typeof value !== "string") return key;
  if (!vars) return value;

  return Object.entries(vars).reduce(
    (text, [name, replacement]) => text.replaceAll(`{${name}}`, String(replacement)),
    value,
  );
}

/** Lokalizatsiyalangan ustunni tanlash: name_uz / name_ru (TZ 12). */
export function localized(row: unknown, field: string, lang: Lang): string {
  if (!row || typeof row !== "object") return "";
  const record = row as Record<string, unknown>;
  const value =
    record[`${field}_${lang}`] ?? record[`${field}_${DEFAULT_LANG}`] ?? record[field];
  return typeof value === "string" ? value : "";
}

export type { Dictionary };

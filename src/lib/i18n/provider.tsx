"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import type { Lang } from "@/types/database";
import {
  DEFAULT_LANG,
  LANG_COOKIE,
  LANG_STORAGE_KEY,
  getDictionary,
  isLang,
  localized as localizedField,
  translate,
  type Dictionary,
} from "./index";

interface I18nContextValue {
  lang: Lang;
  dict: Dictionary;
  t: (key: string, vars?: Record<string, string | number>) => string;
  loc: (row: unknown, field: string) => string;
  setLang: (lang: Lang) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({
  initialLang,
  children,
}: {
  initialLang: Lang;
  children: React.ReactNode;
}) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  // TZ 12: tanlangan til local storage'da saqlanadi.
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (isLang(stored) && stored !== lang) setLangState(stored);
    } catch {
      /* localStorage mavjud bo'lmasligi mumkin */
    }
    // faqat birinchi renderda
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
    // SSR ham to'g'ri tilda render qilishi uchun cookie
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = next;
  }, []);

  const value = useMemo<I18nContextValue>(() => {
    const dict = getDictionary(lang);
    return {
      lang,
      dict,
      t: (key, vars) => translate(dict, key, vars),
      loc: (row, field) => localizedField(row, field, lang),
      setLang,
    };
  }, [lang, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    // Provider'siz ishlatilsa ham sahifa qulab tushmasin.
    const dict = getDictionary(DEFAULT_LANG);
    return {
      lang: DEFAULT_LANG,
      dict,
      t: (key, vars) => translate(dict, key, vars),
      loc: (row, field) => localizedField(row, field, DEFAULT_LANG),
      setLang: () => undefined,
    };
  }
  return ctx;
}

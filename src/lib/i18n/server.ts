import "server-only";

import { cookies } from "next/headers";

import type { Lang } from "@/types/database";
import { DEFAULT_LANG, LANG_COOKIE, getDictionary, isLang, translate } from "./index";

/** SSR uchun joriy til (cookie'dan). */
export function getServerLang(): Lang {
  const value = cookies().get(LANG_COOKIE)?.value;
  return isLang(value) ? value : DEFAULT_LANG;
}

export function getServerT() {
  const lang = getServerLang();
  const dict = getDictionary(lang);
  return {
    lang,
    dict,
    t: (key: string, vars?: Record<string, string | number>) => translate(dict, key, vars),
  };
}

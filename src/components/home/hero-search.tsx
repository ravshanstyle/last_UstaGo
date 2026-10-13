"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";

export function HeroSearch() {
  const { t } = useI18n();
  const router = useRouter();
  const [query, setQuery] = useState("");

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        router.push(query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : "/search");
      }}
      className="flex w-full flex-col gap-2 rounded-2xl bg-white p-2 shadow-lift sm:flex-row"
      role="search"
    >
      <label className="sr-only" htmlFor="hero-search">
        {t("common.search")}
      </label>
      <div className="flex flex-1 items-center gap-2 px-3">
        <Search className="h-5 w-5 shrink-0 text-ink-light" aria-hidden />
        <input
          id="hero-search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("home.searchPlaceholder")}
          className="h-12 w-full border-0 bg-transparent text-sm text-ink placeholder:text-ink-light focus:outline-none"
        />
      </div>
      <Button type="submit" size="lg" className="sm:w-auto">
        {t("home.searchCta")}
      </Button>
    </form>
  );
}

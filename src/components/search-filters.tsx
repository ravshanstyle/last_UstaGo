"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n/provider";
import type { Category } from "@/types/database";

/** TZ 3.1: search, filter va sort. Holat URL'da saqlanadi. */
export function SearchFilters({ categories }: { categories: Category[] }) {
  const { t, loc } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);

  const [state, setState] = useState({
    q: params.get("q") ?? "",
    category: params.get("category") ?? "",
    location: params.get("location") ?? "",
    min: params.get("min") ?? "",
    max: params.get("max") ?? "",
    rating: params.get("rating") ?? "",
    sort: params.get("sort") ?? "rating",
  });

  function set(field: keyof typeof state, value: string) {
    setState((prev) => ({ ...prev, [field]: value }));
  }

  function apply(event?: React.FormEvent) {
    event?.preventDefault();
    const next = new URLSearchParams();
    Object.entries(state).forEach(([key, value]) => {
      if (value) next.set(key, value);
    });
    router.push(`/search?${next.toString()}`);
    setOpen(false);
  }

  function reset() {
    setState({ q: "", category: "", location: "", min: "", max: "", rating: "", sort: "rating" });
    router.push("/search");
    setOpen(false);
  }

  return (
    <form onSubmit={apply} className="card p-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          value={state.q}
          onChange={(e) => set("q", e.target.value)}
          placeholder={t("home.searchPlaceholder")}
          className="flex-1"
          aria-label={t("common.search")}
        />
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="flex-1 sm:flex-none"
          >
            <SlidersHorizontal className="h-4 w-4" />
            {t("common.filter")}
          </Button>
          <Button type="submit" className="flex-1 sm:flex-none">
            {t("common.search")}
          </Button>
        </div>
      </div>

      <div className={open ? "mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-3" : "hidden"}>
        <div>
          <Label htmlFor="f-category">{t("search.filterCategory")}</Label>
          <Select id="f-category" value={state.category} onChange={(e) => set("category", e.target.value)}>
            <option value="">{t("common.all")}</option>
            {categories.map((category) => (
              <option key={category.id} value={category.slug}>
                {loc(category, "name")}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <Label htmlFor="f-location">{t("search.filterLocation")}</Label>
          <Input
            id="f-location"
            value={state.location}
            onChange={(e) => set("location", e.target.value)}
            placeholder={t("search.anyLocation")}
          />
        </div>

        <div>
          <Label htmlFor="f-rating">{t("search.filterRating")}</Label>
          <Select id="f-rating" value={state.rating} onChange={(e) => set("rating", e.target.value)}>
            <option value="">{t("common.all")}</option>
            <option value="3">3+</option>
            <option value="4">4+</option>
            <option value="4.5">4.5+</option>
          </Select>
        </div>

        <div>
          <Label htmlFor="f-min">{t("search.filterPriceMin")}</Label>
          <Input
            id="f-min"
            type="number"
            min={0}
            value={state.min}
            onChange={(e) => set("min", e.target.value)}
            placeholder="0"
          />
        </div>

        <div>
          <Label htmlFor="f-max">{t("search.filterPriceMax")}</Label>
          <Input
            id="f-max"
            type="number"
            min={0}
            value={state.max}
            onChange={(e) => set("max", e.target.value)}
            placeholder="1000000"
          />
        </div>

        <div>
          <Label htmlFor="f-sort">{t("common.sort")}</Label>
          <Select id="f-sort" value={state.sort} onChange={(e) => set("sort", e.target.value)}>
            <option value="rating">{t("search.sortRating")}</option>
            <option value="price_asc">{t("search.sortPriceAsc")}</option>
            <option value="price_desc">{t("search.sortPriceDesc")}</option>
            <option value="newest">{t("search.sortNewest")}</option>
          </Select>
        </div>

        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-3">
          <Button type="submit">{t("common.search")}</Button>
          <Button type="button" variant="ghost" onClick={reset}>
            {t("common.reset")}
          </Button>
        </div>
      </div>
    </form>
  );
}

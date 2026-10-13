"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

import { CategoryIcon } from "@/components/category-icon";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n/provider";
import { formatMoney } from "@/lib/utils";
import { serviceSchema } from "@/lib/validation";
import type { Category, ServiceWithRelations } from "@/types/database";

/** Ijrochi o'z xizmatlari va narxlarini boshqaradi (TZ 2.2, 11). */
export function ServiceManager({
  services,
  categories,
}: {
  services: ServiceWithRelations[];
  categories: Array<Category & { children: Category[] }>;
}) {
  const { t, loc, lang } = useI18n();
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    category_id: "",
    title_uz: "",
    title_ru: "",
    description_uz: "",
    description_ru: "",
    price: "",
    price_type: "fixed",
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function set(field: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const parsed = serviceSchema.safeParse({ ...form, price: Number(form.price) });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setError(`${issue.path.join(".")}: ${issue.message}`);
      return;
    }

    setLoading(true);
    const response = await fetch("/api/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
    });
    setLoading(false);

    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      setError(result.error ?? t("common.error"));
      return;
    }

    setForm({
      category_id: "",
      title_uz: "",
      title_ru: "",
      description_uz: "",
      description_ru: "",
      price: "",
      price_type: "fixed",
    });
    setOpen(false);
    router.refresh();
  }

  async function remove(id: string) {
    setDeletingId(id);
    await fetch(`/api/services/${id}`, { method: "DELETE" });
    setDeletingId(null);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <Button onClick={() => setOpen((v) => !v)} variant={open ? "outline" : "default"}>
          {open ? t("common.cancel") : <><Plus className="h-4 w-4" />{t("dashboard.addService")}</>}
        </Button>
      </div>

      {open && (
        <Card>
          <CardHeader>
            <CardTitle>{t("dashboard.addService")}</CardTitle>
          </CardHeader>
          <CardBody>
            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <Label htmlFor="s-category">{t("order.serviceType")}</Label>
                <Select
                  id="s-category"
                  required
                  value={form.category_id}
                  onChange={(e) => set("category_id", e.target.value)}
                >
                  <option value="">—</option>
                  {categories.map((group) => (
                    <optgroup key={group.id} label={loc(group, "name")}>
                      {group.children.map((child) => (
                        <option key={child.id} value={child.id}>
                          {loc(child, "name")}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </Select>
              </div>

              {/* TZ 12: kontent ikki tilda saqlanadi */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="s-title-uz">Nomi (UZ)</Label>
                  <Input
                    id="s-title-uz"
                    required
                    value={form.title_uz}
                    onChange={(e) => set("title_uz", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="s-title-ru">Название (RU)</Label>
                  <Input
                    id="s-title-ru"
                    required
                    value={form.title_ru}
                    onChange={(e) => set("title_ru", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="s-desc-uz">Tavsif (UZ)</Label>
                  <Textarea
                    id="s-desc-uz"
                    rows={3}
                    value={form.description_uz}
                    onChange={(e) => set("description_uz", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="s-desc-ru">Описание (RU)</Label>
                  <Textarea
                    id="s-desc-ru"
                    rows={3}
                    value={form.description_ru}
                    onChange={(e) => set("description_ru", e.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="s-price">{t("offer.yourPrice")}</Label>
                  <Input
                    id="s-price"
                    type="number"
                    min={0}
                    step={1000}
                    required
                    value={form.price}
                    onChange={(e) => set("price", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="s-price-type">{t("common.sort")}</Label>
                  <Select
                    id="s-price-type"
                    value={form.price_type}
                    onChange={(e) => set("price_type", e.target.value)}
                  >
                    <option value="fixed">{t("common.fixedPrice")}</option>
                    <option value="hourly">{t("common.perHour")}</option>
                  </Select>
                </div>
              </div>

              <FieldError>{error}</FieldError>

              <Button type="submit" loading={loading}>
                {t("common.save")}
              </Button>
            </form>
          </CardBody>
        </Card>
      )}

      {services.length === 0 ? (
        <EmptyState title={t("dashboard.noServices")} />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {services.map((service) => (
            <li key={service.id} className="card flex items-start gap-3 p-4">
              {service.category && (
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
                  <CategoryIcon name={service.category.icon} className="h-4 w-4" />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-ink">{loc(service, "title")}</p>
                {service.category && (
                  <p className="text-xs text-ink-muted">{loc(service.category, "name")}</p>
                )}
                <p className="mt-1 text-sm font-semibold text-ink">
                  {formatMoney(service.price, lang)}{" "}
                  <span className="font-normal text-ink-muted">
                    · {service.price_type === "hourly" ? t("common.perHour") : t("common.fixedPrice")}
                  </span>
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t("common.delete")}
                loading={deletingId === service.id}
                onClick={() => remove(service.id)}
              >
                {deletingId !== service.id && <Trash2 className="h-4 w-4 text-rose-600" />}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

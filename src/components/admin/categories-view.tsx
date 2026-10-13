"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Plus } from "lucide-react";

import { AdminAction } from "@/components/admin/actions";
import { AdminTable, Td } from "@/components/admin/table";
import { CategoryIcon } from "@/components/category-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError, Input, Label, Select } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n/provider";
import { categorySchema } from "@/lib/validation";
import type { Category } from "@/types/database";

/** TZ 3.8: kategoriyalarni boshqarish (ikki tilli). */
export function AdminCategories({ categories }: { categories: Category[] }) {
  const { t, loc } = useI18n();
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ slug: "", name_uz: "", name_ru: "", icon: "wrench", parent_id: "" });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const parents = categories.filter((category) => category.parent_id === null);

  function set(field: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const parsed = categorySchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }

    setLoading(true);
    const response = await fetch("/api/admin/categories", {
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
    setForm({ slug: "", name_uz: "", name_ru: "", icon: "wrench", parent_id: "" });
    setOpen(false);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <Button onClick={() => setOpen((v) => !v)} variant={open ? "outline" : "default"}>
          {open ? t("common.cancel") : <><Plus className="h-4 w-4" />{t("admin.categories")}</>}
        </Button>
      </div>

      {open && (
        <Card>
          <CardHeader>
            <CardTitle>{t("admin.categories")}</CardTitle>
          </CardHeader>
          <CardBody>
            <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="c-slug">slug</Label>
                <Input
                  id="c-slug"
                  required
                  value={form.slug}
                  onChange={(e) => set("slug", e.target.value)}
                  placeholder="oyna-tozalash"
                />
              </div>
              <div>
                <Label htmlFor="c-parent">parent</Label>
                <Select id="c-parent" value={form.parent_id} onChange={(e) => set("parent_id", e.target.value)}>
                  <option value="">—</option>
                  {parents.map((parent) => (
                    <option key={parent.id} value={parent.id}>
                      {loc(parent, "name")}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="c-uz">name_uz</Label>
                <Input id="c-uz" required value={form.name_uz} onChange={(e) => set("name_uz", e.target.value)} />
              </div>
              <div>
                <Label htmlFor="c-ru">name_ru</Label>
                <Input id="c-ru" required value={form.name_ru} onChange={(e) => set("name_ru", e.target.value)} />
              </div>
              <div>
                <Label htmlFor="c-icon">icon</Label>
                <Input id="c-icon" value={form.icon} onChange={(e) => set("icon", e.target.value)} />
              </div>

              <div className="sm:col-span-2">
                <FieldError>{error}</FieldError>
                <Button type="submit" loading={loading} className="mt-2">
                  {t("common.save")}
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      )}

      <AdminTable headers={["", "slug", "UZ", "RU", "parent", ""]}>
        {categories.map((category) => {
          const parent = categories.find((item) => item.id === category.parent_id);
          return (
            <tr key={category.id} className={category.is_active ? undefined : "opacity-50"}>
              <Td>
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-100 text-ink-muted">
                  <CategoryIcon name={category.icon} className="h-4 w-4" />
                </span>
              </Td>
              <Td className="font-mono text-xs text-ink-muted">{category.slug}</Td>
              <Td className="text-ink">{category.name_uz}</Td>
              <Td className="text-ink">{category.name_ru}</Td>
              <Td className="text-ink-muted">
                {parent ? loc(parent, "name") : <Badge>root</Badge>}
              </Td>
              <Td>
                <AdminAction
                  endpoint={`/api/admin/categories/${category.id}`}
                  body={{ is_active: !category.is_active }}
                  label={category.is_active ? t("admin.hide") : t("admin.unhide")}
                />
              </Td>
            </tr>
          );
        })}
      </AdminTable>
    </div>
  );
}

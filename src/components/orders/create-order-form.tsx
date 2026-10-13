"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n/provider";
import { createClient } from "@/lib/supabase/client";
import { todayISO } from "@/lib/utils";
import { orderSchema, validateImageFile } from "@/lib/validation";
import type { Category } from "@/types/database";

export function CreateOrderForm({
  categories,
  userId,
}: {
  categories: Array<Category & { children: Category[] }>;
  userId: string;
}) {
  const { t, loc } = useI18n();
  const router = useRouter();
  const params = useSearchParams();

  const preselected = (() => {
    const slug = params.get("category");
    if (!slug) return "";
    for (const group of categories) {
      const match = group.children.find((child) => child.slug === slug);
      if (match) return match.id;
      if (group.slug === slug && group.children[0]) return group.children[0].id;
    }
    return "";
  })();

  const [form, setForm] = useState({
    category_id: preselected,
    title: "",
    description: "",
    address: "",
    scheduled_date: todayISO(),
    scheduled_time: "",
    budget: "",
  });
  const [photoUrl, setPhotoUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function set(field: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  // TZ 3.3 + 17: rasm ixtiyoriy, hajm va tur cheklangan.
  async function onFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    const check = validateImageFile(file);
    if (!check.ok) {
      setError(
        check.code === "fileType"
          ? t("validation.fileType")
          : t("validation.fileTooLarge", { n: check.max }),
      );
      event.target.value = "";
      return;
    }

    setError(null);
    setUploading(true);
    const supabase = createClient();
    const path = `${userId}/${Date.now()}-${file.name.replace(/[^\w.-]/g, "_")}`;
    const { error: uploadError } = await supabase.storage
      .from("order-photos")
      .upload(path, file, { upsert: false });
    setUploading(false);

    if (uploadError) {
      setError(uploadError.message);
      return;
    }
    const { data } = supabase.storage.from("order-photos").getPublicUrl(path);
    setPhotoUrl(data.publicUrl);
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const payload = {
      ...form,
      budget: form.budget ? Number(form.budget) : undefined,
      photo_url: photoUrl || "",
    };

    const parsed = orderSchema.safeParse(payload);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setError(`${issue.path.join(".")}: ${issue.message}`);
      return;
    }
    if (parsed.data.scheduled_date < todayISO()) {
      setError(t("validation.dateFuture"));
      return;
    }

    setLoading(true);
    const response = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
    });
    const result = await response.json();
    setLoading(false);

    if (!response.ok) {
      setError(result.error ?? t("common.error"));
      return;
    }

    router.push(`/orders/${result.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <Card>
        <CardBody className="space-y-5">
          <div>
            <Label htmlFor="category">{t("order.serviceType")}</Label>
            <Select
              id="category"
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

          <div>
            <Label htmlFor="title">{t("order.title")}</Label>
            <Input
              id="title"
              required
              minLength={5}
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder={t("order.titlePlaceholder")}
            />
          </div>

          <div>
            <Label htmlFor="description">{t("order.description")}</Label>
            <Textarea
              id="description"
              rows={4}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder={t("order.descriptionPlaceholder")}
            />
          </div>

          <div>
            <Label htmlFor="address">{t("order.address")}</Label>
            <Input
              id="address"
              required
              value={form.address}
              onChange={(e) => set("address", e.target.value)}
              placeholder={t("order.addressPlaceholder")}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor="date">{t("order.date")}</Label>
              <Input
                id="date"
                type="date"
                required
                min={todayISO()}
                value={form.scheduled_date}
                onChange={(e) => set("scheduled_date", e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="time">
                {t("order.time")}{" "}
                <span className="font-normal text-ink-light">({t("common.optional")})</span>
              </Label>
              <Input
                id="time"
                type="time"
                value={form.scheduled_time}
                onChange={(e) => set("scheduled_time", e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="budget">{t("order.budget")}</Label>
              <Input
                id="budget"
                type="number"
                min={0}
                step={1000}
                value={form.budget}
                onChange={(e) => set("budget", e.target.value)}
                placeholder={t("order.budgetPlaceholder")}
              />
            </div>
          </div>

          {/* Fotosurat — ixtiyoriy (TZ 3.3) */}
          <div>
            <Label htmlFor="photo">
              {t("order.photo")}{" "}
              <span className="font-normal text-ink-light">({t("common.optional")})</span>
            </Label>

            {photoUrl ? (
              <div className="relative inline-block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photoUrl} alt="" className="h-32 w-44 rounded-xl object-cover" />
                <button
                  type="button"
                  onClick={() => setPhotoUrl("")}
                  className="absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full bg-ink text-white"
                  aria-label={t("common.delete")}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <label className="flex h-32 w-44 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 text-ink-muted transition-colors hover:border-brand-400 hover:text-brand-700">
                {uploading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    <ImagePlus className="h-5 w-5" />
                    <span className="text-xs">{t("order.photoHint")}</span>
                  </>
                )}
                <input
                  id="photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={onFileChange}
                  disabled={uploading}
                />
              </label>
            )}
          </div>

          <FieldError>{error}</FieldError>
        </CardBody>
      </Card>

      <Button type="submit" size="lg" className="w-full sm:w-auto" loading={loading}>
        {t("order.submit")}
      </Button>
    </form>
  );
}

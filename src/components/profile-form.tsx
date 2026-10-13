"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError, Input, Label, Textarea } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n/provider";
import { createClient } from "@/lib/supabase/client";
import { initials } from "@/lib/utils";
import { customerProfileSchema, taskerProfileSchema, validateImageFile } from "@/lib/validation";
import type { AppUser, Tasker } from "@/types/database";

export function ProfileForm({ user, tasker }: { user: AppUser; tasker: Tasker | null }) {
  const { t } = useI18n();
  const router = useRouter();
  const isTasker = user.role === "tasker" && tasker !== null;

  const [form, setForm] = useState({
    name: user.name,
    surname: user.surname,
    phone: user.phone ?? "",
    profession_uz: tasker?.profession_uz ?? "",
    profession_ru: tasker?.profession_ru ?? "",
    bio: tasker?.bio ?? "",
    experience: String(tasker?.experience ?? 0),
    location: tasker?.location ?? "",
    work_hours: tasker?.work_hours ?? "",
  });
  const [avatar, setAvatar] = useState(user.avatar ?? "");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  function set(field: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function onAvatarChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    const check = validateImageFile(file);
    if (!check.ok) {
      setError(
        check.code === "fileType"
          ? t("validation.fileType")
          : t("validation.fileTooLarge", { n: check.max }),
      );
      return;
    }

    setError(null);
    setUploading(true);
    const supabase = createClient();
    const path = `${user.id}/avatar-${Date.now()}`;
    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(path, file, { upsert: true });
    setUploading(false);

    if (uploadError) {
      setError(uploadError.message);
      return;
    }
    setAvatar(supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl);
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSaved(false);

    const payload = isTasker
      ? { ...form, avatar, experience: Number(form.experience) }
      : { name: form.name, surname: form.surname, phone: form.phone, avatar };

    const schema = isTasker ? taskerProfileSchema : customerProfileSchema;
    const parsed = schema.safeParse(payload);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setError(`${issue.path.join(".")}: ${issue.message}`);
      return;
    }

    setLoading(true);
    const response = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
    });
    setLoading(false);

    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      setError(result.error ?? t("common.error"));
      return;
    }
    setSaved(true);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle>{t("nav.profile")}</CardTitle>
        </CardHeader>
        <CardBody className="space-y-5">
          <div className="flex items-center gap-4">
            <Avatar src={avatar} fallback={initials(form.name, form.surname)} size={72} />
            <label className="cursor-pointer rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-slate-50">
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                t("common.edit")
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={onAvatarChange}
                disabled={uploading}
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="p-name">{t("auth.name")}</Label>
              <Input id="p-name" required value={form.name} onChange={(e) => set("name", e.target.value)} />
            </div>
            <div>
              <Label htmlFor="p-surname">{t("auth.surname")}</Label>
              <Input
                id="p-surname"
                required
                value={form.surname}
                onChange={(e) => set("surname", e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="p-phone">{t("auth.phone")}</Label>
              <Input
                id="p-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                placeholder="+998 90 123 45 67"
              />
            </div>
            <div>
              <Label htmlFor="p-email">{t("auth.email")}</Label>
              <Input id="p-email" value={user.email} disabled />
            </div>
          </div>
        </CardBody>
      </Card>

      {isTasker && (
        <Card>
          <CardHeader>
            <CardTitle>{t("tasker.profile")}</CardTitle>
          </CardHeader>
          <CardBody className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="p-prof-uz">{t("tasker.profession")} (UZ)</Label>
                <Input
                  id="p-prof-uz"
                  value={form.profession_uz}
                  onChange={(e) => set("profession_uz", e.target.value)}
                  placeholder="Santexnik"
                />
              </div>
              <div>
                <Label htmlFor="p-prof-ru">{t("tasker.profession")} (RU)</Label>
                <Input
                  id="p-prof-ru"
                  value={form.profession_ru}
                  onChange={(e) => set("profession_ru", e.target.value)}
                  placeholder="Сантехник"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="p-bio">{t("tasker.bio")}</Label>
              <Textarea
                id="p-bio"
                rows={4}
                value={form.bio}
                onChange={(e) => set("bio", e.target.value)}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <Label htmlFor="p-exp">{t("tasker.experience")}</Label>
                <Input
                  id="p-exp"
                  type="number"
                  min={0}
                  max={70}
                  value={form.experience}
                  onChange={(e) => set("experience", e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="p-loc">{t("tasker.location")}</Label>
                <Input
                  id="p-loc"
                  value={form.location}
                  onChange={(e) => set("location", e.target.value)}
                  placeholder="Toshkent"
                />
              </div>
              <div>
                <Label htmlFor="p-hours">{t("tasker.workHours")}</Label>
                <Input
                  id="p-hours"
                  value={form.work_hours}
                  onChange={(e) => set("work_hours", e.target.value)}
                  placeholder="09:00 - 19:00"
                />
              </div>
            </div>
          </CardBody>
        </Card>
      )}

      <FieldError>{error}</FieldError>
      {saved && (
        <p className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800">{t("common.save")} ✓</p>
      )}

      <Button type="submit" size="lg" loading={loading}>
        {t("common.save")}
      </Button>
    </form>
  );
}

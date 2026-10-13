"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Briefcase, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n/provider";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { cn } from "@/lib/utils";
import { registerSchema } from "@/lib/validation";

type Role = "customer" | "tasker";

export function RegisterForm() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const params = useSearchParams();

  const [role, setRole] = useState<Role>(params.get("role") === "tasker" ? "tasker" : "customer");
  const [form, setForm] = useState({
    name: "",
    surname: "",
    email: "",
    phone: "",
    password: "",
    location: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function update(field: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const parsed = registerSchema.safeParse({ ...form, role });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setError(`${issue.path.join(".")}: ${t("validation.required")}`);
      return;
    }
    if (!isSupabaseConfigured) {
      setError(t("setup.text"));
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        // TZ 17: rol serverdagi trigger bilan cheklanadi — admin bo'lib bo'lmaydi.
        data: {
          name: parsed.data.name,
          surname: parsed.data.surname,
          phone: parsed.data.phone ?? "",
          role: parsed.data.role,
          location: parsed.data.location ?? "",
          language: lang,
        },
        emailRedirectTo:
          typeof window !== "undefined" ? `${window.location.origin}/auth/callback` : undefined,
      },
    });
    setLoading(false);

    if (signUpError) {
      setError(signUpError.message);
      return;
    }

    if (data.session) {
      router.push(role === "tasker" ? "/dashboard/tasker" : "/dashboard/customer");
      router.refresh();
      return;
    }
    setNotice(t("auth.checkEmail"));
  }

  const roles: Array<{ value: Role; icon: typeof UserRound; label: string; hint: string }> = [
    { value: "customer", icon: UserRound, label: t("auth.asCustomer"), hint: t("auth.asCustomerHint") },
    { value: "tasker", icon: Briefcase, label: t("auth.asTasker"), hint: t("auth.asTaskerHint") },
  ];

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <fieldset>
        <legend className="field-label">{t("auth.iam")}</legend>
        <div className="grid grid-cols-2 gap-3">
          {roles.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setRole(option.value)}
              aria-pressed={role === option.value}
              className={cn(
                "rounded-xl border p-3 text-left transition-colors",
                role === option.value
                  ? "border-brand-600 bg-brand-50 ring-1 ring-brand-600"
                  : "border-slate-300 hover:bg-slate-50",
              )}
            >
              <option.icon
                className={cn("h-5 w-5", role === option.value ? "text-brand-700" : "text-ink-light")}
              />
              <p className="mt-2 text-sm font-semibold text-ink">{option.label}</p>
              <p className="text-xs text-ink-muted">{option.hint}</p>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="name">{t("auth.name")}</Label>
          <Input id="name" required value={form.name} onChange={(e) => update("name", e.target.value)} />
        </div>
        <div>
          <Label htmlFor="surname">{t("auth.surname")}</Label>
          <Input
            id="surname"
            required
            value={form.surname}
            onChange={(e) => update("surname", e.target.value)}
          />
        </div>
      </div>

      <div>
        <Label htmlFor="email">{t("auth.email")}</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={form.email}
          onChange={(e) => update("email", e.target.value)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="phone">
            {t("auth.phone")} <span className="font-normal text-ink-light">({t("common.optional")})</span>
          </Label>
          <Input
            id="phone"
            type="tel"
            placeholder="+998 90 123 45 67"
            value={form.phone}
            onChange={(e) => update("phone", e.target.value)}
          />
        </div>
        {role === "tasker" && (
          <div>
            <Label htmlFor="location">{t("auth.location")}</Label>
            <Input
              id="location"
              placeholder="Toshkent"
              value={form.location}
              onChange={(e) => update("location", e.target.value)}
            />
          </div>
        )}
      </div>

      <div>
        <Label htmlFor="password">{t("auth.password")}</Label>
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={form.password}
          onChange={(e) => update("password", e.target.value)}
        />
        <p className="mt-1.5 text-xs text-ink-light">{t("auth.passwordHint")}</p>
      </div>

      <FieldError>{error}</FieldError>
      {notice && (
        <p className="rounded-xl bg-brand-50 px-3.5 py-2.5 text-sm text-brand-800">{notice}</p>
      )}

      <Button type="submit" className="w-full" size="lg" loading={loading}>
        {t("auth.submitRegister")}
      </Button>

      <p className="text-center text-sm text-ink-muted">
        {t("auth.haveAccount")}{" "}
        <Link href="/login" className="font-medium text-brand-700 hover:underline">
          {t("nav.login")}
        </Link>
      </p>
    </form>
  );
}

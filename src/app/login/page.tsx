import { Suspense } from "react";

import { LoginForm } from "@/components/auth/login-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { getServerT } from "@/lib/i18n/server";

export const metadata = { title: "Kirish" };

export default function LoginPage() {
  const { t } = getServerT();

  return (
    <AuthShell title={t("auth.loginTitle")} subtitle={t("auth.loginSubtitle")}>
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}

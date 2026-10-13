import Link from "next/link";

import { Button } from "@/components/ui/button";
import { getServerT } from "@/lib/i18n/server";

export default function NotFound() {
  const { t } = getServerT();

  return (
    <div className="container grid place-items-center py-24 text-center">
      <p className="text-6xl font-black text-brand-600">404</p>
      <h1 className="mt-4 text-xl font-semibold text-ink">{t("common.empty")}</h1>
      <Button asChild className="mt-6">
        <Link href="/">{t("nav.home")}</Link>
      </Button>
    </div>
  );
}

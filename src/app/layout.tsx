import type { Metadata, Viewport } from "next";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { SetupNotice } from "@/components/setup-notice";
import { I18nProvider } from "@/lib/i18n/provider";
import { getServerLang } from "@/lib/i18n/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSessionProfile } from "@/lib/supabase/queries";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "UstaGO — maishiy xizmatlar marketplace",
    template: "%s · UstaGO",
  },
  description:
    "UstaGO — uy va kundalik xizmatlar uchun ishonchli ustalarni topish platformasi. Buyurtma bering, takliflarni solishtiring va eng mos ijrochini tanlang.",
  keywords: ["UstaGO", "usta", "xizmat", "marketplace", "O'zbekiston", "tozalash", "ta'mirlash"],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#059669",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = getServerLang();
  const profile = await getSessionProfile();

  return (
    <html lang={lang}>
      <body className="flex min-h-screen flex-col">
        <I18nProvider initialLang={lang}>
          {!isSupabaseConfigured && <SetupNotice />}
          <SiteHeader user={profile?.user ?? null} />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </I18nProvider>
      </body>
    </html>
  );
}

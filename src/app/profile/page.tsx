import { redirect } from "next/navigation";

import { ProfileForm } from "@/components/profile-form";
import { getServerT } from "@/lib/i18n/server";
import { getSessionProfile } from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";
export const metadata = { title: "Profil" };

export default async function ProfilePage() {
  const { t } = getServerT();
  const profile = await getSessionProfile();
  if (!profile) redirect("/login?next=/profile");

  return (
    <div className="container max-w-3xl py-10">
      <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        {t("dashboard.editProfile")}
      </h1>
      <div className="mt-8">
        <ProfileForm user={profile.user} tasker={profile.tasker} />
      </div>
    </div>
  );
}

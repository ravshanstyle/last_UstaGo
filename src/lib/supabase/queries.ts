import "server-only";

import { cache } from "react";

import type { AppUser, Tasker } from "@/types/database";
import { createClient } from "./server";
import { isSupabaseConfigured } from "./config";

export interface SessionProfile {
  user: AppUser;
  tasker: Tasker | null;
}

/**
 * Joriy sessiya profili. Bir so'rov davomida keshlanadi, shuning uchun
 * bir nechta komponent chaqirsa ham bitta so'rov ketadi.
 */
export const getSessionProfile = cache(async (): Promise<SessionProfile | null> => {
  if (!isSupabaseConfigured) return null;

  const supabase = createClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser) return null;

  const { data: user } = await supabase
    .from("users")
    .select("*")
    .eq("id", authUser.id)
    .maybeSingle<AppUser>();

  if (!user) return null;

  let tasker: Tasker | null = null;
  if (user.role === "tasker") {
    const { data } = await supabase
      .from("taskers")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle<Tasker>();
    tasker = data ?? null;
  }

  return { user, tasker };
});

/** Sahifa uchun majburiy autentifikatsiya — chaqiruvchi redirect qiladi. */
export async function requireProfile(): Promise<SessionProfile | null> {
  return getSessionProfile();
}

import "server-only";

import { NextResponse } from "next/server";
import type { ZodSchema } from "zod";

import { createClient } from "./supabase/server";
import type { AppUser } from "@/types/database";

export function jsonError(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

/**
 * TZ 17: har bir yozuv amali serverda autentifikatsiya bilan tekshiriladi.
 * RLS ikkinchi himoya qatlami bo'lib qoladi.
 */
export async function requireUser(): Promise<
  { ok: true; user: AppUser; supabase: ReturnType<typeof createClient> } | { ok: false; response: NextResponse }
> {
  const supabase = createClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser) return { ok: false, response: jsonError("UNAUTHORIZED", 401) };

  const { data: user } = await supabase.from("users").select("*").eq("id", authUser.id).maybeSingle();
  if (!user) return { ok: false, response: jsonError("PROFILE_NOT_FOUND", 404) };
  if ((user as AppUser).is_blocked) return { ok: false, response: jsonError("BLOCKED", 403) };

  return { ok: true, user: user as AppUser, supabase };
}

/** TZ 17: admin endpointlarni himoyalash. */
export async function requireAdmin() {
  const result = await requireUser();
  if (!result.ok) return result;
  if (result.user.role !== "admin") {
    return { ok: false as const, response: jsonError("FORBIDDEN", 403) };
  }
  return result;
}

export async function requireTasker() {
  const result = await requireUser();
  if (!result.ok) return result;
  if (result.user.role !== "tasker") {
    return { ok: false as const, response: jsonError("TASKER_ONLY", 403) };
  }
  const { data: tasker } = await result.supabase
    .from("taskers")
    .select("id")
    .eq("user_id", result.user.id)
    .maybeSingle();
  if (!tasker) return { ok: false as const, response: jsonError("TASKER_PROFILE_NOT_FOUND", 404) };

  return { ...result, taskerId: (tasker as { id: string }).id };
}

/** Zod bilan body'ni tekshirish. */
export async function parseBody<T>(
  request: Request,
  schema: ZodSchema<T>,
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { ok: false, response: jsonError("INVALID_JSON", 400) };
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      response: jsonError("VALIDATION_FAILED", 422, {
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          code: issue.code,
          message: issue.message,
        })),
      }),
    };
  }
  return { ok: true, data: parsed.data };
}

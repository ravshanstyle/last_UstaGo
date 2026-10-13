import { NextResponse } from "next/server";

import { jsonError, parseBody, requireUser } from "@/lib/api";
import { customerProfileSchema, taskerProfileSchema } from "@/lib/validation";

/** Profilni yangilash. role / rating / verified serverda o'zgarmaydi (TZ 17). */
export async function PATCH(request: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const isTasker = auth.user.role === "tasker";
  const body = await parseBody(request, isTasker ? taskerProfileSchema : customerProfileSchema);
  if (!body.ok) return body.response;

  const input = body.data as Record<string, unknown>;

  const { error: userError } = await auth.supabase
    .from("users")
    .update({
      name: input.name,
      surname: input.surname,
      phone: (input.phone as string) || null,
      avatar: (input.avatar as string) || null,
    })
    .eq("id", auth.user.id);

  if (userError) return jsonError(userError.message, 400);

  if (isTasker) {
    const { error: taskerError } = await auth.supabase
      .from("taskers")
      .update({
        profession_uz: (input.profession_uz as string) ?? "",
        profession_ru: (input.profession_ru as string) ?? "",
        bio: (input.bio as string) ?? "",
        experience: input.experience ?? 0,
        location: (input.location as string) ?? "",
        work_hours: (input.work_hours as string) ?? "",
      })
      .eq("user_id", auth.user.id);

    if (taskerError) return jsonError(taskerError.message, 400);
  }

  return NextResponse.json({ ok: true });
}

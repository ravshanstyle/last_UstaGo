import { NextResponse } from "next/server";
import { z } from "zod";

import { jsonError, parseBody, requireAdmin } from "@/lib/api";

const schema = z.object({
  is_blocked: z.boolean().optional(),
  role: z.enum(["customer", "tasker", "admin"]).optional(),
});

/** TZ 3.8: foydalanuvchilarni boshqarish. Faqat admin. */
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await parseBody(request, schema);
  if (!body.ok) return body.response;

  // Admin o'z rolini tushirib yuborib panelni yopib qo'ymasin.
  if (params.id === auth.user.id && body.data.role && body.data.role !== "admin") {
    return jsonError("CANNOT_DEMOTE_SELF", 409);
  }

  const { error } = await auth.supabase.from("users").update(body.data).eq("id", params.id);
  if (error) return jsonError(error.message, 400);
  return NextResponse.json({ ok: true });
}

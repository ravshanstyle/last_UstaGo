import { NextResponse } from "next/server";
import { z } from "zod";

import { jsonError, parseBody, requireAdmin } from "@/lib/api";

const schema = z.object({
  verified: z.boolean().optional(),
  is_active: z.boolean().optional(),
});

/** TZ 3.8: ijrochilarni boshqarish (tasdiqlash / faolsizlantirish). */
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await parseBody(request, schema);
  if (!body.ok) return body.response;

  const { error } = await auth.supabase.from("taskers").update(body.data).eq("id", params.id);
  if (error) return jsonError(error.message, 400);
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { z } from "zod";

import { jsonError, parseBody, requireAdmin } from "@/lib/api";

const schema = z.object({
  name_uz: z.string().trim().min(2).max(80).optional(),
  name_ru: z.string().trim().min(2).max(80).optional(),
  icon: z.string().trim().max(40).optional(),
  is_active: z.boolean().optional(),
});

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await parseBody(request, schema);
  if (!body.ok) return body.response;

  const { error } = await auth.supabase.from("categories").update(body.data).eq("id", params.id);
  if (error) return jsonError(error.message, 400);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { error } = await auth.supabase.from("categories").delete().eq("id", params.id);
  if (error) return jsonError(error.message, 409, { hint: "Kategoriyaga bog'langan yozuvlar bor" });
  return NextResponse.json({ ok: true });
}

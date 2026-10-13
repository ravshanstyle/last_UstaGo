import { NextResponse } from "next/server";
import { z } from "zod";

import { jsonError, parseBody, requireAdmin } from "@/lib/api";

const schema = z.object({ is_hidden: z.boolean() });

/** TZ 3.8: sharhlarni moderatsiya qilish. */
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await parseBody(request, schema);
  if (!body.ok) return body.response;

  const { error } = await auth.supabase.from("reviews").update(body.data).eq("id", params.id);
  if (error) return jsonError(error.message, 400);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { error } = await auth.supabase.from("reviews").delete().eq("id", params.id);
  if (error) return jsonError(error.message, 400);
  return NextResponse.json({ ok: true });
}

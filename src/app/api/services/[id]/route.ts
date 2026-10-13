import { NextResponse } from "next/server";

import { jsonError, parseBody, requireTasker } from "@/lib/api";
import { serviceSchema } from "@/lib/validation";

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const auth = await requireTasker();
  if (!auth.ok) return auth.response;

  const body = await parseBody(request, serviceSchema.partial());
  if (!body.ok) return body.response;

  const { error } = await auth.supabase
    .from("services")
    .update(body.data)
    .eq("id", params.id)
    .eq("tasker_id", auth.taskerId);

  if (error) return jsonError(error.message, 400);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  const auth = await requireTasker();
  if (!auth.ok) return auth.response;

  const { error } = await auth.supabase
    .from("services")
    .delete()
    .eq("id", params.id)
    .eq("tasker_id", auth.taskerId);

  if (error) return jsonError(error.message, 400);
  return NextResponse.json({ ok: true });
}

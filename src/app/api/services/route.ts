import { NextResponse } from "next/server";

import { jsonError, parseBody, requireTasker } from "@/lib/api";
import { serviceSchema } from "@/lib/validation";

/** Ijrochi o'z xizmatini qo'shadi (TZ 2.2). */
export async function POST(request: Request) {
  const auth = await requireTasker();
  if (!auth.ok) return auth.response;

  const body = await parseBody(request, serviceSchema);
  if (!body.ok) return body.response;

  const { data, error } = await auth.supabase
    .from("services")
    .insert({ ...body.data, tasker_id: auth.taskerId })
    .select("id")
    .single();

  if (error) return jsonError(error.message, 400);
  return NextResponse.json({ id: (data as { id: string }).id }, { status: 201 });
}

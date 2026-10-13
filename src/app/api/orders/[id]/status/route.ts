import { NextResponse } from "next/server";
import { z } from "zod";

import { jsonError, parseBody, requireUser } from "@/lib/api";

const schema = z.object({
  status: z.enum([
    "searching",
    "tasker_selected",
    "confirmed",
    "in_progress",
    "completed",
    "cancelled",
  ]),
});

/** TZ 3.5: status o'tishlari serverdagi `advance_order_status` da tekshiriladi. */
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const body = await parseBody(request, schema);
  if (!body.ok) return body.response;

  const { data, error } = await auth.supabase.rpc("advance_order_status", {
    p_order_id: params.id,
    p_status: body.data.status,
  });

  if (error) return jsonError(error.message, 400);
  return NextResponse.json({ order: data });
}

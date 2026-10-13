import { NextResponse } from "next/server";

import { jsonError, parseBody, requireTasker } from "@/lib/api";
import { offerSchema } from "@/lib/validation";

/** TZ 3.4: ijrochi taklif yuboradi. */
export async function POST(request: Request) {
  const auth = await requireTasker();
  if (!auth.ok) return auth.response;

  const body = await parseBody(request, offerSchema);
  if (!body.ok) return body.response;

  const { data, error } = await auth.supabase
    .from("offers")
    .insert({
      order_id: body.data.order_id,
      tasker_id: auth.taskerId,
      price: body.data.price,
      message: body.data.message || "",
    })
    .select("id")
    .single();

  if (error) {
    // unique (order_id, tasker_id) — takroriy taklif
    if (error.code === "23505") return jsonError("OFFER_ALREADY_SENT", 409);
    return jsonError(error.message, 400);
  }
  return NextResponse.json({ id: (data as { id: string }).id }, { status: 201 });
}

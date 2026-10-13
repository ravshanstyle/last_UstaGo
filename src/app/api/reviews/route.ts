import { NextResponse } from "next/server";

import { jsonError, parseBody, requireUser } from "@/lib/api";
import { reviewSchema } from "@/lib/validation";

/** TZ 3.7: bajarilgan buyurtmaga 1-5 yulduz va sharh. Bir buyurtmaga bir marta. */
export async function POST(request: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const body = await parseBody(request, reviewSchema);
  if (!body.ok) return body.response;

  const { data: order, error: orderError } = await auth.supabase
    .from("orders")
    .select("id, customer_id, tasker_id, status")
    .eq("id", body.data.order_id)
    .maybeSingle();

  if (orderError || !order) return jsonError("ORDER_NOT_FOUND", 404);

  const row = order as { customer_id: string; tasker_id: string | null; status: string };
  if (row.customer_id !== auth.user.id) return jsonError("FORBIDDEN", 403);
  if (!row.tasker_id) return jsonError("NO_TASKER", 409);
  if (!["completed", "reviewed"].includes(row.status)) return jsonError("ORDER_NOT_COMPLETED", 409);

  const { error } = await auth.supabase.from("reviews").insert({
    order_id: body.data.order_id,
    customer_id: auth.user.id,
    tasker_id: row.tasker_id,
    rating: body.data.rating,
    comment: body.data.comment || "",
  });

  if (error) {
    // TZ 17: takroriy review'ning oldini olish (unique order_id).
    if (error.code === "23505") return jsonError("REVIEW_ALREADY_EXISTS", 409);
    return jsonError(error.message, 400);
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}

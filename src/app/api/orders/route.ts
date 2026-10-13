import { NextResponse } from "next/server";

import { jsonError, parseBody, requireUser } from "@/lib/api";
import { orderSchema } from "@/lib/validation";

/** TZ 3.3: buyurtma yaratish. */
export async function POST(request: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const body = await parseBody(request, orderSchema);
  if (!body.ok) return body.response;

  const input = body.data;

  // Sana o'tmishda bo'lmasin (TZ 17: server-side validation).
  const today = new Date().toISOString().slice(0, 10);
  if (input.scheduled_date < today) return jsonError("DATE_IN_PAST", 422);

  const { data, error } = await auth.supabase
    .from("orders")
    .insert({
      customer_id: auth.user.id,
      category_id: input.category_id,
      service_id: input.service_id || null,
      title: input.title,
      description: input.description || "",
      address: input.address,
      scheduled_date: input.scheduled_date,
      scheduled_time: input.scheduled_time || null,
      budget: input.budget ?? null,
      photo_url: input.photo_url || null,
      status: "searching",
    })
    .select("id")
    .single();

  if (error) return jsonError(error.message, 400);
  return NextResponse.json({ id: (data as { id: string }).id }, { status: 201 });
}

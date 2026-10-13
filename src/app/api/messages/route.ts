import { NextResponse } from "next/server";

import { jsonError, parseBody, requireUser } from "@/lib/api";
import { messageSchema } from "@/lib/validation";

/** TZ 3.6: buyurtma kontekstiga bog'langan chat. Kirish RLS bilan cheklanadi. */
export async function POST(request: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const body = await parseBody(request, messageSchema);
  if (!body.ok) return body.response;

  const { data, error } = await auth.supabase
    .from("messages")
    .insert({
      order_id: body.data.order_id,
      sender_id: auth.user.id,
      message: body.data.message,
    })
    .select("*")
    .single();

  if (error) return jsonError(error.message, 403);
  return NextResponse.json({ message: data }, { status: 201 });
}

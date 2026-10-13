import { NextResponse } from "next/server";

import { jsonError, requireUser } from "@/lib/api";

/** TZ 3.4: buyurtmachi bitta ijrochini tanlaydi (atomik RPC). */
export async function POST(_request: Request, { params }: { params: { id: string } }) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase.rpc("accept_offer", { p_offer_id: params.id });
  if (error) return jsonError(error.message, 400);

  return NextResponse.json({ order: data });
}

import { NextResponse } from "next/server";

import { jsonError, parseBody, requireAdmin } from "@/lib/api";
import { categorySchema } from "@/lib/validation";

/** TZ 3.8: kategoriyalarni boshqarish. */
export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await parseBody(request, categorySchema);
  if (!body.ok) return body.response;

  const { error } = await auth.supabase.from("categories").insert({
    slug: body.data.slug,
    name_uz: body.data.name_uz,
    name_ru: body.data.name_ru,
    icon: body.data.icon || "wrench",
    parent_id: body.data.parent_id || null,
  });

  if (error) {
    if (error.code === "23505") return jsonError("SLUG_EXISTS", 409);
    return jsonError(error.message, 400);
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}

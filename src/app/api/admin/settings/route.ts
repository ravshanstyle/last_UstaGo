import { NextResponse } from "next/server";

import { jsonError, parseBody, requireAdmin } from "@/lib/api";
import { commissionSchema } from "@/lib/validation";

/** TZ 16: komissiya foizi — admin sozlamasi. */
export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await parseBody(request, commissionSchema);
  if (!body.ok) return body.response;

  const { error } = await auth.supabase
    .from("platform_settings")
    .upsert(
      { key: "commission_percent", value: body.data.commission_percent, updated_at: new Date().toISOString() },
      { onConflict: "key" },
    );

  if (error) return jsonError(error.message, 400);
  return NextResponse.json({ ok: true });
}

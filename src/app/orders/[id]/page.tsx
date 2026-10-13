import { notFound, redirect } from "next/navigation";

import { OrderDetail } from "@/components/orders/order-detail";
import { getOrderById } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/supabase/queries";
import type { Message, OfferWithTasker, Review } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function OrderPage({ params }: { params: { id: string } }) {
  const profile = await getSessionProfile();
  if (!profile) redirect(`/login?next=/orders/${params.id}`);

  const order = await getOrderById(params.id);
  if (!order) notFound();

  const supabase = createClient();

  // RLS tufayli har bir rol faqat ko'rishga haqli yozuvlarni oladi.
  const [offersResult, messagesResult, reviewResult] = await Promise.all([
    supabase
      .from("offers")
      .select("*, tasker:taskers(*, user:users(*))")
      .eq("order_id", order.id)
      .order("price", { ascending: true }),
    supabase.from("messages").select("*").eq("order_id", order.id).order("created_at"),
    supabase.from("reviews").select("*").eq("order_id", order.id).maybeSingle(),
  ]);

  return (
    <OrderDetail
      order={order}
      offers={(offersResult.data as OfferWithTasker[]) ?? []}
      messages={(messagesResult.data as Message[]) ?? []}
      review={(reviewResult.data as Review) ?? null}
      currentUser={profile.user}
      viewerTaskerId={profile.tasker?.id ?? null}
    />
  );
}

import { notFound } from "next/navigation";

import { TaskerProfile } from "@/components/tasker-profile";
import { getTaskerById, getTaskerReviews, getTaskerServices } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function TaskerPage({ params }: { params: { id: string } }) {
  const tasker = await getTaskerById(params.id);
  if (!tasker) notFound();

  const [services, reviews] = await Promise.all([
    getTaskerServices(tasker.id),
    getTaskerReviews(tasker.id),
  ]);

  return <TaskerProfile tasker={tasker} services={services} reviews={reviews} />;
}

"use client";

import { TaskerCard } from "@/components/cards";
import type { TaskerWithUser } from "@/types/database";

export function TaskersGrid({ taskers }: { taskers: TaskerWithUser[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {taskers.map((tasker) => (
        <TaskerCard key={tasker.id} tasker={tasker} />
      ))}
    </div>
  );
}

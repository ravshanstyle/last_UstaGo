"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";

/**
 * Admin jadvallaridagi kichik amallar tugmasi.
 * Har bir so'rov `/api/admin/*` orqali ketadi va serverda rol tekshiriladi.
 */
export function AdminAction({
  endpoint,
  method = "PATCH",
  body,
  label,
  variant = "outline",
  confirmText,
}: {
  endpoint: string;
  method?: "PATCH" | "DELETE" | "POST";
  body?: Record<string, unknown>;
  label: string;
  variant?: "default" | "outline" | "ghost" | "danger";
  confirmText?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function run() {
    if (confirmText && !window.confirm(confirmText)) return;

    setLoading(true);
    await fetch(endpoint, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    setLoading(false);
    router.refresh();
  }

  return (
    <Button size="sm" variant={variant} loading={loading} onClick={run}>
      {label}
    </Button>
  );
}

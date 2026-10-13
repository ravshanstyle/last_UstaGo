import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

import type { Lang, OrderStatus } from "@/types/database";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const LOCALES: Record<Lang, string> = { uz: "uz-UZ", ru: "ru-RU" };

/** 300000 -> "300 000 so'm" / "300 000 сум" */
export function formatMoney(value: number | null | undefined, lang: Lang = "uz"): string {
  if (value === null || value === undefined) return "—";
  const formatted = new Intl.NumberFormat(LOCALES[lang], { maximumFractionDigits: 0 }).format(value);
  return `${formatted} ${lang === "ru" ? "сум" : "so'm"}`;
}

export function formatNumber(value: number, lang: Lang = "uz"): string {
  return new Intl.NumberFormat(LOCALES[lang]).format(value);
}

export function formatDate(value: string | null | undefined, lang: Lang = "uz"): string {
  if (!value) return "—";
  const date = new Date(value.length <= 10 ? `${value}T00:00:00` : value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(LOCALES[lang], {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(value: string | null | undefined, lang: Lang = "uz"): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(LOCALES[lang], {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/** "14:30:00" -> "14:30" */
export function formatTime(value: string | null | undefined): string {
  if (!value) return "";
  return value.slice(0, 5);
}

export function initials(name?: string | null, surname?: string | null): string {
  const first = (name ?? "").trim().charAt(0);
  const second = (surname ?? "").trim().charAt(0);
  return `${first}${second}`.toUpperCase() || "U";
}

export function fullName(user?: { name?: string; surname?: string } | null): string {
  if (!user) return "—";
  return `${user.name ?? ""} ${user.surname ?? ""}`.trim() || "—";
}

export const STATUS_STYLES: Record<OrderStatus, string> = {
  created: "bg-slate-100 text-slate-700 ring-slate-200",
  searching: "bg-sky-50 text-sky-700 ring-sky-200",
  offers_received: "bg-amber-50 text-amber-700 ring-amber-200",
  tasker_selected: "bg-violet-50 text-violet-700 ring-violet-200",
  confirmed: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  in_progress: "bg-blue-50 text-blue-700 ring-blue-200",
  completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  reviewed: "bg-teal-50 text-teal-700 ring-teal-200",
  cancelled: "bg-rose-50 text-rose-700 ring-rose-200",
};

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Supabase xatolarini foydalanuvchiga ko'rsatiladigan matnga aylantirish. */
export function humanizeError(error: unknown, fallback: string): string {
  if (!error) return fallback;
  const message = typeof error === "string" ? error : (error as { message?: string }).message;
  if (!message) return fallback;

  const map: Record<string, string> = {
    FORBIDDEN: "forbidden",
    ORDER_NOT_OPEN: "order_not_open",
    INVALID_TRANSITION: "invalid_transition",
  };
  for (const key of Object.keys(map)) {
    if (message.includes(key)) return message;
  }
  return message;
}

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

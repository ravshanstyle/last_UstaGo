import { z } from "zod";

import { ALLOWED_IMAGE_TYPES, MAX_UPLOAD_BYTES } from "./utils";

/**
 * TZ 17: server-side validation.
 * Bu sxemalar ham client formalarida, ham Route Handler'larda ishlatiladi.
 */

const phoneRegex = /^\+?[0-9\s()-]{7,20}$/;

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(72),
  name: z.string().trim().min(2).max(50),
  surname: z.string().trim().min(2).max(50),
  phone: z.string().trim().regex(phoneRegex).optional().or(z.literal("")),
  // TZ 17: foydalanuvchi o'zini admin qila olmasligi kerak.
  role: z.enum(["customer", "tasker"]),
  location: z.string().trim().max(100).optional().or(z.literal("")),
});

export const orderSchema = z.object({
  category_id: z.string().uuid(),
  title: z.string().trim().min(5).max(120),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  address: z.string().trim().min(5).max(200),
  scheduled_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  scheduled_time: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal("")),
  budget: z.coerce.number().min(0).max(1_000_000_000).optional(),
  photo_url: z.string().url().optional().or(z.literal("")),
  service_id: z.string().uuid().optional().or(z.literal("")),
});

export const offerSchema = z.object({
  order_id: z.string().uuid(),
  price: z.coerce.number().min(0).max(1_000_000_000),
  message: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const messageSchema = z.object({
  order_id: z.string().uuid(),
  message: z.string().trim().min(1).max(2000),
});

export const reviewSchema = z.object({
  order_id: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const serviceSchema = z.object({
  category_id: z.string().uuid(),
  title_uz: z.string().trim().min(3).max(120),
  title_ru: z.string().trim().min(3).max(120),
  description_uz: z.string().trim().max(1000).optional().or(z.literal("")),
  description_ru: z.string().trim().max(1000).optional().or(z.literal("")),
  price: z.coerce.number().min(0).max(1_000_000_000),
  price_type: z.enum(["fixed", "hourly"]),
});

export const customerProfileSchema = z.object({
  name: z.string().trim().min(2).max(50),
  surname: z.string().trim().min(2).max(50),
  phone: z.string().trim().regex(phoneRegex).optional().or(z.literal("")),
  avatar: z.string().url().optional().or(z.literal("")),
});

export const taskerProfileSchema = customerProfileSchema.extend({
  profession_uz: z.string().trim().max(80).optional().or(z.literal("")),
  profession_ru: z.string().trim().max(80).optional().or(z.literal("")),
  bio: z.string().trim().max(1500).optional().or(z.literal("")),
  experience: z.coerce.number().int().min(0).max(70),
  location: z.string().trim().max(100).optional().or(z.literal("")),
  work_hours: z.string().trim().max(100).optional().or(z.literal("")),
});

export const commissionSchema = z.object({
  commission_percent: z.coerce.number().min(0).max(50),
});

export const categorySchema = z.object({
  slug: z.string().trim().min(2).max(60).regex(/^[a-z0-9-]+$/),
  name_uz: z.string().trim().min(2).max(80),
  name_ru: z.string().trim().min(2).max(80),
  icon: z.string().trim().max(40).optional().or(z.literal("")),
  parent_id: z.string().uuid().optional().or(z.literal("")),
});

/** TZ 17: file upload limitlari. */
export function validateImageFile(file: File): { ok: true } | { ok: false; code: string; max: number } {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return { ok: false, code: "fileType", max: 0 };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, code: "fileTooLarge", max: MAX_UPLOAD_BYTES / (1024 * 1024) };
  }
  return { ok: true };
}

export type OrderInput = z.infer<typeof orderSchema>;
export type OfferInput = z.infer<typeof offerSchema>;
export type ReviewInput = z.infer<typeof reviewSchema>;
export type ServiceInput = z.infer<typeof serviceSchema>;

import { z } from "zod";
import { USER_SEGMENTS } from "@/entities/user";

// FDD 1.2.1 — schema dùng chung cho form (client) và Server Action (server).
// Giới hạn khớp UpdateMeDto / UpdateProfileDto của identity-service (profile.dto.ts).

export const fullNameSchema = z
  .string({ error: "Vui lòng nhập họ và tên" })
  .trim()
  .min(2, "Họ và tên cần ít nhất 2 ký tự")
  .max(150, "Họ và tên tối đa 150 ký tự");

/** Số Việt Nam: bắt đầu bằng 0 hoặc +84, tổng 10–11 chữ số (cho phép khoảng trắng khi gõ). Để trống = xoá số. */
export const PHONE_REGEX = /^(0|\+84)\d{9,10}$/;
export const phoneSchema = z
  .string()
  .trim()
  .refine((v) => v === "" || PHONE_REGEX.test(v.replace(/\s+/g, "")), "Số điện thoại không hợp lệ");

/** Nhóm khách hàng: chỉ nhận 1 trong 3 mã (backend nhận chuỗi bất kỳ nên FE tự chặn). */
export const userSegmentSchema = z.enum(USER_SEGMENTS, { error: "Vui lòng chọn một nhóm" });

export const profileFormSchema = z.object({
  fullName: fullNameSchema,
  phone: phoneSchema.default(""),
  userSegment: userSegmentSchema.nullish(),
  occupation: z.string().trim().max(100, "Tối đa 100 ký tự").nullish(),
  ageRange: z.string().trim().max(20, "Tối đa 20 ký tự").nullish(),
  interests: z.array(z.string().trim().min(1).max(50, "Mỗi sở thích tối đa 50 ký tự")).max(20, "Tối đa 20 sở thích").default([]),
});
export type ProfileFormInput = z.input<typeof profileFormSchema>;
export type ProfileFormValues = z.output<typeof profileFormSchema>;

/**
 * Body `PUT /api/users/me`. Số điện thoại trống gửi `null` để xoá số đã lưu (backend từ chối chuỗi rỗng
 * nhưng nhận null) — nếu bỏ khỏi body thì người dùng không bao giờ xoá được số điện thoại.
 */
export function toAccountBody(v: ProfileFormValues) {
  return { full_name: v.fullName, phone_number: v.phone ? v.phone.replace(/\s+/g, "") : null };
}

/** Body `PUT /api/users/me/profile`. Ô trống thì bỏ khỏi body để giữ nguyên giá trị cũ. */
export function toShoppingBody(v: ProfileFormValues) {
  return {
    ...(v.userSegment && { user_segment: v.userSegment }),
    ...(v.occupation && { occupation: v.occupation }),
    ...(v.ageRange && { age_range: v.ageRange }),
    interests: v.interests,
  };
}

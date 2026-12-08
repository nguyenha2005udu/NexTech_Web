// FDD 1.2.1 — Nhóm khách hàng (`user_profiles.user_segment`). Lưu mã ổn định, hiển thị nhãn tiếng Việt.
// Dùng chung cho popup hỏi nhóm sau đăng nhập, form Hồ sơ và trang chi tiết người dùng của admin.

export const USER_SEGMENTS = ["freshman", "senior_hardware", "general"] as const;
export type UserSegment = (typeof USER_SEGMENTS)[number];

export const USER_SEGMENT_LABEL: Record<UserSegment, string> = {
  freshman: "Tân sinh viên đại học",
  senior_hardware: "Sinh viên năm cuối / nhà phát triển phần cứng",
  general: "Người tiêu dùng phổ thông",
};

/** Thẻ sản phẩm (tag ở catalog) hợp với từng nhóm, thẻ quan trọng đứng trước. Dùng cho mục gợi ý ở trang chủ. */
export const USER_SEGMENT_TAGS: Record<UserSegment, readonly string[]> = {
  freshman: ["sinh viên", "học tập", "giá rẻ"],
  senior_hardware: ["hiệu năng", "rtx", "đồ họa"],
  general: ["giá tốt", "giải trí", "phổ thông"],
};

export function isUserSegment(value: unknown): value is UserSegment {
  return typeof value === "string" && (USER_SEGMENTS as readonly string[]).includes(value);
}

/** Giá trị cũ ngoài 3 mã (người dùng đã gõ trước đây) → hiện nguyên chữ. */
export function userSegmentLabel(value: string): string {
  return isUserSegment(value) ? USER_SEGMENT_LABEL[value] : value;
}

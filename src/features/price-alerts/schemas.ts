import { z } from "zod";

export const createPriceAlertSchema = z.object({
  productId: z.string().min(1).max(64),
  targetPrice: z
    .number({ message: "Nhập giá mục tiêu" })
    .int("Giá phải là số nguyên")
    .min(1_000, "Giá mục tiêu tối thiểu 1.000 ₫")
    .max(1_000_000_000, "Giá quá lớn"),
});

// Backend không kiểm định dạng id: chặn ở đây để id rác không thành lỗi 500.
export const removePriceAlertSchema = z.object({ alertId: z.uuid() });

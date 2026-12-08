"use server";

// FDD 7.1 — Thêm / sửa / ẩn / hiện lại / xoá danh mục (design/admin/02 §2.3, §4). Lớp bảo vệ 3 (mục 10.3):
// requirePermission → zod → apiFetch → revalidatePath. Backend (gateway + catalog-service) kiểm quyền lại.
import { revalidatePath } from "next/cache";
import { routes } from "@/config/routes";
import type { CategoryPayload } from "@/entities/category";
import { failed, invalid } from "@/lib/action-result";
import { apiFetch } from "@/lib/api/http";
import { requirePermission } from "@/lib/auth/guards";
import type { ActionResult } from "@/types/action";
import { categoryFormSchema, categoryIdSchema } from "./schemas";

function revalidateCategories() {
  revalidatePath(routes.admin.categories);
  revalidatePath(routes.home); // menu danh mục ở trang bán hàng
}

/** `id = null` → thêm mới (POST); có id → sửa (PATCH). */
export async function saveCategory(id: string | null, input: unknown): Promise<ActionResult> {
  await requirePermission("category:manage");

  const parsedId = id === null ? null : categoryIdSchema.safeParse(id);
  if (parsedId && !parsedId.success) return { ok: false, message: "Mã danh mục không hợp lệ" };
  const parsed = categoryFormSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  const body: CategoryPayload = parsed.data;
  try {
    await apiFetch(parsedId ? `/api/admin/categories/${parsedId.data}` : "/api/admin/categories", {
      method: parsedId ? "PATCH" : "POST",
      body,
    });
  } catch (err) {
    return failed(err);
  }
  revalidateCategories();
  return { ok: true };
}

/** Kiểm quyền + id rồi gọi một API trên đúng danh mục đó; thành công thì làm mới danh sách. */
async function onCategory(id: unknown, request: (categoryId: string) => Promise<unknown>): Promise<ActionResult> {
  await requirePermission("category:manage");

  const parsed = categoryIdSchema.safeParse(id);
  if (!parsed.success) return { ok: false, message: "Mã danh mục không hợp lệ" };
  try {
    await request(parsed.data);
  } catch (err) {
    return failed(err);
  }
  revalidateCategories();
  return { ok: true };
}

/** Ẩn danh mục = xoá mềm (`DELETE /:id` chỉ đặt `isActive=false`) — ✅Q-C1. */
export async function hideCategory(id: unknown): Promise<ActionResult> {
  return onCategory(id, (categoryId) => apiFetch(`/api/admin/categories/${categoryId}`, { method: "DELETE" }));
}

/** Hiện lại danh mục đã ẩn (M-6): chỉ đổi `isActive`, giữ nguyên các trường khác. */
export async function showCategory(id: unknown): Promise<ActionResult> {
  return onCategory(id, (categoryId) =>
    apiFetch(`/api/admin/categories/${categoryId}`, { method: "PATCH", body: { isActive: true } }),
  );
}

/**
 * Xoá vĩnh viễn (M-6, `DELETE /:id/hard`). UI chỉ cho xoá danh mục đã ẩn. Sản phẩm thuộc danh mục không bị xoá
 * mà mất danh mục (khoá ngoại `ON DELETE SET NULL` ở catalog-service).
 */
export async function deleteCategory(id: unknown): Promise<ActionResult> {
  return onCategory(id, (categoryId) => apiFetch(`/api/admin/categories/${categoryId}/hard`, { method: "DELETE" }));
}

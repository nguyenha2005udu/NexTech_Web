import type { FormRule } from "antd";
import type { ZodType } from "zod";

/** Lỗi đầu tiên của schema cho giá trị này, hoặc undefined nếu hợp lệ. */
function firstZodError(schema: ZodType, value: unknown): string | undefined {
  const result = schema.safeParse(value);
  return result.success ? undefined : (result.error.issues[0]?.message ?? "Giá trị không hợp lệ");
}

/** Dùng 1 schema zod làm rule cho antd Form.Item — một nguồn validate cho cả client lẫn Server Action. */
export function zodRule(schema: ZodType): FormRule {
  return {
    validator: async (_rule, value: unknown) => {
      const message = firstZodError(schema, value);
      if (message) throw new Error(message);
    },
  };
}

const isBlank = (value: unknown) =>
  value === undefined || value === null || (typeof value === "string" && value.trim() === "");

/**
 * Như `zodRule`, nhưng ô còn trống chỉ báo lỗi khi gửi form, không báo lúc rời ô (blur).
 * Dùng cho ô autoFocus đứng cạnh lựa chọn khác (đăng nhập Google/Facebook): chạm/Tab sang nút đó
 * làm ô mất focus — không được hiện "Vui lòng nhập…" chỉ vì người dùng chọn cách khác.
 */
export function zodRulesEmptyOnSubmit(schema: ZodType, emptyMessage: string): FormRule[] {
  return [
    // validateTrigger rỗng: không chạy khi blur, chỉ chạy lúc validateFields (bấm gửi form).
    { required: true, whitespace: true, message: emptyMessage, validateTrigger: [] },
    {
      validator: async (_rule, value: unknown) => {
        if (isBlank(value)) return;
        const message = firstZodError(schema, value);
        if (message) throw new Error(message);
      },
    },
  ];
}

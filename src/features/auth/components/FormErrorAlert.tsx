"use client";

// FDD 1.1.1 — antd 6 hiện lỗi dưới ô nhập mà không gắn role="alert"/aria-live, nên trình đọc màn hình
// không đọc ra (F-2). Vùng ẩn này luôn có sẵn trong form và đọc lại các lỗi hiện tại mỗi khi chúng đổi.
import { Form } from "antd";

export function FormErrorAlert() {
  return (
    <Form.Item noStyle shouldUpdate>
      {(form) => (
        <div role="alert" className="sr-only">
          {form
            .getFieldsError()
            .flatMap((field) => field.errors)
            .join(". ")}
        </div>
      )}
    </Form.Item>
  );
}

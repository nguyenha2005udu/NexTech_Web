"use client";

// FDD 1.1.2 — Đăng nhập bằng email (Figma 05.01)
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Form } from "antd";
import { routes } from "@/config/routes";
import { zodRulesEmptyOnSubmit } from "@/lib/zod-rule";
import { loginWithEmail } from "../actions";
import { safeCallbackUrl } from "../callback-url";
import { useAuthAction } from "../hooks/useAuthAction";
import { emailSchema, loginPasswordSchema, type LoginInput } from "../schemas";
import { EmailInput, PasswordInput } from "./fields";
import styles from "./auth.module.css";

export function LoginForm() {
  const [form] = Form.useForm<LoginInput>();
  const { pending, run } = useAuthAction(form);
  const router = useRouter();
  const callbackUrl = safeCallbackUrl(useSearchParams().get("callbackUrl"));

  return (
    <Form
      form={form}
      layout="vertical"
      requiredMark={false}
      className={styles.form}
      onFinish={(values) => run(loginWithEmail, values, () => {
          router.replace(callbackUrl);
          router.refresh();
        })}
    >
      <Form.Item name="email" label="Email" rules={zodRulesEmptyOnSubmit(emailSchema, "Vui lòng nhập email")} validateTrigger="onBlur">
        <EmailInput autoFocus />
      </Form.Item>
      <Form.Item name="password" label="Mật khẩu" rules={zodRulesEmptyOnSubmit(loginPasswordSchema, "Vui lòng nhập mật khẩu")} validateTrigger="onBlur">
        <PasswordInput autoComplete="current-password" />
      </Form.Item>
      <Link href={routes.forgotPassword} className={`${styles.link} ${styles.forgot}`}>
        Quên mật khẩu?
      </Link>
      <Button type="primary" htmlType="submit" block loading={pending} className={styles.submit}>
        Đăng nhập
      </Button>
    </Form>
  );
}

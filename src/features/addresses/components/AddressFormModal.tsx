"use client";

// FDD 1.2.2 — Form thêm / sửa địa chỉ trong hộp thoại. `address` có → sửa; không có → thêm.
import { useEffect, useRef, useTransition } from "react";
import { App, Checkbox, Form, Input, Modal, Select } from "antd";
import type { Address } from "@/entities/address";
import type { ActionFailure } from "@/types/action";
import { zodRule } from "@/lib/zod-rule";
import { createAddress, updateAddress } from "../actions";
import { composeAddress, splitAddress } from "../divisions";
import { useDivisions } from "../hooks/useDivisions";
import { phoneNumberSchema, recipientNameSchema } from "../schemas";

interface FormValues {
  recipientName: string;
  phoneNumber: string;
  provinceCode?: number;
  wardCode?: number;
  street: string;
  isDefault: boolean;
}

interface Props {
  open: boolean;
  address: Address | null;
  onClose: () => void;
  /** Lưu thành công (gọi trước `onClose`) — trang đặt hàng dùng để chọn ngay địa chỉ vừa lưu. */
  onSaved?: (id: string) => void;
}

export function AddressFormModal({ open, address, onClose, onSaved }: Props) {
  const [form] = Form.useForm<FormValues>();
  const pendingWard = useRef<string | undefined>(undefined);
  const [pending, startTransition] = useTransition();
  const { message } = App.useApp();
  const provinceCode = Form.useWatch("provinceCode", form) as number | undefined;
  const { provinces, wards, loadingWards, error } = useDivisions(provinceCode);

  // Mở hộp → nạp lại giá trị (thêm: trống; sửa: địa chỉ đang chọn).
  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({
      recipientName: address?.recipient_name ?? "",
      phoneNumber: address?.phone_number ?? "",
      street: address?.full_address ?? "",
      isDefault: address?.is_default ?? false,
    });
  }, [open, address, form]);

  // Sửa địa chỉ cũ (chuỗi tự do): khi đã có danh sách tỉnh, chọn sẵn tỉnh trùng tên ở cuối chuỗi.
  useEffect(() => {
    if (!open || !address || !provinces.length) return;
    const parsed = splitAddress(address.full_address, provinces);
    if (!parsed.province) return;
    form.setFieldsValue({ provinceCode: parsed.province.code, street: parsed.street });
    pendingWard.current = parsed.wardName;
  }, [open, address, provinces, form]);

  // Có danh sách phường/xã → chọn sẵn phường/xã khớp tên (chỉ khi sửa địa chỉ cũ).
  useEffect(() => {
    if (!pendingWard.current || !wards.length) return;
    const w = wards.find((x) => x.name.toLowerCase() === pendingWard.current?.toLowerCase());
    pendingWard.current = undefined;
    if (w) form.setFieldsValue({ wardCode: w.code });
  }, [wards, form]);

  function onProvinceChange() {
    form.setFieldsValue({ wardCode: undefined });
  }

  function onFinish(values: FormValues) {
    const province = provinces.find((p) => p.code === values.provinceCode);
    const ward = wards.find((w) => w.code === values.wardCode);
    const input = {
      recipientName: values.recipientName,
      phoneNumber: values.phoneNumber,
      fullAddress: composeAddress(values.street, ward?.name ?? "", province?.name ?? ""),
      isDefault: values.isDefault,
    };
    startTransition(async () => {
      if (address) {
        const result = await updateAddress(address.id, input);
        if (result.ok) return done(address.id);
        return showError(result);
      }
      const result = await createAddress(input);
      if (result.ok) return done(result.data.id);
      showError(result);
    });
  }

  function done(id: string) {
    message.success(address ? "Đã cập nhật địa chỉ" : "Đã thêm địa chỉ");
    onSaved?.(id);
    onClose();
  }

  function showError(result: ActionFailure) {
    const fields = Object.entries(result.fieldErrors ?? {});
    if (fields.length) form.setFields(fields.map(([name, errors]) => ({ name: (name === "fullAddress" ? "street" : name) as keyof FormValues, errors: [errors] })));
    else message.warning(result.message);
  }

  return (
    <Modal
      open={open}
      title={address ? "Sửa địa chỉ" : "Thêm địa chỉ"}
      okText="Lưu"
      cancelText="Huỷ"
      confirmLoading={pending}
      onOk={() => form.submit()}
      onCancel={onClose}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" requiredMark={false} onFinish={onFinish}>
        <Form.Item name="recipientName" label="Người nhận" rules={[zodRule(recipientNameSchema)]} validateTrigger="onBlur">
          <Input size="large" autoComplete="name" />
        </Form.Item>
        <Form.Item name="phoneNumber" label="Số điện thoại" rules={[zodRule(phoneNumberSchema)]} validateTrigger="onBlur">
          <Input size="large" inputMode="tel" autoComplete="tel" placeholder="0901234567" />
        </Form.Item>
        <Form.Item name="provinceCode" label="Tỉnh / Thành phố" rules={[{ required: true, message: "Vui lòng chọn tỉnh / thành phố" }]}>
          <Select
            size="large"
            showSearch={{ optionFilterProp: "label" }}
            placeholder={error ? "Không tải được danh sách, thử lại sau" : "Chọn tỉnh / thành phố"}
            loading={!provinces.length && !error}
            options={provinces.map((p) => ({ value: p.code, label: p.name }))}
            onChange={onProvinceChange}
          />
        </Form.Item>
        <Form.Item name="wardCode" label="Phường / Xã" rules={[{ required: true, message: "Vui lòng chọn phường / xã" }]}>
          <Select
            size="large"
            showSearch={{ optionFilterProp: "label" }}
            placeholder="Chọn phường / xã"
            disabled={!provinceCode}
            loading={loadingWards}
            options={wards.map((w) => ({ value: w.code, label: w.name }))}
          />
        </Form.Item>
        <Form.Item
          name="street"
          label="Số nhà, tên đường"
          rules={[{ required: true, whitespace: true, message: "Vui lòng nhập số nhà, tên đường" }, { max: 150, message: "Tối đa 150 ký tự" }]}
          validateTrigger="onBlur"
        >
          <Input size="large" autoComplete="address-line1" placeholder="Ví dụ: 12 Nguyễn Trãi" />
        </Form.Item>
        <Form.Item name="isDefault" valuePropName="checked">
          <Checkbox>Đặt làm địa chỉ mặc định</Checkbox>
        </Form.Item>
      </Form>
    </Modal>
  );
}

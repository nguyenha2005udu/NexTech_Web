// FDD 1.2 — Số điện thoại di động Việt Nam, dùng chung cho form hồ sơ (1.2.1) và địa chỉ (1.2.2).
// Khớp identity-service (`services/identity/src/modules/profile/phone.ts`): 0 hoặc +84, đầu số 3/5/7/8/9,
// rồi 8 chữ số. Backend bỏ khoảng trắng trước khi kiểm nên ở đây cũng vậy.

export const VN_MOBILE_REGEX = /^(0|\+84)(3|5|7|8|9)\d{8}$/;

export function isVnMobile(value: string): boolean {
  return VN_MOBILE_REGEX.test(value.replace(/\s+/g, ""));
}

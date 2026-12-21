import { isPaymentMethod, isPaymentStatus, paymentMethodMeta, paymentStatusMeta } from "./status";

describe("transaction status", () => {
  it("failed hiện 'Thanh toán thất bại' xám", () => {
    expect(paymentStatusMeta("failed")).toEqual({ label: "Thanh toán thất bại", color: "default" });
  });

  it("trạng thái lạ → 'Không xác định'", () => {
    expect(paymentStatusMeta("expired")).toEqual({ label: "Không xác định", color: "default" });
    expect(isPaymentStatus("expired")).toBe(false);
  });

  it("phương thức lạ → hiện nguyên giá trị", () => {
    expect(paymentMethodMeta("momo")).toEqual({ label: "momo", color: "default", longLabel: "momo" });
    expect(paymentMethodMeta("payos").label).toBe("PayOS");
    expect(isPaymentMethod(1)).toBe(false);
  });
});

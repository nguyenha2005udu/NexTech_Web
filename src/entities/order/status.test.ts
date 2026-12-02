import { orderStatusMeta } from "./status";

describe("orderStatusMeta", () => {
  it("đơn `success` hiện 'Hoàn tất' thay vì 'Không xác định'", () => {
    expect(orderStatusMeta("success").label).toBe("Hoàn tất");
  });

  it("trạng thái lạ vẫn hiện 'Không xác định'", () => {
    expect(orderStatusMeta("abc").label).toBe("Không xác định");
  });
});

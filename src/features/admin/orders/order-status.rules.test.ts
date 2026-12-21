import { adminNextStatuses, orderTimeline, statusChangeWarnings } from "./order-status.rules";

describe("adminNextStatuses", () => {
  it("pending + COD → giao hoặc huỷ", () => {
    expect(adminNextStatuses("pending", "cod")).toEqual(["shipped", "cancelled"]);
  });

  it("pending + PayOS (hoặc chưa có giao dịch) → chỉ huỷ", () => {
    expect(adminNextStatuses("pending", "payos")).toEqual(["cancelled"]);
    expect(adminNextStatuses("pending", null)).toEqual(["cancelled"]);
  });

  it("paid → giao hoặc huỷ, không phụ thuộc phương thức", () => {
    expect(adminNextStatuses("paid", "payos")).toEqual(["shipped", "cancelled"]);
    expect(adminNextStatuses("paid", null)).toEqual(["shipped", "cancelled"]);
  });

  it("shipped → chỉ xác nhận thay đã nhận hàng (sổ B47)", () => {
    expect(adminNextStatuses("shipped", "cod")).toEqual(["completed"]);
    expect(adminNextStatuses("shipped", "payos")).toEqual(["completed"]);
  });

  it.each(["completed", "cancelled", "processing", "failed"] as const)(
    "%s → không còn bước nào",
    (status) => {
      expect(adminNextStatuses(status, "cod")).toEqual([]);
    },
  );
});

describe("statusChangeWarnings", () => {
  it("câu chung theo đúng mockup", () => {
    expect(statusChangeWarnings("paid", "shipped", null)).toEqual([
      'Đổi trạng thái sang "Đang giao"? Khách hàng sẽ nhận được thông báo.',
    ]);
  });

  it("paid → cancelled nhắc hoàn tiền thủ công", () => {
    expect(statusChangeWarnings("paid", "cancelled", null)).toEqual([
      'Đổi trạng thái sang "Đã huỷ"? Khách hàng sẽ nhận được thông báo.',
      "Đơn đã thanh toán — cần hoàn tiền thủ công cho khách.",
    ]);
  });

  // Backend sổ B48: đang giao chưa thu tiền COD; giao dịch COD ghi nhận khi đơn sang "Đã nhận hàng"
  it("pending → shipped (COD) nhắc chưa ghi nhận thu tiền", () => {
    expect(statusChangeWarnings("pending", "shipped", "cod")).toEqual([
      'Đổi trạng thái sang "Đang giao"? Khách hàng sẽ nhận được thông báo.',
      "Chưa ghi nhận thu tiền COD: giao dịch được ghi nhận khi đơn sang \"Đã nhận hàng\".",
    ]);
  });

  it("shipped → completed (COD) nhắc ghi nhận đã thu tiền", () => {
    expect(statusChangeWarnings("shipped", "completed", "cod")).toEqual([
      'Đổi trạng thái sang "Đã nhận hàng"? Xác nhận thay khách hàng đã nhận được hàng.',
      "Giao dịch COD đang chờ sẽ được ghi nhận đã thu tiền.",
    ]);
  });

  it("pending → cancelled chỉ có câu chung", () => {
    expect(statusChangeWarnings("pending", "cancelled", null)).toHaveLength(1);
  });

  it("shipped → completed (PayOS): xác nhận thay khách, không hứa gửi thông báo (backend không phát sự kiện)", () => {
    expect(statusChangeWarnings("shipped", "completed", "payos")).toEqual([
      'Đổi trạng thái sang "Đã nhận hàng"? Xác nhận thay khách hàng đã nhận được hàng.',
    ]);
  });
});

describe("orderTimeline", () => {
  const TITLES = ["Chờ xác nhận", "Đã thanh toán", "Đang giao", "Đã nhận hàng"];

  it("pending: đang ở bước 1", () => {
    expect(orderTimeline("pending", null)).toEqual({ current: 0, status: "process", titles: TITLES });
  });

  it("paid: qua bước 1, 2; bước 3 chờ", () => {
    expect(orderTimeline("paid", { method: "payos", status: "success" })).toEqual({
      current: 1,
      status: "finish",
      titles: TITLES,
    });
  });

  it("shipped PayOS: xong 3 bước, bước 4 chờ", () => {
    expect(orderTimeline("shipped", { method: "payos", status: "success" })).toEqual({
      current: 2,
      status: "finish",
      titles: TITLES,
    });
  });

  // Backend sổ B48: đơn COD đang giao còn giao dịch pending
  it("shipped COD chưa thu: bước 2 nhãn 'Thu tiền khi nhận hàng'", () => {
    expect(orderTimeline("shipped", { method: "cod", status: "pending" }).titles).toEqual([
      "Chờ xác nhận",
      "Thu tiền khi nhận hàng",
      "Đang giao",
      "Đã nhận hàng",
    ]);
  });

  it("shipped COD admin đã xác nhận thu (confirm-cod): bước 2 nhãn 'Đã thu tiền'", () => {
    expect(orderTimeline("shipped", { method: "cod", status: "success" }).titles[1]).toBe("Đã thu tiền");
  });

  it("completed: xong cả 4 bước; COD giữ nhãn 'Đã thu tiền'", () => {
    expect(orderTimeline("completed", { method: "payos", status: "success" })).toEqual({
      current: 3,
      status: "finish",
      titles: TITLES,
    });
    expect(orderTimeline("completed", { method: "cod", status: "success" }).titles[1]).toBe("Đã thu tiền");
  });

  it("huỷ khi chưa thanh toán: lỗi ở bước 2, nhãn 'Đã huỷ'", () => {
    expect(orderTimeline("cancelled", { method: "payos", status: "failed" })).toEqual({
      current: 1,
      status: "error",
      titles: ["Chờ xác nhận", "Đã huỷ", "Đang giao", "Đã nhận hàng"],
    });
  });

  it("huỷ sau khi đã thanh toán / hoàn tiền: lỗi ở bước 3", () => {
    for (const status of ["success", "refunded"] as const) {
      expect(orderTimeline("cancelled", { method: "payos", status })).toEqual({
        current: 2,
        status: "error",
        titles: ["Chờ xác nhận", "Đã thanh toán", "Đã huỷ", "Đã nhận hàng"],
      });
    }
  });

  it("failed: lỗi ở bước 1; processing: chờ ở bước 1 với nhãn trạng thái", () => {
    expect(orderTimeline("failed", null)).toMatchObject({ current: 0, status: "error", titles: ["Đặt hàng thất bại", "Đã thanh toán", "Đang giao", "Đã nhận hàng"] });
    expect(orderTimeline("processing", null)).toMatchObject({ current: 0, status: "wait", titles: ["Đang tạo đơn", "Đã thanh toán", "Đang giao", "Đã nhận hàng"] });
  });
});

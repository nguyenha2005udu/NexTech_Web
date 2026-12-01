import { isUserSegment, userSegmentLabel } from "./segment";

describe("nhóm khách hàng", () => {
  it("nhận 3 mã nhóm, từ chối giá trị khác", () => {
    expect(isUserSegment("freshman")).toBe(true);
    expect(isUserSegment("senior_hardware")).toBe(true);
    expect(isUserSegment("general")).toBe(true);
    expect(isUserSegment("Sinh viên")).toBe(false);
    expect(isUserSegment(null)).toBe(false);
  });

  it("đổi mã sang nhãn tiếng Việt; giá trị cũ thì giữ nguyên chữ", () => {
    expect(userSegmentLabel("freshman")).toBe("Tân sinh viên đại học");
    expect(userSegmentLabel("Phụ huynh")).toBe("Phụ huynh");
  });
});

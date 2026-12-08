import { profileFormSchema, toAccountBody, toShoppingBody } from "./schemas";

const valid = { fullName: "Nguyễn Văn A", phone: "0901234567", userSegment: "freshman", occupation: "CNTT", ageRange: "18-22", interests: ["laptop"] };

describe("profileFormSchema", () => {
  it("chấp nhận dữ liệu hợp lệ", () => {
    expect(profileFormSchema.safeParse(valid).success).toBe(true);
  });

  it("cho phép bỏ trống số điện thoại và các ô hồ sơ mua sắm", () => {
    const r = profileFormSchema.safeParse({ fullName: "Nguyễn Văn A" });
    expect(r.success && r.data).toMatchObject({ phone: "", interests: [] });
  });

  // Backend chỉ nhận số di động (đầu 3/5/7/8/9), nên số bàn 028… cũng bị từ chối ngay ở form
  it.each(["abc", "123", "0901-234-567", "1234567890", "090123456", "+85 901234567", "02838123456"])("từ chối số điện thoại sai: %s", (phone) => {
    expect(profileFormSchema.safeParse({ ...valid, phone }).success).toBe(false);
  });

  it.each(["0901234567", "+84901234567", "+84 901 234 567", "0351234567"])("chấp nhận số điện thoại Việt Nam: %s", (phone) => {
    expect(profileFormSchema.safeParse({ ...valid, phone }).success).toBe(true);
  });

  it("từ chối họ tên ngắn hơn 2 ký tự và dài hơn 150 ký tự", () => {
    expect(profileFormSchema.safeParse({ ...valid, fullName: "A" }).success).toBe(false);
    expect(profileFormSchema.safeParse({ ...valid, fullName: "A".repeat(151) }).success).toBe(false);
  });

  it("từ chối nhóm khách ngoài 3 nhóm", () => {
    expect(profileFormSchema.safeParse({ ...valid, userSegment: "Sinh viên" }).success).toBe(false);
  });

  it("từ chối ô vượt giới hạn backend: occupation 100, age 20", () => {
    expect(profileFormSchema.safeParse({ ...valid, occupation: "x".repeat(101) }).success).toBe(false);
    expect(profileFormSchema.safeParse({ ...valid, ageRange: "x".repeat(21) }).success).toBe(false);
  });

  it("cắt khoảng trắng đầu/cuối họ tên", () => {
    const r = profileFormSchema.safeParse({ ...valid, fullName: "  Nguyễn Văn A  " });
    expect(r.success && r.data.fullName).toBe("Nguyễn Văn A");
  });
});

describe("toAccountBody / toShoppingBody", () => {
  it("đổi sang snake_case của backend", () => {
    const v = profileFormSchema.parse(valid);
    expect(toAccountBody(v)).toEqual({ full_name: "Nguyễn Văn A", phone_number: "0901234567" });
    expect(toShoppingBody(v)).toEqual({ user_segment: "freshman", occupation: "CNTT", age_range: "18-22", interests: ["laptop"] });
  });

  it("số điện thoại trống gửi null để xoá số đã lưu, bỏ khoảng trắng khi có số", () => {
    expect(toAccountBody(profileFormSchema.parse({ fullName: "Nguyễn Văn A", phone: "" }))).toEqual({ full_name: "Nguyễn Văn A", phone_number: null });
    expect(toAccountBody(profileFormSchema.parse({ fullName: "Nguyễn Văn A", phone: "+84 901 234 567" }))).toEqual({ full_name: "Nguyễn Văn A", phone_number: "+84901234567" });
  });

  it("bỏ khỏi body các ô hồ sơ mua sắm trống để không ghi đè giá trị cũ", () => {
    const v = profileFormSchema.parse({ fullName: "Nguyễn Văn A", phone: "", userSegment: null, occupation: "", ageRange: undefined });
    expect(toShoppingBody(v)).toEqual({ interests: [] });
  });
});

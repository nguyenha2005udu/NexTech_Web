/** @jest-environment node */
import { productService } from "@/entities/product/service";
import { userService } from "@/entities/user/service";
import { getSessionUser, type SessionUser } from "@/lib/auth/session";
import { makeProduct } from "@/lib/test-utils";
import { GET } from "./route";

jest.mock("@/lib/auth/session", () => ({ getSessionUser: jest.fn() }));
jest.mock("@/entities/user/service", () => ({ userService: { getShopping: jest.fn() } }));
jest.mock("@/entities/product/service", () => ({ productService: { listByTags: jest.fn() } }));

const mockSession = jest.mocked(getSessionUser);
const mockGetShopping = jest.mocked(userService.getShopping);
const mockListByTags = jest.mocked(productService.listByTags);
const user: SessionUser = { id: "u-1", email: "a@example.com", full_name: "A", role: "user", avatar_url: null };
const shopping = (user_segment: string | null) => ({ user_segment, occupation: null, age_range: null, interests: [] });

afterEach(() => jest.resetAllMocks());

describe("GET /api/profile/recommendations", () => {
  it("khách bị 401, không đọc hồ sơ", async () => {
    mockSession.mockResolvedValue(null);
    expect((await GET()).status).toBe(401);
    expect(mockGetShopping).not.toHaveBeenCalled();
  });

  it.each([
    ["freshman", "sinh viên"],
    ["senior_hardware", "hiệu năng"],
    ["general", "giá tốt"],
  ])("nhóm %s lấy sản phẩm theo thẻ của nhóm, không cache", async (segment, tag) => {
    const product = makeProduct();
    mockSession.mockResolvedValue(user);
    mockGetShopping.mockResolvedValue(shopping(segment));
    mockListByTags.mockResolvedValue([product]);
    const res = await GET();
    expect(await res.json()).toEqual({ segment, products: [product] });
    expect(mockListByTags).toHaveBeenCalledWith(expect.arrayContaining([tag]), 10);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });

  it.each([null, "Sinh viên"])("nhóm = %s (chưa chọn hoặc giá trị cũ) thì không gợi ý", async (segment) => {
    mockSession.mockResolvedValue(user);
    mockGetShopping.mockResolvedValue(shopping(segment));
    expect(await (await GET()).json()).toEqual({ segment: null, products: [] });
    expect(mockListByTags).not.toHaveBeenCalled();
  });
});

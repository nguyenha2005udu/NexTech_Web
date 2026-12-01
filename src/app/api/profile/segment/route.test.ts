/** @jest-environment node */
import { userService } from "@/entities/user/service";
import { getSessionUser, type SessionUser } from "@/lib/auth/session";
import { GET } from "./route";

jest.mock("@/lib/auth/session", () => ({ getSessionUser: jest.fn() }));
jest.mock("@/entities/user/service", () => ({ userService: { getShopping: jest.fn() } }));

const mockSession = jest.mocked(getSessionUser);
const mockGetShopping = jest.mocked(userService.getShopping);
const user: SessionUser = { id: "u-1", email: "a@example.com", full_name: "A", role: "user", avatar_url: null };

describe("GET /api/profile/segment", () => {
  it("khách bị 401, không đọc hồ sơ", async () => {
    mockSession.mockResolvedValue(null);
    expect((await GET()).status).toBe(401);
    expect(mockGetShopping).not.toHaveBeenCalled();
  });

  it("trả nhóm khách đã lưu, không cache", async () => {
    mockSession.mockResolvedValue(user);
    mockGetShopping.mockResolvedValue({ user_segment: "general", occupation: null, age_range: null, interests: [] });
    const res = await GET();
    expect(await res.json()).toEqual({ segment: "general" });
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });

  it("chưa chọn nhóm thì trả null", async () => {
    mockSession.mockResolvedValue(user);
    mockGetShopping.mockResolvedValue({ user_segment: null, occupation: null, age_range: null, interests: [] });
    expect(await (await GET()).json()).toEqual({ segment: null });
  });
});

import { renderHook } from "@testing-library/react";
import { useSessionUser } from "@/lib/auth/session-client";
import { useSignedIn } from "./useSignedIn";

jest.mock("@/lib/auth/session-client", () => ({ useSessionUser: jest.fn() }));
const mockSessionUser = jest.mocked(useSessionUser);

describe("useSignedIn", () => {
  it("trả null khi chưa biết phiên (đang hỏi hoặc lỗi mạng)", () => {
    mockSessionUser.mockReturnValue(undefined);
    expect(renderHook(() => useSignedIn()).result.current).toBeNull();
  });

  it("true khi /api/session trả người dùng", () => {
    mockSessionUser.mockReturnValue({ id: "u-1", full_name: "Minh Anh", role: "user" });
    expect(renderHook(() => useSignedIn()).result.current).toBe(true);
  });

  it("false khi là khách", () => {
    mockSessionUser.mockReturnValue(null);
    expect(renderHook(() => useSignedIn()).result.current).toBe(false);
  });
});

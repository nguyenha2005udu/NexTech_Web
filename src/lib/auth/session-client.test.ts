import { renderHook, waitFor } from "@testing-library/react";
import { fetchSession, useSessionUser } from "./session-client";

const user = { id: "u-1", full_name: "An", role: "user" as const };

function mockFetch(body: unknown) {
  const fetchMock = jest.fn(() => Promise.resolve({ json: () => Promise.resolve(body) }));
  global.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
}

afterEach(() => jest.clearAllMocks());

describe("fetchSession", () => {
  it("nhiều nơi hỏi cùng lúc chỉ gọi /api/session một lần", async () => {
    const fetchMock = mockFetch({ user });
    const [a, b] = await Promise.all([fetchSession(), fetchSession()]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(a.user).toEqual(user);
    expect(b.user).toEqual(user);
  });

  it("hỏi lại sau khi request trước đã xong thì gọi mới", async () => {
    const fetchMock = mockFetch({ user: null });
    await fetchSession();
    await fetchSession();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("useSessionUser", () => {
  it("lỗi mạng thì giữ undefined (chưa biết)", async () => {
    const fetchMock = jest.fn(() => Promise.reject(new Error("offline")));
    global.fetch = fetchMock as unknown as typeof fetch;
    const { result } = renderHook(() => useSessionUser());
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(result.current).toBeUndefined();
  });

  it("chưa có câu trả lời thì là undefined, khách thì là null", async () => {
    mockFetch({ user: null });
    const { result } = renderHook(() => useSessionUser());
    expect(result.current).toBeUndefined();
    await waitFor(() => expect(result.current).toBeNull());
  });

  it("trả người đang đăng nhập", async () => {
    mockFetch({ user });
    const { result } = renderHook(() => useSessionUser());
    await waitFor(() => expect(result.current).toEqual(user));
  });
});

import { act, screen, waitFor, within } from "@testing-library/react";
import type { Product } from "@/entities/product";
import type { UserSegment } from "@/entities/user";
import { baseApi } from "@/lib/api/baseApi";
import { makeProduct, renderWithProviders } from "@/lib/test-utils";
import { SegmentProducts } from "./SegmentProducts";

const images = [{ src: "/images/products/monitor.svg", alt: "" }];
let loggedIn: boolean;
let server: { segment: UserSegment | null; products: Product[] };
let status: number;
let fetchMock: jest.Mock;

function respond(body: unknown, code = 200) {
  return Promise.resolve(new Response(JSON.stringify(body), { status: code, headers: { "Content-Type": "application/json" } }));
}

/** Phiên gọi fetch(string), RTK Query gọi fetch(Request). */
const recommendationCalls = () => fetchMock.mock.calls.filter(([input]) => input instanceof Request);

beforeEach(() => {
  loggedIn = true;
  status = 200;
  server = { segment: "freshman", products: [makeProduct({ name: "Laptop học tập", images }), makeProduct({ name: "Chưa có ảnh" })] };
  fetchMock = jest.fn((input: Request | string) =>
    input === "/api/session"
      ? respond({ user: loggedIn ? { id: "u-1", full_name: "An", role: "user" } : null })
      : respond(server, status),
  );
  global.fetch = fetchMock as unknown as typeof fetch;
});

describe("SegmentProducts", () => {
  it("hiện sản phẩm có ảnh của nhóm đã chọn kèm link đổi nhóm", async () => {
    renderWithProviders(<SegmentProducts />);
    const section = await screen.findByRole("region", { name: "Gợi ý cho tân sinh viên đại học" });
    expect(within(section).getByRole("heading", { name: "Laptop học tập" })).toBeInTheDocument();
    expect(within(section).getAllByRole("article")).toHaveLength(1);
    expect(within(section).getByRole("link", { name: "Đổi nhóm" })).toHaveAttribute("href", "/account/profile");
  });

  it("khách thì không gọi API gợi ý và không hiện gì", async () => {
    loggedIn = false;
    renderWithProviders(<SegmentProducts />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/session", expect.anything()));
    await act(async () => {});
    expect(recommendationCalls()).toHaveLength(0);
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });

  it("chưa chọn nhóm thì không hiện; chọn xong (làm mới tag Segment) thì hiện ngay", async () => {
    server = { segment: null, products: [] };
    const { store } = renderWithProviders(<SegmentProducts />);
    await waitFor(() => expect(recommendationCalls()).toHaveLength(1));
    expect(screen.queryByRole("region")).not.toBeInTheDocument();

    server = { segment: "general", products: [makeProduct({ name: "Tai nghe giá tốt", images })] };
    // Chờ lượt tải đầu xong rồi mới làm mới, như khi người dùng bấm "Tiếp tục" ở popup
    await waitFor(() => expect(Object.values(store.getState().api.queries)[0]?.status).toBe("fulfilled"));
    act(() => {
      store.dispatch(baseApi.util.invalidateTags(["Segment"]));
    });
    expect(await screen.findByRole("region", { name: "Gợi ý cho người tiêu dùng phổ thông" })).toBeInTheDocument();
  });

  it("API lỗi thì không hiện gì", async () => {
    status = 500;
    renderWithProviders(<SegmentProducts />);
    await waitFor(() => expect(recommendationCalls()).toHaveLength(1));
    await act(async () => {});
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });
});

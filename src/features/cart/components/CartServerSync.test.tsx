import { act, waitFor } from "@testing-library/react";
import { useSessionUser, type ClientSessionUser } from "@/lib/auth/session-client";
import { makeCartItem, renderWithProviders } from "@/lib/test-utils";
import { loadServerCart, saveServerCart } from "../actions";
import { CART_OWNER_KEY, CART_STORAGE_KEY } from "../cart.storage";
import { removeItem, updateQuantity, type CartItem } from "../model/cartSlice";
import { CartPersistence } from "./CartPersistence";
import { CART_PUSH_DELAY_MS, CartServerSync } from "./CartServerSync";

jest.mock("next/navigation", () => ({ usePathname: () => "/" }));
jest.mock("@/lib/auth/session-client", () => ({ useSessionUser: jest.fn() }));
jest.mock("../actions", () => ({
  loadServerCart: jest.fn(),
  saveServerCart: jest.fn(),
}));

const mockUser = jest.mocked(useSessionUser);
const mockLoad = jest.mocked(loadServerCart);
const mockSave = jest.mocked(saveServerCart);

const buyer: NonNullable<ClientSessionUser> = {
  id: "u-1",
  full_name: "Người mua",
  role: "user",
};

function seedLocal(items: CartItem[], owner?: string) {
  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  if (owner) window.localStorage.setItem(CART_OWNER_KEY, owner);
}

const renderSync = () =>
  renderWithProviders(
    <>
      <CartPersistence />
      <CartServerSync />
    </>,
  );

beforeEach(() => {
  window.localStorage.clear();
  mockSave.mockResolvedValue({ ok: true });
});
afterEach(() => {
  jest.useRealTimers();
  jest.clearAllMocks();
});

describe("CartServerSync", () => {
  it("khách: không gọi server, giữ nguyên giỏ trên máy", () => {
    mockUser.mockReturnValue(null);
    const guestItem = makeCartItem({ productId: "a" });
    seedLocal([guestItem]);
    const { store } = renderSync();
    expect(mockLoad).not.toHaveBeenCalled();
    expect(store.getState().cart.items).toEqual([guestItem]);
  });

  it("chưa biết phiên: chờ, chưa làm gì", () => {
    mockUser.mockReturnValue(undefined);
    seedLocal([makeCartItem()]);
    renderSync();
    expect(mockLoad).not.toHaveBeenCalled();
  });

  it("khách vừa đăng nhập: gộp giỏ của khách lên server và nạp giỏ server về máy", async () => {
    mockUser.mockReturnValue(buyer);
    seedLocal([makeCartItem({ productId: "guest", quantity: 2 })]);
    const fromServer = [makeCartItem({ productId: "guest", quantity: 2 }), makeCartItem({ productId: "phone" })];
    mockLoad.mockResolvedValue({ ok: true, data: fromServer });

    const { store } = renderSync();

    await waitFor(() => expect(store.getState().cart.items).toEqual(fromServer));
    expect(mockLoad).toHaveBeenCalledTimes(1);
    expect(mockLoad).toHaveBeenCalledWith({
      mode: "merge",
      items: [{ productId: "guest", quantity: 2 }],
    });
    expect(window.localStorage.getItem(CART_OWNER_KEY)).toBe("u-1");
  });

  it("đã đăng nhập từ trước trên máy: lấy giỏ server thay cho bản sao trên máy", async () => {
    mockUser.mockReturnValue(buyer);
    seedLocal([makeCartItem({ productId: "old" })], "u-1");
    const fromOtherDevice = [makeCartItem({ productId: "added-on-phone" })];
    mockLoad.mockResolvedValue({ ok: true, data: fromOtherDevice });

    const { store } = renderSync();

    await waitFor(() => expect(store.getState().cart.items).toEqual(fromOtherDevice));
    expect(mockLoad).toHaveBeenCalledWith({
      mode: "replace",
      items: [{ productId: "old", quantity: 1 }],
    });
  });

  it("giỏ trên máy là bản sao của người khác: không gộp vào tài khoản mới", async () => {
    mockUser.mockReturnValue(buyer);
    seedLocal([makeCartItem({ productId: "cua-nguoi-khac" })], "u-khac");
    mockLoad.mockResolvedValue({ ok: true, data: [] });
    renderSync();
    await waitFor(() => expect(mockLoad).toHaveBeenCalledWith(expect.objectContaining({ mode: "replace" })));
  });

  it("giữ lựa chọn đặt hàng người dùng đã bỏ tick", async () => {
    mockUser.mockReturnValue(buyer);
    seedLocal([makeCartItem({ productId: "a", selected: false })], "u-1");
    mockLoad.mockResolvedValue({
      ok: true,
      data: [makeCartItem({ productId: "a", selected: true })],
    });
    const { store } = renderSync();
    await waitFor(() => expect(store.getState().cart.items[0]?.selected).toBe(false));
  });

  it("server lỗi: giữ giỏ trên máy, không ghi chủ giỏ, không đẩy thay đổi", async () => {
    jest.useFakeTimers();
    mockUser.mockReturnValue(buyer);
    const local = makeCartItem({ productId: "a" });
    seedLocal([local]);
    mockLoad.mockResolvedValue({ ok: false, message: "Dịch vụ đang bận" });

    const { store } = renderSync();

    await waitFor(() => expect(mockLoad).toHaveBeenCalled());
    expect(store.getState().cart.items).toEqual([local]);
    expect(window.localStorage.getItem(CART_OWNER_KEY)).toBeNull();
    act(() => {
      store.dispatch(updateQuantity({ productId: "a", quantity: 3 }));
    });
    act(() => {
      jest.advanceTimersByTime(CART_PUSH_DELAY_MS * 2);
    });
    expect(mockSave).not.toHaveBeenCalled();
  });

  it("sau khi nạp: thay đổi trên máy được đẩy lên server (gom các lần bấm liên tiếp)", async () => {
    mockUser.mockReturnValue(buyer);
    const a = makeCartItem({ productId: "a", quantity: 1 });
    const b = makeCartItem({ productId: "b", quantity: 1 });
    mockLoad.mockResolvedValue({ ok: true, data: [a, b] });
    const { store } = renderSync();
    await waitFor(() => expect(store.getState().cart.items).toHaveLength(2));
    expect(mockSave).not.toHaveBeenCalled();

    act(() => {
      store.dispatch(updateQuantity({ productId: "a", quantity: 2 }));
      store.dispatch(updateQuantity({ productId: "a", quantity: 3 }));
      store.dispatch(removeItem("b"));
    });

    await waitFor(() => expect(mockSave).toHaveBeenCalledTimes(1));
    expect(mockSave).toHaveBeenCalledWith({
      items: [{ productId: "a", quantity: 3 }],
    });
  });

  it("đăng xuất: xoá bản sao giỏ trên máy", () => {
    mockUser.mockReturnValue(null);
    seedLocal([makeCartItem({ productId: "a" })], "u-1");
    const { store } = renderSync();
    expect(store.getState().cart.items).toEqual([]);
    expect(window.localStorage.getItem(CART_OWNER_KEY)).toBeNull();
    expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBeNull();
  });

  it("người dùng đổi giỏ khi đang chờ server: gộp lại để không mất thay đổi", async () => {
    mockUser.mockReturnValue(buyer);
    seedLocal([makeCartItem({ productId: "a" })]);
    let resolveFirst: (v: Awaited<ReturnType<typeof loadServerCart>>) => void = () => {};
    mockLoad
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolveFirst = resolve;
        }),
      )
      .mockResolvedValueOnce({
        ok: true,
        data: [makeCartItem({ productId: "a", quantity: 4 })],
      });

    const { store } = renderSync();
    await waitFor(() => expect(mockLoad).toHaveBeenCalledTimes(1));
    act(() => {
      store.dispatch(updateQuantity({ productId: "a", quantity: 4 }));
    });
    await act(async () => {
      resolveFirst({
        ok: true,
        data: [makeCartItem({ productId: "a", quantity: 1 })],
      });
    });

    await waitFor(() => expect(mockLoad).toHaveBeenCalledTimes(2));
    expect(mockLoad).toHaveBeenLastCalledWith({
      mode: "merge",
      items: [{ productId: "a", quantity: 4 }],
    });
    await waitFor(() => expect(store.getState().cart.items[0]?.quantity).toBe(4));
  });
});

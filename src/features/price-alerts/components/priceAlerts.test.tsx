import { screen, waitFor, within } from "@testing-library/react";
import type { PriceAlert } from "@/entities/price-alert";
import { makeProduct, renderWithProviders, setupUser } from "@/lib/test-utils";
import { createPriceAlert, removePriceAlert } from "../actions";
import { PriceAlertButton } from "./PriceAlertButton";
import { PriceAlertList } from "./PriceAlertList";

const refresh = jest.fn();
const push = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh, push }),
  usePathname: () => "/products/p-asus",
}));
jest.mock("../actions", () => ({ createPriceAlert: jest.fn(), removePriceAlert: jest.fn() }));
const mockCreate = jest.mocked(createPriceAlert);
const mockRemove = jest.mocked(removePriceAlert);

afterEach(() => jest.clearAllMocks());

const alert = (override: Partial<PriceAlert> = {}): PriceAlert => ({
  id: "al-1",
  product_id: "p-asus",
  target_price: 13_000_000,
  created_at: "2026-11-24T03:00:00.000Z",
  status: "active",
  ...override,
});
const asus = makeProduct({ id: "p-asus", slug: "asus-vivobook-15", name: "ASUS Vivobook 15", price: 14_990_000 });

/** PriceAlertButton hỏi /api/session trước khi mở hộp thoại */
function mockSession(user: unknown) {
  global.fetch = jest.fn(() => Promise.resolve({ json: () => Promise.resolve({ user }) })) as unknown as typeof fetch;
}

describe("PriceAlertButton", () => {
  beforeEach(() => mockSession({ id: "u-1", full_name: "An", role: "user" }));

  it("khách bấm Theo dõi giá thì sang đăng nhập kèm callbackUrl về trang sản phẩm, không mở hộp thoại", async () => {
    mockSession(null);
    const user = setupUser();
    renderWithProviders(<PriceAlertButton productId="p-asus" productName="ASUS Vivobook 15" price={14_990_000} />);
    await user.click(screen.getByRole("button", { name: /Theo dõi giá/ }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/login?callbackUrl=%2Fproducts%2Fp-asus"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  async function openDialog() {
    const user = setupUser();
    renderWithProviders(<PriceAlertButton productId="p-asus" productName="ASUS Vivobook 15" price={14_990_000} />);
    await user.click(screen.getByRole("button", { name: /Theo dõi giá/ }));
    const dialog = await screen.findByRole("dialog", { name: "Cảnh báo giá" });
    return { user, dialog };
  }

  it("mở hộp thoại kèm giá hiện tại", async () => {
    const { dialog } = await openDialog();
    expect(within(dialog).getByText(/14\.990\.000 ₫/)).toBeInTheDocument();
  });

  it("chưa nhập giá thì báo lỗi, không gọi server", async () => {
    const { user, dialog } = await openDialog();
    await user.click(within(dialog).getByRole("button", { name: "Đặt cảnh báo" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Nhập giá mục tiêu");
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("nhập chữ (không phải số) thì coi như chưa nhập giá, không tự biến thành 1 ₫", async () => {
    const { user, dialog } = await openDialog();
    await user.type(within(dialog).getByRole("spinbutton", { name: "Giá mục tiêu (₫)" }), "abc");
    await user.click(within(dialog).getByRole("button", { name: "Đặt cảnh báo" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Nhập giá mục tiêu");
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("giá quá nhỏ (dưới 1.000 ₫) thì báo lỗi, không gọi server", async () => {
    const { user, dialog } = await openDialog();
    await user.type(within(dialog).getByRole("spinbutton", { name: "Giá mục tiêu (₫)" }), "5");
    await user.click(within(dialog).getByRole("button", { name: "Đặt cảnh báo" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("tối thiểu 1.000 ₫");
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("số âm thì báo lỗi, không bị bỏ dấu trừ thành giá dương hợp lệ", async () => {
    const { user, dialog } = await openDialog();
    await user.type(within(dialog).getByRole("spinbutton", { name: "Giá mục tiêu (₫)" }), "-5000000");
    await user.click(within(dialog).getByRole("button", { name: "Đặt cảnh báo" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("tối thiểu 1.000 ₫");
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("giá không thấp hơn giá hiện tại thì báo lỗi ngay ở client", async () => {
    const { user, dialog } = await openDialog();
    await user.type(within(dialog).getByRole("spinbutton", { name: "Giá mục tiêu (₫)" }), "15000000");
    await user.click(within(dialog).getByRole("button", { name: "Đặt cảnh báo" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("thấp hơn giá hiện tại");
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("gửi giá hợp lệ rồi đóng hộp thoại và báo thành công", async () => {
    mockCreate.mockResolvedValue({ ok: true, data: { alertId: "al-1" } });
    const { user, dialog } = await openDialog();
    await user.type(within(dialog).getByRole("spinbutton", { name: "Giá mục tiêu (₫)" }), "13000000");
    await user.click(within(dialog).getByRole("button", { name: "Đặt cảnh báo" }));

    await waitFor(() => expect(mockCreate).toHaveBeenCalledWith({ productId: "p-asus", targetPrice: 13_000_000 }));
    expect(await screen.findByRole("link", { name: "Xem cảnh báo giá" })).toHaveAttribute("href", "/account/price-alerts");
  });

  it("đặt xong rồi mở lại thì ô giá trống, không còn giá cũ để gõ nối vào", async () => {
    mockCreate.mockResolvedValue({ ok: true, data: { alertId: "al-1" } });
    const { user, dialog } = await openDialog();
    await user.type(within(dialog).getByRole("spinbutton", { name: "Giá mục tiêu (₫)" }), "13000000");
    await user.click(within(dialog).getByRole("button", { name: "Đặt cảnh báo" }));
    await screen.findByRole("link", { name: "Xem cảnh báo giá" });
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Cảnh báo giá" })).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /Theo dõi giá/ }));
    const reopened = await screen.findByRole("dialog", { name: "Cảnh báo giá" });
    const input = within(reopened).getByRole("spinbutton", { name: "Giá mục tiêu (₫)" });
    expect(input).toHaveValue("");
    await user.type(input, "12000000");
    expect(input).toHaveValue("12.000.000");
  });

  it("bấm Huỷ rồi mở lại thì ô giá và thông báo lỗi đều được xoá", async () => {
    const { user, dialog } = await openDialog();
    await user.type(within(dialog).getByRole("spinbutton", { name: "Giá mục tiêu (₫)" }), "15000000");
    await user.click(within(dialog).getByRole("button", { name: "Đặt cảnh báo" }));
    expect(await within(dialog).findByRole("alert")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Huỷ" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Cảnh báo giá" })).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /Theo dõi giá/ }));
    const reopened = await screen.findByRole("dialog", { name: "Cảnh báo giá" });
    expect(within(reopened).getByRole("spinbutton", { name: "Giá mục tiêu (₫)" })).toHaveValue("");
    expect(within(reopened).queryByRole("alert")).not.toBeInTheDocument();
  });

  it("server từ chối thì hiện lý do và giữ hộp thoại mở", async () => {
    mockCreate.mockResolvedValue({ ok: false, message: "Bạn chỉ theo dõi được tối đa 20 sản phẩm" });
    const { user, dialog } = await openDialog();
    await user.type(within(dialog).getByRole("spinbutton", { name: "Giá mục tiêu (₫)" }), "13000000");
    await user.click(within(dialog).getByRole("button", { name: "Đặt cảnh báo" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("tối đa 20 sản phẩm");
  });
});

describe("PriceAlertList", () => {
  it("chưa có cảnh báo thì mời khám phá sản phẩm", () => {
    renderWithProviders(<PriceAlertList alerts={[]} products={[]} />);
    expect(screen.getByText("Bạn chưa theo dõi giá sản phẩm nào.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Khám phá sản phẩm" })).toHaveAttribute("href", "/");
  });

  it("hiện tên (link tới sản phẩm), giá hiện tại và giá mục tiêu", () => {
    renderWithProviders(<PriceAlertList alerts={[alert()]} products={[asus]} />);
    expect(screen.getByRole("link", { name: "ASUS Vivobook 15" })).toHaveAttribute("href", "/products/asus-vivobook-15");
    expect(screen.getByText(/Giá hiện tại 14\.990\.000 ₫/)).toBeInTheDocument();
    expect(screen.getByText("13.000.000 ₫")).toBeInTheDocument();
    expect(screen.getByText("Đang theo dõi")).toBeInTheDocument();
  });

  it("cảnh báo đã chạm mục tiêu có nhãn riêng", () => {
    renderWithProviders(<PriceAlertList alerts={[alert({ status: "triggered" })]} products={[asus]} />);
    expect(screen.getByText("Đã chạm mục tiêu")).toBeInTheDocument();
  });

  it("ẩn cảnh báo của sản phẩm đã ngừng bán", () => {
    renderWithProviders(<PriceAlertList alerts={[alert({ product_id: "p-gone" })]} products={[asus]} />);
    expect(screen.getByText("Bạn chưa theo dõi giá sản phẩm nào.")).toBeInTheDocument();
  });

  it("không xoá khi người dùng chưa xác nhận", async () => {
    const user = setupUser();
    renderWithProviders(<PriceAlertList alerts={[alert()]} products={[asus]} />);
    await user.click(screen.getByRole("button", { name: "Xoá" }));
    await user.click(await screen.findByRole("button", { name: "Giữ lại" }));
    expect(mockRemove).not.toHaveBeenCalled();
  });

  it("xác nhận thì xoá và làm mới trang", async () => {
    mockRemove.mockResolvedValue({ ok: true });
    const user = setupUser();
    renderWithProviders(<PriceAlertList alerts={[alert()]} products={[asus]} />);
    await user.click(screen.getByRole("button", { name: "Xoá" }));
    const buttons = await screen.findAllByRole("button", { name: "Xoá" });
    await user.click(buttons[buttons.length - 1]!);
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(mockRemove).toHaveBeenCalledWith({ alertId: "al-1" });
  });

  it("server từ chối xoá thì báo lỗi, không làm mới", async () => {
    mockRemove.mockResolvedValue({ ok: false, message: "Không tìm thấy cảnh báo giá" });
    const user = setupUser();
    renderWithProviders(<PriceAlertList alerts={[alert()]} products={[asus]} />);
    await user.click(screen.getByRole("button", { name: "Xoá" }));
    const buttons = await screen.findAllByRole("button", { name: "Xoá" });
    await user.click(buttons[buttons.length - 1]!);
    expect(await screen.findByText("Không tìm thấy cảnh báo giá")).toBeInTheDocument();
    expect(refresh).not.toHaveBeenCalled();
  });
});

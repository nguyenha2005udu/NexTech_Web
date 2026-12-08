import { screen, waitFor, within } from "@testing-library/react";
import type { Address } from "@/entities/address";
import type { Coupon } from "@/entities/coupon";
import { useGetNotificationsQuery } from "@/features/notifications";
import { makeCartItem, renderWithProviders, setupUser } from "@/lib/test-utils";
import { placeOrder } from "../actions";
import type { CheckoutLine } from "../types";
import { CheckoutView } from "./CheckoutView";

const push = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
jest.mock("../actions", () => ({ placeOrder: jest.fn() }));
// Form thêm địa chỉ đã test ở feature addresses; ở đây chỉ cần hợp đồng open/onSaved/onClose.
// Bấm "Lưu" giả lập lưu thành công địa chỉ có id `mockSavedAddressId`.
let mockSavedAddressId = "addr-office";
jest.mock("@/features/addresses", () => ({
  AddressFormModal: ({ open, onSaved, onClose }: { open: boolean; onSaved?: (id: string) => void; onClose: () => void }) =>
    open ? (
      <div role="dialog" aria-label="Thêm địa chỉ">
        <button
          type="button"
          onClick={() => {
            onSaved?.(mockSavedAddressId);
            onClose();
          }}
        >
          Lưu
        </button>
        <button type="button" onClick={onClose}>
          Huỷ
        </button>
      </div>
    ) : null,
}));
const mockPlaceOrder = jest.mocked(placeOrder);

const home: Address = {
  id: "addr-home",
  label: "Nhà riêng",
  recipient_name: "Minh Anh",
  phone_number: "090 000 0000",
  full_address: "123 Nguyễn Văn Cừ, Phường Chợ Quán, TP. Hồ Chí Minh",
  is_default: true,
};
const office: Address = { ...home, id: "addr-office", label: "Văn phòng", full_address: "45 Điện Biên Phủ", is_default: false };

const coupon = (override: Partial<Coupon>): Coupon => ({
  code: "NEX200",
  description: "Giảm 200.000 ₫ cho đơn từ 10 triệu",
  category: "order",
  discount_type: "fixed_amount",
  discount_value: 200_000,
  min_order_value: 10_000_000,
  max_discount: null,
  valid_from: null,
  valid_until: null,
  is_active: true,
  ...override,
});
const coupons = [
  coupon({}),
  coupon({ code: "BIG", description: "Cho đơn từ 50 triệu", min_order_value: 50_000_000 }),
  // 2099-12-31T16:59Z = 31/12/2099 23:59 giờ Việt Nam
  coupon({ code: "FREESHIP", category: "free_shipping", min_order_value: null, valid_until: "2099-12-31T16:59:00.000Z" }),
];

const asus = makeCartItem({ productId: "p-asus", name: "ASUS Vivobook 15", price: 14_990_000 });
const unselected = makeCartItem({ productId: "p-lenovo", name: "Lenovo IdeaPad Slim 5", selected: false });

function renderCheckout({
  addresses = [home, office],
  buyNow = null,
  cart = [asus, unselected],
}: { addresses?: Address[]; buyNow?: CheckoutLine | null; cart?: ReturnType<typeof makeCartItem>[] } = {}) {
  const user = setupUser();
  const view = renderWithProviders(<CheckoutView addresses={addresses} coupons={coupons} buyNow={buyNow} />, {
    preloadedState: { cart: { items: cart, hydrated: true } },
  });
  return { user, ...view };
}

const summary = () => within(screen.getByRole("complementary", { name: "Tóm tắt đơn hàng" }));

describe("CheckoutView — hiển thị", () => {
  it("chỉ lấy các dòng đang chọn trong giỏ; đơn từ 500.000 ₫ được miễn phí vận chuyển (BR-04)", () => {
    renderCheckout();
    expect(screen.getByText("ASUS Vivobook 15")).toBeInTheDocument();
    expect(screen.queryByText("Lenovo IdeaPad Slim 5")).not.toBeInTheDocument();
    expect(summary().getByText("Miễn phí")).toBeInTheDocument();
    expect(summary().queryByText("30.000 ₫")).not.toBeInTheDocument();
    expect(summary().getAllByText("14.990.000 ₫")).toHaveLength(2); // tạm tính và tổng cộng
  });

  it("đơn dưới 500.000 ₫ thu 30.000 ₫ phí vận chuyển: tổng = tạm tính + phí", () => {
    renderCheckout({ cart: [makeCartItem({ productId: "p-cable", name: "Cáp sạc", price: 200_000 })] });
    expect(summary().getByText("30.000 ₫")).toBeInTheDocument();
    expect(summary().getByText("230.000 ₫")).toBeInTheDocument();
    expect(summary().queryByText("Miễn phí")).not.toBeInTheDocument();
  });

  it("'Mua ngay' bỏ qua giỏ, chỉ đặt sản phẩm được truyền vào", () => {
    renderCheckout({ buyNow: { productId: "p-acer", name: "Acer Aspire 5", summary: "Core i5", price: 13_490_000, quantity: 2 } });
    expect(screen.getByText("Acer Aspire 5")).toBeInTheDocument();
    expect(screen.queryByText("ASUS Vivobook 15")).not.toBeInTheDocument();
    expect(summary().getAllByText("26.980.000 ₫")).toHaveLength(2); // tạm tính = tổng cộng vì được miễn phí ship
    expect(summary().getByText("Miễn phí")).toBeInTheDocument();
  });

  it("chưa chọn sản phẩm nào thì mời quay lại giỏ", () => {
    renderCheckout({ cart: [unselected] });
    expect(screen.getByRole("link", { name: "Quay lại giỏ hàng" })).toHaveAttribute("href", "/cart");
  });

  it("chưa có địa chỉ: mời thêm địa chỉ (nút mở popup, không phải link sang trang khác) và khoá nút đặt hàng", () => {
    renderCheckout({ addresses: [] });
    expect(screen.queryByRole("link", { name: "Thêm địa chỉ" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Thêm địa chỉ" })).toBeInTheDocument();
    expect(summary().getByRole("button", { name: /Đặt hàng/ })).toBeDisabled();
  });

  it("chọn PayOS thì nút đổi thành 'Tiếp tục đến PayOS' (03.07)", async () => {
    const { user } = renderCheckout();
    await user.click(screen.getByRole("radio", { name: /PayOS/ }));
    expect(summary().getByRole("button", { name: /Tiếp tục đến PayOS/ })).toBeInTheDocument();
  });
});

describe("CheckoutView — hộp thoại", () => {
  it("đổi địa chỉ qua hộp 'Chọn địa chỉ giao hàng' (03.05)", async () => {
    const { user } = renderCheckout();
    await user.click(screen.getByRole("button", { name: "Đổi địa chỉ" }));
    const dialog = await screen.findByRole("dialog", { name: "Chọn địa chỉ giao hàng" });
    await user.click(within(dialog).getByRole("radio", { name: /Văn phòng/ }));
    await user.click(within(dialog).getByRole("button", { name: "Dùng địa chỉ này" }));
    expect(await screen.findByText("45 Điện Biên Phủ")).toBeInTheDocument();
  });

  it("chưa có địa chỉ: 'Thêm địa chỉ' mở popup, Lưu xong đóng popup và dùng luôn địa chỉ mới", async () => {
    mockSavedAddressId = "addr-office";
    const { user, rerender } = renderCheckout({ addresses: [] });
    await user.click(screen.getByRole("button", { name: "Thêm địa chỉ" }));
    const form = await screen.findByRole("dialog", { name: "Thêm địa chỉ" });
    await user.click(within(form).getByRole("button", { name: "Lưu" }));
    expect(screen.queryByRole("dialog", { name: "Thêm địa chỉ" })).not.toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();

    // Server Action revalidate /checkout → trang nhận danh sách địa chỉ mới.
    rerender(<CheckoutView addresses={[office]} coupons={coupons} buyNow={null} />);
    expect(screen.getByText(office.full_address)).toBeInTheDocument();
    expect(summary().getByRole("button", { name: /Đặt hàng/ })).toBeEnabled();
  });

  it("trong hộp 'Chọn địa chỉ', 'Thêm địa chỉ' chuyển sang popup thêm; Lưu xong quay về trang đặt hàng với địa chỉ mới", async () => {
    mockSavedAddressId = "addr-office";
    const { user } = renderCheckout();
    await user.click(screen.getByRole("button", { name: "Đổi địa chỉ" }));
    const picker = await screen.findByRole("dialog", { name: "Chọn địa chỉ giao hàng" });
    await user.click(within(picker).getByRole("button", { name: "Thêm địa chỉ" }));

    const form = await screen.findByRole("dialog", { name: "Thêm địa chỉ" });
    await user.click(within(form).getByRole("button", { name: "Lưu" }));

    expect(screen.queryByRole("dialog", { name: "Thêm địa chỉ" })).not.toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Chọn địa chỉ giao hàng" })).not.toBeInTheDocument());
    expect(screen.getByText(office.full_address)).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it("huỷ popup thêm địa chỉ thì giữ nguyên địa chỉ đang dùng", async () => {
    const { user } = renderCheckout();
    await user.click(screen.getByRole("button", { name: "Đổi địa chỉ" }));
    const picker = await screen.findByRole("dialog", { name: "Chọn địa chỉ giao hàng" });
    await user.click(within(picker).getByRole("button", { name: "Thêm địa chỉ" }));
    await user.click(within(await screen.findByRole("dialog", { name: "Thêm địa chỉ" })).getByRole("button", { name: "Huỷ" }));
    expect(screen.getByText(home.full_address)).toBeInTheDocument();
  });

  it("bấm Huỷ thì không đổi địa chỉ, mở lại hộp bắt đầu từ địa chỉ đang dùng", async () => {
    const { user } = renderCheckout();
    await user.click(screen.getByRole("button", { name: "Đổi địa chỉ" }));
    let dialog = await screen.findByRole("dialog", { name: "Chọn địa chỉ giao hàng" });
    await user.click(within(dialog).getByRole("radio", { name: /Văn phòng/ }));
    await user.click(within(dialog).getByRole("button", { name: "Huỷ" }));
    expect(screen.getByText(home.full_address)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Đổi địa chỉ" }));
    dialog = await screen.findByRole("dialog", { name: "Chọn địa chỉ giao hàng" });
    expect(within(dialog).getByRole("radio", { name: /Nhà riêng/ })).toBeChecked();
  });

  it("chọn mã NEX200 thì giảm 200.000 ₫ (đơn laptop đã miễn phí ship → tổng 14.790.000 ₫)", async () => {
    const { user } = renderCheckout();
    await user.click(screen.getByRole("button", { name: "Chọn mã" }));
    const dialog = await screen.findByRole("dialog", { name: "Chọn mã giảm giá" });
    await user.click(within(dialog).getByRole("radio", { name: /NEX200/ }));
    await user.click(within(dialog).getByRole("button", { name: "Xác nhận" }));
    expect(await screen.findByText("Đã áp dụng giảm 200.000 ₫")).toBeInTheDocument();
    expect(summary().getByText("14.790.000 ₫")).toBeInTheDocument();
  });

  it("hộp chọn mã hiện ngày giờ hết hạn, mã không có hạn thì ghi rõ", async () => {
    const { user } = renderCheckout();
    await user.click(screen.getByRole("button", { name: "Chọn mã" }));
    const dialog = await screen.findByRole("dialog", { name: "Chọn mã giảm giá" });
    expect(within(dialog).getByRole("radio", { name: /FREESHIP.*HSD: 31\/12\/2099 23:59/ })).toBeInTheDocument();
    expect(within(dialog).getByRole("radio", { name: /NEX200.*Không giới hạn thời gian/ })).toBeInTheDocument();
  });

  it("mã đã áp dụng hiện kèm ngày giờ hết hạn", async () => {
    const { user } = renderCheckout();
    await user.click(screen.getByRole("button", { name: "Chọn mã" }));
    const dialog = await screen.findByRole("dialog", { name: "Chọn mã giảm giá" });
    await user.click(within(dialog).getByRole("radio", { name: /NEX200/ }));
    await user.click(within(dialog).getByRole("radio", { name: /FREESHIP/ }));
    await user.click(within(dialog).getByRole("button", { name: "Xác nhận" }));
    const expiry = within(await screen.findByRole("list", { name: "Hạn dùng mã đã áp dụng" }));
    expect(expiry.getByText(/HSD: 31\/12\/2099 23:59/)).toBeInTheDocument();
    expect(expiry.getByText(/Không giới hạn thời gian/)).toBeInTheDocument();
  });

  it("mã chưa đủ điều kiện bị khoá và hiện lý do", async () => {
    const { user } = renderCheckout();
    await user.click(screen.getByRole("button", { name: "Chọn mã" }));
    const dialog = await screen.findByRole("dialog", { name: "Chọn mã giảm giá" });
    expect(within(dialog).getByRole("radio", { name: /BIG/ })).toBeDisabled();
    expect(within(dialog).getByText(/Đơn tối thiểu 50.000.000 ₫/)).toBeInTheDocument();
  });

  it("gõ mã không tồn tại thì báo lỗi", async () => {
    const { user } = renderCheckout();
    await user.click(screen.getByRole("button", { name: "Chọn mã" }));
    const dialog = await screen.findByRole("dialog", { name: "Chọn mã giảm giá" });
    await user.type(within(dialog).getByRole("textbox", { name: "Nhập mã giảm giá" }), "khongco");
    await user.click(within(dialog).getByRole("button", { name: "Áp dụng" }));
    expect(within(dialog).getByRole("alert")).toHaveTextContent("Mã giảm giá không tồn tại");
  });
});

describe("CheckoutView — đặt hàng", () => {
  it("gửi id + số lượng (không gửi giá), bỏ dòng đã đặt khỏi giỏ rồi chuyển trang", async () => {
    mockPlaceOrder.mockResolvedValue({
      ok: true,
      data: { orderId: "o-1", redirectTo: "/checkout/result?orderCode=o-1", productIds: ["p-asus"] },
    });
    const { user, store } = renderCheckout();
    await user.click(summary().getByRole("button", { name: /Đặt hàng/ }));

    await waitFor(() => expect(push).toHaveBeenCalledWith("/checkout/result?orderCode=o-1"));
    expect(mockPlaceOrder).toHaveBeenCalledWith({
      items: [{ productId: "p-asus", quantity: 1 }],
      addressId: "addr-home",
      couponCodes: [],
      paymentMethod: "cod",
    });
    expect(store.getState().cart.items.map((i) => i.productId)).toEqual(["p-lenovo"]);
  });

  it("đặt xong thì làm mới chuông thông báo (refetch ngay, không chờ polling)", async () => {
    const fetchMock = jest.fn(async () => new Response(JSON.stringify({ items: [], unread: 0 }), { status: 200 }));
    global.fetch = fetchMock as unknown as typeof fetch;
    function BellProbe() {
      useGetNotificationsQuery();
      return null;
    }
    mockPlaceOrder.mockResolvedValue({
      ok: true,
      data: { orderId: "o-3", redirectTo: "/checkout/result?orderCode=o-3", productIds: ["p-asus"] },
    });
    const user = setupUser();
    renderWithProviders(
      <>
        <BellProbe />
        <CheckoutView addresses={[home, office]} coupons={coupons} buyNow={null} />
      </>,
      { preloadedState: { cart: { items: [asus], hydrated: true } } },
    );
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await user.click(summary().getByRole("button", { name: /Đặt hàng/ }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });

  it("'Mua ngay' đặt xong không đụng tới giỏ", async () => {
    mockPlaceOrder.mockResolvedValue({
      ok: true,
      data: { orderId: "o-2", redirectTo: "/checkout/result?orderCode=o-2", productIds: ["p-acer"] },
    });
    const { user, store } = renderCheckout({
      buyNow: { productId: "p-acer", name: "Acer Aspire 5", summary: "Core i5", price: 13_490_000, quantity: 1 },
    });
    await user.click(summary().getByRole("button", { name: /Đặt hàng/ }));
    await waitFor(() => expect(push).toHaveBeenCalled());
    expect(store.getState().cart.items).toHaveLength(2);
  });

  it("server từ chối mã giảm giá thì báo lỗi và bỏ mã", async () => {
    mockPlaceOrder.mockResolvedValue({
      ok: false,
      message: "Mã giảm giá đã hết hạn",
      fieldErrors: { couponCodes: "Mã giảm giá đã hết hạn" },
    });
    const { user } = renderCheckout();
    await user.click(screen.getByRole("button", { name: "Chọn mã" }));
    const dialog = await screen.findByRole("dialog", { name: "Chọn mã giảm giá" });
    await user.click(within(dialog).getByRole("radio", { name: /NEX200/ }));
    await user.click(within(dialog).getByRole("button", { name: "Xác nhận" }));
    await user.click(summary().getByRole("button", { name: /Đặt hàng/ }));

    expect(await screen.findByText("Mã giảm giá đã hết hạn")).toBeInTheDocument();
    expect(await screen.findByText("Chưa áp dụng mã giảm giá.")).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });
});

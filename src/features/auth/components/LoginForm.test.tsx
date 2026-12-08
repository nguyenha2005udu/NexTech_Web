import { screen, waitFor } from "@testing-library/react";
import { renderWithAntd, setupUser } from "@/lib/test-utils";
import { loginWithEmail } from "../actions";
import { LoginForm } from "./LoginForm";

const replace = jest.fn();
const refresh = jest.fn();
let callbackUrl: string | null = null;
jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace, refresh }),
  useSearchParams: () => ({ get: (name: string) => (name === "callbackUrl" ? callbackUrl : null) }),
}));
jest.mock("../actions", () => ({ loginWithEmail: jest.fn() }));
const mockLogin = jest.mocked(loginWithEmail);

async function submitValidLogin() {
  const user = setupUser();
  renderWithAntd(<LoginForm />);
  await user.type(screen.getByPlaceholderText("email@example.com"), "user@x.com");
  await user.type(screen.getByPlaceholderText("Mật khẩu"), "Passw0rd1");
  await user.click(screen.getByRole("button", { name: "Đăng nhập" }));
}

beforeEach(() => {
  callbackUrl = null;
  mockLogin.mockResolvedValue({ ok: true });
});
afterEach(() => jest.clearAllMocks());

describe("LoginForm — chuyển trang sau khi đăng nhập", () => {
  it("quay về callbackUrl nội bộ rồi làm mới phiên", async () => {
    callbackUrl = "/account/orders?status=pending";
    await submitValidLogin();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/account/orders?status=pending"));
    expect(refresh).toHaveBeenCalled();
  });

  it("không có callbackUrl thì về trang chủ", async () => {
    await submitValidLogin();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
  });

  it.each(["//evil.com", "/\\evil.com", "/\t/evil.com", "https://evil.com", "/a/../..//evil.com"])(
    "callbackUrl độc hại %j thì về trang chủ, không rời web",
    async (evil) => {
      callbackUrl = evil;
      await submitValidLogin();
      await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
      expect(replace).not.toHaveBeenCalledWith(evil);
    },
  );

  it("đăng nhập thất bại thì ở lại trang, không chuyển hướng", async () => {
    callbackUrl = "/account/orders";
    mockLogin.mockResolvedValue({ ok: false, message: "Email hoặc mật khẩu không đúng" });
    await submitValidLogin();
    expect(await screen.findByText("Email hoặc mật khẩu không đúng")).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });
});

describe("LoginForm — báo lỗi ô trống", () => {
  it("ô email trống bị rời đi (Tab/chạm nút Google) thì không hiện lỗi", async () => {
    const user = setupUser();
    renderWithAntd(<LoginForm />);
    expect(screen.getByPlaceholderText("email@example.com")).toHaveFocus();
    await user.tab();
    await user.tab();
    expect(screen.queryByText("Vui lòng nhập email")).not.toBeInTheDocument();
    expect(screen.queryByText("Vui lòng nhập mật khẩu")).not.toBeInTheDocument();
  });

  it("bấm Đăng nhập khi còn trống thì mới báo, mỗi ô một lỗi", async () => {
    const user = setupUser();
    renderWithAntd(<LoginForm />);
    await user.click(screen.getByRole("button", { name: "Đăng nhập" }));
    expect(await screen.findAllByText("Vui lòng nhập email")).toHaveLength(1);
    expect(screen.getAllByText("Vui lòng nhập mật khẩu")).toHaveLength(1);
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it("đã gõ email sai định dạng thì vẫn báo ngay khi rời ô", async () => {
    const user = setupUser();
    renderWithAntd(<LoginForm />);
    await user.type(screen.getByPlaceholderText("email@example.com"), "abc");
    await user.tab();
    expect(await screen.findByText("Email không hợp lệ")).toBeInTheDocument();
  });
});

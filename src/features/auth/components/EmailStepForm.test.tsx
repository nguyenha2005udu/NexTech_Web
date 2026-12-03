import { screen, waitFor } from "@testing-library/react";
import { renderWithAntd, setupUser } from "@/lib/test-utils";
import { requestOtp } from "../actions";
import { EmailStepForm } from "./EmailStepForm";

jest.mock("../actions", () => ({ requestOtp: jest.fn() }));
const mockRequestOtp = jest.mocked(requestOtp);

afterEach(() => jest.clearAllMocks());

describe("EmailStepForm — lỗi được trình đọc màn hình đọc ra (F-2)", () => {
  it("chưa có lỗi thì vùng thông báo trống", () => {
    renderWithAntd(<EmailStepForm purpose="register" onSent={jest.fn()} />);
    expect(screen.getByRole("alert")).toBeEmptyDOMElement();
  });

  it("email sai định dạng thì lỗi nằm trong vùng role='alert', không gọi server", async () => {
    const user = setupUser();
    renderWithAntd(<EmailStepForm purpose="register" onSent={jest.fn()} />);
    await user.type(screen.getByPlaceholderText("email@example.com"), "abc");
    await user.click(screen.getByRole("button", { name: "Gửi mã xác thực" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Email không hợp lệ"));
    expect(mockRequestOtp).not.toHaveBeenCalled();
  });

  it("lỗi theo ô do server trả về cũng được đọc ra", async () => {
    mockRequestOtp.mockResolvedValue({ ok: false, message: "Email đã được đăng ký", fieldErrors: { email: "Email đã được đăng ký" } });
    const user = setupUser();
    renderWithAntd(<EmailStepForm purpose="register" onSent={jest.fn()} />);
    await user.type(screen.getByPlaceholderText("email@example.com"), "user@x.com");
    await user.click(screen.getByRole("button", { name: "Gửi mã xác thực" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Email đã được đăng ký"));
  });
});

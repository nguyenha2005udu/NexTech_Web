import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { usePathname } from "next/navigation";
import { AssistantLauncher } from "./AssistantLauncher";

jest.mock("next/navigation", () => ({ usePathname: jest.fn() }));

// Khung chat thật cần backend; ở đây chỉ kiểm tra launcher mở/đóng thẻ.
jest.mock("@/features/assistant", () => ({
  AssistantPopup: ({ onClose }: { onClose: () => void }) => (
    <section aria-label="Khung chat thử">
      <button type="button" onClick={onClose}>
        Đóng trong thẻ
      </button>
    </section>
  ),
}));

const mockedPathname = jest.mocked(usePathname);

describe("AssistantLauncher", () => {
  beforeEach(() => {
    mockedPathname.mockReturnValue("/products/sp-1");
    sessionStorage.clear();
  });
  afterEach(() => jest.clearAllMocks());

  describe("bong bóng chữ chạy", () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it("hiện lời mời cạnh nút sau một lúc", () => {
      render(<AssistantLauncher />);
      expect(screen.queryByText("Trợ lý AI NexTech")).not.toBeInTheDocument();

      act(() => jest.advanceTimersByTime(1200));

      expect(screen.getByText("Trợ lý AI NexTech")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Ẩn lời mời trợ lý AI" })).toBeInTheDocument();
    });

    it("bấm ẩn thì bong bóng biến mất và không hiện lại trong phiên", async () => {
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      const { unmount } = render(<AssistantLauncher />);
      act(() => jest.advanceTimersByTime(1200));

      await user.click(screen.getByRole("button", { name: "Ẩn lời mời trợ lý AI" }));
      expect(screen.queryByText("Trợ lý AI NexTech")).not.toBeInTheDocument();

      unmount();
      render(<AssistantLauncher />);
      act(() => jest.advanceTimersByTime(5000));
      expect(screen.queryByText("Trợ lý AI NexTech")).not.toBeInTheDocument();
    });

    it("mở chat thì bong bóng ẩn", async () => {
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      render(<AssistantLauncher />);
      act(() => jest.advanceTimersByTime(1200));

      await user.click(screen.getByRole("button", { name: "Hỏi trợ lý AI" }));

      expect(screen.queryByText("Trợ lý AI NexTech")).not.toBeInTheDocument();
    });
  });

  it("bấm nút mở thẻ chat ngay trên trang hiện tại", async () => {
    const user = userEvent.setup();
    render(<AssistantLauncher />);

    await user.click(screen.getByRole("button", { name: "Hỏi trợ lý AI" }));

    expect(await screen.findByRole("region", { name: "Khung chat thử" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Đóng trợ lý AI" })).toHaveAttribute("aria-expanded", "true");
  });

  it("bấm lại nút thì đóng thẻ", async () => {
    const user = userEvent.setup();
    render(<AssistantLauncher />);
    await user.click(screen.getByRole("button", { name: "Hỏi trợ lý AI" }));
    await screen.findByRole("region", { name: "Khung chat thử" });

    await user.click(screen.getByRole("button", { name: "Đóng trợ lý AI" }));

    expect(screen.queryByRole("region", { name: "Khung chat thử" })).not.toBeInTheDocument();
  });

  it("nút đóng trong thẻ và phím Escape đều đóng thẻ", async () => {
    const user = userEvent.setup();
    render(<AssistantLauncher />);
    await user.click(screen.getByRole("button", { name: "Hỏi trợ lý AI" }));
    await user.click(await screen.findByRole("button", { name: "Đóng trong thẻ" }));
    expect(screen.queryByRole("region", { name: "Khung chat thử" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Hỏi trợ lý AI" }));
    await screen.findByRole("region", { name: "Khung chat thử" });
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("region", { name: "Khung chat thử" })).not.toBeInTheDocument();
  });

  it("ẩn ở khu trợ lý vì trang đó đã có khung chat đầy đủ", () => {
    mockedPathname.mockReturnValue("/assistant");
    render(<AssistantLauncher />);
    expect(screen.queryByRole("button", { name: "Hỏi trợ lý AI" })).not.toBeInTheDocument();
  });
});

import { render, screen } from "@testing-library/react";
import { AssistantSidebar } from "./AssistantSidebar";

jest.mock("./NewChatLink", () => ({ NewChatLink: () => <span>Hội thoại mới</span> }));

describe("AssistantSidebar", () => {
  it("khách: link lịch sử dẫn thẳng tới đăng nhập kèm callbackUrl về trang lịch sử", () => {
    render(<AssistantSidebar variant="guest" />);
    const link = screen.getByRole("link", { name: /Đăng nhập để xem lịch sử/ });
    expect(link).toHaveAttribute("href", "/login?callbackUrl=%2Fassistant%2Fhistory");
  });

  it("người dùng đã đăng nhập: link lịch sử dẫn tới trang lịch sử", () => {
    render(<AssistantSidebar variant="user" conversations={[]} />);
    expect(screen.getByRole("link", { name: /Lịch sử hội thoại/ })).toHaveAttribute("href", "/assistant/history");
  });
});

import { render, screen } from "@testing-library/react";
import { landDots } from "./globe-land";
import { HomeIntro } from "./HomeIntro";

beforeEach(() => {
  // jsdom không có canvas; quả cầu chỉ là trang trí nên bỏ qua phần vẽ
  jest.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

describe("HomeIntro", () => {
  it("có tiêu đề trang, hai nút chính và link tới từng khu", () => {
    render(<HomeIntro exploreHref="/search" sections={[{ id: "danh-muc", label: "Danh mục" }]} />);
    expect(screen.getByRole("heading", { level: 1, name: "Điện thoại, laptop chính hãng" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Xem sản phẩm/ })).toHaveAttribute("href", "/search");
    expect(screen.getByRole("link", { name: /Theo dõi giá/ })).toHaveAttribute("href", "/account/price-alerts");
    expect(screen.getByRole("link", { name: "Danh mục" })).toHaveAttribute("href", "#danh-muc");
  });

  it("không có khu nào thì không hiện thanh mục", () => {
    render(<HomeIntro exploreHref="/search" sections={[]} />);
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });
});

describe("landDots", () => {
  it("rải chấm trên mặt cầu đơn vị", () => {
    const dots = landDots(10);
    expect(dots.length).toBeGreaterThan(50);
    for (const dot of dots) expect(Math.hypot(...dot)).toBeCloseTo(1);
  });
});

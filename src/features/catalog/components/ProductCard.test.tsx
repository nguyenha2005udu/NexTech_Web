import { render, screen } from "@testing-library/react";
import { makeProduct } from "@/lib/test-utils";
import { ProductCard } from "./ProductCard";
import { Rating, RatingStars } from "./Rating";

const product = makeProduct({
  slug: "asus-vivobook-15",
  name: "ASUS Vivobook 15",
  brand: "ASUS",
  price: 14_990_000,
  rating: 4.7,
  images: [{ src: "/images/asus.png", alt: "ASUS Vivobook 15 mặt trước" }],
});

describe("ProductCard", () => {
  it("hiện hãng, tên, giá và điểm đánh giá", () => {
    render(<ProductCard product={product} />);
    expect(screen.getByText("ASUS")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "ASUS Vivobook 15" })).toBeInTheDocument();
    expect(screen.getByText("14.990.000 ₫")).toBeInTheDocument();
    expect(screen.getByLabelText("Đánh giá 4,7 trên 5")).toBeInTheDocument();
  });

  it("không có hãng thì không hiện dòng hãng", () => {
    render(<ProductCard product={{ ...product, brand: "" }} />);
    expect(screen.queryByText("ASUS")).not.toBeInTheDocument();
  });

  it("cả thẻ là link tới trang chi tiết", () => {
    render(<ProductCard product={product} />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/products/asus-vivobook-15");
  });

  it("ảnh có alt từ dữ liệu", () => {
    render(<ProductCard product={product} />);
    expect(screen.getByRole("img", { name: "ASUS Vivobook 15 mặt trước" })).toBeInTheDocument();
  });

  it("sản phẩm chưa có ảnh vẫn render được, không có thẻ img", () => {
    const { container } = render(<ProductCard product={{ ...product, images: [] }} />);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByRole("heading", { name: "ASUS Vivobook 15" })).toBeInTheDocument();
  });
});

it("sản phẩm chưa được chấm điểm thì hiện 'Chưa có đánh giá', không hiện '0,0' hay 5 sao rỗng", () => {
  render(<ProductCard product={{ ...product, rating: 0 }} />);
  expect(screen.queryByLabelText(/trên 5$/)).not.toBeInTheDocument();
  expect(screen.getByText("Chưa có đánh giá")).toBeInTheDocument();
});

describe("Rating", () => {
  it("định dạng số thập phân kiểu Việt Nam", () => {
    render(<Rating value={4} />);
    expect(screen.getByLabelText("Đánh giá 4,0 trên 5")).toHaveTextContent("4,0");
  });
});

describe("RatingStars", () => {
  it("có nhãn cho trình đọc màn hình và hiện điểm số", () => {
    render(<RatingStars value={4.5} />);
    expect(screen.getByRole("img", { name: "Đánh giá 4,5 trên 5" })).toBeInTheDocument();
    expect(screen.getByText("4,5")).toBeInTheDocument();
  });

  it("tô mỗi sao theo phần của điểm (4,5 → 4 sao đầy, sao thứ 5 một nửa, sao cuối rỗng)", () => {
    const { container } = render(<RatingStars value={4.5} />);
    const widths = [...container.querySelectorAll<HTMLElement>("span[style]")].map((e) => e.style.width);
    expect(widths).toEqual(["100%", "100%", "100%", "100%", "50%"]);
  });

  it("điểm ngoài khoảng được kẹp 0–100%", () => {
    const { container } = render(<RatingStars value={7} />);
    const widths = [...container.querySelectorAll<HTMLElement>("span[style]")].map((e) => e.style.width);
    expect(widths).toEqual(["100%", "100%", "100%", "100%", "100%"]);
  });

  it("chưa có đánh giá thì chỉ hiện chữ", () => {
    render(<RatingStars value={0} />);
    expect(screen.getByText("Chưa có đánh giá")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});

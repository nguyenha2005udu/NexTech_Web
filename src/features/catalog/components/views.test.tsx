import { fireEvent, render, screen, within } from "@testing-library/react";
import type { Category } from "@/entities/category";
import { makeProduct, renderWithAntd, renderWithProviders } from "@/lib/test-utils";
import { CategoryProductBrowser } from "./CategoryProductBrowser";
import { CategoryGrid, CommitmentStrip } from "./HomeSections";
import { HomeView } from "./HomeView";
import { ListingView } from "./ListingView";
import { ProductDetailSkeleton } from "./ProductDetailSkeleton";
import { ProductDetailView } from "./ProductDetailView";
import { ProductGrid } from "./ProductGrid";
import { ResultCount } from "./ResultCount";

let currentSearch = "";
jest.mock("next/navigation", () => ({
  usePathname: () => "/categories/laptop",
  useRouter: () => ({ replace: jest.fn(), push: jest.fn(), prefetch: jest.fn() }),
  useSearchParams: () => new URLSearchParams(currentSearch),
}));

beforeEach(() => {
  currentSearch = "";
});

const asus = makeProduct({ id: "p-asus", name: "ASUS Vivobook 15", brand: "ASUS", price: 14_990_000 });
const acer = makeProduct({ id: "p-acer", name: "Acer Aspire 5", brand: "Acer", price: 13_490_000 });
const categories: Category[] = [
  { id: "c-1", slug: "laptop", name: "Laptop", icon: "laptop" },
  { id: "c-2", slug: "man-hinh", name: "Màn hình", icon: "monitor" },
];

describe("ProductGrid", () => {
  it("hiện mỗi sản phẩm một thẻ", () => {
    render(<ProductGrid products={[asus, acer]} />);
    expect(screen.getAllByRole("article")).toHaveLength(2);
  });

  it("danh sách rỗng thì không có thẻ nào", () => {
    render(<ProductGrid products={[]} />);
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });
});

describe("ResultCount", () => {
  it("ghi số sản phẩm đang hiển thị trên tổng", () => {
    render(<ResultCount shown={2} total={9} />);
    expect(screen.getByText("Hiển thị 2 / 9 sản phẩm")).toBeInTheDocument();
  });
});

describe("CategoryProductBrowser", () => {
  it("danh mục chưa có sản phẩm thì báo đang cập nhật", () => {
    render(<CategoryProductBrowser products={[]} />);
    expect(screen.getByRole("heading", { name: "Danh mục đang cập nhật" })).toBeInTheDocument();
  });

  it("không lọc: hiện tất cả sản phẩm kèm số lượng", () => {
    render(<CategoryProductBrowser products={[asus, acer]} />);
    expect(screen.getAllByRole("article")).toHaveLength(2);
    expect(screen.getByText("Hiển thị 1–2 / 2 sản phẩm")).toBeInTheDocument();
  });

  it("lọc theo URL ở client: chỉ còn sản phẩm khớp", () => {
    currentSearch = "brand=Acer";
    render(<CategoryProductBrowser products={[asus, acer]} />);
    expect(screen.getByRole("heading", { name: "Acer Aspire 5" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "ASUS Vivobook 15" })).not.toBeInTheDocument();
    expect(screen.getByText("Hiển thị 1–1 / 1 sản phẩm")).toBeInTheDocument();
  });

  it("sắp xếp theo giá tăng dần", () => {
    currentSearch = "sort=price-asc";
    render(<CategoryProductBrowser products={[asus, acer]} />);
    const names = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(names).toEqual(["Acer Aspire 5", "ASUS Vivobook 15"]);
  });

  it("nhiều hơn 24 sản phẩm thì chỉ hiện trang đầu kèm phân trang", () => {
    const many = Array.from({ length: 30 }, (_, i) => makeProduct({ id: `p-${i}`, name: `SP ${i}` }));
    render(<CategoryProductBrowser products={many} />);
    expect(screen.getAllByRole("article")).toHaveLength(24);
    expect(screen.getByText("Hiển thị 1–24 / 30 sản phẩm")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Trang 2" })).toHaveAttribute("href", "/categories/laptop?page=2");
  });

  it("?page=2 hiện phần còn lại; trang vượt quá thì về trang cuối", () => {
    const many = Array.from({ length: 30 }, (_, i) => makeProduct({ id: `p-${i}`, name: `SP ${i}` }));
    currentSearch = "page=9";
    render(<CategoryProductBrowser products={many} />);
    expect(screen.getAllByRole("article")).toHaveLength(6);
    expect(screen.getByText("Hiển thị 25–30 / 30 sản phẩm")).toBeInTheDocument();
  });

  it("lọc không còn kết quả thì hiện trạng thái trống mặc định", () => {
    currentSearch = "brand=Dell";
    render(<CategoryProductBrowser products={[asus, acer]} />);
    expect(screen.getByRole("heading", { name: "Thử từ khóa khác" })).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });
});

describe("HomeSections", () => {
  it("CommitmentStrip liệt kê các cam kết mua sắm", () => {
    render(<CommitmentStrip />);
    const strip = screen.getByRole("region", { name: "Cam kết mua sắm" });
    expect(within(strip).getByText("Chính hãng 100%")).toBeInTheDocument();
    expect(within(strip).getByText("Theo dõi giá")).toBeInTheDocument();
  });

  it("CategoryGrid mỗi danh mục là một link tới trang danh mục", () => {
    render(<CategoryGrid categories={categories} />);
    expect(screen.getByRole("link", { name: "Laptop" })).toHaveAttribute("href", "/categories/laptop");
    expect(screen.getByRole("link", { name: "Màn hình" })).toHaveAttribute("href", "/categories/man-hinh");
  });
});

describe("HomeView", () => {
  // Khách: hàng gợi ý theo nhóm (SegmentProducts) hỏi phiên rồi không hiện
  beforeEach(() => {
    global.fetch = jest.fn(() => Promise.resolve({ json: () => Promise.resolve({ user: null }) })) as unknown as typeof fetch;
  });

  const image = { src: "/images/products/monitor.svg", alt: "" };
  const stock = (prefix: string, count: number, price: number) =>
    Array.from({ length: count }, (_, i) => makeProduct({ name: `${prefix} ${i + 1}`, price: price + i, images: [image] }));
  const shelves = [
    { category: { id: "c-1", slug: "laptop", name: "Laptop", icon: "laptop" as const }, products: stock("Laptop", 7, 15_000_000) },
    { category: { id: "c-2", slug: "dien-thoai", name: "Điện thoại", icon: "device" as const }, products: stock("Điện thoại", 6, 4_000_000) },
    { category: { id: "c-3", slug: "loa", name: "Loa", icon: "device" as const }, products: stock("Loa", 5, 1_000_000) },
    { category: { id: "c-4", slug: "may-in", name: "Máy in", icon: "device" as const }, products: [] },
  ];

  it("hero dẫn tới toàn bộ sản phẩm; có danh mục và sản phẩm nổi bật", () => {
    renderWithProviders(<HomeView categories={categories} featured={[{ ...asus, images: [image] }, { ...acer, images: [image] }]} />);
    const hero = screen.getByRole("region", { name: "Điện thoại, laptop chính hãng" });
    expect(within(hero).getByRole("link", { name: /Xem sản phẩm/ })).toHaveAttribute("href", "/search");
    expect(screen.getByRole("heading", { name: "Danh mục nổi bật" })).toBeInTheDocument();
    const featured = screen.getByRole("region", { name: "Hàng ngon khách khen" });
    expect(within(featured).getAllByRole("article")).toHaveLength(2);
    expect(within(featured).getByRole("link", { name: /Xem tất cả/ })).toHaveAttribute("href", "/search");
  });

  it("nút Theo dõi giá ở hero dẫn tới trang cảnh báo giá", () => {
    renderWithProviders(<HomeView categories={[]} featured={[]} />);
    expect(screen.getAllByRole("link", { name: /Theo dõi giá/ })[0]).toHaveAttribute("href", "/account/price-alerts");
  });

  it("banner danh mục ghi giá thấp nhất thật và dẫn tới danh mục; danh mục trống không có banner", () => {
    renderWithProviders(<HomeView categories={shelves.map((s) => s.category)} featured={[]} shelves={shelves} />);
    const banners = screen.getByRole("list", { name: "Banner danh mục" });
    const links = within(banners).getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["/categories/laptop", "/categories/dien-thoai", "/categories/loa"]);
    expect(links[0]).toHaveTextContent(/Giá chỉ từ 15\.000\.000.*Đang bán 7 mẫu/);
  });

  it("đổi tab trong khung nổi bật thì hiện sản phẩm của danh mục đó", () => {
    renderWithProviders(<HomeView categories={[]} featured={[]} shelves={shelves} />);
    const frame = screen.getByRole("region", { name: "Hàng ngon khách khen" });
    expect(within(frame).queryByText("Điện thoại 1")).not.toBeInTheDocument();
    fireEvent.click(within(frame).getByRole("tab", { name: "Điện thoại" }));
    expect(within(frame).getByText("Điện thoại 1")).toBeVisible();
  });

  it("xen kẽ các khối: tầm giá, gợi ý, kệ hàng, giao hàng, đồ mua thêm", () => {
    renderWithProviders(<HomeView categories={[]} featured={[]} shelves={shelves} />);
    const titles = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(titles).toEqual([
      "Danh mục nổi bật",
      "Hàng ngon khách khen",
      "Mua theo túi tiền",
      "Hôm nay mua gì?",
      "Laptop đi học, đi làm",
      "Giao hàng và bảo hành",
      "Điện thoại xịn, lên đời thôi",
      "Có máy rồi, sắm thêm gì?Loa đủ cả",
    ]);
  });

  it("linh kiện có khối riêng dẫn tới danh mục, không bày lại ở đồ mua thêm", () => {
    const category = { id: "c-5", slug: "linh-kien", name: "Linh kiện", icon: "cpu" as const };
    renderWithProviders(
      <HomeView categories={[]} featured={[]} shelves={[...shelves, { category, products: stock("CPU", 5, 3_000_000) }]} />,
    );
    const parts = screen.getByRole("region", { name: "Linh kiện chính hãng" });
    expect(within(parts).getAllByRole("article")).toHaveLength(5);
    expect(within(parts).getByRole("link", { name: /Xem Linh kiện/ })).toHaveAttribute("href", "/categories/linh-kien");
    const addOn = screen.getByRole("region", { name: /sắm thêm gì/ });
    expect(within(addOn).queryByRole("tab", { name: "Linh kiện" })).not.toBeInTheDocument();
  });

  it("nhiều danh mục: banner đồ mua thêm chỉ bày ảnh của 3 danh mục có tên trên banner, tab vẫn đủ", () => {
    const many = Array.from({ length: 12 }, (_, i) => ({
      category: { id: `m-${i}`, slug: `m-${i}`, name: `Nhóm ${i}`, icon: "device" as const },
      products: stock(`Món ${i}`, 5, 1_000_000),
    }));
    renderWithProviders(<HomeView categories={[]} featured={[]} shelves={many} />);
    const addOn = screen.getByRole("region", { name: /sắm thêm gì/ });
    const banner = within(addOn).getByRole("heading", { level: 2 }).parentElement as HTMLElement;
    expect(banner).toHaveTextContent("Nhóm 2, Nhóm 3, Nhóm 4 đủ cả");
    // Ảnh trang trí (alt rỗng, aria-hidden) nên phải hỏi cả phần tử ẩn
    expect(within(banner).getAllByRole("presentation", { hidden: true })).toHaveLength(3);
    expect(within(addOn).getAllByRole("tab")).toHaveLength(10);
  });
});

describe("ListingView", () => {
  it("ghép breadcrumb, tiêu đề, mô tả, bộ lọc, thanh công cụ và nội dung", () => {
    renderWithAntd(
      <ListingView
        crumbs={[{ label: "Trang chủ", href: "/" }, { label: "Laptop" }]}
        title="Laptop"
        description="Laptop cho sinh viên"
        facets={{ brands: ["ASUS"], rams: [], cpus: [] }}
      >
        <p>Kết quả</p>
      </ListingView>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Laptop" })).toBeInTheDocument();
    expect(screen.getByText("Laptop cho sinh viên")).toBeInTheDocument();
    expect(screen.getByRole("complementary", { name: "Bộ lọc sản phẩm" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Sắp xếp" })).toBeInTheDocument();
    expect(screen.getByText("Kết quả")).toBeInTheDocument();
  });

  it("không có mô tả thì không hiện đoạn mô tả", () => {
    renderWithAntd(
      <ListingView crumbs={[{ label: "Laptop" }]} title="Laptop" facets={{ brands: [], rams: [], cpus: [] }}>
        <p>Kết quả</p>
      </ListingView>,
    );
    expect(screen.queryByText("Laptop cho sinh viên")).not.toBeInTheDocument();
  });
});

describe("ProductDetailView", () => {
  it("ghép gallery, thông tin, tab và các slot từ page", () => {
    const product = makeProduct({
      name: "ASUS Vivobook 15",
      specs: [{ label: "CPU", value: "Intel Core i5" }],
      images: [{ src: "/a.png", alt: "Ảnh chính" }],
    });
    renderWithAntd(
      <ProductDetailView
        product={product}
        crumbs={[{ label: "Trang chủ", href: "/" }, { label: "ASUS Vivobook 15" }]}
        purchase={<button>Mua ngay</button>}
        priceAlert={<button>Theo dõi giá</button>}
        reviews={<p>Khối đánh giá</p>}
      />,
    );
    expect(screen.getByRole("heading", { level: 1, name: "ASUS Vivobook 15" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Ảnh chính" })).toBeInTheDocument();
    expect(screen.getByText("Intel Core i5")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mua ngay" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Theo dõi giá" })).toBeInTheDocument();
    expect(screen.getByText("Khối đánh giá")).toBeInTheDocument();
  });
});

describe("ProductDetailSkeleton", () => {
  it("báo trạng thái đang tải", () => {
    render(<ProductDetailSkeleton />);
    expect(screen.getByLabelText("Đang tải sản phẩm")).toHaveAttribute("aria-busy", "true");
  });
});

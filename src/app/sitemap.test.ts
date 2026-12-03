/** @jest-environment node */
import { categoryService } from "@/entities/category/service";
import { productService } from "@/entities/product/service";
import { makeProduct } from "@/lib/test-utils";
import sitemap from "./sitemap";

jest.mock("@/entities/category/service", () => ({ categoryService: { list: jest.fn() } }));
jest.mock("@/entities/product/service", () => ({ productService: { listAll: jest.fn(), listPopular: jest.fn() } }));

const mockCategories = jest.mocked(categoryService.list);
const mockListAll = jest.mocked(productService.listAll);

afterEach(() => jest.clearAllMocks());

describe("sitemap", () => {
  it("có đủ mọi sản phẩm (lấy hết các trang), không dừng ở 100 sản phẩm đầu (R-5)", async () => {
    mockCategories.mockResolvedValue([]);
    mockListAll.mockResolvedValue(Array.from({ length: 161 }, () => makeProduct({ images: [] })));

    const entries = await sitemap();

    expect(entries.filter((e) => e.url.includes("/products/"))).toHaveLength(161);
    expect(productService.listPopular).not.toHaveBeenCalled();
  });

  it("gồm trang chủ và trang danh mục", async () => {
    mockCategories.mockResolvedValue([{ id: "c1", slug: "c1", name: "Laptop", icon: "laptop" }]);
    mockListAll.mockResolvedValue([]);

    const urls = (await sitemap()).map((e) => new URL(e.url).pathname);

    expect(urls).toEqual(["/", "/categories/c1"]);
  });
});

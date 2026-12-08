// FDD 2.1 — Trang chủ. ISR 300s: sản phẩm nổi bật/khuyến mãi đổi định kỳ, cần SEO (mục 5).
import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { categoryService } from "@/entities/category/service";
import { productService } from "@/entities/product/service";
import { orFallbackAtBuild } from "@/lib/build-safe";
import { HomeView } from "@/features/catalog";
import { JsonLd } from "@/components/ui/JsonLd";

export const revalidate = 300;

export const metadata: Metadata = {
  title: { absolute: `${siteConfig.name} | Điện thoại, laptop, phụ kiện chính hãng` },
  alternates: { canonical: "/" },
  openGraph: { title: siteConfig.name, description: siteConfig.description, type: "website" },
};

// Sản phẩm từng danh mục cho các banner và kệ hàng. Cùng URL với trang danh mục nên dùng chung cache dữ liệu.
async function listShelves() {
  const categories = await categoryService.list();
  return Promise.all(
    categories.map(async (category) => ({ category, products: await productService.listByCategory(category.slug) })),
  );
}

export default async function Page() {
  const [shelves, featured] = await orFallbackAtBuild(() => Promise.all([listShelves(), productService.listFeatured()]), [
    [],
    [],
  ]);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: siteConfig.name,
          url: siteConfig.url,
          logo: `${siteConfig.url}/images/brand/nextech-logo.png`,
        }}
      />
      <HomeView categories={shelves.map((s) => s.category)} featured={featured} shelves={shelves} />
    </>
  );
}

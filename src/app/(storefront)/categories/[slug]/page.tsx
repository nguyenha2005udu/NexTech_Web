// FDD 2.1 — Trang danh mục (Figma 01.02). SSG + ISR 300s: trang đích SEO theo nhu cầu (mục 5).
// Bộ lọc đọc từ URL ở client (CategoryProductBrowser) để trang vẫn tĩnh.
import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/ui/JsonLd";
import { routes } from "@/config/routes";
import { siteConfig } from "@/config/site";
import { categoryService } from "@/entities/category/service";
import { SEARCH_PAGE_SIZE, getFilterFacets } from "@/entities/product";
import { productService } from "@/entities/product/service";
import { orFallbackAtBuild } from "@/lib/build-safe";
import { CategoryProductBrowser, ListingView, ProductGrid } from "@/features/catalog";
import { breadcrumbJsonLd } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 300;

export async function generateStaticParams() {
  const categories = await orFallbackAtBuild(() => categoryService.list(), []);
  return categories.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = await categoryService.getBySlug(slug);
  if (!category) return {};
  const title = category.title ?? category.name;
  // Backend chưa có mô tả danh mục: thiếu thì tự ghép từ tên để trang không mất meta description (R-4)
  const description =
    category.description ?? `${category.name} chính hãng tại ${siteConfig.name}: xem giá, so sánh thông số và đặt mua online.`;
  return {
    title,
    description,
    alternates: { canonical: routes.category(slug) },
    openGraph: { title, description, url: routes.category(slug) },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const category = await categoryService.getBySlug(slug);
  if (!category) notFound();
  const products = await productService.listByCategory(slug);

  const crumbs = [
    { label: "Trang chủ", href: routes.home },
    { label: "Danh mục", href: `${routes.home}#danh-muc` },
    { label: category.name },
  ];

  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <ListingView
        crumbs={crumbs}
        title={category.title ?? category.name}
        description={category.description}
        count={products.length}
        filterableProducts={products}
        facets={getFilterFacets(products)}
      >
        {/* Fallback khi prerender: trang đầu, chưa lọc (useSearchParams chỉ có ở client). */}
        <Suspense fallback={<ProductGrid products={products.slice(0, SEARCH_PAGE_SIZE)} columns={4} eagerCount={4} />}>
          <CategoryProductBrowser products={products} />
        </Suspense>
      </ListingView>
    </>
  );
}

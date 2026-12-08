import { routes } from "@/config/routes";
import type { Category } from "@/entities/category";
import type { Product } from "@/entities/product";
import { CategoryGrid, CommitmentStrip } from "./HomeSections";
import { BannerGrid, HeroBanners, ServiceBanners, ShortcutRow } from "./home/Banners";
import { copyFor, groupByBudget, hasImage, pickShelves, type HomeShelf } from "./home/home.rules";
import { HomeIntro, type IntroSection } from "./home/HomeIntro";
import { SegmentProducts } from "./home/SegmentProducts";
import { AddOnSection, BudgetSection, CampaignFrame, ShelfSection } from "./home/Shelves";
import styles from "./Home.module.css";

type Props = { categories: Category[]; featured: Product[]; shelves?: HomeShelf[] };

// FDD 2.1 — Trang chủ: màn mở đầu trống đồng, rồi banner xen kẽ sản phẩm.
export function HomeView({ categories, featured, shelves = [] }: Props) {
  const stocked = pickShelves(shelves);
  const [first, second, ...others] = stocked;
  const budgets = groupByBudget(stocked);
  const covers = Object.fromEntries(shelves.map((s) => [s.category.id, s.products.find(hasImage)?.images[0]]));

  const sections: IntroSection[] = [
    { id: "danh-muc", label: "Danh mục" },
    { id: "noi-bat", label: "Nổi bật" },
    ...(budgets.length > 0 ? [{ id: "tam-gia", label: "Theo tầm giá" }] : []),
    ...(first
      ? [
          { id: "goi-y", label: "Gợi ý" },
          { id: "ke-1", label: first.category.name },
        ]
      : []),
    ...(second ? [{ id: "ke-2", label: second.category.name }] : []),
    ...(others.length > 0 ? [{ id: "do-di-kem", label: "Đồ đi kèm" }] : []),
  ];

  return (
    <main>
      {/* "Xem sản phẩm" mở toàn bộ sản phẩm: danh mục đầu tiên theo thứ tự hiển thị có thể ít hàng hoặc trùng tên */}
      <HomeIntro exploreHref={routes.search} sections={sections} />
      <div className={styles.container}>
        <ShortcutRow shelves={stocked} />
        <HeroBanners shelves={stocked} />
        <section id="danh-muc" className={styles.categories} aria-labelledby="featured-categories">
          <h2 id="featured-categories">Danh mục nổi bật</h2>
          <CategoryGrid categories={categories} covers={covers} />
        </section>
        <SegmentProducts />
        <CampaignFrame featured={featured.filter(hasImage)} shelves={stocked.slice(0, 4)} />
        <BudgetSection groups={budgets} />
        <BannerGrid shelves={stocked} />
        {first ? <ShelfSection id="ke-1" title={copyFor(first.category.name).shelf} shelf={first} /> : null}
        <ServiceBanners shelves={stocked} />
        {second ? <ShelfSection id="ke-2" title={copyFor(second.category.name).shelf} shelf={second} /> : null}
        <AddOnSection shelves={others} />
        <CommitmentStrip />
      </div>
    </main>
  );
}

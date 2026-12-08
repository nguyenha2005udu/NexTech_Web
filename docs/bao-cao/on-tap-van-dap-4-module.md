# Ôn tập vấn đáp — 4 module: Products · Cart · Payment · Notification

> Đối chiếu **8 nhóm yêu cầu chung** trong đề BTL (TypeScript · Kiến trúc & pattern React · Quản lý state · Hiệu năng · Kiểm thử · Xác thực & phân quyền · Backend & API · Render & SEO) với **code thật** trong repo NexTech_Web.
> Mỗi module có: (1) file chính, (2) luồng chạy, (3) kiến thức đã học thể hiện ở đâu, (4) câu hỏi thầy hay hỏi + câu trả lời gợi ý.
> Cuối tài liệu có phần **điểm yếu có thể bị bắt bẻ** và cách trả lời trung thực.

---

## 0. Bối cảnh chung (phải nói được trong 30 giây)

- **Kiến trúc C — Next.js + NestJS.** Next.js 16 (App Router) là frontend + lớp BFF mỏng; backend là các service NestJS sau API Gateway.
  - Web **không** gọi backend từ trình duyệt. Server Component / Server Action / Route Handler gọi qua `apiFetch<T>()` ở [src/lib/api/http.ts](../../src/lib/api/http.ts).
  - Xác thực: **JWT do NestJS cấp** trong 2 cookie httpOnly `access_token` (15 phút) và `refresh_token` (7 ngày). Đề cho phép "Auth.js hoặc JWT từ NestJS" ở kiến trúc C, nên nhóm chọn JWT từ NestJS, tránh 2 phiên song song.
- **Cấu trúc theo feature (4 tầng, import một chiều):** `app/` (route) → `components/layout` → `features/<chức-năng>` → `entities/<thực-thể>` → shared (`lib`, `hooks`, `types`, `config`).
  - `entities/product` = type + hàm gọi backend của **thực thể** sản phẩm (dùng chung khách và admin).
  - `features/cart`, `features/checkout`… = UI + logic của **một chức năng**. Mỗi feature có `index.ts` làm public API. ESLint chặn import sâu `@/features/x/...`.
  - Feature không import lẫn nhau. Ví dụ `catalog` không biết `cart`; trang chi tiết sản phẩm trong `app/` **ghép** 2 feature qua "slot" (props kiểu `ReactNode`).
- **Next 16:** `middleware.ts` đổi tên thành [src/proxy.ts](../../src/proxy.ts); `params`/`searchParams` là `Promise` (phải `await`); `fetch` mặc định không cache.

---

## 1. Module PRODUCTS (khám phá sản phẩm — FDD 2.x, admin 7.2)

### 1.1 File chính

| Vai trò | File |
|---|---|
| Kiểu dữ liệu | [entities/product/types.ts](../../src/entities/product/types.ts) — `Product`, `ProductFilters`, `ProductSort` (union literal) |
| Gọi backend + đổi dữ liệu | [entities/product/service.ts](../../src/entities/product/service.ts) — `productService` (`import "server-only"`) |
| Logic lọc/sắp xếp thuần | [entities/product/filters.ts](../../src/entities/product/filters.ts) — `parseProductFilters`, `serializeProductFilters`, `applyProductFilters`, `getFilterFacets` |
| SEO thuần | [entities/product/seo.ts](../../src/entities/product/seo.ts) — `productJsonLd`, `productMetaDescription` |
| Trang chủ (ISR 300s) | [app/(storefront)/page.tsx](../../src/app/(storefront)/page.tsx) |
| Trang danh mục (SSG + ISR 300s) | [app/(storefront)/categories/[slug]/page.tsx](../../src/app/(storefront)/categories/[slug]/page.tsx) |
| Trang tìm kiếm (SSR) | [app/(storefront)/search/page.tsx](../../src/app/(storefront)/search/page.tsx) |
| Trang chi tiết (SSG + ISR 60s) | [app/(storefront)/products/[slug]/page.tsx](../../src/app/(storefront)/products/[slug]/page.tsx) + `loading.tsx` + `opengraph-image.tsx` |
| Hook đồng bộ bộ lọc ⇄ URL | [features/catalog/hooks/useProductFilters.ts](../../src/features/catalog/hooks/useProductFilters.ts) |
| Lọc phía client ở trang danh mục | [features/catalog/components/CategoryProductBrowser.tsx](../../src/features/catalog/components/CategoryProductBrowser.tsx) |
| Sitemap / robots | [app/sitemap.ts](../../src/app/sitemap.ts), [app/robots.ts](../../src/app/robots.ts) |
| Admin sửa SP | [features/admin/products/actions.ts](../../src/features/admin/products/actions.ts) (gọi `revalidatePath`) |

### 1.2 Luồng dữ liệu

```
Backend catalog-service ──GET /api/products──► apiFetchPublic<T>(path, revalidate)   (KHÔNG đọc cookie → trang vẫn tĩnh)
                                              │
                                    fromListItem / fromDetail  (đổi RawDetail của backend → Product của web)
                                              │
                         productService.listFeatured / search / getBySlug / getManyByIds
                                              │
                   Server Component (page.tsx)  ──props──►  Client Component lá (FilterPanel, ProductGallery…)
```

- **Đổi dữ liệu ở biên (`fromDetail`)**: backend trả `price: string | number`, `brand: null`… → web chuẩn hoá thành `Product` sạch (`Number(raw.price)`, `brand ?? ""`, `inStock = is_active && stock_quantity > 0`). UI không bao giờ thấy shape của backend.
- `getBySlug` cache 60s (ISR); còn `getManyByIds` dùng `revalidate = 0` (không cache) vì nó phục vụ **tính tiền đơn hàng** và **đối chiếu giỏ**: phải là giá thật lúc đó.
- `search()`: backend lọc được từ khoá, 1 hãng, khoảng giá, sort, phân trang. Khi chọn **nhiều hãng** thì backend không lọc được → lấy hết (`listEvery`, tối đa 20 trang × 100) rồi lọc ở web bằng `applyProductFilters` rồi mới cắt trang, để `total`/số trang đúng **sau** lọc.

### 1.3 Chiến lược render (yêu cầu 8 — thầy hỏi chắc chắn)

| Trang | Chiến lược | Cấu hình trong code | Lý do |
|---|---|---|---|
| `/` | **ISR** | `export const revalidate = 300` | Sản phẩm nổi bật đổi định kỳ, cần SEO, không cần dữ liệu từng request |
| `/categories/[slug]` | **SSG + ISR** | `generateStaticParams()` + `revalidate = 300` | Trang đích SEO. Bộ lọc đọc URL **ở client** (`CategoryProductBrowser` dùng `useSearchParams`) để trang vẫn tĩnh |
| `/products/[slug]` | **SSG + ISR** | `generateStaticParams()` (SP phổ biến) + `revalidate = 60`; admin sửa thì `revalidatePath` | SEO quan trọng nhất; giá/tồn kho đổi. SP chưa build sẵn thì render lần đầu khi có người vào (hiện `loading.tsx`) |
| `/search` | **SSR** | đọc `searchParams` → Next tự chuyển dynamic | Kết quả phụ thuộc từ khoá từng request; `robots: noindex`, canonical về `/search` |

- **Vì sao trang danh mục không dùng `searchParams` ở server?** Nếu page đọc `searchParams` thì Next coi là dynamic → mất SSG. Nên server chỉ render danh sách đầy đủ; lọc ở client, và `<Suspense fallback>` hiển thị trang đầu khi prerender.
- **`orFallbackAtBuild<T>()`** ([lib/build-safe.ts](../../src/lib/build-safe.ts)): khi `next build` mà backend chưa chạy thì dùng giá trị dự phòng để build không chết; khi chạy thật thì ném lỗi để ISR **giữ trang cũ**.
- `<Suspense>` quanh khối đánh giá ở trang chi tiết → **streaming**: phần thông tin SP hiện trước, đánh giá đến sau.

### 1.4 TypeScript (yêu cầu 1)

- **Union literal**: `ProductSort = "relevance" | "price-asc" | …`, `ProductTag`.
- **Type guard tự viết**: `isSort(value): value is ProductSort` trong `filters.ts`; `.filter((p): p is Product => p !== null)` trong `getManyByIds`.
- **Utility type**: `Record<ProductSort, string | undefined>` (map sort → backend), `Pick<Product, "name" | "brand" | …>` (`DescribableProduct`, `JsonLdProduct` trong `seo.ts`), `Partial<Product>` trong factory test.
- **Generic**: `Paginated<T>` ([types/api.ts](../../src/types/api.ts)), `apiFetchPublic<T>`, `orFallbackAtBuild<T>`, `useDebounce<T>`.
- **Kiểu dùng chung giữa các tầng**: `Product` dùng ở service (server), component (client), test factory `makeProduct`.

### 1.5 Bộ lọc đồng bộ URL (yêu cầu state + custom hook)

`useProductFilters()`:
- `useSearchParams()` → `parseProductFilters()` → object `ProductFilters` (bọc `useMemo` theo `searchParams`).
- `setFilters(next)` → `serializeProductFilters()` → `router.replace(...)` (replace, không push, `scroll: false`).
- `toggleValue`, `clearFilters` bọc `useCallback`.
- **URL là nguồn sự thật duy nhất** → chia sẻ link được, back/forward đúng, SSR đọc được. Không lưu bộ lọc vào Redux.
- Đổi bộ lọc → URL mới không có `page` → tự về trang 1.

### 1.6 Hiệu năng (yêu cầu 4)

- **Phân trang** 24 SP/trang (`SEARCH_PAGE_SIZE`), link `?page=` (`SearchPager`, `pageWindow()` sinh `[1, "gap", 6, 7, 8, "gap", 20]`). Danh sách dài dùng phân trang thay cho virtualization (đề cho chọn 1 trong 2).
- `next/image` có `width/height` (chống CLS); 4 ảnh đầu `loading="eager"` (ảnh LCP), còn lại lazy; ảnh chính trang chi tiết `priority`.
- `useMemo(() => applyProductFilters(products, filters))` ở `CategoryProductBrowser`: lọc + sort lại cả danh mục chỉ khi `products`/`filters` đổi.
- `ProductCard`, `ProductGrid` **không có hook** → là Server Component, không gửi JS xuống client.
- `key={p.id}` (không dùng index).

### 1.7 SEO (yêu cầu 8)

- `generateMetadata` lấy tên/mô tả thật; `alternates.canonical`; `openGraph`.
- `opengraph-image.tsx` sinh ảnh 1200×630 bằng `ImageResponse`.
- JSON-LD `Product` + `Offer` + `BreadcrumbList`; trường không có dữ liệu thật thì **bỏ hẳn** (không để `aggregateRating` 0 sao — Google coi là sai).
- `sitemap.ts` sinh từ `listAll()` (mọi trang); `robots.ts` chặn `/account/`, `/admin/`, `/cart`, `/checkout`… nhưng **không** chặn `/search` (vì `/search` có `noindex`, bot phải vào được mới đọc thấy noindex).
- Slug không tồn tại → `notFound()` ngay trong `generateMetadata` để trang 404 có tiêu đề đúng.

### 1.8 Test

64 case ở `entities/product` + 87 case ở `features/catalog`: `filters.test.ts` (parse/serialize/lọc/sort), `service.test.ts` (mock `apiFetchPublic`, 404 → `null`), `seo.test.ts`, `useProductFilters.test.ts` (`renderHook`), `FilterPanel.test.tsx` (userEvent nhập giá, lỗi khoảng giá ngược).

### 1.9 Câu hỏi có thể gặp

- **Hỏi:** Vì sao trang chi tiết là ISR mà không SSR?
  **Đáp:** Nội dung giống nhau cho mọi người, cần SEO và tải nhanh. SSR thì mỗi request gọi backend một lần. ISR phục vụ HTML tĩnh từ cache, 60 giây tạo lại nền một lần; admin sửa SP thì gọi `revalidatePath` để cập nhật ngay.
- **Hỏi:** ISR có thể hiện giá cũ 60 giây, đặt hàng có sai tiền không?
  **Đáp:** Không. Giá trên trang chỉ để hiển thị. `placeOrder` gọi `getManyByIds` không cache để lấy giá thật, và backend tự tính tiền lần nữa.
- **Hỏi:** `apiFetchPublic` khác `apiFetch` chỗ nào?
  **Đáp:** `apiFetchPublic` **không đọc cookie** và cho cache theo `revalidate` → dùng cho dữ liệu công khai trong trang SSG/ISR. `apiFetch` gửi cookie phiên → làm trang thành dynamic, dùng cho dữ liệu riêng của người dùng.
- **Hỏi:** `generateStaticParams` làm gì?
  **Đáp:** Trả danh sách `slug` để build sẵn lúc `next build`. Slug khác vẫn vào được: Next render lần đầu khi có request rồi lưu cache.

---

## 2. Module CART (giỏ hàng — FDD 4.1)

### 2.1 File chính

| Vai trò | File |
|---|---|
| Slice Redux | [features/cart/model/cartSlice.ts](../../src/features/cart/model/cartSlice.ts) |
| Selector | [features/cart/model/selectors.ts](../../src/features/cart/model/selectors.ts) |
| Lưu localStorage + validate zod | [features/cart/cart.storage.ts](../../src/features/cart/cart.storage.ts) |
| Đồng bộ Redux ⇄ localStorage | [features/cart/components/CartPersistence.tsx](../../src/features/cart/components/CartPersistence.tsx) |
| Đối chiếu giá/tồn kho với server | [features/cart/actions.ts](../../src/features/cart/actions.ts) (`getCartSnapshots`) + [hooks/useCartRefresh.ts](../../src/features/cart/hooks/useCartRefresh.ts) |
| UI | `PurchaseActions` (trang SP), `CartView`, `CartItemRow`, `CartSummary`, `CartBadge` |
| Store | [lib/store.ts](../../src/lib/store.ts), [lib/hooks.ts](../../src/lib/hooks.ts), [components/providers/StoreProvider.tsx](../../src/components/providers/StoreProvider.tsx) |
| Trang | [app/(storefront)/cart/page.tsx](../../src/app/(storefront)/cart/page.tsx) — **CSR**, noindex |

### 2.2 Vì sao Redux Toolkit cho giỏ hàng? (yêu cầu 3 — chắc chắn bị hỏi)

- Giỏ là **state nghiệp vụ toàn cục**, nhiều nơi đọc/ghi: badge trên header, trang SP (thêm), trang giỏ (sửa/xoá/chọn), trang checkout (đọc dòng đã chọn, xoá dòng đã đặt).
- Có nhiều thao tác với quy tắc nghiệp vụ (cộng dồn, kẹp số lượng theo tồn kho, đánh dấu hết hàng) → gom vào **reducer thuần**, test được như hàm.
- Có **Redux DevTools** xem lịch sử action (bật khi `NODE_ENV !== "production"`).
- Giỏ của khách nằm ở client nên **không** dùng Server Component cho phần này.
- So sánh các công cụ khác trong dự án: dữ liệu server cần refetch (thông báo) → **RTK Query**; state UI vặt (mở modal) → `useState`/Zustand; theme ít đổi → **Context** ([ThemeProvider.tsx](../../src/components/providers/ThemeProvider.tsx), `value` bọc `useMemo`, hook `useTheme()` ném lỗi khi dùng ngoài Provider).

### 2.3 Slice — các reducer

`createSlice({ name: "cart", initialState, reducers })`, state `{ items: CartItem[]; hydrated: boolean }`.

| Action | Làm gì | Quy tắc biên |
|---|---|---|
| `addItem({ product, quantity })` | Thêm dòng hoặc **cộng dồn** nếu trùng | `quantity < 1` hoặc không hữu hạn → bỏ qua; kẹp theo `maxQuantityFor(stock)` ∈ [1, 10]; thêm trùng cập nhật giá mới + chọn lại |
| `removeItem(productId)` | Xoá dòng | |
| `updateQuantity({ productId, quantity })` | Đổi số lượng | id không tồn tại → bỏ qua; kẹp `[1, maxQuantity]` |
| `toggleSelected`, `setAllSelected` | Chọn dòng để đặt | Dòng `unavailable` không chọn được |
| `syncItems(snapshots)` | Đối chiếu với giá/tồn kho server | Không có/hết hàng → `unavailable`, bỏ chọn; giá đổi → lưu `previousPrice` (UI báo "giá đã tăng/giảm"); tồn kho giảm → kẹp lại |
| `hydrateCart(items)` | Nạp giỏ đã lưu | đặt `hydrated = true` |
| `clearCart` | Xoá hết | |

- Viết kiểu "mutate" (`existing.quantity = ...`) được vì RTK dùng **Immer**: nó tạo state mới bất biến từ bản nháp.
- `PayloadAction<T>` cho mọi action → TypeScript kiểm payload.
- `CartProduct = Pick<Product, "id" | "slug" | "name" | "summary" | "price" | "images"> & Partial<Pick<Product, "stockQuantity">>` — ví dụ utility type kết hợp.

### 2.4 Selector

- Selector nhỏ: `selectCartItems = (s) => s.cart.items`.
- Dữ liệu dẫn xuất dùng **`createSelector`** (memo): `selectCartCount` (badge), `selectSelectedItems`, `selectSelectedSubtotal`, `selectIsAllSelected`.
- `selectCartProductKey` = danh sách id đã sort nối bằng dấu phẩy → chuỗi **ổn định**: effect đối chiếu giá chỉ chạy lại khi thêm/xoá dòng, không chạy khi đổi số lượng.
- **Vì sao memo?** Không memo thì `items.filter(...)` trả mảng mới mỗi lần → `useAppSelector` thấy khác → component render lại dù giỏ không đổi.

### 2.5 Store đúng cách trong Next.js

- `makeStore()` tạo store **mới**; `StoreProvider` gọi `useState(() => makeStore())` → mỗi phiên trình duyệt / mỗi request SSR một store. **Không** export store singleton, vì trên server singleton làm dữ liệu người A lộ sang người B.
- Dùng `useState` khởi tạo lười thay cho `useRef` trong slide: React 19 có luật cấm đọc `ref.current` trong lúc render.
- `useAppDispatch = useDispatch.withTypes<AppDispatch>()`, `useAppSelector = useSelector.withTypes<RootState>()` → component không import `useSelector` trần.
- `RootState = ReturnType<typeof rootReducer>`, `AppDispatch = AppStore["dispatch"]` → kiểu suy ra tự động.

### 2.6 Lưu giỏ của khách (localStorage)

- `CartPersistence` (render `null`):
  1. Effect 1: sau khi mount → `dispatch(hydrateCart(loadCart(localStorage)))`; lắng nghe sự kiện `storage` để **đồng bộ giữa các tab**.
  2. Effect 2: khi `items` đổi và đã `hydrated` → `saveCart`. Cờ `hydrated` chặn việc ghi giỏ rỗng ban đầu đè lên giỏ đã lưu.
- **Chống hydration mismatch:** không đọc localStorage lúc render. Server luôn render "chưa có giỏ"; `CartBadge` chỉ hiện số khi `hydrated`; `CartView` hiện skeleton khi chưa `hydrated`.
- `loadCart` **validate từng dòng bằng zod** (`safeParse`) vì localStorage người dùng sửa được: dòng hỏng bị bỏ, id trùng bị bỏ, số lượng bị kẹp. Key có version `nextech:cart:v1` để đổi cấu trúc thì đổi key.

### 2.7 Đối chiếu giá với server

`useCartRefresh()` → Server Action `getCartSnapshots({ productIds })`:
- Validate bằng zod (tối đa 50 id, mỗi id ≤ 64 ký tự) — Server Action là **endpoint công khai** nên phải validate dù không cần đăng nhập.
- Trả `{ productId, price, stockQuantity, available }` → `dispatch(syncItems(...))`.
- Có cờ `cancelled` trong cleanup → tránh dispatch khi component đã unmount (race condition).
- Lỗi mạng → giữ nguyên giỏ, vì checkout vẫn tính lại ở server.

### 2.8 Bấm "Tiến hành đặt hàng" khi chưa đăng nhập

`useSignedIn()` trả `null` (chưa biết) / `true` / `false`. Nếu `false` → mở Modal "Đăng nhập để đặt hàng" với link `/login?callbackUrl=/checkout`. Nếu chưa biết → cứ đi, `proxy.ts` sẽ chặn `/checkout`.

### 2.9 Test

81 case: `cartSlice.test.ts` (reducer test như hàm thuần: `cartReducer(state, action)` + `toEqual`; biên: id không tồn tại, thêm trùng, vượt tồn kho, số lượng âm), `selectors.test.ts`, `cart.storage.test.ts` (JSON hỏng, dòng sai schema), `CartView.test.tsx` / `CartItemRow.test.tsx` (`renderWithProviders` tạo store mới mỗi test, bấm +/−/Xoá bằng `userEvent`, kiểm qua UI), `actions.test.ts` (mock `productService`).

### 2.10 Câu hỏi có thể gặp

- **Hỏi:** Giá trong giỏ lưu ở client, người dùng sửa localStorage thành 1đ thì sao?
  **Đáp:** Giá trong giỏ **chỉ để hiển thị**. `placeOrder` chỉ gửi `productId` + `quantity`; giá lấy lại từ server; backend tự tính tiền. Đã có test "không gửi giá hay số tiền nào lên backend, kể cả khi client gửi kèm giá".
- **Hỏi:** Tại sao không dùng `redux-persist`?
  **Đáp:** Cần kiểm soát: validate zod khi đọc, chỉ ghi sau khi đã nạp xong, đồng bộ nhiều tab. Tự viết ~60 dòng, không thêm thư viện.
- **Hỏi:** Sao không dùng `createAsyncThunk`?
  **Đáp:** Gọi server chỉ có đối chiếu giá, kết quả đưa vào một reducer `syncItems`; không cần trạng thái loading toàn cục. Phần dữ liệu server cần cache/refetch thì nhóm dùng **RTK Query** (module Notification).
- **Hỏi:** `useSelector(s => s.cart)` rồi destructure có sao không?
  **Đáp:** Có: object `cart` đổi mỗi khi bất kỳ trường nào đổi → render thừa. Nên lấy đúng phần cần.

---

## 3. Module PAYMENT (đặt hàng & thanh toán — FDD 4.2, 5.1, admin 8.2.4–8.2.6)

### 3.1 File chính

| Vai trò | File |
|---|---|
| Trang đặt hàng (SSR) | [app/(storefront)/checkout/page.tsx](../../src/app/(storefront)/checkout/page.tsx) |
| Trang kết quả (SSR, returnUrl của PayOS) | [app/(storefront)/checkout/result/page.tsx](../../src/app/(storefront)/checkout/result/page.tsx) |
| Server Actions | [features/checkout/actions.ts](../../src/features/checkout/actions.ts) — `placeOrder`, `retryPayment`, `startPayment`, `reorderItems` |
| Tính tiền thuần (dùng chung client + server) | [features/checkout/pricing.ts](../../src/features/checkout/pricing.ts) |
| zod | [features/checkout/schemas.ts](../../src/features/checkout/schemas.ts) |
| Cookie ngữ cảnh thanh toán | [features/checkout/payment-context.ts](../../src/features/checkout/payment-context.ts) |
| Đọc trạng thái thật | [features/checkout/load-payment-result.ts](../../src/features/checkout/load-payment-result.ts), [payment-result.ts](../../src/features/checkout/payment-result.ts) |
| UI | `CheckoutView`, `PaymentMethodSelect`, `CouponPicker`, `OrderSummary`, `PaymentResult`, `PaymentStarter`, `ProcessingRefresh`, `RetryPaymentButton` |
| Admin | [features/admin/transactions/actions.ts](../../src/features/admin/transactions/actions.ts) (`confirmCodPayment`), [payment.rules.ts](../../src/features/admin/transactions/payment.rules.ts) |

### 3.2 Luồng đầy đủ

```
[Giỏ /cart]  hoặc  [Mua ngay → /checkout?buyNow=<slug>&qty=n]
        │
        ▼
proxy.ts (lớp 1): chưa đăng nhập → /login?callbackUrl=/checkout
        │
        ▼
checkout/page.tsx (SSR, lớp 2): requirePermission("order:create")
   └─ song song: addressService.listMine() · couponService.listAvailable() · getBySlug(buyNow)
        │
        ▼
CheckoutView (client): chọn địa chỉ, mã giảm giá, COD | PayOS
   └─ priceOrder(lines, coupons, now) → hiển thị tạm tính / phí ship / giảm / tổng
        │  bấm "Đặt hàng"
        ▼
Server Action placeOrder(input)  (lớp 3)
   1. requirePermission("order:create")
   2. placeOrderSchema.safeParse(input)               ← zod
   3. productService.getManyByIds()  (KHÔNG cache)    ← giá + tồn kho thật
   4. addressService.getMine(addressId)               ← địa chỉ phải của chính người dùng
   5. couponService.validate(code, subtotal, ship)    ← xếp mã vào discount_code / freeship_code
   6. orderService.create({ items:{product_id,quantity}, address_id, discount_code, freeship_code, payment_method })
      (KHÔNG gửi số tiền nào — backend order-service tự tính, lớp 4)
   7. writePaymentContext({ orderId, paymentId, method })  → cookie httpOnly
   8. trả { redirectTo: checkout_url của PayOS | /checkout/result?orderCode=<id>&method=cod }
        │
        ▼
Client: invalidateTags(["Notification"]) · removeItem() các dòng đã đặt · chuyển trang
        │
   ┌────┴─────────────── COD ──────────────┐    ┌─────────── PayOS ───────────┐
   ▼                                        │    ▼                              │
/checkout/result                            │  Trang PayOS (quét VietQR)        │
                                            │    │ returnUrl / cancelUrl        │
                                            │    ▼                              │
                                            └─► /checkout/result?orderCode=<mã số PayOS>&status=PAID
        │
        ▼
loadPaymentResult(): KHÔNG tin ?status=PAID
   - orderId lấy từ cookie (vì orderCode của PayOS không phải id đơn)
   - GET /api/payments/:id/status  (backend hỏi lại PayOS) → GET /api/orders/:id
   - paymentResultOf(order) → "cod_placed" | "paid" | "pending" | "failed" | "processing"
```

### 3.3 Điểm "nghiệp vụ khó" nên trình bày

1. **Không tin client về tiền.** Schema chỉ nhận `productId` + `quantity`. Giá, phí ship, giảm giá do backend tính. `pricing.ts` ở client chỉ để **hiển thị** trước.
2. **Không tin URL trả về của PayOS.** `?status=PAID` ai cũng gõ được. Trang kết quả hỏi backend; backend hỏi lại PayOS. Webhook xác nhận do backend xử lý.
3. **Cookie `nextech_payment`** (httpOnly, sameSite lax, 1 giờ): nhớ `orderId/paymentId/method` từ lúc đặt tới lúc PayOS đưa về. Cookie chỉ là **gợi ý**: nội dung qua zod; backend kiểm đơn có thuộc người đang đăng nhập không (404/403), nên sửa cookie cũng không xem được đơn người khác.
4. **Trạng thái `processing` (backend trả 202):** đơn còn đang giữ kho. `ProcessingRefresh` gọi `router.refresh()` 3 giây/lần, tối đa 10 lần (~30s) rồi dừng.
5. **Đơn `pending` chưa có giao dịch:** `PaymentStarter` tự gọi `startPayment` một lần. Dùng `useRef(started)` vì **StrictMode chạy effect 2 lần ở dev** → tránh tạo 2 giao dịch.
6. **Thanh toán lại / Đặt lại:** `canRetryPayment` = đơn `pending` + không phải COD + giao dịch `failed` → xin link PayOS mới. Đơn đã huỷ/hết hạn giữ hàng → `reorderItems` nạp lại SP (giá hiện tại) vào giỏ.
7. **Mã giảm giá:** tối đa 1 mã giảm đơn + 1 mã freeship. Mã `percent` giảm `floor(base × %)`, có trần `max_discount`, không vượt `base`. Phí ship 30.000đ, miễn phí từ 500.000đ (`shippingFeeFor`).
8. **Admin xác nhận đã thu COD** (`confirmCodPayment`): `requirePermission("payment:confirm-cod")` → zod → `POST /api/admin/payments/:id/confirm-cod` → `revalidatePath` 3 trang admin. Nút chỉ hiện khi `canConfirmCod` (COD + `pending`), nhưng backend vẫn kiểm lại.

### 3.4 Kiến thức thể hiện

- **TypeScript:** `ActionResult<T>` là **discriminated union** `{ ok: true; data: T } | { ok: false; message; fieldErrors? }` ([types/action.ts](../../src/types/action.ts)) — có **conditional type** `T extends undefined ? … : …`. `PaymentResultKind` union literal + `Record<PaymentResultKind, {...}>` cho bảng hiển thị. `Pick<MyOrderSummary, "status" | "payment_method" | "payment_status">` trong `paymentResultOf`. Type guard `isPaymentMethod(value): value is PaymentMethod`. `z.infer<typeof schema>` / `z.input` sinh type từ zod → **một schema dùng cho cả validate lẫn kiểu**.
- **Validate ở server bằng zod** (yêu cầu 7): `.min/.max`, `.refine` chống trùng sản phẩm, `.transform` viết hoa + bỏ trùng mã, `z.enum(["cod","payos"])`.
- **Lỗi thống nhất:** `invalid(zodError)` → `fieldErrors` theo từng ô; `failed(ApiError, { "NT-PRM-…": "couponCodes" })` gắn mã lỗi backend vào ô form ([lib/action-result.ts](../../src/lib/action-result.ts)).
- **`useTransition`** cho nút đặt hàng: có trạng thái `submitting` mà không chặn UI.
- **Logic thuần tách khỏi UI:** `pricing.ts`, `buy-now.ts`, `payment-result.ts` không import React → test dễ, dùng chung client/server.

### 3.5 Test

134 case trong `features/checkout`: `pricing.test.ts` (mã %/cố định, trần, hết hạn, chưa tới hạn, đơn tối thiểu, freeship), `actions.test.ts` (mock `getSessionUser`, `productService`, `orderService`…: khách bị chuyển `/login`; hết hàng; vượt tồn kho; địa chỉ của người khác; 2 mã cùng loại; không gửi giá lên backend), `load-payment-result.test.ts` (không tin `?status=PAID`), `PaymentResult.test.tsx` (các trạng thái), `CheckoutView.test.tsx`. Admin: 38 case (`ConfirmCodButton`, `payment.rules`…).

### 3.6 Câu hỏi có thể gặp

- **Hỏi:** Vì sao `/checkout` SSR mà không SSG?
  **Đáp:** Dữ liệu riêng của người dùng (địa chỉ, mã giảm giá được dùng) và phải kiểm quyền mỗi request. `requirePermission` đọc cookie → trang tự là dynamic.
- **Hỏi:** Đã có proxy chặn `/checkout` rồi, sao page và action còn kiểm?
  **Đáp:** Proxy chỉ đọc JWT **không kiểm chữ ký**, chỉ để điều hướng. Server Action là endpoint POST công khai, gọi thẳng được mà không qua trang. Năm 2025 Next.js từng có lỗ hổng bypass middleware. Nên kiểm đủ 4 lớp: proxy → page → action → backend.
- **Hỏi:** Người dùng sửa cookie `nextech_payment` thành `orderId` của người khác?
  **Đáp:** `getMine(orderId)` gọi backend với phiên của người đó; backend lọc theo user trong access token → 404. Web không bao giờ gửi `userId`.
- **Hỏi:** Bấm "Đặt hàng" 2 lần?
  **Đáp:** Nút `loading` trong `useTransition` nên bị khoá khi đang gửi; backend có giữ kho/kiểm trạng thái. `startPayment` cũng không tạo giao dịch thứ 2 nếu cookie đã có `paymentId`.

---

## 4. Module NOTIFICATION (thông báo — FDD 6.2)

### 4.1 File chính

| Vai trò | File |
|---|---|
| Kiểu + hằng | [entities/notification/types.ts](../../src/entities/notification/types.ts), [meta.ts](../../src/entities/notification/meta.ts) |
| Gọi backend (server) | [entities/notification/service.ts](../../src/entities/notification/service.ts) |
| Route Handler (BFF) | [app/api/notifications/route.ts](../../src/app/api/notifications/route.ts) (GET), [app/api/notifications/read/route.ts](../../src/app/api/notifications/read/route.ts) (POST) |
| RTK Query | [lib/api/baseApi.ts](../../src/lib/api/baseApi.ts), [features/notifications/api/notificationsApi.ts](../../src/features/notifications/api/notificationsApi.ts) |
| UI | `NotificationBell` (header), `NotificationPreview` (dropdown), `NotificationList`, `NotificationPager` |
| Trang | [app/(storefront)/account/notifications/page.tsx](../../src/app/(storefront)/account/notifications/page.tsx) — SSR, noindex |

### 4.2 Luồng

```
Backend sinh thông báo từ sự kiện (đặt đơn, thanh toán, giá chạm mục tiêu)
        │
Trình duyệt ── RTK Query GET /api/notifications?page=1&limit=5 (polling 30s) ──► Route Handler (Next, cùng domain)
                                                                                   │ getSessionUser() + can("notification:read")
                                                                                   │ notificationService.list()  → apiFetch (gửi cookie httpOnly)
                                                                                   ▼
                                                                    Gateway → notification-service
```

- **Vì sao phải qua Route Handler mà không gọi thẳng backend?** Cookie phiên httpOnly không đọc được bằng JS, và đề bắt buộc mọi gọi API đi qua server. Route Handler cùng domain nên trình duyệt tự gửi cookie; Route Handler dùng `apiFetch` chuyển tiếp. Token không bao giờ lộ ra JS (chống XSS lấy token).
- `service.list()` gọi **song song** danh sách + `unread-count` bằng `Promise.all`.
- `linkOf(data)`: `order_id` → trang chi tiết đơn, `product_id` → trang sản phẩm. Web tự dựng link, không lấy URL từ backend.

### 4.3 RTK Query (yêu cầu 3 — `createApi`)

- `baseApi = createApi({ reducerPath: "api", baseQuery: fetchBaseQuery({ baseUrl: "/api" }), tagTypes: ["Notification", "PriceAlert", "Cart"] })`, gắn vào store cùng `cart`.
- Feature thêm endpoint bằng **`baseApi.injectEndpoints`** → code-split theo feature, không sửa file chung.
- `getNotifications` `providesTags: ["Notification"]`; `markNotificationsRead` `invalidatesTags: ["Notification"]` → đánh dấu đọc xong, mọi query có tag này **tự refetch**: chuông và trang danh sách luôn khớp nhau vì dùng chung cache.
- `pollingInterval: 30_000` (giả định kỹ thuật: polling 30s, nâng lên SSE nếu backend hỗ trợ); `refetchOnFocus` (cần `setupListeners(store.dispatch)` trong `StoreProvider`).
- Sau khi đặt hàng, `CheckoutView` gọi `dispatch(baseApi.util.invalidateTags(["Notification"]))` → chuông cập nhật ngay, không chờ 30s.
- **Vì sao RTK Query mà không tự `useEffect + fetch`?** Có sẵn cache, chống gọi trùng, polling, refetch khi focus, invalidation theo tag, trạng thái `isLoading/error`; và dùng chung store Redux đã có.

### 4.4 Chi tiết đáng nói

- **Khách không gọi API:** `useGetNotificationsQuery(..., { skip: !sessionUser })`. Khách chỉ thấy link tới trang thông báo (proxy chuyển về login).
- **Phiên hết hạn giữa chừng (401):** đặt `stopped = true` **ngay trong lúc render** (mẫu "điều chỉnh state khi props đổi" của React, không cần effect) → `pollingInterval: 0`, ngừng spam request.
- **Trang `/account/notifications`:** SSR lấy trang đầu (có nội dung ngay, không nháy loading) → truyền `initial` cho `NotificationList` (client) → client dùng RTK Query tiếp, `data ?? initial`. Đây là mẫu **SSR + client cache**.
- `?page=` vượt số trang → `redirect` về trang cuối. Phân trang bằng link, không cần JS.
- **Bảo mật:** đánh dấu đọc dùng **POST** (không đổi dữ liệu bằng GET); body qua zod `markReadSchema` (tối đa 100 id); body hỏng trả **400**, không hiểu nhầm thành "đọc tất cả". `isInternalLink()` chỉ cho link bắt đầu bằng một dấu `/` (chặn `//evil.com`) → chống **open redirect**.
- Mã lỗi HTTP đúng (yêu cầu 7): khách → **401**, body sai → **400**; header `Cache-Control: no-store` vì là dữ liệu riêng.
- Map loại → nhãn bằng `Record<NotificationType, string>`: thêm loại mới mà quên nhãn thì TypeScript báo lỗi.

### 4.5 Test

35 case: `route.test.ts` (mock `getSessionUser` + service: khách → 401, `?limit=` vượt 50 bị kẹp, body hỏng → 400), `service.test.ts` (mock `apiFetch`, 404 khi đánh dấu id của người khác bị bỏ qua), `notifications.test.tsx` (RTL: hiện badge, bấm "Đánh dấu tất cả đã đọc", mở thông báo điều hướng đúng).

### 4.6 Câu hỏi có thể gặp

- **Hỏi:** Polling 30s có tốn tài nguyên không? Sao không WebSocket?
  **Đáp:** Có tốn hơn push, nhưng đơn giản, chạy được trên Vercel (serverless không giữ kết nối lâu). Đã giảm tải: khách không poll, 401 thì dừng, chuông chỉ lấy 5 thông báo. Nâng lên SSE là hướng phát triển.
- **Hỏi:** Chuông ở header nằm trong layout công khai (ISR), sao biết người dùng?
  **Đáp:** Layout công khai không đọc cookie (đọc là mất SSG/ISR). Client hỏi `/api/session` sau khi mount (`useSessionUser`, gộp các lời hỏi trùng thành 1 request).

---

## 5. Phần xuyên suốt (dùng cho mọi câu hỏi "bảo mật / phân quyền")

### 5.1 RBAC — một nguồn sự thật

[lib/permissions.ts](../../src/lib/permissions.ts): `Role = "guest" | "user" | "admin"`, `Action` là union 19 quyền, `permissions: Record<Role, Action[]>` (user kế thừa guest, admin kế thừa user), `can(role, action)`.

| | guest | user | admin |
|---|:-:|:-:|:-:|
| Xem SP, giỏ tạm | ✓ | ✓ | ✓ |
| Đặt hàng, thanh toán, xem đơn của mình | ✕ | ✓ | ✓ |
| Thông báo, cảnh báo giá | ✕ | ✓ | ✓ |
| Sửa SP, xem giao dịch, xác nhận COD | ✕ | ✕ | ✓ |

### 5.2 Bốn lớp bảo vệ (ví dụ đặt hàng)

| Lớp | Ở đâu | Làm gì |
|---|---|---|
| 1. Proxy | [src/proxy.ts](../../src/proxy.ts) | Chưa đăng nhập vào `/checkout` → `/login?callbackUrl=`; vào `/admin` mà role ≠ admin → `/403`. Đồng thời **làm mới phiên** (refresh token xoay vòng) vì Server Component không ghi được cookie |
| 2. Page | `checkout/page.tsx` | `await requirePermission("order:create")` **trước** khi lấy dữ liệu; không có phiên → `/login`, thiếu quyền → `/403` |
| 3. Server Action / Route Handler | `placeOrder`, `/api/notifications` | Kiểm phiên + `can()` + zod lại từ đầu |
| 4. Backend | gateway + service NestJS | Lọc dữ liệu theo user trong access token; web **không gửi `userId`** |

`getSessionUser()` ([lib/auth/session.ts](../../src/lib/auth/session.ts)) bọc `React.cache` → 1 request chỉ gọi `/api/auth/me` 1 lần dù nhiều chỗ hỏi; kết quả validate bằng zod.

### 5.3 Lỗi API chuẩn hoá

`apiFetch` đổi body lỗi backend `{ statusCode, message, code, request_id }` thành `ApiError(status, message, code)`. Service quyết định nghĩa: 404/400 → `null` (trang gọi `notFound()`), 401/403 → khách.

---

## 6. Điểm yếu có thể bị bắt bẻ — trả lời trung thực

| Thầy hỏi | Thực tế trong code | Cách trả lời |
|---|---|---|
| "Ít nhất 2 custom hook có kiểu generic" | Hook generic thật sự chỉ có `useDebounce<T>`. Các hook khác (`useProductFilters`, `useCartRefresh`, `useSignedIn`, `useAdminListParams`, `useSearchParamInput`) có kiểu đầy đủ nhưng không có tham số kiểu | Nói rõ `useDebounce<T>` là generic; các hook khác trả kiểu mạnh (`ProductFilters`, `boolean \| null`). Nếu còn thời gian nên thêm 1 hook generic (ví dụ `usePagination<T>(items, perPage)`) |
| "Pattern HOC / Render Props / Compound Component" | Không có component nào viết theo 3 pattern này. Nhóm dùng **composition qua slot props** (`ProductDetailView` nhận `purchase`, `priceAlert`, `reviews` là `ReactNode`) và **Provider + hook có guard** (`ThemeProvider`/`useTheme`) | Giải thích lý do: auth đã xử lý ở server/proxy nên không cần HOC `withAuth`; slot props cho phép page ghép feature mà feature không import nhau. Thừa nhận đây là thiếu so với tiêu chí; muốn đủ thì nên làm 1 compound component nhỏ |
| "memo/useMemo/useCallback ở chỗ có lý do" | Có `useMemo`/`useCallback` trong `useProductFilters`, `CategoryProductBrowser`, `ListingToolbar`, `ThemeProvider`; `createSelector` cho giỏ. **Không có `React.memo`** | Theo nguyên tắc "đo trước, tối ưu sau": chỉ memo chỗ lọc/sort danh sách và giá trị Context; component card là Server Component nên không cần memo |
| "Code-splitting" | `next/dynamic` cho khung chat AI (`AssistantLauncher`, `ssr: false`); Next tự tách chunk theo route | Nêu ví dụ đó + tách theo route tự động |
| "Danh sách ≥ 200 dòng" | Không có virtualization; dùng **phân trang** (24 SP/trang, admin 20 dòng/trang) | Đề cho "virtualization **hoặc** phân trang" → đạt |
| "Giỏ khách gộp lên server khi đăng nhập" | Chưa làm: giỏ chỉ ở localStorage (đăng nhập vẫn giữ vì cùng trình duyệt) | Ghi là hạn chế / hướng phát triển. Đặt hàng vẫn đúng vì server tính lại |
| "Interceptor, Exception Filter, DTO + ValidationPipe" | Nằm ở **backend NestJS** (repo riêng). Web có zod ở Server Action/Route Handler | Phân biệt rõ phần web và phần backend |
| "Sao không dùng Auth.js?" | JWT từ NestJS qua cookie httpOnly | Đề cho kiến trúc C "Auth.js **hoặc** JWT từ NestJS"; dùng Auth.js sẽ có 2 phiên song song và người login Google qua Auth.js không có tài khoản trong backend |

---

## 7. Mẹo trả lời khi bảo vệ

1. Luôn mở **đúng file** khi trả lời (đường dẫn ở bảng mỗi mục). Nói theo thứ tự: *làm gì → ở đâu → vì sao chọn cách đó → đã test thế nào*.
2. Câu hỏi "vì sao chọn X" → so sánh với phương án khác (ISR vs SSR, Redux vs Zustand, polling vs WebSocket) và nêu **cái giá phải trả**.
3. Câu hỏi bảo mật → luôn kết bằng "**server tính lại / backend kiểm lại**, UI ẩn nút không phải bảo mật".
4. Chạy test minh hoạ nhanh:

```bash
npx jest src/features/cart src/features/checkout src/features/notifications src/entities/product
```

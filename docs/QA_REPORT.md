# Báo cáo rà soát FE + BE (luồng mua hàng và các nhánh liên quan)

Ngày rà soát: 2026-11-27 · FE: `main` @ `3ff94ce` · BE: `Backend_NexTech` @ `8c6f45d`.
Phạm vi: đọc code FE (`src/`) và BE (6 service + gateway), chạy toàn bộ test có thể chạy, đối chiếu hợp đồng API FE ↔ BE.
**Không** đăng ký tài khoản hay đặt đơn thật: backend đang chạy trên DB cloud dùng chung và máy không có mailpit để lấy OTP.

---

## 1. Kết quả chạy test

| Hạng mục | Kết quả |
|---|---|
| FE `eslint .` | Sạch |
| FE `tsc --noEmit` | Chỉ 2 lỗi ở `.next/types/validator.ts` (cache cũ của trang `admin/users/[id]` đã bị xoá). Code trong `src/` không lỗi. Xoá `.next` là hết |
| FE `jest --coverage` | 1049 pass, **83 fail** (21 suite) — toàn bộ là `Exceeded timeout of 5000 ms`, chạy mất 1173 s vì máy đang chạy song song BE + dev server |
| FE chạy lại riêng 21 suite lỗi (`--maxWorkers=3`) | **224/224 pass**. Tức là không có lỗi logic, chỉ flaky do tải |
| BE unit test (`npm test` mọi workspace) | assistant 36 · catalog 100 · identity 62 · notification 23 · order 246 · promotion 40 · gateway 98 — **đều pass** |
| BE `service-kit` | 95 pass, **1 fail**: `resilient-http-client.spec › không phân giải được tên miền: 503 not_executed` (test phụ thuộc DNS/mạng của máy, không phải lỗi code) |
| BE `*.int-spec.ts` (cần Postgres/Redis) | **Chưa chạy** — không có DB local |

Việc cần làm để test FE ổn định: tăng `testTimeout` toàn cục (ví dụ 15 000 ms) trong `jest.config.ts`, đặc biệt cho `CartView`, các suite admin. CI chạy máy yếu sẽ gặp lại lỗi này.

---

## 2. Luồng đang SAI / lệch giữa FE và BE

### Nghiêm trọng (chặn luồng chính)

1. **PayOS quay về sai đường dẫn.** `PAYOS_RETURN_URL=http://localhost:3000/payment/success` và `PAYOS_CANCEL_URL=.../payment/cancel` (`Backend_NexTech/.env.example`). FE **không có** hai route này (chỉ có `/checkout/result`) → 404 sau khi trả tiền/huỷ ở PayOS. Cần đổi env BE trỏ về `/checkout/result`, hoặc FE thêm route.
2. **`/checkout/result?orderCode=` hiểu sai `orderCode`.** FE coi `orderCode` là **UUID đơn** (`orderService.getMine(orderCode)` → `GET /api/orders/:id`). Nhưng PayOS gắn `orderCode` là **số mã giao dịch của PayOS** (BE sinh bằng `generateProviderOrderCode`). Khi PayOS redirect về, FE gọi `/api/orders/<số>` → BE 400 → FE trả 404. Chỉ luồng COD (FE tự tạo URL với UUID) chạy được. Cần: BE cho tra đơn theo mã PayOS, hoặc đưa UUID đơn vào returnUrl.
3. **FE không bao giờ gọi `GET /api/payments/:id/status`.** BE chủ động hỏi PayOS ở API này khi webhook không tới được (dev local). FE chỉ gọi `POST /api/payments`. Hệ quả: trên máy dev, đơn PayOS đã trả tiền vẫn `pending` mãi. Ngoài ra FE không lưu `payment.id` trả về từ `POST /api/payments` nên cũng chưa có gì để poll.
4. **Đơn trả 202 `processing` không bao giờ được tạo thanh toán.** `orderService.create` chỉ tạo payment khi `order.status === "pending"`. Nếu saga chưa xong (202), đơn sau đó thành `pending` nhưng không có dòng `payments`; trang kết quả báo "đang xử lý" và không có nút thanh toán → đơn treo đến khi hết hạn giữ hàng rồi bị huỷ.
5. **Nút "Thử lại" thanh toán luôn thất bại.** FE hiện nút khi đơn `cancelled/failed`, nhưng BE `POST /api/payments` chỉ nhận đơn `pending` (`orderNotPayable`). Ngược lại, khi người dùng huỷ ở PayOS, đơn vẫn `pending` → FE hiện "đang chờ" chứ không hiện "thất bại", và **không có nút nào để quay lại trả tiền** dù BE cho phép (payment `failed` dùng lại được).

### Lệch dữ liệu

6. **`GET /api/orders/:id` không trả phương thức/trạng thái thanh toán.** FE đoán `payment_method` từ `?method=` trên URL, còn `payment_status` suy từ `status`. Vào lại trang kết quả hoặc chi tiết đơn không có `?method=` → COD bị hiển thị như đơn PayOS chờ thanh toán; dòng "Phương thức" ở chi tiết đơn luôn trống (`toDetail` gán `payment_method: null`). Cần BE trả `payment: { id, method, status }`.
7. **COD "đã thu tiền" chỉ xảy ra khi admin giao hàng.** BE: COD `pending → shipped` mới xác nhận thanh toán (`confirm-cod`). FE `paymentStatusOf` coi `shipped` là `success` — đúng; nhưng đơn COD `pending` bị `canCancel` cho huỷ — đúng. Không sai, ghi lại để tester hiểu: trạng thái `paid` chỉ dành cho PayOS.
8. **`simulated_success` còn trong FE** (`entities/order/types.ts`, `status.ts`, `payment-result.ts`, `review.rules.ts`) nhưng BE đã bỏ. Vô hại nhưng nên xoá để khỏi nhầm.
9. **Địa chỉ không có nhãn.** BE không có `label`; FE `label: null` nên hộp chọn địa chỉ chỉ hiện tên người nhận. Chấp nhận được, ghi lại vì Figma có nhãn "Nhà riêng/Văn phòng".
10. **Giỏ hàng FE (local) tách khỏi giỏ BE.** Mỗi lần đặt đơn FE đẩy dòng vào `/api/cart` rồi đặt theo `cart_item_ids`. Đặt lỗi thì dòng vẫn nằm trong giỏ BE (không hiển thị ở FE, nhưng app mobile dùng chung giỏ BE sẽ thấy). FE chưa gộp giỏ khách khi đăng nhập (`cart.sync.ts` chưa có).

### Các module FE vẫn dùng mock trong khi BE đã có API

| Module FE | Mock | API BE đã có | Lệch hợp đồng cần xử lý |
|---|---|---|---|
| Đánh giá (`entities/review`) | `globalThis` | `GET/POST /api/products/:id/reviews` (catalog) | BE trả `user_name, avatar_url, title, content`; FE dùng `authorLabel`, `productId`. FE bắt nội dung 10–1000 ký tự, BE tối đa 2000 và `title` ≤ 255. FE gửi `orderId`, BE không nhận (BE tự hỏi order-service "đã mua" = đơn `paid`/`shipped`). BE trả 403 `REVIEW_NOT_PURCHASED` / `REVIEW_EXISTS` |
| Cảnh báo giá (`entities/price-alert`) | `globalThis` | `GET/POST/DELETE /api/price-alerts` (catalog) | BE nhận `product_id, target_price, notify_channel`. FE giả lập job quét; BE tự quét |
| Thông báo (`entities/notification`) | `globalThis` | `GET /api/notifications`, `GET /unread-count`, `PUT /read-all`, `PUT /:id/read` | FE đánh dấu đã đọc bằng `POST /read` với `ids`; BE dùng `PUT`, từng id hoặc tất cả. FE đang polling qua Route Handler `/api/notifications` |
| Trợ lý AI (`entities/conversation`, `features/assistant`) | mock | `POST /api/chat`, `/api/conversations*` (assistant) | FE chưa nối; `claimConversation` chưa gọi `/api/conversations/claim` |

Hệ quả thực tế: **người dùng thật không viết/đọc được đánh giá, cảnh báo giá, thông báo từ BE** — dữ liệu FE hiển thị là mock của tiến trình Next và mất khi restart.

---

## 3. Test còn thiếu

### Ưu tiên cao (CLAUDE.md mục 12.2 yêu cầu, hiện chưa có)

| Khu vực | Còn thiếu |
|---|---|
| **`features/auth`** (toàn bộ) | `actions.ts` (đổi `ApiError` thành lỗi form, mã `NT-IDN-1006` → `email`, `NT-IDN-1007` → `otp`, 429 gửi lại OTP), `schemas.ts` (luật mật khẩu `PASSWORD_REGEX`), `RegisterFlow` / `ForgotPasswordFlow` 3 bước, `LoginForm`, `LogoutButton`. **Không có file test nào** |
| **`src/proxy.ts`** | matcher, redirect chưa đăng nhập → `/login?callbackUrl=`, `/admin` sai role → `/403`, đã đăng nhập vào `/login` → `/`, làm mới phiên khi chỉ còn `refresh_token` |
| **`lib/auth/session.ts`** | `getSessionUser()` trả `null` khi 401, parse zod `SessionUser` |
| **Luồng PayOS** | `/checkout/result` với `orderCode` kiểu PayOS (số), huỷ giữa chừng, đơn 202 `processing` |
| **`orderService.create`** | nhánh 202, lỗi tạo payment (đơn tồn tại nhưng không có payment), `syncCart` cập nhật số lượng/ thêm mới, `Idempotency-Key` |
| **`assistant`** | `useAssistantStore`, luồng khách → đăng nhập → `SaveConversationDialog` → `claimConversation` (mục 12.2 khuyến khích) |

### Ưu tiên vừa (component chưa có test riêng)

`CancelOrderButton`, `RetryPaymentButton`, `AddressList`, `AddressFormModal`, `AddressPicker`, `PaymentMethodSelect`, `CouponPicker`, `OrderSummary`, `CartPage`, `useCartRefresh`, `NotificationBell`/`Preview`/`Pager` (có test gộp trong `notifications.test.tsx`, chưa tách), `entities/user/service`, `app/api/session/route.ts`, `app/api/notifications/read/route.ts`, `features/admin/{orders,transactions}/schemas.ts`, các `*Toolbar`, `ImageUploader`, `SpecEditor`, `TagEditor`, `RevenueChart`.

### Test E2E (chưa có)

Chưa có Playwright. Nên có tối thiểu: đăng ký → đăng nhập → **tài khoản mới checkout thấy trạng thái "Chưa có địa chỉ"** → thêm địa chỉ → Mua ngay (COD) → xem đơn → huỷ đơn; và 1 kịch bản PayOS với `payos-mock`.

### Test BE chưa chạy được ở máy này

`*.int-spec.ts` của order (checkout saga, hold, reconcile, payment) cần Postgres + Redis. Cần chạy trên CI/docker (`npm run test:int`).

---

## 4. Việc cần xác nhận về lỗi "bấm xem chi tiết đơn không được"

Không tái hiện được vì không có phiên đăng nhập. Đọc code thì `Link` tới `/account/orders/<id>` đúng và trang chi tiết xử lý được dữ liệu BE. Hai nghi vấn:

- Server dev đang chạy lẫn code cũ/mới sau khi chuyển nhánh (xoá `.next` rồi chạy lại).
- Hạn chế ở mục 2.2–2.4: nếu đơn được mở bằng `orderCode` không phải UUID thì trang kết quả 404 trước khi tới nút.

Cần thêm: dòng lỗi trong terminal `npm run dev` và địa chỉ URL sau khi bấm.

---

## 5. Thứ tự xử lý đề xuất

1. Sửa `PAYOS_RETURN_URL`/`CANCEL_URL` + cách FE tra đơn từ `orderCode` (mục 2.1, 2.2).
2. BE trả `payment` trong `GET /api/orders/:id`; FE lưu `payment.id`, gọi `GET /api/payments/:id/status` ở trang kết quả (2.3, 2.6).
3. Xử lý đơn `processing` (tạo payment sau khi chuyển `pending`) và nút "Trả tiền lại" cho đơn `pending` có payment `failed` (2.4, 2.5).
4. Nối reviews / price-alerts / notifications sang BE (mục 2, bảng cuối).
5. Bổ sung test `features/auth`, `proxy.ts`, `session.ts`, `orderService.create`; tăng `testTimeout`.

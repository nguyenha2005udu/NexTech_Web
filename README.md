# NexTech Web

Web khách hàng và web quản trị của **NexTech**, hệ thống mua sắm thiết bị và linh kiện điện tử có trợ lý AI tư vấn.
Bài tập lớn cuối kỳ môn Lập trình Web nâng cao (INT1416).

- Web (repo này): Next.js 16 App Router, React 19, TypeScript strict.
- Backend: repo [`Backend_NexTech`](https://github.com/nguyenha2005udu/Backend_NexTech), gồm 6 dịch vụ NestJS sau một API Gateway.
  Web chỉ gọi backend qua gateway, không kết nối thẳng cơ sở dữ liệu.

| Thành viên | Mã SV | Phụ trách chính ở web |
|---|---|---|
| Nguyễn Thị Hà (trưởng nhóm) | B23DCCC057 | Sản phẩm, giỏ hàng, đặt hàng và thanh toán, thông báo và cảnh báo giá |
| Phạm Xuân Tùng | B23DCCC173 | Trang chủ, trợ lý AI, xác thực, hồ sơ và địa chỉ |
| Nguyễn Việt Anh | B23DCCC013 | Web quản trị; backend identity, catalog, promotion, order |

## Yêu cầu

- Node.js **>= 20.9** và npm (CI dùng Node 22).
- Docker và Docker Compose để chạy backend.
- Cổng trống: `3000` (web), `8080` (gateway), `5433`, `8025`, `15672`, `4010`, `4020` (hạ tầng backend).

## Cài đặt và chạy

### 1. Chạy backend

```sh
git clone https://github.com/nguyenha2005udu/Backend_NexTech.git
cd Backend_NexTech
docker compose up -d --build
```

Lần đầu mất vài phút để build image. Compose chạy PostgreSQL, Redis, RabbitMQ, 6 dịch vụ và API Gateway ở
`http://localhost:8080`. Mỗi dịch vụ tự chạy migration khi khởi động. Không cần file `.env`: giá trị mặc định cho
môi trường dev nằm sẵn trong `docker-compose.yml`.

Kiểm tra gateway đã sẵn sàng:

```sh
curl "http://localhost:8080/api/products?limit=1"
```

Các công cụ đi kèm:

| Địa chỉ | Dùng để |
|---|---|
| http://localhost:8025 | Mailpit: hộp thư nhận email OTP khi đăng ký và quên mật khẩu |
| http://localhost:4010 | PayOS giả lập: thanh toán chuyển khoản mà không cần tài khoản PayOS thật (xem mục Thử thanh toán PayOS) |
| http://localhost:15672 | Giao diện RabbitMQ (`guest` / `guest`) |

### 2. Chạy web

```sh
git clone https://github.com/nguyenha2005udu/NexTech_Web.git
cd NexTech_Web
npm ci
cp .env.example .env.local
```

`.env.local` chỉ cần một biến (không có secret, không có tiền tố `NEXT_PUBLIC_`):

```sh
API_BASE_URL=http://localhost:8080
```

Chạy bản production (dùng bản này để demo và đo Lighthouse):

```sh
npm run build
npm start
```

Hoặc chạy chế độ phát triển:

```sh
npm run dev
```

Mở http://localhost:3000.

> Nếu chạy `npm run build` khi backend chưa bật, build vẫn qua nhưng các trang tĩnh (trang chủ, danh mục, sản phẩm)
> được sinh bằng dữ liệu rỗng. Bật backend trước rồi build lại.

### Chạy web bằng Docker (tuỳ chọn)

```sh
docker build -t nextech-web --build-arg API_BASE_URL=http://host.docker.internal:8080 .
docker run -p 3000:3000 -e API_BASE_URL=http://host.docker.internal:8080 nextech-web
```

## Tài khoản demo

Backend tạo sẵn các tài khoản này khi khởi động (xem mục Dữ liệu mẫu).

| Vai trò | Email | Mật khẩu | Được làm gì |
|---|---|---|---|
| Khách (`guest`) | không cần đăng nhập | | Xem và tìm sản phẩm, chat với trợ lý AI, dùng giỏ hàng tạm |
| Người dùng (`user`) | `buyer@nextech.local` | `Buyer@123` | Thêm: đặt hàng, thanh toán, quản lý đơn, đánh giá, cảnh báo giá, thông báo, hồ sơ và địa chỉ, lịch sử chat |
| Quản trị viên (`admin`) | `admin@nextech.local` | `Admin@123` | Thêm: khu `/admin` (thống kê, danh mục, sản phẩm và tồn kho, đơn hàng, giao dịch, xác nhận COD, mã giảm giá, người dùng) |

Có thể tự đăng ký tài khoản mới ở `/register`. Mã OTP được gửi tới Mailpit (http://localhost:8025).
Đăng nhập Google và Facebook cần cấu hình OAuth thật ở backend, không chạy được với cấu hình mặc định.

## Dữ liệu mẫu (seed)

Seed nằm ở repo backend và **tự chạy mỗi khi dịch vụ khởi động** nếu `SEED_DEMO=true` (mặc định trong
`docker-compose.yml`). Seed chỉ thêm dữ liệu còn thiếu nên chạy lại không bị trùng. Không cần chạy lệnh riêng.

| Script | Tạo ra |
|---|---|
| `services/identity/src/database/seed.ts` | Tài khoản `admin` và `user` ở bảng trên |
| `services/catalog/src/database/seed.ts` | Ngành "Điện tử", danh mục "Tai nghe" và 4 sản phẩm mẫu: 2 sản phẩm tồn nhiều, 1 sản phẩm chỉ còn 5 cái (thử hết hàng), 1 sản phẩm ngừng bán |
| `services/promotion/src/database/seed.ts` | Mã giảm giá `SALE10` (giảm 10%), `SHIP30` (giảm phí ship) và 3 mã để thử lỗi: `HETHAN`, `HETLUOT`, `TOITHIEU` |

Muốn tạo lại dữ liệu từ đầu thì xoá volume rồi chạy lại: `docker compose down -v && docker compose up -d`.
Có thể thêm danh mục và sản phẩm khác bằng tài khoản admin ở `/admin/categories` và `/admin/products`.

## Thử thanh toán PayOS (giả lập)

Backend mặc định dùng PayOS giả lập, không trừ tiền thật. Trang thanh toán của bản giả lập không có giao diện:

1. Đặt hàng với phương thức PayOS/VietQR. Trình duyệt chuyển tới `http://localhost:4010/checkout/<orderCode>`
   (trang báo `not mocked`). Ghi lại số `orderCode` trên thanh địa chỉ.
2. Giả lập khách đã trả tiền:

   ```sh
   curl -X POST http://localhost:4010/__mock/webhook -H "Content-Type: application/json" -d '{"orderCode": <orderCode>}'
   ```

3. Trên **cùng trình duyệt** vừa đặt hàng, mở `http://localhost:3000/checkout/result?orderCode=<orderCode>`.
   Trang hỏi backend trạng thái thật và báo đơn đã thanh toán.

Thanh toán COD không cần bước này. Admin xác nhận đã thu tiền ở `/admin/orders/<id>`.

## Kiểm tra chất lượng

```sh
npm run lint            # ESLint, chặn `any` và import sâu giữa các feature
npm run typecheck       # tsc --noEmit
npm test                # Jest + React Testing Library
npm run test:coverage   # kèm báo cáo coverage (mở coverage/lcov-report/index.html)
```

CI ở `.github/workflows/frontend.yml` chạy lần lượt lint → typecheck → test có coverage → build cho mọi pull request.
Khi merge vào `main` và CI xanh thì tự deploy lên Vercel.

Test đặt cạnh file nguồn (`*.test.ts(x)`). Ngưỡng coverage khai báo trong `jest.config.ts`.

## Cấu trúc thư mục

```
src/
├─ app/          Route của Next.js: (storefront) cho khách hàng, (auth) cho đăng nhập/đăng ký, admin/ cho quản trị
├─ features/     Mỗi thư mục là một nhóm chức năng: cart, checkout, orders, catalog, assistant, admin/...
├─ entities/     Kiểu dữ liệu, schema zod và hàm gọi backend của từng thực thể (product, order, address...)
├─ components/   ui/ (dùng chung), layout/ (header, footer, sidebar), providers/ (Redux, theme)
├─ lib/          apiFetch, Redux store, phiên đăng nhập, phân quyền (permissions.ts, guards.ts)
└─ proxy.ts      Lớp bảo vệ đầu tiên: chặn trang cần đăng nhập, làm mới phiên
```

Quy ước chi tiết (cấu trúc, chiến lược render từng trang, quản lý state, bảo mật, kiểm thử) ở
[`FRONTEND_DEV_INSTRUCTION.md`](FRONTEND_DEV_INSTRUCTION.md).

## Phiên bản đã chốt

| Gói | Phiên bản |
|---|---|
| next | 16.4.5 (dùng `proxy.ts` thay cho `middleware.ts`) |
| react, react-dom | 19.3.1 |
| typescript | 5.9.3 |
| antd | 6 |
| @reduxjs/toolkit | 2 |
| zustand | 5 |
| zod | 4 |
| jest | 30 |

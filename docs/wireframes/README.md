# Wireframe giao diện NexTech Web (bản hiện tại)

Wireframe kiểu Balsamiq (low-fidelity), vẽ lại từ **code hiện tại** của repo (nhánh `feat/orders-confirm-received`, 12/12/2026).
Mỗi ảnh PNG rộng 1280px, chụp toàn trang. Ô vàng là ghi chú hành vi / trạng thái khác của cùng màn hình.

| Nhóm | Tiền tố | Nội dung |
|---|---|---|
| Storefront công khai | `S` | Trang chủ, danh mục, tìm kiếm, chi tiết SP, giỏ, đặt hàng, kết quả thanh toán, menu header |
| Tài khoản | `U` | Hồ sơ, địa chỉ, đơn hàng, cảnh báo giá, thông báo |
| Trợ lý AI | `C` | Chat khách / người dùng, lưu hội thoại, lịch sử |
| Đăng nhập / đăng ký | `B` | Đăng nhập, đăng ký 3 bước, quên mật khẩu 3 bước, 403 |
| Quản trị | `A` | Tổng quan, danh mục, sản phẩm, đơn hàng, thanh toán, mã giảm giá, người dùng |

## Danh sách màn hình

- [`A01-admin-tong-quan.png`](A01-admin-tong-quan.png) — A01 · Admin · Tổng quan (FDD 8.1)
- [`A02-admin-danh-muc.png`](A02-admin-danh-muc.png) — A02 · Admin · Danh mục (FDD 7.1)
- [`A03-admin-danh-muc-modal.png`](A03-admin-danh-muc-modal.png) — A03 · Admin · Danh mục – Modal thêm/sửa
- [`A04-admin-san-pham.png`](A04-admin-san-pham.png) — A04 · Admin · Sản phẩm (FDD 7.2)
- [`A05-admin-san-pham-modal-co-ban.png`](A05-admin-san-pham-modal-co-ban.png) — A · Admin · Sản phẩm – Thêm sản phẩm
- [`A06-admin-san-pham-modal-anh.png`](A06-admin-san-pham-modal-anh.png) — A · Admin · Sản phẩm – Sửa sản phẩm
- [`A07-admin-san-pham-modal-thong-so.png`](A07-admin-san-pham-modal-thong-so.png) — A · Admin · Sản phẩm – Sửa sản phẩm
- [`A08-admin-san-pham-modal-tags.png`](A08-admin-san-pham-modal-tags.png) — A · Admin · Sản phẩm – Sửa sản phẩm
- [`A09-admin-don-hang.png`](A09-admin-don-hang.png) — A09 · Admin · Đơn hàng (FDD 8.2.1)
- [`A10-admin-don-hang-drawer.png`](A10-admin-don-hang-drawer.png) — A10 · Admin · Đơn hàng – Drawer chi tiết (FDD 8.2.2–8.2.3)
- [`A11-admin-thanh-toan.png`](A11-admin-thanh-toan.png) — A11 · Admin · Thanh toán (FDD 8.2.4)
- [`A12-admin-thanh-toan-drawer.png`](A12-admin-thanh-toan-drawer.png) — A12 · Admin · Thanh toán – Drawer chi tiết (FDD 8.2.5)
- [`A13-admin-thanh-toan-xac-nhan-cod.png`](A13-admin-thanh-toan-xac-nhan-cod.png) — A13 · Admin · Xác nhận đã thu COD (FDD 8.2.6)
- [`A14-admin-ma-giam-gia.png`](A14-admin-ma-giam-gia.png) — A14 · Admin · Mã giảm giá (FDD 8.3)
- [`A15-admin-ma-giam-gia-modal.png`](A15-admin-ma-giam-gia-modal.png) — A15 · Admin · Mã giảm giá – Modal thêm/sửa
- [`A16-admin-nguoi-dung.png`](A16-admin-nguoi-dung.png) — A16 · Admin · Người dùng (FDD 8.4)
- [`A17-admin-nguoi-dung-drawer.png`](A17-admin-nguoi-dung-drawer.png) — A17 · Admin · Người dùng – Drawer chi tiết
- [`B01-dang-nhap.png`](B01-dang-nhap.png) — B01 · Đăng nhập (FDD 1.1.2–1.1.4)
- [`B02-dang-ky-b1-email.png`](B02-dang-ky-b1-email.png) — B02 · Đăng ký – Bước 1 Email (FDD 1.1.1)
- [`B03-dang-ky-b2-otp.png`](B03-dang-ky-b2-otp.png) — B03 · Đăng ký – Bước 2 Xác thực
- [`B04-dang-ky-b3-mat-khau.png`](B04-dang-ky-b3-mat-khau.png) — B04 · Đăng ký – Bước 3 Mật khẩu
- [`B05-quen-mk-b1-email.png`](B05-quen-mk-b1-email.png) — B05 · Quên mật khẩu – Bước 1 (FDD 1.1.5)
- [`B06-quen-mk-b2-otp.png`](B06-quen-mk-b2-otp.png) — B06 · Quên mật khẩu – Bước 2
- [`B07-quen-mk-b3-mat-khau.png`](B07-quen-mk-b3-mat-khau.png) — B07 · Quên mật khẩu – Bước 3
- [`B08-403.png`](B08-403.png) — B08 · 403 – Không có quyền
- [`C01-tro-ly-ai-khach.png`](C01-tro-ly-ai-khach.png) — C01 · Trợ lý AI – Khách, chưa chat (FDD 3.1, 3.3) · CSR
- [`C02-tro-ly-ai-hoi-thoai.png`](C02-tro-ly-ai-hoi-thoai.png) — C02 · Trợ lý AI – Đang chat, gợi ý sản phẩm (FDD 3.1–3.2)
- [`C03-tro-ly-ai-luu-hoi-thoai.png`](C03-tro-ly-ai-luu-hoi-thoai.png) — C03 · Trợ lý AI – Hỏi lưu hội thoại khách sau đăng nhập (FDD 3.3)
- [`C04-lich-su-hoi-thoai.png`](C04-lich-su-hoi-thoai.png) — C04 · Lịch sử hội thoại (FDD 3.4) · SSR
- [`C05-xem-lai-hoi-thoai.png`](C05-xem-lai-hoi-thoai.png) — C05 · Xem lại 1 hội thoại (FDD 3.4) · SSR
- [`S01-trang-chu.png`](S01-trang-chu.png) — S01 · Trang chủ (FDD 2.1) · ISR
- [`S02-danh-muc.png`](S02-danh-muc.png) — S02 · Danh mục (FDD 2.1) · SSG + ISR
- [`S03-tim-kiem.png`](S03-tim-kiem.png) — S03 · Tìm kiếm, lọc, sắp xếp (FDD 2.2) · SSR
- [`S04-chi-tiet-san-pham.png`](S04-chi-tiet-san-pham.png) — S04 · Chi tiết sản phẩm (FDD 2.3, 4.1.1) · SSG + ISR
- [`S05-chi-tiet-sp-modal-theo-doi-gia.png`](S05-chi-tiet-sp-modal-theo-doi-gia.png) — S05 · Chi tiết SP – Modal cảnh báo giá (FDD 6.1.1)
- [`S06-gio-hang.png`](S06-gio-hang.png) — S06 · Giỏ hàng (FDD 4.1) · CSR
- [`S07-gio-hang-khach-modal-dang-nhap.png`](S07-gio-hang-khach-modal-dang-nhap.png) — S07 · Giỏ hàng – Khách bấm đặt hàng
- [`S08-dat-hang.png`](S08-dat-hang.png) — S08 · Đặt hàng (FDD 4.2, 5.1.1) · SSR
- [`S09-dat-hang-modal-dia-chi.png`](S09-dat-hang-modal-dia-chi.png) — S09 · Đặt hàng – Chọn địa chỉ (FDD 4.2.1)
- [`S10-dat-hang-modal-ma-giam-gia.png`](S10-dat-hang-modal-ma-giam-gia.png) — S10 · Đặt hàng – Chọn mã giảm giá (FDD 4.2.2)
- [`S11-ket-qua-thanh-toan.png`](S11-ket-qua-thanh-toan.png) — S11 · Kết quả thanh toán (FDD 5.1.2) · SSR
- [`S12-header-menu-thong-bao-tro-ly.png`](S12-header-menu-thong-bao-tro-ly.png) — S12 · Header: menu tài khoản, chuông thông báo, popup trợ lý AI
- [`S13-modal-chon-nhom-khach.png`](S13-modal-chon-nhom-khach.png) — S13 · Hỏi nhóm khách hàng sau đăng nhập (SegmentPrompt)
- [`U01-thong-tin-ca-nhan.png`](U01-thong-tin-ca-nhan.png) — U01 · Thông tin cá nhân (FDD 1.2.1) · SSR
- [`U02-dia-chi.png`](U02-dia-chi.png) — U02 · Địa chỉ giao hàng (FDD 1.2.2) · SSR
- [`U03-dia-chi-modal.png`](U03-dia-chi-modal.png) — U03 · Địa chỉ – Modal thêm/sửa
- [`U04-don-hang.png`](U04-don-hang.png) — U04 · Đơn hàng của tôi (FDD 5.2.1–5.2.2) · SSR
- [`U05-chi-tiet-don-hang.png`](U05-chi-tiet-don-hang.png) — U05 · Chi tiết đơn hàng (FDD 5.2.3–5.2.5) · SSR
- [`U06-chi-tiet-don-modal-danh-gia.png`](U06-chi-tiet-don-modal-danh-gia.png) — U06 · Chi tiết đơn – Modal viết đánh giá (FDD 5.2.4)
- [`U07-canh-bao-gia.png`](U07-canh-bao-gia.png) — U07 · Cảnh báo giá (FDD 6.1.2–6.1.3) · SSR
- [`U08-thong-bao.png`](U08-thong-bao.png) — U08 · Thông báo (FDD 6.2) · SSR

## Sửa và vẽ lại

- Mã nguồn từng màn: `_src/<tên>.html`. Khung chung: `_src/wf.css` (kiểu Balsamiq), `_src/shell.js` (header, footer, khung auth), `_src/wf.js` (ghép khung trình duyệt, sidebar admin).
- Render lại PNG (cần Microsoft Edge hoặc Chrome, không cần cài thêm gói):

```bash
node docs/wireframes/_src/render.mjs          # tất cả
node docs/wireframes/_src/render.mjs A10      # chỉ file có tên chứa "A10"
```

## Khác biệt đáng chú ý so với mô tả cũ

- Trang tài khoản **không có sidebar**; điều hướng qua menu người dùng ở header (xem `S12`).
- Chi tiết đơn của người mua **không có timeline**; timeline (Steps) chỉ có trong drawer đơn hàng admin (`A10`).
- Admin: form thêm/sửa là **modal** (danh mục, sản phẩm, mã giảm giá), chi tiết là **drawer** (đơn hàng, thanh toán, người dùng); không có trang `new/`, `[id]/` riêng.
- Nút **xác nhận đã thu tiền COD** nằm ở màn Thanh toán (`A11`–`A13`), không ở Đơn hàng.
- Dashboard admin chưa có "sản phẩm bán chạy" / "bảng sắp hết hàng"; tồn kho thấp chỉ tô đỏ trong bảng sản phẩm.

// Phần dùng chung của storefront / auth, đọc theo code hiện tại:
// HomeHeader.tsx, UserMenu.tsx, StorefrontFooter.tsx, AssistantLauncher.tsx, AuthShell.tsx, ProductCard.tsx
window.WF_STORE_HEADER = (loggedIn) => `<div>
  <div class="topbar"><span>Chính hãng 100% · Giao hỏa tốc nội thành 2 giờ</span><span>Hỗ trợ <b>1900 1234</b> &nbsp;|&nbsp; Tra cứu đơn hàng</span></div>
  <div class="sf-header">
    <span class="logo">NexTech</span>
    <div class="search"><div class="input">Bạn cần tìm sản phẩm gì?</div><span class="btn">⌕</span></div>
    <span>Sản phẩm</span>
    <span class="icon-btn">☾</span>
    <span class="icon-btn">🔔${loggedIn ? '<span class="badge">3</span>' : ''}</span>
    <span class="icon-btn">🛒<span class="badge">2</span></span>
    ${loggedIn ? '<span class="row c gap-s"><span class="avatar">A</span> Minh Anh ▾</span>' : '<span class="btn">👤 Tài khoản</span>'}
  </div></div>`;

window.WF_STORE_FOOTER = () => `<div class="sf-footer"><div class="cols">
  <div><div class="logo">NexTech</div><div class="small mut">Trợ lý mua sắm đồ điện tử thông minh — laptop, điện thoại, thiết bị thông minh chính hãng, giá tốt, kèm AI gợi ý và theo dõi giá tự động.</div></div>
  <div><div class="b">Khám phá</div><div>Trang chủ</div><div>Sản phẩm</div><div>Trợ lý AI</div><div>Giỏ hàng</div><div>Theo dõi giá</div></div>
  <div><div class="b">Tài khoản</div><div>Thông tin cá nhân</div><div>Đơn hàng của tôi</div><div>Sổ địa chỉ</div></div>
  <div><div class="b">Hỗ trợ</div><div>Hotline: 1900 1234</div><div>Email: support@nextech.vn</div><div>Giờ làm việc: 8:00 – 22:00</div></div>
  </div><div class="bottom"><span>NexTech © 2026 — Trợ lý mua sắm đồ điện tử thông minh</span><span>Chính hãng · Bảo hành toàn quốc</span></div></div>`;

window.WF_LAUNCHER = () => '<div class="launcher" title="Hỏi trợ lý AI">✦</div>';

window.WF_AUTH_SHELL = () => `<div class="auth-wrap">
  <div class="auth-side">
    <div class="logo" style="color:#fff">NexTech</div>
    <div style="font-size:32px;font-weight:bold;line-height:1.2">Mua công nghệ<br><span style="color:#f5a35c">thông minh hơn</span></div>
    <div class="hl"><i>🤖</i>Trợ lý AI gợi ý sản phẩm theo nhu cầu và ngân sách</div>
    <div class="hl"><i>🔔</i>Theo dõi giá, báo ngay khi sản phẩm giảm</div>
    <div class="hl"><i>🛡</i>Hàng chính hãng, bảo hành toàn quốc</div>
  </div>
  <div class="auth-main"><div class="auth-slot"></div></div></div>`;

window.WF_PCARD = (i) => {
  const names = ['Laptop Dell Inspiron 15', 'MacBook Air M3 13"', 'ASUS Vivobook 14 OLED', 'Lenovo IdeaPad Slim 5', 'Màn hình LG 27" 4K', 'Bàn phím cơ Keychron K2', 'iPhone 15 128GB', 'Chuột Logitech MX Master 3S'];
  const brands = ['Dell', 'Apple', 'ASUS', 'Lenovo', 'LG', 'Keychron', 'Apple', 'Logitech'];
  const prices = ['15.990.000 ₫', '26.490.000 ₫', '17.290.000 ₫', '18.990.000 ₫', '8.490.000 ₫', '2.190.000 ₫', '19.990.000 ₫', '2.390.000 ₫'];
  const k = i % 8;
  const rate = k === 5 ? '<span class="small mut">Chưa có đánh giá</span>' : '<span><span class="stars">★★★★★</span> <span class="small">4,7</span></span>';
  return `<div class="pcard"><div class="img"></div><div class="brand">${brands[k]}</div><div class="b">${names[k]}</div>${rate}<div class="price">${prices[k]}</div></div>`;
};

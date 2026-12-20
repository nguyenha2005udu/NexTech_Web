// Dựng khung chung (trình duyệt + header/footer/sidebar) quanh nội dung <main> của từng màn hình.
// <body data-shell="store|account|admin|auth|none" data-url="/cart" data-active="Đơn hàng" data-user="1">
(function () {
  const b = document.body;
  const shell = b.dataset.shell || 'none';
  const url = b.dataset.url || '/';
  const title = document.title;
  const main = document.querySelector('main');
  const extras = [...document.querySelectorAll('body > .overlay-abs')];
  const after = [...document.querySelectorAll('body > .after')];

  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const loggedIn = b.dataset.user !== '0';

  function storeHeader() {
    const S = window.WF_STORE_HEADER;
    return h(S ? S(loggedIn) : '<div class="pad">HEADER</div>');
  }
  function storeFooter() {
    const F = window.WF_STORE_FOOTER;
    return h(F ? F() : '<div class="pad">FOOTER</div>');
  }

  const frame = h(`<div class="browser"><div class="chrome"><div class="dots"><i></i><i></i><i></i></div>
    <div class="url">localhost:3000${url}</div><div class="screen-title">${title}</div></div><div class="page"></div></div>`);
  const page = frame.querySelector('.page');

  if (shell === 'admin') {
    const NAV = [['▦', 'Tổng quan'], ['◇', 'Danh mục'], ['▣', 'Sản phẩm'], ['☰', 'Đơn hàng'], ['%', 'Mã giảm giá'], ['▭', 'Thanh toán'], ['☺', 'Người dùng']];
    const TITLES = { 'Tổng quan': 'Tổng quan', 'Danh mục': 'Quản lý danh mục', 'Sản phẩm': 'Quản lý sản phẩm', 'Đơn hàng': 'Quản lý đơn hàng', 'Mã giảm giá': 'Mã giảm giá', 'Thanh toán': 'Quản lý thanh toán', 'Người dùng': 'Quản lý người dùng' };
    const active = b.dataset.active || 'Tổng quan';
    const wrap = h(`<div class="admin-wrap">
      <aside class="admin-sider"><div class="admin-brand">🛍 NexTech <span class="tag blue">Admin</span></div>
        <nav>${NAV.map(([i, n]) => `<div class="admin-nav${n === active ? ' on' : ''}"><span>${i}</span>${n}</div>`).join('')}</nav></aside>
      <div class="admin-main"><header class="admin-header"><h2>${TITLES[active]}</h2>
        <div class="row c"><span class="link">🏪 Về trang bán hàng</span><span class="avatar">A ▾</span></div></header>
        <div class="admin-content"></div></div></div>`);
    wrap.querySelector('.admin-content').appendChild(main);
    page.appendChild(wrap);
  } else if (shell === 'auth') {
    const A = window.WF_AUTH_SHELL;
    const node = h(A ? A() : '<div class="auth-wrap"><div class="auth-slot"></div></div>');
    node.querySelector('.auth-slot').appendChild(main);
    page.appendChild(node);
  } else if (shell === 'store' || shell === 'account') {
    page.appendChild(storeHeader());
    if (shell === 'account') {
      const A = window.WF_ACCOUNT_SHELL;
      const node = h(A ? A(b.dataset.active || '') : '<div class="row pad"><aside class="box">MENU</aside><div class="f1 acc-slot"></div></div>');
      node.querySelector('.acc-slot').appendChild(main);
      page.appendChild(node);
    } else {
      page.appendChild(main);
    }
    page.appendChild(storeFooter());
    if (b.dataset.launcher !== '0' && window.WF_LAUNCHER) page.appendChild(h(window.WF_LAUNCHER()));
  } else {
    page.appendChild(main);
  }

  b.appendChild(frame);
  extras.forEach((x) => frame.appendChild(x));
  after.forEach((x) => b.appendChild(x));

  // Lưới thẻ sản phẩm: <div class="grid g4" data-pc="8"></div>
  document.querySelectorAll('[data-pc]').forEach((g) => {
    g.innerHTML = Array.from({ length: Number(g.dataset.pc) }, (_, i) => window.WF_PCARD(i + Number(g.dataset.off || 0))).join('');
  });
  // Dòng chữ giả: <div class="lines" data-n="3"></div>
  document.querySelectorAll('.lines[data-n]').forEach((l) => { l.innerHTML = '<i></i>'.repeat(Number(l.dataset.n)); });

  // Bảng skeleton: <table class="tbl" data-cols="A|B|C" data-rows="5">
  document.querySelectorAll('table[data-cols]').forEach((t) => {
    const cols = t.dataset.cols.split('|');
    const rows = Number(t.dataset.rows || 5);
    t.innerHTML = `<tr>${cols.map((c) => `<th>${c}</th>`).join('')}</tr>` +
      Array.from({ length: rows }, () => `<tr>${cols.map(() => '<td><div class="lines"><i></i></div></td>').join('')}</tr>`).join('');
  });
})();

// Cho khung trình duyệt giãn theo modal/drawer phủ lên (nếu modal cao hơn trang).
window.__wfReady = document.fonts.ready.then(() => {
  const frame = document.querySelector('.browser');
  const page = frame && frame.querySelector('.page');
  if (!page) return;
  document.querySelectorAll('.overlay-abs').forEach((o) => {
    const inner = o.firstElementChild;
    if (!inner) return;
    const need = inner.offsetTop + inner.offsetHeight + 40;
    if (need > page.offsetHeight) page.style.minHeight = need + 'px';

  });
});

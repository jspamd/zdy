const ui = {
  q: "",
  status: "",
  ctype: "",
  dateFrom: "",
  dateTo: "",
  minAmount: "",
  maxAmount: "",
  page: 1,
  cols: { user: true, product: true, amount: true, status: true, ctype: true, time: true },
  customerQ: "",
  customerLevel: "",
  customerPage: 1,
  logQ: "",
  logTab: "全部",
  logPage: 1,
  approvalTab: "全部",
  taskView: "board",
  msgId: "",
  roleId: "r1",
  pick: "",
  bell: false,
  user: false,
  productQ: "",
  productPage: 1,
};

const PAGE_SIZE = 6;
let regionRenderer = null;
let liveTimer = null;
let pendingConfirm = null;
let wantGuide = false;
let guideStep = 0;
const visitors = [];

const STATUS_CLASS = {
  待支付: "wait",
  待发货: "ship",
  已发货: "sent",
  已完成: "done",
  退款中: "refund",
  已关闭: "closed",
};

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));
}

function money(n) {
  return "¥" + Number(n || 0).toLocaleString("zh-CN");
}

function todayLabel() {
  const [y, m, d] = Store.todayStr().split("-");
  return `${Number(m)}月${Number(d)}日`;
}

function toast(message) {
  const el = document.getElementById("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove("show"), 2200);
}

function openModal(html) {
  document.getElementById("modal").innerHTML = html;
}

function closeModal() {
  document.getElementById("modal").innerHTML = "";
  pendingConfirm = null;
}

function confirmBox(text, yesLabel, onYes) {
  pendingConfirm = onYes;
  openModal(`<div class="mask"><div class="dialog" role="dialog">
    <h3>请确认</h3>
    <p>${esc(text)}</p>
    <div class="row-end">
      <button class="btn ghost" type="button" data-action="close-modal">取消</button>
      <button class="btn primary" type="button" data-action="confirm-yes">${esc(yesLabel || "确定")}</button>
    </div>
  </div></div>`);
}

function parseRoute() {
  const raw = (location.hash || "#/login").replace(/^#/, "");
  const path = raw.split("?")[0];
  const parts = path.split("/").filter(Boolean);
  return { name: parts[0] || "login", id: parts[1] || "", extra: parts[2] || "" };
}

function go(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

function pill(status) {
  return `<span class="pill ${STATUS_CLASS[status] || ""}">${esc(status)}</span>`;
}

function productName(order) {
  return order.items.map((item) => item.name).join("、");
}

function isToday(time) {
  return String(time).startsWith(Store.todayStr());
}

function countedOrders() {
  return Store.orders().filter((order) => order.status !== "已关闭");
}

function todayOrders() {
  return Store.orders().filter((order) => isToday(order.time));
}

function paidAmount(list) {
  return list
    .filter((order) => !["待支付", "已关闭", "退款中"].includes(order.status))
    .reduce((sum, order) => sum + order.amount, 0);
}

function ranking() {
  const map = new Map();
  countedOrders().forEach((order) => {
    if (order.status === "退款中") return;
    map.set(order.user, (map.get(order.user) || 0) + order.amount);
  });
  return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
}

function customerSpend(name) {
  return Store.orders()
    .filter((order) => order.user === name && order.status !== "已关闭")
    .reduce((sum, order) => sum + order.amount, 0);
}

function customerCount(name) {
  return Store.orders().filter((order) => order.user === name && order.status !== "已关闭").length;
}

function stopLive() {
  clearInterval(liveTimer);
  liveTimer = null;
}

function seedVisitors() {
  if (visitors.length) return;
  const cities = ["杭州", "深圳", "南京", "成都", "苏州", "武汉"];
  const pages = ["首页", "商品详情", "购物车", "活动页"];
  for (let i = 0; i < 6; i += 1) {
    visitors.push({
      city: cities[i % cities.length],
      page: pages[i % pages.length],
      stay: 20 + i * 13,
      time: `09:${String(10 + i).padStart(2, "0")}`,
    });
  }
}

function pushVisitor() {
  seedVisitors();
  const cities = ["杭州", "深圳", "南京", "成都", "苏州", "武汉", "宁波", "西安"];
  const pages = ["首页", "商品详情", "购物车", "活动页", "订单确认"];
  const d = new Date();
  visitors.unshift({
    city: cities[d.getSeconds() % cities.length],
    page: pages[d.getMinutes() % pages.length],
    stay: 8 + (d.getSeconds() % 50),
    time: `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`,
  });
  visitors.splice(8);
}

function startLive() {
  stopLive();
  seedVisitors();
  liveTimer = setInterval(() => {
    if (parseRoute().name !== "analytics") return stopLive();
    pushVisitor();
    const box = document.querySelector('[data-region="live"]');
    if (box) box.innerHTML = liveRows();
    const count = document.querySelector("[data-live-count]");
    if (count) count.textContent = String(18 + visitors.length);
  }, 3000);
}

function refreshRegion() {
  const node = document.querySelector('[data-region="list"]');
  if (node && regionRenderer) node.innerHTML = regionRenderer();
}

function pager(total, page, action) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const current = Math.min(page, pages);
  return `<div class="pager"><span>共 ${total} 条</span><div>
    <button class="btn small" type="button" data-action="${action}" data-page="${current - 1}" ${current <= 1 ? "disabled" : ""}>上一页</button>
    <button class="btn small" type="button" disabled>${current} / ${pages}</button>
    <button class="btn small" type="button" data-action="${action}" data-page="${current + 1}" ${current >= pages ? "disabled" : ""}>下一页</button>
  </div></div>`;
}

function filteredOrders() {
  return Store.orders().filter((order) => {
    if (ui.status && order.status !== ui.status) return false;
    if (ui.ctype && order.customerType !== ui.ctype) return false;
    const keyword = ui.q.trim();
    if (keyword && ![order.id, order.user, productName(order)].some((text) => text.includes(keyword))) return false;
    const date = order.time.slice(0, 10);
    if (ui.dateFrom && date < ui.dateFrom) return false;
    if (ui.dateTo && date > ui.dateTo) return false;
    if (ui.minAmount !== "" && order.amount < Number(ui.minAmount)) return false;
    if (ui.maxAmount !== "" && order.amount > Number(ui.maxAmount)) return false;
    return true;
  });
}

function orderTags() {
  const tags = [];
  if (ui.status) tags.push(["status", "状态：" + ui.status]);
  if (ui.ctype) tags.push(["ctype", "客户：" + ui.ctype]);
  if (ui.q.trim()) tags.push(["q", "关键词：" + ui.q.trim()]);
  if (ui.dateFrom || ui.dateTo) tags.push(["date", `日期：${ui.dateFrom || "不限"} 至 ${ui.dateTo || "不限"}`]);
  if (ui.minAmount !== "" || ui.maxAmount !== "") tags.push(["amount", `金额：${ui.minAmount || "0"} – ${ui.maxAmount || "不限"}`]);
  if (!tags.length) return "";
  return `<div class="tags">${tags.map(([key, label]) => `<span class="tag">${esc(label)}<button type="button" data-action="clear-filter" data-key="${key}" aria-label="清除">×</button></span>`).join("")}</div>`;
}

function clampPage(page, total) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  return Math.min(Math.max(1, page), pages);
}

function ordersTable() {
  const rows = filteredOrders();
  ui.page = clampPage(ui.page, rows.length);
  const start = (ui.page - 1) * PAGE_SIZE;
  const pageRows = rows.slice(start, start + PAGE_SIZE);
  const cols = ui.cols;
  const head = [
    "<th>订单号</th>",
    cols.user ? "<th>下单用户</th>" : "",
    cols.product ? "<th>商品</th>" : "",
    cols.amount ? "<th>金额</th>" : "",
    cols.status ? "<th>状态</th>" : "",
    cols.ctype ? "<th>客户类型</th>" : "",
    cols.time ? "<th>下单时间</th>" : "",
    "<th></th>",
  ].join("");
  const body = pageRows.length ? pageRows.map((order) => `<tr class="click">
    <td>${esc(order.id)}</td>
    ${cols.user ? `<td>${esc(order.user)}</td>` : ""}
    ${cols.product ? `<td>${esc(productName(order))}</td>` : ""}
    ${cols.amount ? `<td>${money(order.amount)}</td>` : ""}
    ${cols.status ? `<td>${pill(order.status)}</td>` : ""}
    ${cols.ctype ? `<td>${esc(order.customerType)}</td>` : ""}
    ${cols.time ? `<td>${esc(order.time)}</td>` : ""}
    <td><a class="btn small" href="#/orders/${esc(order.id)}">详情</a></td>
  </tr>`).join("") : `<tr><td colspan="8"><div class="empty">没有符合条件的订单</div></td></tr>`;
  return `${orderTags()}<div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>${pager(rows.length, ui.page, "order-page")}`;
}

function bars() {
  const max = Math.max(...MONTH_ORDERS, ...MONTH_VISITS.map((n) => n / 8));
  return `<div class="bars">${MONTHS.map((label, i) => `<div class="bar-col"><div class="bar-pair">
    <div class="bar a" style="height:${(MONTH_ORDERS[i] / max) * 100}%"></div>
    <div class="bar b" style="height:${(MONTH_VISITS[i] / 8 / max) * 100}%"></div>
  </div><span>${label}</span></div>`).join("")}</div>`;
}

function donut() {
  const groups = ["待支付", "待发货", "已发货", "已完成", "退款中", "已关闭"].map((status) => ({
    status,
    value: Store.orders().filter((order) => order.status === status).length,
  })).filter((item) => item.value);
  const colors = ["#b7791f", "#2a6fdb", "#3d5a99", "#1d8a52", "#c24545", "#8b97a3"];
  const total = groups.reduce((sum, item) => sum + item.value, 0) || 1;
  const r = 36;
  const c = 2 * Math.PI * r;
  let acc = 0;
  const circles = groups.map((item, index) => {
    const len = (item.value / total) * c;
    const rot = (acc / total) * 360 - 90;
    acc += item.value;
    return `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${colors[index]}" stroke-width="12" stroke-dasharray="${len} ${c - len}" transform="rotate(${rot} 50 50)"></circle>`;
  }).join("");
  const legend = groups.map((item, index) => `<li><i style="background:${colors[index]}"></i>${esc(item.status)} ${item.value}</li>`).join("");
  return `<div class="donut-wrap"><svg class="donut" viewBox="0 0 100 100">${circles}</svg><ul class="legend-list">${legend}</ul></div>`;
}

function loginView(error) {
  return `<div class="login">
    <section class="login-hero">
      <div>
        <div class="brand-row"><div class="mark">织</div><div><strong>织衡</strong><span>零售运营后台</span></div></div>
        <h1>把订单、商品和审批收在同一张工作台。</h1>
        <p>面向门店和电商小团队的日常经营：看今天的成交，处理待发货，审报销，把任务排到看板上。</p>
        <div class="hero-points"><span>工作台</span><span>订单流转</span><span>权限穿梭</span><span>任务甘特</span></div>
      </div>
      <div>演示环境 · 数据保存在这台浏览器里</div>
    </section>
    <section class="login-panel">
      <div class="login-card">
        <h2>登录</h2>
        <p class="sub">使用管理员账号进入织衡。</p>
        <form class="form" data-form="login">
          <label>账号<input id="login-account" name="account" autocomplete="username" value="admin"></label>
          <label>密码<input id="login-password" name="password" type="password" autocomplete="current-password" placeholder="请输入密码"></label>
          <div class="error" id="login-error">${esc(error || "")}</div>
          <button class="btn primary block" id="login-submit" type="submit">进入后台</button>
        </form>
        <div class="demo-hint">演示账号 <b>admin</b>，密码 <b>123456</b></div>
      </div>
    </section>
  </div>`;
}

function nav() {
  const route = parseRoute().name;
  const unread = Store.unreadCount();
  const item = (name, href, label) => `<a class="nav-item ${route === name ? "on" : ""}" href="${href}">${label}${name === "messages" && unread ? `<span class="pill refund">${unread}</span>` : ""}</a>`;
  return `<nav class="nav">
    <div class="nav-label">概览</div>
    ${item("dashboard", "#/dashboard", "工作台")}
    <div class="nav-label">交易</div>
    ${item("orders", "#/orders", "订单")}
    ${item("products", "#/products", "商品")}
    ${item("customers", "#/customers", "客户")}
    <div class="nav-label">增长</div>
    ${item("analytics", "#/analytics", "数据分析")}
    <div class="nav-label">协作</div>
    ${item("approvals", "#/approvals", "审批")}
    ${item("tasks", "#/tasks", "任务")}
    <div class="nav-label">系统</div>
    ${item("messages", "#/messages", "消息")}
    ${item("permissions", "#/permissions", "权限")}
    ${item("logs", "#/logs", "日志")}
  </nav>`;
}

function shell(title, body) {
  const session = Store.session();
  const unread = Store.unreadCount();
  const bell = ui.bell ? `<div class="pop" id="bell-pop">${Store.messages().slice(0, 5).map((msg) => `<a href="#/messages/${esc(msg.id)}"><div class="msg-title">${esc(msg.title)}</div><div class="msg-meta">${esc(msg.time)}${msg.read ? "" : " · 未读"}</div></a>`).join("")}<a href="#/messages">查看全部消息</a></div>` : "";
  const user = ui.user ? `<div class="pop user" id="user-pop"><button type="button" data-action="open-guide">新手引导</button><button type="button" data-action="reset-demo">恢复演示数据</button><button type="button" data-action="logout">退出登录</button></div>` : "";
  return `<div class="shell">
    <aside class="side">
      <div class="side-brand"><div class="mark">织</div><div><strong>织衡</strong><span>零售运营后台</span></div></div>
      ${nav()}
      <div class="side-foot"><span>${esc(session.name)}</span><button class="linkish" type="button" data-action="logout">退出</button></div>
    </aside>
    <section class="main">
      <header class="top">
        <div class="crumb">织衡 / <b>${esc(title)}</b></div>
        <div class="top-actions">
          <form data-form="search"><input class="search" name="q" placeholder="搜订单号或客户" value="${esc(ui.q)}"></form>
          <button class="icon-btn" type="button" data-action="toggle-bell" aria-label="消息">${unread ? `<span class="dot">${unread}</span>` : ""}信</button>
          <button class="user-chip" type="button" data-action="toggle-user"><span class="avatar">${esc(session.name.slice(0, 1))}</span>${esc(session.name)}</button>
        </div>
        ${bell}${user}
      </header>
      <div class="content">${body}</div>
    </section>
  </div>`;
}

function dashboard() {
  regionRenderer = null;
  const today = todayOrders();
  const buyers = new Set(today.map((order) => order.user)).size;
  const members = Store.customers().filter((item) => item.joined === Store.todayStr()).length;
  const latest = Store.orders().slice().sort((a, b) => (a.time < b.time ? 1 : -1)).slice(0, 5);
  return `<div class="page-head"><div><h1>工作台</h1><p class="sub">${todayLabel()}的经营概览，数字来自当前订单。</p></div><button class="btn" type="button" data-action="open-guide">查看引导</button></div>
  <div class="kpis">
    <article class="kpi"><span>今日下单人数</span><strong id="kpi-buyers">${buyers}</strong><em>去重买家</em></article>
    <article class="kpi"><span>今日成交额</span><strong id="kpi-amount">${money(paidAmount(today))}</strong><em>不含待支付、退款和关闭</em></article>
    <article class="kpi"><span>今日订单量</span><strong id="kpi-count">${today.length}</strong><em><a href="#/orders">去处理订单</a></em></article>
    <article class="kpi"><span>今日新增客户</span><strong id="kpi-members">${members}</strong><em>新登记客户</em></article>
  </div>
  <div class="grid-2">
    <section class="card"><div class="card-head"><h2>近 6 个月</h2><div class="legend"><span><i class="swatch a"></i>订单量</span><span><i class="swatch b"></i>访客（缩小 8 倍）</span></div></div>${bars()}</section>
    <section class="card"><h2>订单状态</h2>${donut()}</section>
  </div>
  <div class="grid-main">
    <section class="card"><div class="card-head"><h2>最新订单</h2><a href="#/orders">全部</a></div>
      <div class="table-wrap"><table><thead><tr><th>订单号</th><th>用户</th><th>商品</th><th>金额</th><th>状态</th></tr></thead><tbody>
      ${latest.map((order) => `<tr><td><a href="#/orders/${esc(order.id)}">${esc(order.id)}</a></td><td>${esc(order.user)}</td><td>${esc(productName(order))}</td><td>${money(order.amount)}</td><td>${pill(order.status)}</td></tr>`).join("")}
      </tbody></table></div>
    </section>
    <section class="card"><h2>消费排行</h2>
      ${ranking().map((item, index) => `<div class="rank"><span>${index + 1}. ${esc(item[0])}</span><b>${money(item[1])}</b></div>`).join("")}
    </section>
  </div>`;
}

function ordersPage() {
  regionRenderer = ordersTable;
  return `<div class="page-head"><div><h1>订单</h1><p class="sub">筛选、列设置，以及从列表进入详情。</p></div></div>
  <div class="toolbar">
    <input class="grow" data-quick="q" placeholder="订单号、客户、商品" value="${esc(ui.q)}">
    <select data-quick="status"><option value="">全部状态</option>${Object.keys(STATUS_CLASS).map((status) => `<option ${ui.status === status ? "selected" : ""}>${status}</option>`).join("")}</select>
    <select data-quick="ctype"><option value="">全部客户</option>${["新客", "会员", "企业"].map((item) => `<option ${ui.ctype === item ? "selected" : ""}>${item}</option>`).join("")}</select>
    <input data-quick="dateFrom" type="date" value="${esc(ui.dateFrom)}" aria-label="开始日期">
    <input data-quick="dateTo" type="date" value="${esc(ui.dateTo)}" aria-label="结束日期">
  </div>
  <details class="filters"><summary>高级筛选与列设置</summary>
    <div class="filter-grid">
      <label>最低金额<input id="minAmount" type="number" min="0" value="${esc(ui.minAmount)}"></label>
      <label>最高金额<input id="maxAmount" type="number" min="0" value="${esc(ui.maxAmount)}"></label>
      <div style="align-self:end"><button class="btn primary" type="button" data-action="apply-adv">应用金额条件</button></div>
    </div>
    <div class="checks" style="margin-top:12px">${Object.entries({ user: "下单用户", product: "商品", amount: "金额", status: "状态", ctype: "客户类型", time: "下单时间" }).map(([key, label]) => `<label><input type="checkbox" data-col="${key}" ${ui.cols[key] ? "checked" : ""}>${label}</label>`).join("")}</div>
  </details>
  <section class="card" data-region="list">${ordersTable()}</section>`;
}

function orderDetail(id) {
  regionRenderer = null;
  const order = Store.order(id);
  if (!order) return `<div class="empty">没有找到这张订单。<a href="#/orders">返回列表</a></div>`;
  const flow = ["待支付", "待发货", "已发货", "已完成"];
  const index = flow.indexOf(order.status);
  return `<div class="page-head"><div><h1>${esc(order.id)}</h1><p class="sub">${esc(order.time)} · ${esc(order.user)}</p></div><a class="btn" href="#/orders">返回列表</a></div>
  <div class="steps">${flow.map((status, i) => `<div class="step ${order.status === status ? "on" : ""} ${index > i ? "done" : ""}">${esc(status)}</div>`).join("")}${["退款中", "已关闭"].includes(order.status) ? `<div class="step on">${esc(order.status)}</div>` : ""}</div>
  <div class="detail-grid">
    <section class="card"><h2>商品</h2>
      <div class="table-wrap"><table><thead><tr><th>名称</th><th>规格</th><th>单价</th><th>数量</th><th>小计</th></tr></thead><tbody>
      ${order.items.map((item) => `<tr><td>${esc(item.name)}</td><td>${esc(item.spec)}</td><td>${money(item.price)}</td><td>${item.qty}</td><td>${money(item.price * item.qty)}</td></tr>`).join("")}
      </tbody></table></div>
      <p style="text-align:right;margin-top:12px">合计 <b>${money(order.amount)}</b></p>
      <div class="actions" style="margin-top:12px">
        <button class="btn" type="button" data-action="mark-paid" data-id="${esc(order.id)}" ${order.status === "待支付" ? "" : "disabled"}>标记已支付</button>
        <button class="btn primary" type="button" data-action="open-ship" data-id="${esc(order.id)}" ${order.status === "待发货" ? "" : "disabled"}>发货</button>
        <button class="btn" type="button" data-action="complete-order" data-id="${esc(order.id)}" ${order.status === "已发货" ? "" : "disabled"}>确认完成</button>
        <button class="btn danger" type="button" data-action="refund-order" data-id="${esc(order.id)}" ${["已完成", "已关闭", "退款中"].includes(order.status) ? "disabled" : ""}>退款</button>
      </div>
    </section>
    <section class="card"><h2>收货与支付</h2><div class="kv">
      <span>状态</span><b>${pill(order.status)}</b>
      <span>客户</span><b>${esc(order.user)} · ${esc(order.customerType)}</b>
      <span>电话</span><b>${esc(order.phone)}</b>
      <span>地址</span><b>${esc(order.address)}</b>
      <span>支付</span><b>${esc(order.pay)}</b>
      <span>运单</span><b>${esc(order.tracking || "尚未发货")}</b>
    </div></section>
  </div>`;
}

function productsTable() {
  const keyword = ui.productQ.trim();
  const rows = Store.products().filter((item) => !keyword || [item.name, item.sku, item.category].some((text) => text.includes(keyword)));
  ui.productPage = clampPage(ui.productPage, rows.length);
  const pageRows = rows.slice((ui.productPage - 1) * PAGE_SIZE, ui.productPage * PAGE_SIZE);
  const body = pageRows.length ? pageRows.map((item) => `<tr>
    <td>${esc(item.name)}</td><td>${esc(item.sku)}</td><td>${esc(item.category)}</td><td>${money(item.price)}</td>
    <td class="${item.stock < 20 ? "low" : ""}">${item.stock}</td>
    <td><span class="pill ${item.status === "在售" ? "sale" : "off"}">${esc(item.status)}</span></td>
    <td><a class="btn small" href="#/products/edit/${esc(item.id)}">编辑</a> <button class="btn small" type="button" data-action="toggle-product" data-id="${esc(item.id)}">${item.status === "在售" ? "下架" : "上架"}</button></td>
  </tr>`).join("") : `<tr><td colspan="7"><div class="empty">没有匹配的商品</div></td></tr>`;
  return `<div class="table-wrap"><table><thead><tr><th>商品</th><th>SKU</th><th>类目</th><th>价格</th><th>库存</th><th>状态</th><th></th></tr></thead><tbody>${body}</tbody></table></div>${pager(rows.length, ui.productPage, "product-page")}`;
}

function productsPage() {
  regionRenderer = productsTable;
  return `<div class="page-head"><div><h1>商品</h1><p class="sub">库存低于 20 会标红。新建和编辑走同一张表单。</p></div><a class="btn primary" href="#/products/new">新建商品</a></div>
  <div class="toolbar"><input class="grow" data-quick="productQ" placeholder="名称、SKU、类目" value="${esc(ui.productQ)}"></div>
  <section class="card" data-region="list">${productsTable()}</section>`;
}

function productForm(id) {
  regionRenderer = null;
  const item = id ? Store.product(id) : null;
  if (id && !item) return `<div class="empty">没有这件商品。</div>`;
  const value = item || { id: "", name: "", sku: "", category: "食品", price: "", stock: "", status: "在售", desc: "" };
  return `<div class="page-head"><div><h1>${item ? "编辑商品" : "新建商品"}</h1><p class="sub">保存后回到商品列表。</p></div><a class="btn" href="#/products">返回</a></div>
  <section class="card"><form class="form" data-form="product" style="max-width:640px">
    <input type="hidden" name="id" value="${esc(value.id)}">
    <label>名称<input name="name" required value="${esc(value.name)}"></label>
    <label>SKU<input name="sku" required value="${esc(value.sku)}"></label>
    <label>类目<select name="category">${["食品", "服饰", "家居", "数码", "图书", "运动"].map((cat) => `<option ${value.category === cat ? "selected" : ""}>${cat}</option>`).join("")}</select></label>
    <div class="filter-grid">
      <label>价格<input name="price" type="number" min="0" step="0.01" required value="${esc(value.price)}"></label>
      <label>库存<input name="stock" type="number" min="0" step="1" required value="${esc(value.stock)}"></label>
    </div>
    <label>状态<select name="status"><option ${value.status === "在售" ? "selected" : ""}>在售</option><option ${value.status === "下架" ? "selected" : ""}>下架</option></select></label>
    <label>描述<textarea name="desc">${esc(value.desc)}</textarea></label>
    <div class="row-end"><button class="btn primary" type="submit">保存</button></div>
  </form></section>`;
}

function customersTable() {
  const keyword = ui.customerQ.trim();
  const rows = Store.customers().filter((item) => {
    if (ui.customerLevel && item.level !== ui.customerLevel) return false;
    if (keyword && ![item.name, item.phone].some((text) => text.includes(keyword))) return false;
    return true;
  });
  ui.customerPage = clampPage(ui.customerPage, rows.length);
  const pageRows = rows.slice((ui.customerPage - 1) * PAGE_SIZE, ui.customerPage * PAGE_SIZE);
  const body = pageRows.length ? pageRows.map((item) => `<tr><td>${esc(item.name)}</td><td>${esc(item.level)}</td><td>${esc(item.phone)}</td><td>${customerCount(item.name)}</td><td>${money(customerSpend(item.name))}</td><td>${esc(item.joined)}</td></tr>`).join("") : `<tr><td colspan="6"><div class="empty">没有匹配的客户</div></td></tr>`;
  return `<div class="table-wrap"><table><thead><tr><th>客户</th><th>等级</th><th>手机</th><th>订单数</th><th>消费</th><th>登记日期</th></tr></thead><tbody>${body}</tbody></table></div>${pager(rows.length, ui.customerPage, "customer-page")}`;
}

function customersPage() {
  regionRenderer = customersTable;
  return `<div class="page-head"><div><h1>客户</h1><p class="sub">消费金额按未关闭订单汇总。</p></div></div>
  <div class="toolbar">
    <input class="grow" data-quick="customerQ" placeholder="姓名或手机" value="${esc(ui.customerQ)}">
    <select data-quick="customerLevel"><option value="">全部等级</option>${["新客", "会员", "企业"].map((item) => `<option ${ui.customerLevel === item ? "selected" : ""}>${item}</option>`).join("")}</select>
  </div>
  <section class="card" data-region="list">${customersTable()}</section>`;
}

function liveRows() {
  seedVisitors();
  return visitors.map((item) => `<tr><td>${esc(item.time)}</td><td>${esc(item.city)}</td><td>${esc(item.page)}</td><td>${item.stay}s</td></tr>`).join("");
}

function analyticsPage() {
  regionRenderer = null;
  seedVisitors();
  return `<div class="page-head"><div><h1>数据分析</h1><p class="sub">来源、地域和搜索词是示例分布；右下角访客每几秒刷新一行。</p></div></div>
  <div class="kpis">
    <article class="kpi"><span>实时在线</span><strong data-live-count>${18 + visitors.length}</strong><em>含演示流量</em></article>
    <article class="kpi"><span>今日访客</span><strong>1,486</strong><em>示例</em></article>
    <article class="kpi"><span>跳出率</span><strong>32%</strong><em>示例</em></article>
    <article class="kpi"><span>平均停留</span><strong>1分48秒</strong><em>示例</em></article>
  </div>
  <div class="grid-2">
    <section class="card"><h2>访客来源</h2>${SOURCES.map(([name, value]) => `<div class="source"><span>${name}</span><div class="hbar"><span style="width:${value}%"></span></div><b>${value}%</b></div>`).join("")}</section>
    <section class="card"><h2>地域分布</h2>${REGIONS.map(([name, value]) => `<div class="rank"><span>${esc(name)}</span><b>${value}</b></div>`).join("")}</section>
  </div>
  <div class="grid-main">
    <section class="card"><h2>搜索词</h2><div class="table-wrap"><table><thead><tr><th>词</th><th>次数</th><th>占比</th></tr></thead><tbody>${QUERIES.map((row) => `<tr><td>${esc(row[0])}</td><td>${row[1]}</td><td>${esc(row[2])}</td></tr>`).join("")}</tbody></table></div></section>
    <section class="card"><h2>实时访客</h2><div class="table-wrap"><table><thead><tr><th>时间</th><th>城市</th><th>页面</th><th>停留</th></tr></thead><tbody data-region="live">${liveRows()}</tbody></table></div></section>
  </div>`;
}

function approvalsPage() {
  regionRenderer = null;
  const rows = Store.approvals().filter((item) => ui.approvalTab === "全部" || item.kind === ui.approvalTab);
  return `<div class="page-head"><div><h1>审批</h1><p class="sub">报销和请假走同一条四步流程。</p></div>
    <div class="tabs">${["全部", "报销", "请假"].map((tab) => `<button class="btn ${ui.approvalTab === tab ? "on" : ""}" type="button" data-action="approval-tab" data-tab="${tab}">${tab}</button>`).join("")}</div>
  </div>
  <section class="card"><div class="table-wrap"><table><thead><tr><th>类型</th><th>标题</th><th>申请人</th><th>金额</th><th>状态</th><th>当前步骤</th><th></th></tr></thead><tbody>
  ${rows.map((item) => `<tr><td>${esc(item.kind)}</td><td>${esc(item.title)}</td><td>${esc(item.applicant)}</td><td>${item.amount ? money(item.amount) : "—"}</td><td>${pillStatus(item.status)}</td><td>${esc(APPROVAL_STEPS[item.step] || "")}</td><td><a class="btn small" href="#/approvals/${esc(item.id)}">处理</a></td></tr>`).join("") || `<tr><td colspan="7"><div class="empty">没有单据</div></td></tr>`}
  </tbody></table></div></section>`;
}

function pillStatus(status) {
  const cls = status === "已通过" ? "done" : status === "已驳回" ? "refund" : "ship";
  return `<span class="pill ${cls}">${esc(status)}</span>`;
}

function approvalDetail(id) {
  regionRenderer = null;
  const item = Store.approval(id);
  if (!item) return `<div class="empty">没有这张单据。</div>`;
  const locked = item.status !== "审批中";
  return `<div class="page-head"><div><h1>${esc(item.title)}</h1><p class="sub">${esc(item.kind)} · ${esc(item.applicant)} · ${esc(item.time)}</p></div><a class="btn" href="#/approvals">返回</a></div>
  <div class="steps">${APPROVAL_STEPS.map((step, index) => `<div class="step ${item.step === index && item.status === "审批中" ? "on" : ""} ${item.step > index || item.status === "已通过" ? "done" : ""}">${esc(step)}</div>`).join("")}</div>
  <div class="detail-grid">
    <section class="card"><h2>申请内容</h2><div class="kv"><span>金额</span><b>${item.amount ? money(item.amount) : "不涉及金额"}</b><span>事由</span><b>${esc(item.reason)}</b><span>状态</span><b>${pillStatus(item.status)}</b><span>意见</span><b>${esc(item.comment || "还没有审批意见")}</b></div>
      <form class="form" data-form="approval" style="margin-top:16px">
        <input type="hidden" name="id" value="${esc(item.id)}">
        <label>审批意见<textarea name="comment" ${locked ? "disabled" : ""}>${esc(item.comment)}</textarea></label>
        <div class="actions"><button class="btn primary" type="submit" name="decision" value="pass" ${locked ? "disabled" : ""}>通过并进入下一步</button><button class="btn danger" type="submit" name="decision" value="reject" ${locked ? "disabled" : ""}>驳回</button></div>
      </form>
    </section>
    <section class="card"><h2>说明</h2><p>通过后进入下一环节。财务复核通过即完成。驳回会停在当前环节。</p></section>
  </div>`;
}

function tasksPage() {
  regionRenderer = null;
  const columns = [["todo", "待处理"], ["doing", "进行中"], ["done", "已完成"]];
  const board = `<div class="board">${columns.map(([key, label]) => `<div class="column" data-drop="${key}"><h3>${label}</h3>${Store.tasks().filter((task) => task.status === key).map((task) => `<article class="task" draggable="true" data-task="${esc(task.id)}"><strong>${esc(task.title)}</strong><p>${esc(task.owner)} · ${esc(task.start.slice(5))} 至 ${esc(task.end.slice(5))}</p>${taskMove(task)}</article>`).join("") || `<div class="empty">拖到这里，或从其他列移入</div>`}</div>`).join("")}</div>`;
  const gantt = ganttView();
  return `<div class="page-head"><div><h1>任务</h1><p class="sub">看板可以拖拽，也可以点按钮移动。甘特范围是 11 月 24 日到 30 日。</p></div>
    <div class="tabs"><button class="btn ${ui.taskView === "board" ? "on" : ""}" type="button" data-action="task-view" data-view="board">看板</button><button class="btn ${ui.taskView === "gantt" ? "on" : ""}" type="button" data-action="task-view" data-view="gantt">甘特图</button></div>
  </div>${ui.taskView === "board" ? board : gantt}`;
}

function taskMove(task) {
  if (task.status === "todo") return `<button class="btn small" type="button" data-action="move-task" data-id="${esc(task.id)}" data-to="doing">开始</button>`;
  if (task.status === "doing") return `<button class="btn small" type="button" data-action="move-task" data-id="${esc(task.id)}" data-to="done">完成</button>`;
  return `<button class="btn small" type="button" data-action="move-task" data-id="${esc(task.id)}" data-to="todo">重开</button>`;
}

function ganttView() {
  const origin = new Date("2026-11-24T00:00:00");
  const days = ["11/24", "11/25", "11/26", "11/27", "11/28", "11/29", "11/30"];
  const index = (date) => Math.round((new Date(date + "T00:00:00") - origin) / 86400000);
  const rows = Store.tasks().map((task) => {
    const start = Math.max(0, index(task.start));
    const end = Math.min(6, index(task.end));
    const left = (start / 7) * 100;
    const width = ((end - start + 1) / 7) * 100;
    return `<div class="gantt-row"><div>${esc(task.title)}<div class="sub">${esc(task.owner)}</div></div><div class="track"><div class="bar-abs" style="left:${left}%;width:${width}%"></div></div></div>`;
  }).join("");
  return `<section class="card"><div class="gantt-head"><span>任务</span><div class="days">${days.map((day) => `<span>${day}</span>`).join("")}</div></div>${rows}</section>`;
}

function messagesPage(id) {
  regionRenderer = null;
  if (id) {
    ui.msgId = id;
    Store.readMessage(id);
  }
  if (!ui.msgId && Store.messages()[0]) ui.msgId = Store.messages()[0].id;
  const current = Store.messages().find((item) => item.id === ui.msgId) || Store.messages()[0];
  return `<div class="page-head"><div><h1>消息</h1><p class="sub">未读会显示在顶栏。点开后记为已读。</p></div><button class="btn" type="button" data-action="read-all">全部已读</button></div>
  <div class="split">
    <div class="msg-list">${Store.messages().map((msg) => `<button class="msg ${msg.id === current.id ? "on" : ""} ${msg.read ? "" : "unread"}" type="button" data-action="open-msg" data-id="${esc(msg.id)}"><strong>${esc(msg.title)}</strong><br><small>${esc(msg.type)} · ${esc(msg.time)}</small></button>`).join("")}</div>
    <section class="card"><h2>${esc(current.title)}</h2><p class="sub">${esc(current.type)} · ${esc(current.time)}</p><p style="margin-top:16px">${esc(current.body)}</p></section>
  </div>`;
}

function permissionsPage() {
  regionRenderer = null;
  const role = Store.roles().find((item) => item.id === ui.roleId) || Store.roles()[0];
  const inside = new Set(role.users);
  const available = Store.staff().filter((person) => !inside.has(person.id));
  const chosen = Store.staff().filter((person) => inside.has(person.id));
  const personBtn = (person) => `<button class="person ${ui.pick === person.id ? "on" : ""}" type="button" data-action="pick-user" data-id="${esc(person.id)}">${esc(person.name)}<div class="sub">${esc(person.title)}</div></button>`;
  return `<div class="page-head"><div><h1>权限</h1><p class="sub">左侧选角色，中间勾选功能，下方用穿梭框调整成员。</p></div></div>
  <div class="perm">
    <div>${Store.roles().map((item) => `<button class="role ${item.id === role.id ? "on" : ""}" type="button" data-action="pick-role" data-id="${esc(item.id)}"><strong>${esc(item.name)}</strong><div class="sub">${esc(item.desc)}</div></button>`).join("")}</div>
    <section class="card">
      <h2>${esc(role.name)}</h2>
      <div class="checks">${PERMS.map(([key, label]) => `<label><input type="checkbox" data-perm="${key}" ${role.perms.includes(key) ? "checked" : ""}>${label}</label>`).join("")}</div>
      <div class="xfer">
        <div class="xfer-col"><h3>未加入</h3>${available.map(personBtn).join("") || `<div class="empty">都已加入</div>`}</div>
        <div class="xfer-actions"><button class="btn" type="button" data-action="xfer-in">加入 ›</button><button class="btn" type="button" data-action="xfer-out">‹ 移出</button></div>
        <div class="xfer-col"><h3>角色成员</h3>${chosen.map(personBtn).join("") || `<div class="empty">还没有成员</div>`}</div>
      </div>
    </section>
  </div>`;
}

function logsTable() {
  const rows = Store.logs().filter((item) => {
    if (ui.logTab !== "全部" && item.action !== ui.logTab) return false;
    const keyword = ui.logQ.trim();
    if (keyword && ![item.user, item.detail, item.action].some((text) => text.includes(keyword))) return false;
    return true;
  });
  ui.logPage = clampPage(ui.logPage, rows.length);
  const pageRows = rows.slice((ui.logPage - 1) * PAGE_SIZE, ui.logPage * PAGE_SIZE);
  const body = pageRows.length ? pageRows.map((item) => `<tr><td>${esc(item.time)}</td><td>${esc(item.user)}</td><td>${esc(item.action)}</td><td>${esc(item.detail)}</td></tr>`).join("") : `<tr><td colspan="4"><div class="empty">没有日志</div></td></tr>`;
  return `<div class="table-wrap"><table><thead><tr><th>时间</th><th>人员</th><th>类型</th><th>内容</th></tr></thead><tbody>${body}</tbody></table></div>${pager(rows.length, ui.logPage, "log-page")}`;
}

function logsPage() {
  regionRenderer = logsTable;
  const tabs = ["全部", "登录", "订单", "商品", "审批", "任务", "权限", "消息"];
  return `<div class="page-head"><div><h1>日志</h1><p class="sub">登录和关键操作会写在这里。</p></div></div>
  <div class="toolbar"><input class="grow" data-quick="logQ" placeholder="人员、类型或内容" value="${esc(ui.logQ)}">
    <select data-quick="logTab">${tabs.map((tab) => `<option ${ui.logTab === tab ? "selected" : ""}>${tab}</option>`).join("")}</select>
  </div>
  <section class="card" data-region="list">${logsTable()}</section>`;
}

const TITLES = {
  dashboard: "工作台",
  orders: "订单",
  products: "商品",
  customers: "客户",
  analytics: "数据分析",
  approvals: "审批",
  tasks: "任务",
  messages: "消息",
  permissions: "权限",
  logs: "日志",
};

function view(route) {
  if (route.name === "dashboard") return dashboard();
  if (route.name === "orders") return route.id ? orderDetail(route.id) : ordersPage();
  if (route.name === "products") {
    if (route.id === "new") return productForm("");
    if (route.id === "edit") return productForm(route.extra);
    return productsPage();
  }
  if (route.name === "customers") return customersPage();
  if (route.name === "analytics") return analyticsPage();
  if (route.name === "approvals") return route.id ? approvalDetail(route.id) : approvalsPage();
  if (route.name === "tasks") return tasksPage();
  if (route.name === "messages") return messagesPage(route.id);
  if (route.name === "permissions") return permissionsPage();
  if (route.name === "logs") return logsPage();
  return `<div class="empty">没有这个页面。</div>`;
}

const GUIDE = [
  ["工作台", "先看今天的下单人数、成交额和最新订单。这些数字会跟着你改订单一起变。"],
  ["订单筛选", "订单页可以按状态、客户、日期和金额筛选，筛完会留下条件标签，也能关掉不需要的列。"],
  ["权限穿梭", "权限页给角色勾功能，再用中间的按钮把成员加进角色或移出去。"],
];

function openGuide() {
  guideStep = 0;
  paintGuide();
}

function paintGuide() {
  const [title, text] = GUIDE[guideStep];
  openModal(`<div class="mask"><div class="dialog" role="dialog">
    <h3>新手引导</h3>
    <div class="guide-steps">${GUIDE.map((_, index) => `<i class="${index === guideStep ? "on" : ""}"></i>`).join("")}</div>
    <h2 style="font-size:20px;margin-bottom:8px">${esc(title)}</h2>
    <p>${esc(text)}</p>
    <div class="row-end">
      <button class="btn ghost" type="button" data-action="skip-guide">跳过</button>
      ${guideStep ? `<button class="btn" type="button" data-action="guide-prev">上一步</button>` : ""}
      <button class="btn primary" type="button" data-action="guide-next">${guideStep === GUIDE.length - 1 ? "完成" : "下一步"}</button>
    </div>
  </div></div>`);
}

function render() {
  stopLive();
  ui.bell = false;
  const route = parseRoute();
  const app = document.getElementById("app");
  if (!Store.session()) {
    if (route.name !== "login") {
      location.hash = "#/login";
      return;
    }
    app.innerHTML = loginView();
    return;
  }
  if (route.name === "login") {
    location.hash = "#/dashboard";
    return;
  }
  app.innerHTML = shell(TITLES[route.name] || "页面", view(route));
  if (route.name === "analytics") startLive();
  if (wantGuide) {
    wantGuide = false;
    openGuide();
  }
}

function setOrderStatus(id, status, extra) {
  const order = Store.order(id);
  if (!order) return;
  Store.updateOrder(id, { status, ...extra });
  Store.addLog("订单", `${id} 改为${status}`);
  toast(`订单已改为${status}`);
  render();
}

function onClick(event) {
  if (event.target.classList && event.target.classList.contains("mask")) {
    closeModal();
    return;
  }
  const el = event.target.closest("[data-action]");
  if (!el) {
    if ((ui.bell || ui.user) && !event.target.closest(".pop")) {
      ui.bell = false;
      ui.user = false;
      render();
    }
    return;
  }
  const action = el.dataset.action;
  const id = el.dataset.id;
  if (action === "close-modal") return closeModal();
  if (action === "confirm-yes") {
    const fn = pendingConfirm;
    pendingConfirm = null;
    closeModal();
    if (fn) fn();
    return;
  }
  if (action === "toggle-bell") {
    ui.user = false;
    ui.bell = !ui.bell;
    const route = parseRoute();
    document.getElementById("app").innerHTML = shell(TITLES[route.name] || "页面", view(route));
    return;
  }
  if (action === "toggle-user") {
    ui.bell = false;
    ui.user = !ui.user;
    const route = parseRoute();
    document.getElementById("app").innerHTML = shell(TITLES[route.name] || "页面", view(route));
    return;
  }
  if (action === "logout") {
    Store.addLog("登录", "退出登录");
    Store.clearSession();
    go("#/login");
    return;
  }
  if (action === "open-guide") return openGuide();
  if (action === "skip-guide" || (action === "guide-next" && guideStep === GUIDE.length - 1)) {
    Store.setGuideSeen();
    closeModal();
    return;
  }
  if (action === "guide-next") { guideStep += 1; paintGuide(); return; }
  if (action === "guide-prev") { guideStep -= 1; paintGuide(); return; }
  if (action === "reset-demo") {
    confirmBox("恢复初始演示数据？你改过的订单、商品和权限会回到起点。", "恢复", () => {
      Store.reset();
      toast("已恢复演示数据");
      go("#/dashboard");
    });
    return;
  }
  if (action === "apply-adv") {
    ui.minAmount = document.getElementById("minAmount").value;
    ui.maxAmount = document.getElementById("maxAmount").value;
    ui.page = 1;
    refreshRegion();
    toast("已应用金额条件");
    return;
  }
  if (action === "clear-filter") {
    const key = el.dataset.key;
    if (key === "date") { ui.dateFrom = ""; ui.dateTo = ""; }
    else if (key === "amount") { ui.minAmount = ""; ui.maxAmount = ""; }
    else ui[key] = "";
    ui.page = 1;
    render();
    return;
  }
  if (action === "order-page") { ui.page = Number(el.dataset.page); refreshRegion(); return; }
  if (action === "product-page") { ui.productPage = Number(el.dataset.page); refreshRegion(); return; }
  if (action === "customer-page") { ui.customerPage = Number(el.dataset.page); refreshRegion(); return; }
  if (action === "log-page") { ui.logPage = Number(el.dataset.page); refreshRegion(); return; }
  if (action === "mark-paid") return setOrderStatus(id, "待发货");
  if (action === "open-ship") {
    openModal(`<div class="mask"><form class="dialog form" data-form="ship" role="dialog">
      <h3>填写运单</h3>
      <input type="hidden" name="id" value="${esc(id)}">
      <label>运单号<input name="tracking" required placeholder="例如 SF1042983312"></label>
      <div class="row-end"><button class="btn ghost" type="button" data-action="close-modal">取消</button><button class="btn primary" type="submit">确认发货</button></div>
    </form></div>`);
    return;
  }
  if (action === "complete-order") return setOrderStatus(id, "已完成");
  if (action === "refund-order") {
    confirmBox("确认把这张订单改为退款中？", "确认退款", () => setOrderStatus(id, "退款中"));
    return;
  }
  if (action === "toggle-product") {
    const product = Store.product(id);
    if (!product) return;
    product.status = product.status === "在售" ? "下架" : "在售";
    Store.saveProduct(product);
    Store.addLog("商品", `${product.name}已${product.status}`);
    toast(`${product.name}已${product.status}`);
    refreshRegion();
    return;
  }
  if (action === "approval-tab") { ui.approvalTab = el.dataset.tab; render(); return; }
  if (action === "task-view") { ui.taskView = el.dataset.view; render(); return; }
  if (action === "move-task") {
    Store.moveTask(id, el.dataset.to);
    Store.addLog("任务", `${id} 移动到${el.dataset.to}`);
    toast("任务已更新");
    render();
    return;
  }
  if (action === "open-msg") {
    ui.msgId = id;
    Store.readMessage(id);
    go("#/messages/" + id);
    return;
  }
  if (action === "read-all") {
    Store.readAll();
    Store.addLog("消息", "全部标为已读");
    toast("已全部标为已读");
    render();
    return;
  }
  if (action === "pick-role") { ui.roleId = id; ui.pick = ""; render(); return; }
  if (action === "pick-user") { ui.pick = id; render(); return; }
  if (action === "xfer-in" || action === "xfer-out") {
    const role = Store.roles().find((item) => item.id === ui.roleId);
    if (!role || !ui.pick) { toast("先点一个成员"); return; }
    const has = role.users.includes(ui.pick);
    if (action === "xfer-in" && !has) role.users.push(ui.pick);
    if (action === "xfer-out" && has) role.users = role.users.filter((item) => item !== ui.pick);
    Store.updateRole(role.id, { users: role.users });
    const person = Store.staff().find((item) => item.id === ui.pick);
    Store.addLog("权限", `${person ? person.name : ui.pick}${action === "xfer-in" ? "加入" : "移出"}${role.name}`);
    toast("成员已更新");
    render();
  }
}

function onInput(event) {
  const el = event.target;
  if (el.dataset.quick) {
    ui[el.dataset.quick] = el.value;
    if (el.dataset.quick === "q" || el.dataset.quick === "status" || el.dataset.quick === "ctype" || el.dataset.quick === "dateFrom" || el.dataset.quick === "dateTo") ui.page = 1;
    if (el.dataset.quick === "productQ") ui.productPage = 1;
    if (el.dataset.quick === "customerQ" || el.dataset.quick === "customerLevel") ui.customerPage = 1;
    if (el.dataset.quick === "logQ" || el.dataset.quick === "logTab") ui.logPage = 1;
    refreshRegion();
  }
  if (el.dataset.col) {
    ui.cols[el.dataset.col] = el.checked;
    refreshRegion();
  }
  if (el.dataset.perm) {
    const role = Store.roles().find((item) => item.id === ui.roleId);
    if (!role) return;
    const key = el.dataset.perm;
    role.perms = el.checked ? [...new Set([...role.perms, key])] : role.perms.filter((item) => item !== key);
    Store.updateRole(role.id, { perms: role.perms });
  }
}

function onSubmit(event) {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;
  event.preventDefault();
  const data = new FormData(form);
  if (form.dataset.form === "login") {
    const account = String(data.get("account") || "").trim();
    const password = String(data.get("password") || "");
    if (!account || !password) {
      document.getElementById("login-error").textContent = "请填写账号和密码";
      return;
    }
    if (account === "admin" && password === "123456") {
      Store.setSession({ name: "林知夏", account: "admin", title: "超级管理员" });
      Store.addLog("登录", "登录成功");
      wantGuide = !Store.guideSeen();
      go("#/dashboard");
      return;
    }
    Store.addLog("登录", "登录失败：" + account);
    document.getElementById("login-error").textContent = "账号或密码不正确";
    return;
  }
  if (form.dataset.form === "search") {
    ui.q = String(data.get("q") || "");
    ui.page = 1;
    go("#/orders");
    return;
  }
  if (form.dataset.form === "product") {
    const price = Number(data.get("price"));
    const stock = Number(data.get("stock"));
    if (!data.get("name") || !data.get("sku") || Number.isNaN(price) || price < 0 || Number.isNaN(stock) || stock < 0) {
      toast("请检查名称、价格和库存");
      return;
    }
    const payload = {
      id: String(data.get("id") || ""),
      name: String(data.get("name")).trim(),
      sku: String(data.get("sku")).trim(),
      category: String(data.get("category")),
      price,
      stock,
      status: String(data.get("status")),
      desc: String(data.get("desc") || "").trim(),
    };
    Store.saveProduct(payload);
    Store.addLog("商品", `${payload.id ? "更新" : "新建"}商品 ${payload.name}`);
    toast("商品已保存");
    go("#/products");
    return;
  }
  if (form.dataset.form === "ship") {
    const tracking = String(data.get("tracking") || "").trim();
    if (!tracking) return;
    setOrderStatus(String(data.get("id")), "已发货", { tracking });
    closeModal();
    return;
  }
  if (form.dataset.form === "approval") {
    const item = Store.approval(String(data.get("id")));
    if (!item || item.status !== "审批中") return;
    const decision = event.submitter ? event.submitter.value : "pass";
    const comment = String(data.get("comment") || "").trim();
    if (decision === "reject") {
      Store.updateApproval(item.id, { status: "已驳回", comment: comment || "驳回" });
      Store.addLog("审批", `${item.title} 已驳回`);
      toast("已驳回");
    } else {
      const step = Math.min(item.step + 1, APPROVAL_STEPS.length - 1);
      const status = step >= APPROVAL_STEPS.length - 1 ? "已通过" : "审批中";
      Store.updateApproval(item.id, { step, status, comment: comment || item.comment });
      Store.addLog("审批", `${item.title} 通过至${APPROVAL_STEPS[step]}`);
      toast(status === "已通过" ? "审批已完成" : "已进入下一步");
    }
    render();
  }
}

document.addEventListener("click", onClick);
document.addEventListener("input", onInput);
document.addEventListener("change", onInput);
document.addEventListener("submit", onSubmit);
document.addEventListener("dragstart", (event) => {
  const card = event.target.closest("[data-task]");
  if (!card || !event.dataTransfer) return;
  event.dataTransfer.setData("text/plain", card.dataset.task);
});
document.addEventListener("dragover", (event) => {
  if (event.target.closest("[data-drop]")) event.preventDefault();
});
document.addEventListener("drop", (event) => {
  const column = event.target.closest("[data-drop]");
  if (!column || !event.dataTransfer) return;
  event.preventDefault();
  const id = event.dataTransfer.getData("text/plain");
  Store.moveTask(id, column.dataset.drop);
  Store.addLog("任务", `${id} 拖到${column.dataset.drop}`);
  toast("任务已更新");
  render();
});

window.addEventListener("hashchange", render);
if (!location.hash) location.hash = Store.session() ? "#/dashboard" : "#/login";
else render();

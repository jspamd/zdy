const Store = (() => {
  const KEY = "zhiheng-admin-v1";

  function todayStr() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  function nowStr() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, "0");
    return `${todayStr()} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  function seed() {
    const day = "2026-11-28";
    return {
      session: null,
      guideSeen: false,
      orders: [
        order("DD20261128018", "苏晚", "会员", "待发货", `${day} 09:24`, "138****2210", "杭州市西湖区曙光路 18 号", "微信支付", "", [
          { name: "手冲咖啡豆", spec: "250g", price: 84, qty: 2 },
        ]),
        order("DD20261128021", "何清", "新客", "待支付", `${day} 10:02`, "159****8831", "宁波市鄞州区中山路 90 号", "支付宝", "", [
          { name: "云南普洱茶饼", spec: "357g", price: 128, qty: 1 },
        ]),
        order("DD20261128007", "马力", "企业", "已发货", `${day} 08:11`, "186****4402", "深圳市南山区科技园 2 栋", "对公转账", "SF1042983312", [
          { name: "无线充电器", spec: "15W", price: 149, qty: 3 },
        ]),
        order("DD20261128032", "苏晚", "会员", "已完成", `${day} 11:40`, "138****2210", "杭州市西湖区曙光路 18 号", "微信支付", "YT883120045", [
          { name: "陶瓷马克杯", spec: "雾蓝", price: 59, qty: 1 },
        ]),
        order("DD20261128041", "梁秋", "会员", "待发货", `${day} 13:05`, "137****6628", "南京市鼓楼区云南路 12 号", "微信支付", "", [
          { name: "亚麻托特包", spec: "原色", price: 219, qty: 1 },
        ]),
        order("DD20261127016", "周凯", "新客", "退款中", "2026-11-27 16:18", "150****2294", "成都市武侯区桐梓林北路 6 号", "支付宝", "JD00918227", [
          { name: "运动护膝", spec: "L", price: 96, qty: 2 },
        ]),
        order("DD20261126009", "苏晚", "会员", "已完成", "2026-11-26 19:02", "138****2210", "杭州市西湖区曙光路 18 号", "微信支付", "YT883009121", [
          { name: "香薰蜡烛", spec: "雪松", price: 68, qty: 1 },
        ]),
        order("DD20261125044", "丁一", "企业", "已关闭", "2026-11-25 11:26", "131****7780", "武汉市武昌区中北路 88 号", "对公转账", "", [
          { name: "儿童绘本套装", spec: "4 册", price: 45, qty: 4 },
        ]),
        order("DD20261120003", "何清", "新客", "已完成", "2026-11-20 15:44", "159****8831", "宁波市鄞州区中山路 90 号", "支付宝", "YT772100883", [
          { name: "手冲咖啡豆", spec: "250g", price: 84, qty: 1 },
        ]),
        order("DD20261122028", "马力", "企业", "已发货", "2026-11-22 09:15", "186****4402", "深圳市南山区科技园 2 栋", "对公转账", "SF1041109283", [
          { name: "云南普洱茶饼", spec: "357g", price: 128, qty: 2 },
        ]),
        order("DD20261118012", "梁秋", "会员", "已完成", "2026-11-18 20:31", "137****6628", "南京市鼓楼区云南路 12 号", "微信支付", "YT661290004", [
          { name: "无线充电器", spec: "15W", price: 149, qty: 1 },
        ]),
        order("DD20261128055", "周凯", "新客", "待支付", `${day} 14:12`, "150****2294", "成都市武侯区桐梓林北路 6 号", "支付宝", "", [
          { name: "陶瓷马克杯", spec: "米白", price: 59, qty: 2 },
        ]),
      ],
      products: [
        product("SP001", "手冲咖啡豆", "CF-250", "食品", 84, 126, "在售", "埃塞俄比亚日晒，中浅烘，适合手冲。"),
        product("SP002", "云南普洱茶饼", "TEA-357", "食品", 128, 54, "在售", "易武山头春茶，357 克饼。"),
        product("SP003", "亚麻托特包", "BAG-LIN", "服饰", 219, 18, "在售", "水洗亚麻，可放 14 寸电脑。"),
        product("SP004", "陶瓷马克杯", "CUP-02", "家居", 59, 240, "在售", "雾面釉，容量 320ml。"),
        product("SP005", "无线充电器", "CHG-15", "数码", 149, 76, "在售", "15W 磁吸，兼容主流机型。"),
        product("SP006", "儿童绘本套装", "BK-KID", "图书", 45, 33, "在售", "睡前故事四册，3–6 岁。"),
        product("SP007", "运动护膝", "SPT-KN", "运动", 96, 12, "在售", "双侧弹簧支撑，跑步可用。"),
        product("SP008", "香薰蜡烛", "HM-CD", "家居", 68, 8, "在售", "雪松与柑橘，燃烧约 28 小时。"),
      ],
      customers: [
        customer("苏晚", "会员", "138****2210", "2025-04-12"),
        customer("何清", "新客", "159****8831", day),
        customer("马力", "企业", "186****4402", "2024-11-02"),
        customer("梁秋", "会员", "137****6628", "2025-08-19"),
        customer("周凯", "新客", "150****2294", "2026-11-27"),
        customer("丁一", "企业", "131****7780", day),
      ],
      messages: [
        { id: "m1", type: "订单", title: "有 2 笔订单待发货", body: "苏晚的咖啡豆、梁秋的托特包仍在待发货。超时未发会影响店铺时效。", time: `${day} 13:10`, read: false },
        { id: "m2", type: "审批", title: "差旅报销待你处理", body: "周予安提交了 11 月客户拜访差旅，金额 ¥1,860，当前停在主管审批。", time: `${day} 09:40`, read: false },
        { id: "m3", type: "库存", title: "香薰蜡烛库存偏低", body: "香薰蜡烛剩余 8 件，低于预警值 20。建议补货或暂时下架。", time: `${day} 08:05`, read: false },
        { id: "m4", type: "系统", title: "权限审计将在周五开始", body: "任务「权限审计」排在 11 月 26 日至 30 日，请提前导出角色清单。", time: "2026-11-27 18:22", read: true },
        { id: "m5", type: "订单", title: "周凯的护膝进入退款", body: "订单 DD20261127016 买家已申请退款，原因是尺码不合适。", time: "2026-11-27 16:20", read: true },
      ],
      roles: [
        { id: "r1", name: "超级管理员", desc: "全部功能", perms: ["dashboard", "order", "product", "customer", "analytics", "approval", "task", "message", "permission", "log"], users: ["u1"] },
        { id: "r2", name: "运营", desc: "商品、订单与客户", perms: ["dashboard", "order", "product", "customer", "analytics", "message"], users: ["u2"] },
        { id: "r3", name: "客服", desc: "订单与消息", perms: ["dashboard", "order", "message"], users: ["u3"] },
        { id: "r4", name: "财务", desc: "审批与数据", perms: ["dashboard", "approval", "analytics", "log"], users: [] },
      ],
      staff: [
        { id: "u1", name: "林知夏", title: "超级管理员" },
        { id: "u2", name: "周予安", title: "运营" },
        { id: "u3", name: "陈小满", title: "客服" },
        { id: "u4", name: "赵北辰", title: "数据分析" },
        { id: "u5", name: "吴清和", title: "仓储" },
      ],
      approvals: [
        { id: "a1", kind: "报销", title: "11月客户拜访差旅", applicant: "周予安", amount: 1860, status: "审批中", step: 1, reason: "杭州客户两日拜访，含高铁与两晚住宿。", time: "2026-11-27 09:20", comment: "" },
        { id: "a2", kind: "报销", title: "门店陈列物料", applicant: "陈小满", amount: 640, status: "审批中", step: 2, reason: "海报、价签和桌卡补印。", time: "2026-11-26 14:08", comment: "主管已同意，待财务复核。" },
        { id: "a3", kind: "请假", title: "年假 2 天", applicant: "赵北辰", amount: 0, status: "审批中", step: 1, reason: "11 月 30 日至 12 月 1 日处理家事。", time: `${day} 08:30`, comment: "" },
        { id: "a4", kind: "报销", title: "加班夜宵", applicant: "吴清和", amount: 86, status: "已通过", step: 3, reason: "大促夜盘点后的用餐。", time: "2026-11-21 22:10", comment: "票据齐全。" },
        { id: "a5", kind: "请假", title: "事假 0.5 天", applicant: "周予安", amount: 0, status: "已驳回", step: 1, reason: "当天下午就医。", time: "2026-11-19 10:12", comment: "当天排班已满，请改期。" },
      ],
      tasks: [
        { id: "t1", title: "首页活动位改版", owner: "周予安", status: "doing", start: "2026-11-24", end: "2026-11-27" },
        { id: "t2", title: "订单导出修复", owner: "陈小满", status: "done", start: "2026-11-25", end: "2026-11-26" },
        { id: "t3", title: "权限审计", owner: "林知夏", status: "todo", start: "2026-11-26", end: "2026-11-30" },
        { id: "t4", title: "大促数据看板", owner: "赵北辰", status: "doing", start: "2026-11-27", end: "2026-11-30" },
        { id: "t5", title: "客服话术更新", owner: "吴清和", status: "todo", start: "2026-11-28", end: "2026-11-29" },
      ],
      logs: [
        { id: "L1", user: "林知夏", action: "登录", detail: "登录成功", time: `${day} 08:01` },
        { id: "L2", user: "周予安", action: "商品", detail: "调整香薰蜡烛库存预警", time: `${day} 08:04` },
        { id: "L3", user: "陈小满", action: "订单", detail: "查看退款单 DD20261127016", time: "2026-11-27 16:28" },
        { id: "L4", user: "赵北辰", action: "数据", detail: "导出近 7 日访客来源", time: "2026-11-27 11:16" },
        { id: "L5", user: "林知夏", action: "权限", detail: "新建财务角色", time: "2026-11-26 17:40" },
        { id: "L6", user: "吴清和", action: "登录", detail: "登录成功", time: "2026-11-26 09:02" },
      ],
    };
  }

  function order(id, user, customerType, status, time, phone, address, pay, tracking, items) {
    const amount = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    return { id, user, customerType, status, time, phone, address, pay, tracking, items, amount, note: "" };
  }

  function product(id, name, sku, category, price, stock, status, desc) {
    return { id, name, sku, category, price, stock, status, desc };
  }

  function customer(name, level, phone, joined) {
    return { id: "C" + phone.slice(-4), name, level, phone, joined };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return seed();
      const data = JSON.parse(raw);
      if (!data || !Array.isArray(data.orders) || !Array.isArray(data.products)) return seed();
      return data;
    } catch (err) {
      return seed();
    }
  }

  let db = load();

  function save() {
    localStorage.setItem(KEY, JSON.stringify(db));
  }

  function addLog(action, detail) {
    db.logs.unshift({
      id: "L" + Date.now(),
      user: db.session ? db.session.name : "访客",
      action,
      detail,
      time: nowStr(),
    });
    save();
  }

  return {
    todayStr,
    nowStr,
    save,
    addLog,
    reset() {
      const session = db.session;
      const guideSeen = db.guideSeen;
      db = seed();
      db.session = session;
      db.guideSeen = guideSeen;
      save();
    },
    session() { return db.session; },
    setSession(session) { db.session = session; save(); },
    clearSession() { db.session = null; save(); },
    guideSeen() { return !!db.guideSeen; },
    setGuideSeen() { db.guideSeen = true; save(); },
    orders() { return db.orders; },
    order(id) { return db.orders.find((item) => item.id === id); },
    updateOrder(id, patch) {
      const item = db.orders.find((row) => row.id === id);
      if (!item) return;
      Object.assign(item, patch);
      save();
    },
    products() { return db.products; },
    product(id) { return db.products.find((item) => item.id === id); },
    saveProduct(input) {
      if (input.id) {
        const item = db.products.find((row) => row.id === input.id);
        if (item) Object.assign(item, input);
      } else {
        const n = db.products.length + 1;
        db.products.unshift({ ...input, id: "SP" + String(n).padStart(3, "0") });
      }
      save();
    },
    customers() { return db.customers; },
    messages() { return db.messages; },
    unreadCount() { return db.messages.filter((item) => !item.read).length; },
    readMessage(id) {
      const item = db.messages.find((row) => row.id === id);
      if (item && !item.read) {
        item.read = true;
        save();
      }
    },
    readAll() {
      db.messages.forEach((item) => { item.read = true; });
      save();
    },
    roles() { return db.roles; },
    staff() { return db.staff; },
    updateRole(id, patch) {
      const role = db.roles.find((item) => item.id === id);
      if (!role) return;
      Object.assign(role, patch);
      save();
    },
    approvals() { return db.approvals; },
    approval(id) { return db.approvals.find((item) => item.id === id); },
    updateApproval(id, patch) {
      const item = db.approvals.find((row) => row.id === id);
      if (!item) return;
      Object.assign(item, patch);
      save();
    },
    tasks() { return db.tasks; },
    moveTask(id, status) {
      const task = db.tasks.find((item) => item.id === id);
      if (!task) return;
      task.status = status;
      save();
    },
    logs() { return db.logs; },
  };
})();

const PERMS = [
  ["dashboard", "工作台"],
  ["order", "订单"],
  ["product", "商品"],
  ["customer", "客户"],
  ["analytics", "数据分析"],
  ["approval", "审批"],
  ["task", "任务"],
  ["message", "消息"],
  ["permission", "权限配置"],
  ["log", "日志"],
];

const APPROVAL_STEPS = ["提交", "主管审批", "财务复核", "完成"];

const MONTHS = ["6月", "7月", "8月", "9月", "10月", "11月"];
const MONTH_ORDERS = [132, 158, 149, 206, 188, 236];
const MONTH_VISITS = [860, 910, 1040, 1210, 1330, 1480];

const SOURCES = [
  ["直接访问", 36],
  ["搜索引擎", 28],
  ["社交分享", 18],
  ["付费广告", 12],
  ["其他", 6],
];

const REGIONS = [
  ["浙江", 428],
  ["广东", 356],
  ["江苏", 301],
  ["北京", 188],
  ["四川", 142],
  ["湖北", 96],
];

const QUERIES = [
  ["咖啡豆", 186, "8.4%"],
  ["普洱茶饼", 142, "6.1%"],
  ["托特包", 97, "5.2%"],
  ["马克杯", 88, "4.4%"],
  ["无线充", 73, "3.9%"],
];

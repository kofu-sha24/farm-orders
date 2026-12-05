import { addDays, daysBetween } from "./dates";
import { DEMO_TODAY, PRODUCTS } from "./demo-data";
import type {
  CatalogEntry,
  Customer,
  Destination,
  Issuer,
  Order,
  OrdersState,
  Payment,
  Pricing,
  Product,
  Region,
  ShipStatus,
  Temp,
} from "./types";
import { ALL_STATUSES, PAYMENT_FLOW } from "./types";

/**
 * 料金・状態・CSV・請求書などの計算。画面から切り離して、テストで確かめている。
 */

export function productOf(id: string): Product {
  const p = PRODUCTS.find((x) => x.id === id);
  if (!p) throw new Error(`商品が見つかりません: ${id}`);
  return p;
}

export function yen(n: number): string {
  return `${n.toLocaleString("ja-JP")}円`;
}

// ───────── 料金 ─────────

export type DestCalc = {
  goods: number; // 商品金額
  ambientGoods: number; // 常温商品の合計（送料無料の判定に使う）
  coolGoods: number;
  options: number;
  ambientFee: number;
  coolFee: number;
  codFee: number; // 代引き手数料
  subtotal: number;
  /** 常温の送料無料まであと何円か。常温商品がない・すでに無料なら null */
  untilFree: number | null;
};

/**
 * 届け先1か所の金額。
 * - 常温商品の合計が基準額以上なら常温の送料は無料。未満なら地域別の常温送料
 * - クール商品があれば、金額に関わらず地域別のクール送料
 * - 送料無料の判定は商品金額だけで行う（オプション・送料は含めない）
 * - 代引きなら、届け先ごとに代引き手数料（その届け先で代金を受け取るため）
 */
export function calcDestination(
  d: Pick<Destination, "items" | "options" | "region">,
  pricing: Pricing,
  payment: Payment = "振込",
): DestCalc {
  let ambientGoods = 0;
  let coolGoods = 0;
  for (const it of d.items) {
    if (it.qty <= 0) continue;
    const p = productOf(it.productId);
    if (p.temp === "常温") ambientGoods += p.price * it.qty;
    else coolGoods += p.price * it.qty;
  }
  const goods = ambientGoods + coolGoods;
  const options =
    (d.options.box ? pricing.options.box : 0) +
    (d.options.wrap ? pricing.options.wrap : 0) +
    (d.options.noshi ? pricing.options.noshi : 0);
  const fees = pricing.shipping[d.region];
  const ambientFree = ambientGoods >= pricing.freeShippingMin;
  const ambientFee = ambientGoods > 0 && !ambientFree ? fees.常温 : 0;
  const coolFee = coolGoods > 0 ? fees.クール : 0;
  const codFee = payment === "代引き" ? pricing.codFee : 0;
  return {
    goods,
    ambientGoods,
    coolGoods,
    options,
    ambientFee,
    coolFee,
    codFee,
    subtotal: goods + options + ambientFee + coolFee + codFee,
    untilFree: ambientGoods > 0 && !ambientFree ? pricing.freeShippingMin - ambientGoods : null,
  };
}

export function orderTotal(order: Pick<Order, "destinations" | "payment">, pricing: Pricing): number {
  return order.destinations.reduce((sum, d) => sum + calcDestination(d, pricing, order.payment).subtotal, 0);
}

/** 住所の都道府県から、送料の地域を決める。離島は自動で判定できないので、画面で選び直す */
const PREF_REGION: [string[], Region][] = [
  [["北海道"], "北海道"],
  [["沖縄県"], "沖縄・離島"],
  [["茨城県", "栃木県", "群馬県", "埼玉県", "千葉県", "東京都", "神奈川県"], "関東"],
  [
    [
      "青森県", "岩手県", "宮城県", "秋田県", "山形県", "福島県",
      "新潟県", "富山県", "石川県", "福井県", "山梨県", "長野県", "岐阜県", "静岡県", "愛知県",
    ],
    "東北・中部",
  ],
  [["三重県", "滋賀県", "京都府", "大阪府", "兵庫県", "奈良県", "和歌山県"], "関西"],
  [
    ["鳥取県", "島根県", "岡山県", "広島県", "山口県", "徳島県", "香川県", "愛媛県", "高知県"],
    "中国・四国",
  ],
  [["福岡県", "佐賀県", "長崎県", "熊本県", "大分県", "宮崎県", "鹿児島県"], "九州"],
];

export function regionFromAddress(address: string): Region | null {
  const a = address.trim();
  for (const [prefs, region] of PREF_REGION) {
    if (prefs.some((p) => a.startsWith(p))) return region;
  }
  return null;
}

// ───────── 状態 ─────────

/** 状態を1つ進めるボタンの言葉（次にやること） */
export const ACTION_LABEL: Record<ShipStatus, string> = {
  受付: "",
  確認済み: "内容を確認した",
  入金待ち: "振込のご案内を送った",
  入金済み: "入金を確認した",
  梱包済み: "梱包した",
  発送済み: "発送した",
  代金受取済み: "代金の受取を確認した",
};

/** 支払い方法の流れで、次の状態。最後なら null */
export function nextStatus(payment: Payment, s: ShipStatus): ShipStatus | null {
  const flow = PAYMENT_FLOW[payment];
  const i = flow.indexOf(s);
  return i >= 0 && i < flow.length - 1 ? flow[i + 1] : null;
}

/**
 * 振込の入金の2つの段階（ご案内・入金確認）は、注文まとめて1回なので、届け先ごとには進めない。
 * それ以外（内容確認・梱包・発送・代金受取）は届け先ごとに進める。
 */
export function isOrderStep(next: ShipStatus): boolean {
  return next === "入金待ち" || next === "入金済み";
}

/** 梱包・発送してよいか（振込は入金済みから、代引きは内容確認から） */
export function readyToPack(payment: Payment, s: ShipStatus): boolean {
  const flow = PAYMENT_FLOW[payment];
  const from = payment === "振込" ? "入金済み" : "確認済み";
  return flow.indexOf(s) >= flow.indexOf(from) && s !== "発送済み" && s !== "代金受取済み";
}

/** 届け先ごとの状態を数える */
export function statusCounts(orders: Order[]): Record<ShipStatus, number> {
  const c = Object.fromEntries(ALL_STATUSES.map((x) => [x, 0])) as Record<ShipStatus, number>;
  for (const o of orders) for (const d of o.destinations) c[d.status]++;
  return c;
}

/** 注文全体の入金の状態（振込は注文ごと、代引きは届け先ごとの受取から） */
export type MoneyState = "未案内" | "入金待ち" | "入金済み" | "代引き（お届け時）" | "代金受取済み";

/** お金の状態（注文ごと）。振込は案内→入金、代引きは届け先ごとの代金受取から */
export function paymentState(order: Order): MoneyState {
  const st = order.destinations.map((d) => d.status);
  if (order.payment === "代引き") return st.every((x) => x === "代金受取済み") ? "代金受取済み" : "代引き（お届け時）";
  const flow = PAYMENT_FLOW.振込;
  const min = Math.min(...st.map((x) => flow.indexOf(x)));
  if (min >= flow.indexOf("入金済み")) return "入金済み";
  if (min >= flow.indexOf("入金待ち")) return "入金待ち";
  return "未案内";
}

/** 注文まとめて振込の段階を進める（すべての届け先が今の段階にいるときだけ） */
export function canAdvancePayment(order: Order, to: "入金待ち" | "入金済み"): boolean {
  if (order.payment !== "振込") return false;
  const from = to === "入金待ち" ? "確認済み" : "入金待ち";
  return order.destinations.length > 0 && order.destinations.every((d) => d.status === from);
}

export function advancePayment(s: OrdersState, orderId: string, to: "入金待ち" | "入金済み"): OrdersState {
  return {
    ...s,
    orders: s.orders.map((o) =>
      o.id === orderId && canAdvancePayment(o, to) ? { ...o, destinations: o.destinations.map((d) => ({ ...d, status: to })) } : o,
    ),
  };
}

/** 完了（発送済み＋入金済み。代引きは代金受取済み）か。振込は入金済みでないと発送できないので、発送済みで完了 */
export function isComplete(payment: Payment, status: ShipStatus): boolean {
  return payment === "振込" ? status === "発送済み" : status === "代金受取済み";
}

/** 届け先の状態を変える。完了になったら、その日を残す（過去分に畳むのに使う） */
export function setShipStatus(s: OrdersState, destId: string, status: ShipStatus, today: string = DEMO_TODAY): OrdersState {
  return {
    ...s,
    orders: s.orders.map((o) => ({
      ...o,
      destinations: o.destinations.map((d) =>
        d.id === destId ? { ...d, status, doneAt: isComplete(o.payment, status) ? (d.doneAt ?? today) : undefined } : d,
      ),
    })),
  };
}

/** 代引きは、届け先が注文者の自宅のときだけ選べる（贈り物で、届け先の人に代金を払わせないため） */
export function codAllowed(orderer: { name: string; address: string }, dests: { name: string; address: string }[]): boolean {
  const n = (x: string) => x.replace(/[\s　]/g, "");
  return dests.length > 0 && dests.every((d) => n(d.name) === n(orderer.name) && n(d.address) === n(orderer.address));
}

export function removeOrder(s: OrdersState, orderId: string): OrdersState {
  return { ...s, orders: s.orders.filter((o) => o.id !== orderId) };
}

/** 0→A, 25→Z, 26→AA */
export function codeFor(n: number): string {
  let s = "";
  let x = n;
  do {
    s = String.fromCharCode(65 + (x % 26)) + s;
    x = Math.floor(x / 26) - 1;
  } while (x >= 0);
  return s;
}

export type NewCustomer = Omit<Customer, "id" | "history" | "note">;

/**
 * 新しい注文を登録する。customerId が無ければ、注文者を顧客台帳に新しく足す。
 * customerId と newCustomer の両方があれば、そのお客さんの名前・電話・住所を newCustomer の内容に直す。
 * 届け先は「受付」から始まる。
 */
export function addOrder(
  s: OrdersState,
  input: {
    channel: Order["channel"];
    payment: Payment;
    receivedAt: string;
    customerId: string | null;
    newCustomer: NewCustomer | null;
    destinations: Omit<Destination, "id" | "status">[];
    memo: string;
    takenBy?: string;
    createdAt?: string;
  },
  makeId: () => string,
): { state: OrdersState; order: Order } {
  let customers = s.customers;
  let customerId = input.customerId;
  if (!customerId) {
    if (!input.newCustomer) throw new Error("注文者がありません");
    customerId = `c-${makeId()}`;
    customers = [...customers, { id: customerId, ...input.newCustomer, note: "", history: [] }];
  } else if (input.newCustomer) {
    // 台帳のお客さんを選んで、電話番号や住所を直したときは、台帳も新しい内容にする
    const update = input.newCustomer;
    customers = customers.map((c) => (c.id === customerId ? { ...c, ...update } : c));
  }
  const orderId = `o-${makeId()}`;
  const order: Order = {
    id: orderId,
    code: codeFor(s.nextCode),
    channel: input.channel,
    receivedAt: input.receivedAt,
    customerId,
    payment: input.payment,
    memo: input.memo,
    ...(input.takenBy ? { takenBy: input.takenBy } : {}),
    ...(input.createdAt ? { createdAt: input.createdAt } : {}),
    destinations: input.destinations.map((d, i) => ({
      ...d,
      items: d.items
        .filter((it) => it.qty > 0)
        .map((it) => ({ ...it, shipWindow: it.shipWindow || s.catalog[it.productId]?.shipWindow || productOf(it.productId).shipWindow })),
      id: `${orderId}-${i + 1}`,
      status: "受付",
    })),
  };
  return { state: { ...s, customers, orders: [order, ...s.orders], nextCode: s.nextCode + 1 }, order };
}

// ───────── 発送リスト ─────────

/** 配達希望日から逆算した発送日。遠い地域は早めに出す（日数は想定） */
const LEAD_DAYS: Record<Region, number> = {
  関東: 1,
  "東北・中部": 1,
  関西: 1,
  "中国・四国": 1,
  九州: 2,
  北海道: 2,
  "沖縄・離島": 3,
};

export function shipDateFor(d: Pick<Destination, "deliveryDate" | "region">): string | null {
  return d.deliveryDate ? addDays(d.deliveryDate, -LEAD_DAYS[d.region]) : null;
}

/** 1つの届け先で、常温とクールが混ざっていれば、荷物は2個（送り状も2枚）になる */
export function parcelsOf(d: Destination): { temp: Temp; items: { product: Product; qty: number }[] }[] {
  const by: Record<Temp, { product: Product; qty: number }[]> = { 常温: [], クール: [] };
  for (const it of d.items) {
    if (it.qty <= 0) continue;
    const p = productOf(it.productId);
    by[p.temp].push({ product: p, qty: it.qty });
  }
  return (["クール", "常温"] as Temp[]).filter((t) => by[t].length > 0).map((t) => ({ temp: t, items: by[t] }));
}

export function optionLabels(d: Destination): string[] {
  const out: string[] = [];
  if (d.options.box) out.push("化粧箱");
  if (d.options.wrap) out.push("包装紙");
  if (d.options.noshi) out.push(`のし（${d.options.noshi.omote}${d.options.noshi.name ? `・${d.options.noshi.name}` : ""}）`);
  return out;
}

export type ShipRow = { order: Order; dest: Destination; customer: Customer | undefined; shipDate: string | null };

/** まだ発送していない届け先のうち、梱包・発送してよいもの（振込は入金済み、代引きは内容確認済みから） */
export function shippingGroups(s: OrdersState): { shipDate: string | null; rows: ShipRow[] }[] {
  const rows: ShipRow[] = [];
  for (const o of s.orders) {
    for (const d of o.destinations) {
      if (!readyToPack(o.payment, d.status)) continue;
      rows.push({ order: o, dest: d, customer: s.customers.find((c) => c.id === o.customerId), shipDate: shipDateFor(d) });
    }
  }
  const keys = [...new Set(rows.map((r) => r.shipDate))].sort((a, b) =>
    a === null ? 1 : b === null ? -1 : a.localeCompare(b),
  );
  return keys.map((k) => ({ shipDate: k, rows: rows.filter((r) => r.shipDate === k) }));
}

/** まだ梱包できない届け先（入金前・内容確認前） */
export function notReadyRows(s: OrdersState): ShipRow[] {
  const rows: ShipRow[] = [];
  for (const o of s.orders)
    for (const d of o.destinations)
      if (!readyToPack(o.payment, d.status) && d.status !== "発送済み" && d.status !== "代金受取済み")
        rows.push({ order: o, dest: d, customer: s.customers.find((c) => c.id === o.customerId), shipDate: shipDateFor(d) });
  return rows;
}

function csvCell(v: string | number): string {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export const SHIP_CSV_HEADER = [
  "注文番号",
  "温度帯",
  "お届け先名",
  "お届け先郵便番号",
  "お届け先住所",
  "お届け先電話",
  "ご依頼主名",
  "ご依頼主電話",
  "品名",
  "配達希望日",
  "時間帯",
  "記事（化粧箱・のし）",
  "代引き金額",
];

/**
 * 送り状用の宛名データ。荷物1個につき1行（常温とクールが混ざる届け先は2行）。
 * 列は汎用の形。運送会社ごとの取り込み形式に合わせる部分は要確認。
 */
export function shippingCsv(rows: ShipRow[], pricing: Pricing): string {
  const lines = [SHIP_CSV_HEADER.join(",")];
  for (const { order, dest, customer } of rows) {
    // 代引きの金額は、届け先の1個目の荷物でまとめて受け取る
    const cod = order.payment === "代引き" ? calcDestination(dest, pricing, "代引き").subtotal : 0;
    for (const [i, parcel] of parcelsOf(dest).entries()) {
      lines.push(
        [
          `${order.code}-${dest.id.split("-").pop()}`,
          parcel.temp,
          dest.name,
          dest.postal,
          dest.address,
          dest.phone,
          customer?.name ?? "",
          customer?.phone ?? "",
          parcel.items.map((x) => `${x.product.name}×${x.qty}`).join("・"),
          dest.deliveryDate ?? "",
          dest.timeSlot ?? "",
          optionLabels(dest).join("・"),
          i === 0 && cod > 0 ? cod : "",
        ]
          .map(csvCell)
          .join(","),
      );
    }
  }
  return lines.join("\r\n") + "\r\n";
}

// ───────── 請求書 ─────────

/** 消費税率（想定）。果物・食品は軽減税率8%、化粧箱などのオプションと送料は10% */
export const TAX_REDUCED = 8;
export const TAX_STANDARD = 10;

export type InvoiceLine = {
  date: string;
  label: string;
  qty: number;
  unit: number;
  amount: number;
  rate: 8 | 10;
};

/** 請求書（振込のご案内に添える）・納品書の中身。先払いなので、注文1件ごとに1枚 */
export type Invoice = {
  key: string; // 注文のid
  order: Order;
  customer: Customer | undefined;
  lines: InvoiceLine[];
  byRate: { rate: 8 | 10; total: number; tax: number }[];
  total: number;
};

/** 税込の合計から、含まれる消費税を出す（1円未満切り捨て） */
export function taxIncluded(total: number, rate: number): number {
  return Math.floor((total * rate) / (100 + rate));
}

export function invoiceLines(order: Order, pricing: Pricing): InvoiceLine[] {
  const lines: InvoiceLine[] = [];
  for (const d of order.destinations) {
    const to = `（${d.name}様へ）`;
    for (const it of d.items) {
      if (it.qty <= 0) continue;
      const p = productOf(it.productId);
      lines.push({ date: order.receivedAt, label: `${p.name}${to}`, qty: it.qty, unit: p.price, amount: p.price * it.qty, rate: 8 });
    }
    const c = calcDestination(d, pricing, order.payment);
    if (d.options.box) lines.push({ date: order.receivedAt, label: `化粧箱${to}`, qty: 1, unit: pricing.options.box, amount: pricing.options.box, rate: 10 });
    if (d.options.wrap) lines.push({ date: order.receivedAt, label: `包装紙${to}`, qty: 1, unit: pricing.options.wrap, amount: pricing.options.wrap, rate: 10 });
    if (d.options.noshi && pricing.options.noshi > 0)
      lines.push({ date: order.receivedAt, label: `のし${to}`, qty: 1, unit: pricing.options.noshi, amount: pricing.options.noshi, rate: 10 });
    const fee = c.ambientFee + c.coolFee;
    if (fee > 0) {
      const kinds = [c.ambientFee > 0 ? "常温" : "", c.coolFee > 0 ? "クール" : ""].filter(Boolean).join("・");
      lines.push({ date: order.receivedAt, label: `送料 ${kinds}・${d.region}${to}`, qty: 1, unit: fee, amount: fee, rate: 10 });
    }
    if (c.codFee > 0) lines.push({ date: order.receivedAt, label: `代引き手数料${to}`, qty: 1, unit: c.codFee, amount: c.codFee, rate: 10 });
  }
  return lines;
}

export function buildInvoice(s: OrdersState, orderId: string, pricing: Pricing): Invoice | null {
  const order = s.orders.find((o) => o.id === orderId);
  if (!order) return null;
  const lines = invoiceLines(order, pricing);
  const byRate = ([8, 10] as const)
    .map((rate) => {
      const total = lines.filter((l) => l.rate === rate).reduce((n, l) => n + l.amount, 0);
      return { rate, total, tax: taxIncluded(total, rate) };
    })
    .filter((r) => r.total > 0);
  return {
    key: order.id,
    order,
    customer: s.customers.find((c) => c.id === order.customerId),
    lines,
    byRate,
    total: lines.reduce((n, l) => n + l.amount, 0),
  };
}

/** 発送予定の目安（届け先の商品のうち、いちばん遅いもの）。商品が1つもなければ null */
export function shipWindowOf(d: Pick<Destination, "items">): string[] {
  return [...new Set(d.items.filter((it) => it.qty > 0).map((it) => it.shipWindow || productOf(it.productId).shipWindow))];
}

/** お客さんに送る「振込のご案内」の文（LINE・メールにそのまま貼る） */
export function transferGuide(order: Order, customer: Customer | undefined, pricing: Pricing, issuer: Issuer): string {
  const total = orderTotal(order, pricing);
  const lines = [
    `${customer?.name ?? ""}様`,
    "",
    `このたびは${issuer.name}にご注文いただき、ありがとうございます。`,
    `ご注文（番号 ${order.code}）の内容とお振込のご案内です。`,
    "",
  ];
  for (const d of order.destinations) {
    lines.push(`■ ${d.name}様へ`);
    for (const it of d.items) lines.push(`・${productOf(it.productId).name} ×${it.qty}`);
    const opts = optionLabels(d);
    if (opts.length) lines.push(`・${opts.join("・")}`);
    lines.push(`　小計 ${yen(calcDestination(d, pricing, order.payment).subtotal)}（送料込み）`);
    lines.push(`　発送予定: ${shipWindowOf(d).join("／")}`);
  }
  lines.push(
    "",
    `ご請求金額: ${yen(total)}（税込・送料込み）`,
    `お振込先: ${issuer.bank}`,
    `お振込期限: ご案内から${issuer.payDays}日以内`,
    "",
    "ご入金を確認してから、梱包・発送いたします。",
    "収穫の時期は天候により前後します。発送の日が決まりましたら、あらためてご連絡します。",
    "",
    issuer.name,
    `TEL ${issuer.phone}`,
  );
  return lines.join("\n");
}

export type Check = { label: string; ok: boolean; hint?: string; required: boolean };

/**
 * 請求書の記載事項のチェック（適格請求書の記載事項をもとにした想定）。
 * インボイス対応の範囲は事業者ごとに違うので、実際の対応はヒアリングで確認する。
 */
export function invoiceChecks(inv: Invoice, issuer: Issuer): Check[] {
  return [
    { label: "発行者の名前", ok: issuer.name.trim() !== "", required: true },
    {
      label: "登録番号（T＋13けた）",
      ok: /^T\d{13}$/.test(issuer.registrationNo),
      hint: "免税事業者のときは、適格請求書ではない請求書になります",
      required: true,
    },
    { label: "取引の年月日", ok: inv.lines.every((l) => /^\d{4}-\d{2}-\d{2}$/.test(l.date)), required: true },
    { label: "取引の内容（軽減税率の対象がわかる）", ok: inv.lines.length > 0, required: true },
    { label: "税率ごとの合計と消費税額", ok: inv.byRate.length > 0, required: true },
    { label: "宛名（注文者の名前）", ok: (inv.customer?.name ?? "").trim() !== "", required: true },
    {
      label: "郵送先の住所",
      ok: (inv.customer?.address ?? "").trim() !== "",
      hint: "郵送しないで、LINEやメールで送るなら空でもかまいません",
      required: false,
    },
  ];
}

// ───────── 顧客台帳 ─────────

export type CustomerRow = {
  customer: Customer;
  orders: Order[];
  thisYear: number; // 今年の注文金額
  lastYear: number; // 前年の購入金額
  lastDate: string | null;
};

export function customerRows(s: OrdersState, pricing: Pricing, year: number): CustomerRow[] {
  return s.customers
    .map((customer) => {
      const orders = s.orders
        .filter((o) => o.customerId === customer.id)
        .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
      const thisYear = orders.filter((o) => o.receivedAt.startsWith(String(year))).reduce((n, o) => n + orderTotal(o, pricing), 0);
      const lastYear =
        customer.history.filter((h) => h.date.startsWith(String(year - 1))).reduce((n, h) => n + h.amount, 0) +
        orders.filter((o) => o.receivedAt.startsWith(String(year - 1))).reduce((n, o) => n + orderTotal(o, pricing), 0);
      const dates = [...orders.map((o) => o.receivedAt), ...customer.history.map((h) => h.date)].sort();
      return { customer, orders, thisYear, lastYear, lastDate: dates.at(-1) ?? null };
    })
    .sort((a, b) => (b.lastDate ?? "").localeCompare(a.lastDate ?? ""));
}

/** 前年に買ってくれて、今年はまだ注文がない人（案内を送る相手） */
export function needsInvitation(rows: CustomerRow[]): CustomerRow[] {
  return rows.filter((r) => r.lastYear > 0 && r.thisYear === 0);
}

export function invitationMessage(name: string, farm: string, freeShippingMin: number): string {
  return [
    `${name}様`,
    "",
    `昨年は${farm}の果物をご注文いただき、ありがとうございました。`,
    "今年も収穫が始まりました。ご注文はこのメッセージへの返信か、お電話・FAXでどうぞ。",
    `常温の商品は、1か所あたり${freeShippingMin.toLocaleString("ja-JP")}円以上で送料無料です。`,
    "",
    farm,
  ].join("\n");
}

// ───────── 顧客の検索（電話で注文を受けたとき） ─────────

/** 比べやすい形にする: 空白を消し、カタカナをひらがなに、全角英数を半角に、小文字に */
export function normalizeText(s: string): string {
  return s
    .normalize("NFKC")
    .replace(/[\s　]/g, "")
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .toLowerCase();
}

function digitsOf(s: string): string {
  return s.normalize("NFKC").replace(/\D/g, "");
}

export type CustomerHit = {
  customer: Customer;
  matchedBy: ("名前" | "よみがな" | "電話" | "住所" | "届け先")[];
  /** 届け先の名前で当たったときの、その届け先の名前 */
  viaDest: string[];
  lastDate: string | null;
  orderCount: number;
};

/**
 * 名前（漢字・ひらがな・カタカナ）、電話番号（ハイフンなし・一部でも）、住所、
 * 過去に送った届け先の名前で、顧客台帳を探す。最近注文があった人を上にする。
 */
export function searchCustomers(s: OrdersState, query: string): CustomerHit[] {
  const q = normalizeText(query);
  if (!q) return [];
  const qDigits = digitsOf(query);
  const phoneQuery = qDigits.length >= 3 && qDigits.length === q.replace(/[-ー－]/g, "").length;
  const hits: CustomerHit[] = [];
  for (const c of s.customers) {
    const orders = s.orders.filter((o) => o.customerId === c.id);
    const matchedBy: CustomerHit["matchedBy"] = [];
    const viaDest: string[] = [];
    if (phoneQuery) {
      const phones = [c.phone, ...orders.flatMap((o) => o.destinations.map((d) => (d.name === c.name ? d.phone : "")))];
      if (phones.some((p) => p && digitsOf(p).includes(qDigits))) matchedBy.push("電話");
    } else {
      if (normalizeText(c.name).includes(q)) matchedBy.push("名前");
      if (c.kana && normalizeText(c.kana).includes(q)) matchedBy.push("よみがな");
      if (c.address && normalizeText(c.address).includes(q)) matchedBy.push("住所");
      for (const o of orders)
        for (const d of o.destinations)
          if (d.name !== c.name && normalizeText(d.name).includes(q) && !viaDest.includes(d.name)) viaDest.push(d.name);
      if (viaDest.length > 0) matchedBy.push("届け先");
    }
    if (matchedBy.length === 0) continue;
    const dates = [...orders.map((o) => o.receivedAt), ...c.history.map((h) => h.date)].sort();
    hits.push({ customer: c, matchedBy, viaDest, lastDate: dates.at(-1) ?? null, orderCount: orders.length + c.history.length });
  }
  return hits.sort((a, b) => (b.lastDate ?? "").localeCompare(a.lastDate ?? ""));
}

// ───────── 今日やること（受注一覧） ─────────

/** 発送の状態（届け先ごと）。お金の状態とは分けて見せる */
export type ShipState = "受付" | "確認済み" | "梱包済み" | "発送済み";

export function shipState(s: ShipStatus): ShipState {
  if (s === "受付") return "受付";
  if (s === "梱包済み") return "梱包済み";
  if (s === "発送済み" || s === "代金受取済み") return "発送済み";
  return "確認済み"; // 確認済み・入金待ち・入金済み（梱包はまだ）
}

/** 発送時期に入っているか。通年の商品だけなら null（時期の札を出さない） */
export function inShipSeason(d: Pick<Destination, "items">, today: string): boolean | null {
  const seasons = d.items.filter((it) => it.qty > 0).map((it) => productOf(it.productId).shipSeason).filter((x) => !!x);
  if (seasons.length === 0) return null;
  const md = today.slice(5);
  return seasons.every((s) => (s.from <= s.to ? s.from <= md && md <= s.to : md >= s.from || md <= s.to));
}

/** 発送時期の始まり（今日以降でいちばん近い日）。通年の商品だけなら null */
export function shipSeasonStart(d: Pick<Destination, "items">, today: string): string | null {
  const starts = d.items
    .filter((it) => it.qty > 0)
    .map((it) => productOf(it.productId).shipSeason?.from)
    .filter((x): x is string => !!x)
    .map((from) => {
      const y = Number(today.slice(0, 4));
      return `${y}-${from}`;
    });
  return starts.length ? starts.sort().at(-1)! : null;
}

export type Urgency = "過ぎている" | "3日以内" | null;

/** 配達希望日までの近さ（まだ発送していない届け先だけ） */
export function urgencyOf(d: Destination, today: string): Urgency {
  if (!d.deliveryDate || shipState(d.status) === "発送済み") return null;
  const left = daysBetween(today, d.deliveryDate);
  if (left < 0) return "過ぎている";
  if (left <= 3) return "3日以内";
  return null;
}

/** その行で次にやること（1つだけ） */
export type NextAction =
  | { kind: "確認"; label: string }
  | { kind: "案内"; label: string }
  | { kind: "入金確認"; label: string }
  | { kind: "梱包"; label: string }
  | { kind: "送り状"; label: string }
  | { kind: "代金受取"; label: string }
  | { kind: "待ち"; label: string }
  | null;

export function nextAction(order: Order, d: Destination): NextAction {
  if (d.status === "受付") return { kind: "確認", label: "内容を確認した" };
  if (order.payment === "振込") {
    if (canAdvancePayment(order, "入金待ち")) return { kind: "案内", label: "振込のご案内を送る" };
    if (d.status === "確認済み") return { kind: "待ち", label: "ほかの届け先の確認がすむと、振込のご案内を送れます" };
    if (d.status === "入金待ち") return { kind: "入金確認", label: "入金を確認した" };
  }
  if (readyToPack(order.payment, d.status) && d.status !== "梱包済み") return { kind: "梱包", label: "梱包済みにする" };
  if (d.status === "梱包済み") return { kind: "送り状", label: "送り状を作る" };
  if (order.payment === "代引き" && d.status === "発送済み") return { kind: "代金受取", label: "代金の受取を確認した" };
  return null;
}

export type WorkRow = {
  order: Order;
  dest: Destination;
  customer: Customer | undefined;
  /** 注文の中で何か所目か（1から） */
  index: number;
  money: MoneyState;
  ship: ShipState;
  shipDate: string | null;
  urgency: Urgency;
  inSeason: boolean | null;
  action: NextAction;
  /** 完了（発送済み＋入金済み、代引きは代金受取済み） */
  complete: boolean;
  /** 完了した日（古いデータで日付がなければ注文日） */
  doneAt: string | null;
  /** 期限が近い順に並べるための日付（配達希望日 → 発送時期の始まり → 注文日） */
  due: string;
};

export function workRows(s: OrdersState, today: string): WorkRow[] {
  return s.orders.flatMap((o) =>
    o.destinations.map((d, i) => ({
      order: o,
      dest: d,
      customer: s.customers.find((c) => c.id === o.customerId),
      index: i + 1,
      money: paymentState(o),
      ship: shipState(d.status),
      shipDate: shipDateFor(d),
      urgency: urgencyOf(d, today),
      inSeason: inShipSeason(d, today),
      action: nextAction(o, d),
      complete: isComplete(o.payment, d.status),
      doneAt: isComplete(o.payment, d.status) ? (d.doneAt ?? o.receivedAt) : null,
      due: d.deliveryDate ?? shipSeasonStart(d, today) ?? o.receivedAt,
    })),
  );
}

/** しぼりこみ。札（お金・発送）の状態名と、上の件数の言葉にそろえる */
export const WORK_FILTERS = ["すべて", "受付", "未案内", "入金待ち", "梱包待ち", "発送待ち", "完了", "贈答"] as const;
export type WorkFilter = (typeof WORK_FILTERS)[number] | "本日発送" | "配達3日以内";

export function matchesFilter(r: WorkRow, f: WorkFilter, today: string): boolean {
  switch (f) {
    case "すべて":
      return true;
    case "受付":
      return r.ship === "受付";
    case "未案内":
      return r.money === "未案内";
    case "入金待ち":
      return r.money === "入金待ち";
    case "梱包待ち":
      return r.action?.kind === "梱包";
    case "発送待ち":
      return r.ship === "梱包済み";
    case "完了":
      return r.complete;
    case "贈答":
      return r.dest.options.noshi !== null;
    case "本日発送":
      return r.ship !== "発送済み" && r.shipDate !== null && r.shipDate <= today;
    case "配達3日以内":
      return r.urgency !== null;
  }
}

/** 画面の上に出す「今日やること」の件数 */
export function taskSummary(rows: WorkRow[], today: string) {
  return {
    入金待ち: new Set(rows.filter((r) => r.money === "入金待ち").map((r) => r.order.id)).size,
    梱包待ち: rows.filter((r) => matchesFilter(r, "梱包待ち", today)).length,
    本日発送: rows.filter((r) => matchesFilter(r, "本日発送", today)).length,
    配達3日以内: rows.filter((r) => matchesFilter(r, "配達3日以内", today)).length,
  };
}

/** 期限が近い順。発送済み（やることが残っていないもの）は下へ */
export function sortByDue(rows: WorkRow[]): WorkRow[] {
  const doneRank = (r: WorkRow) => (r.ship === "発送済み" ? (r.action ? 1 : 2) : 0);
  return [...rows].sort(
    (a, b) =>
      doneRank(a) - doneRank(b) ||
      a.due.localeCompare(b.due) ||
      a.order.code.localeCompare(b.order.code) ||
      a.index - b.index,
  );
}

/** 注文日の新しい順（同じ注文の届け先は並べる） */
export function sortByReceived(rows: WorkRow[]): WorkRow[] {
  return [...rows].sort(
    (a, b) => b.order.receivedAt.localeCompare(a.order.receivedAt) || b.order.code.localeCompare(a.order.code) || a.index - b.index,
  );
}

// ───────── 受注登録（電話で聞きながら入れる） ─────────

/**
 * 郵便番号の上3けたから、都道府県と市区までを出す（デモ用の小さな表・想定）。
 * 本番は日本郵便の郵便番号データをアプリの中に持ち、外のサービスには問い合わせない
 * （お客さんの情報を外に出さないため）。
 */
const POSTAL_DEMO: Record<string, string> = {
  "060": "北海道札幌市中央区",
  "100": "東京都千代田区",
  "150": "東京都渋谷区",
  "160": "東京都新宿区",
  "220": "神奈川県横浜市西区",
  "260": "千葉県千葉市中央区",
  "300": "茨城県つくば市",
  "330": "埼玉県さいたま市浦和区",
  "360": "埼玉県熊谷市",
  "368": "埼玉県秩父市",
  "400": "山梨県甲府市",
  "460": "愛知県名古屋市中区",
  "530": "大阪府大阪市北区",
  "600": "京都府京都市下京区",
  "650": "兵庫県神戸市中央区",
  "700": "岡山県岡山市北区",
  "730": "広島県広島市中区",
  "760": "香川県高松市",
  "810": "福岡県福岡市中央区",
  "890": "鹿児島県鹿児島市",
  "900": "沖縄県那覇市",
  "920": "石川県金沢市",
  "950": "新潟県新潟市中央区",
  "980": "宮城県仙台市青葉区",
};

/** 郵便番号（全角・ハイフンありも可）から住所の頭。7けたそろっていて、表にあるときだけ */
export function lookupPostal(postal: string): string | null {
  const digits = postal.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/\D/g, "");
  if (digits.length !== 7) return null;
  return POSTAL_DEMO[digits.slice(0, 3)] ?? null;
}

/** そのお客さんの、アプリに入っているいちばん新しい注文（「前回と同じ注文」に使う） */
export function lastOrderOf(s: OrdersState, customerId: string): Order | null {
  return s.orders.filter((o) => o.customerId === customerId).sort((a, b) => b.receivedAt.localeCompare(a.receivedAt) || b.code.localeCompare(a.code))[0] ?? null;
}

type DraftDest = Omit<Destination, "id" | "status">;

/** 登録前に足りないもの（やさしく数えて出す） */
export function missingForOrder(
  orderer: { name: string; phone: string },
  dests: DraftDest[],
  needPhone: boolean,
): string[] {
  const out: string[] = [];
  if (!orderer.name.trim()) out.push("注文者の名前");
  if (needPhone && !orderer.phone.trim()) out.push("注文者の電話番号");
  dests.forEach((d, i) => {
    const n = dests.length > 1 ? `届け先${i + 1}の` : "届け先の";
    if (d.items.length === 0) out.push(`${n}商品`);
    if (!d.name.trim()) out.push(`${n}名前`);
    if (!d.address.trim()) out.push(`${n}住所`);
  });
  return out;
}

/** 電話口で読み上げて確かめるための、注文のまとめ */
export function orderReadback(
  ordererName: string,
  dests: DraftDest[],
  payment: Payment,
  pricing: Pricing,
  issuer: Pick<Issuer, "payDays">,
): { lines: string[]; total: number; breakdown: { label: string; amount: number }[] } {
  const lines: string[] = [`${ordererName}様のご注文です。`];
  const sum = { goods: 0, options: 0, ambientFee: 0, coolFee: 0, codFee: 0 };
  dests.forEach((d, i) => {
    const c = calcDestination(d, pricing, payment);
    sum.goods += c.goods;
    sum.options += c.options;
    sum.ambientFee += c.ambientFee;
    sum.coolFee += c.coolFee;
    sum.codFee += c.codFee;
    const head = dests.length > 1 ? `${i + 1}. ` : "";
    const items = d.items.map((it) => `${productOf(it.productId).name}×${it.qty}`).join("、");
    const opts = optionLabels({ ...d, id: "", status: "受付" });
    const when = d.deliveryDate || d.timeSlot ? `配達希望 ${[d.deliveryDate ? formatMd(d.deliveryDate) : "日付指定なし", d.timeSlot ?? ""].filter(Boolean).join(" ")}` : "配達日の指定なし";
    lines.push(
      `${head}${d.name}様へ（${d.address}）: ${items}${opts.length ? `、${opts.join("・")}` : ""}。${when}。発送予定 ${shipWindowOf(d).join("／")}。小計 ${yen(c.subtotal)}。`,
    );
  });
  const breakdown = [
    { label: "商品", amount: sum.goods },
    { label: "オプション", amount: sum.options },
    { label: "常温の送料", amount: sum.ambientFee },
    { label: "クールの送料", amount: sum.coolFee },
    { label: "代引き手数料", amount: sum.codFee },
  ].filter((b) => b.amount > 0 || b.label === "商品");
  const total = breakdown.reduce((n, b) => n + b.amount, 0);
  lines.push(
    payment === "振込"
      ? `合計 ${yen(total)}（税込・送料込み）です。お支払いは銀行振込です。内容を確かめてから振込先をご案内しますので、${issuer.payDays}日以内にお振込みください。ご入金を確認してから発送します。`
      : `合計 ${yen(total)}（税込・送料・代引き手数料込み）です。お支払いは代引きで、お届けのときに配送業者へお支払いください。`,
  );
  return { lines, total, breakdown };
}

function formatMd(date: string): string {
  return `${Number(date.slice(5, 7))}月${Number(date.slice(8, 10))}日`;
}

// ───────── 商品の設定（発送時期のめど・受付上限） ─────────

/** 今シーズンに受けた数（箱） */
export function orderedCount(s: OrdersState, productId: string): number {
  return s.orders.reduce((n, o) => n + o.destinations.reduce((m, d) => m + d.items.filter((it) => it.productId === productId).reduce((k, it) => k + it.qty, 0), 0), 0);
}

/** 受付上限まであと何箱か。上限がなければ null */
export function remainingOf(s: OrdersState, productId: string): number | null {
  const limit = s.catalog[productId]?.limit ?? null;
  return limit === null ? null : Math.max(0, limit - orderedCount(s, productId));
}

export function setCatalog(s: OrdersState, productId: string, change: Partial<CatalogEntry>): OrdersState {
  return { ...s, catalog: { ...s.catalog, [productId]: { ...s.catalog[productId], ...change } } };
}

/** 届け先1か所の発送時期のめどを、この注文だけ直す（天候で遅れるときなど） */
export function setDestShipWindow(s: OrdersState, destId: string, text: string): OrdersState {
  return {
    ...s,
    orders: s.orders.map((o) => ({
      ...o,
      destinations: o.destinations.map((d) => (d.id === destId ? { ...d, items: d.items.map((it) => ({ ...it, shipWindow: text })) } : d)),
    })),
  };
}

/** 完了してから何日までを一覧にそのまま出すか。それより前の完了は「完了（過去分）」に畳む */
export const RECENT_DONE_DAYS = 30;

/** 一覧にそのまま出す行と、畳む過去の完了に分ける。未完了は年をまたいでも必ず残す */
export function splitPastDone(rows: WorkRow[], today: string, days = RECENT_DONE_DAYS): { shown: WorkRow[]; past: WorkRow[] } {
  const isPast = (r: WorkRow) => r.complete && r.doneAt !== null && daysBetween(r.doneAt, today) > days;
  return { shown: rows.filter((r) => !isPast(r)), past: rows.filter(isPast) };
}

/** 完了した日の新しい順 */
export function sortByDone(rows: WorkRow[]): WorkRow[] {
  return [...rows].sort((a, b) => (b.doneAt ?? "").localeCompare(a.doneAt ?? "") || a.order.code.localeCompare(b.order.code));
}

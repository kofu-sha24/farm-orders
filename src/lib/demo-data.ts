import type { CatalogEntry, Customer, Destination, GiftOptions, Issuer, Order, OrdersState, Pricing, Product } from "./types";

/**
 * デモ用の架空データ。農園・人・住所・電話番号・価格・送料はすべて架空の想定で、
 * 実在の農家や運送会社の料金表ではない。
 * 繁忙期シフトのデモ（farm-shift）と同じ「やまなみ果樹園」という想定。
 */

export const FARM_NAME = "やまなみ果樹園";
export const SITE_TITLE = "やまなみ果樹園 直販受注（デモ）";
/** 「今年」「前年」を決めるための、デモの年 */
export const DEMO_YEAR = 2026;
/**
 * デモの「今日」（想定）。デモの注文は夏の注文なので、今日を7月19日として
 * 「本日発送」「配達希望まであと何日」を計算する。本番では実際の今日にする。
 */
export const DEMO_TODAY = "2026-07-19";

/** 注文を受ける家族・スタッフ（架空・想定） */
export const STAFF = ["園主（やまなみ 太一）", "家族（やまなみ 花）", "スタッフ（森）"] as const;

export const ISSUER: Issuer = {
  name: "やまなみ果樹園",
  registrationNo: "T1234567890123",
  address: "埼玉県秩父郡やまなみ町1-2-3（架空）",
  phone: "0494-00-0000",
  bank: "やまなみ信用金庫 本店 普通 1234567 ヤマナミカジュエン（架空）",
  payDays: 7,
};

export const PRODUCTS: Product[] = [
  { id: "momo-home", name: "桃 家庭用 2kg", temp: "クール", price: 3200, season: "7〜8月", shipWindow: "7月中旬〜8月上旬ごろ", shipSeason: { from: "07-11", to: "08-10" } },
  { id: "momo-best", name: "桃 秀品 2kg", temp: "クール", price: 4800, season: "7〜8月", shipWindow: "7月中旬〜8月上旬ごろ", shipSeason: { from: "07-11", to: "08-10" } },
  { id: "ichigo", name: "いちご 12粒", temp: "クール", price: 3600, season: "12〜5月", shipWindow: "12月下旬〜5月ごろ", shipSeason: { from: "12-21", to: "05-31" } },
  { id: "nashi", name: "梨 5kg", temp: "常温", price: 4500, season: "8〜10月", shipWindow: "8月下旬〜10月ごろ", shipSeason: { from: "08-21", to: "10-31" } },
  { id: "ringo", name: "りんご 5kg", temp: "常温", price: 3800, season: "10〜12月", shipWindow: "10月下旬〜12月ごろ", shipSeason: { from: "10-21", to: "12-31" } },
  { id: "jam", name: "桃ジャム 2本セット", temp: "常温", price: 1800, season: "通年", shipWindow: "ご入金・ご注文の確認後3日以内" },
  { id: "juice", name: "果実ジュース 3本セット", temp: "常温", price: 2400, season: "通年", shipWindow: "ご入金・ご注文の確認後3日以内" },
];

export const PRICING: Pricing = {
  freeShippingMin: 5000,
  shipping: {
    関東: { 常温: 800, クール: 1200 },
    "東北・中部": { 常温: 900, クール: 1300 },
    関西: { 常温: 1000, クール: 1400 },
    "中国・四国": { 常温: 1100, クール: 1500 },
    九州: { 常温: 1300, クール: 1700 },
    北海道: { 常温: 1400, クール: 1800 },
    "沖縄・離島": { 常温: 1800, クール: 2400 },
  },
  options: { box: 500, wrap: 200, noshi: 0 },
  codFee: 330,
};

const NONE: GiftOptions = { box: false, wrap: false, noshi: null };

function dest(d: Partial<Destination> & Pick<Destination, "id" | "name" | "address" | "region" | "items" | "status">): Destination {
  return {
    phone: "",
    postal: "",
    options: NONE,
    deliveryDate: null,
    timeSlot: null,
    ...d,
  };
}

const CUSTOMERS: Customer[] = [
  {
    id: "c-yamada",
    name: "山田 花子",
    kana: "やまだ はなこ",
    phone: "090-0000-1111",
    postal: "330-0000",
    address: "埼玉県さいたま市浦和区高砂0-0-1",
    note: "毎年、御中元を2か所へ。電話で注文",
    history: [{ date: "2025-07-08", summary: "桃 秀品 2kg ×2（2か所へ）・化粧箱・のし", amount: 15500 }],
  },
  {
    id: "c-takahashi",
    name: "高橋 里奈",
    kana: "たかはし りな",
    phone: "090-0000-2222",
    postal: "220-0000",
    address: "神奈川県横浜市西区みなとみらい0-0-2",
    note: "",
    history: [],
  },
  {
    id: "c-kimura",
    name: "木村 浩二",
    kana: "きむら こうじ",
    phone: "03-0000-3333",
    postal: "160-0000",
    address: "東京都新宿区西新宿0-0-3",
    note: "FAXで注文。請求書は郵送",
    history: [{ date: "2025-11-02", summary: "りんご 5kg ×1", amount: 4600 }],
  },
  {
    id: "c-sato",
    name: "佐藤 健",
    kana: "さとう けん",
    phone: "090-0000-4444",
    postal: "300-0000",
    address: "茨城県つくば市竹園0-0-4",
    note: "",
    history: [{ date: "2025-12-05", summary: "りんご 5kg ×3（2か所へ）・のし", amount: 13900 }],
  },
  {
    id: "c-kato",
    name: "加藤 恵",
    kana: "かとう めぐみ",
    phone: "090-0000-5555",
    postal: "",
    address: "",
    note: "LINEで注文。住所は未確認",
    history: [],
  },
  {
    id: "c-matsumoto",
    name: "松本 和子",
    kana: "まつもと かずこ",
    phone: "048-000-6666",
    postal: "360-0000",
    address: "埼玉県熊谷市本町0-0-6",
    note: "直売所で名前を書いてくれた人",
    history: [{ date: "2025-09-14", summary: "梨 5kg ×2", amount: 9800 }],
  },
  {
    id: "c-inoue",
    name: "井上 正",
    kana: "いのうえ ただし",
    phone: "090-0000-7777",
    postal: "260-0000",
    address: "千葉県千葉市中央区中央0-0-7",
    note: "",
    history: [
      { date: "2025-07-20", summary: "桃 家庭用 2kg ×1", amount: 4400 },
      { date: "2025-10-30", summary: "りんご 5kg ×1・果実ジュース ×1", amount: 6200 },
    ],
  },
];

const ORDERS: Order[] = [
  {
    id: "o-a",
    code: "A",
    channel: "電話",
    receivedAt: "2026-07-06",
    customerId: "c-yamada",
    payment: "振込",
    memo: "お世話になった2か所へ。昨年と同じく化粧箱で",
    destinations: [
      dest({
        id: "o-a-1",
        name: "田中 一郎",
        phone: "06-0000-0001",
        postal: "530-0000",
        address: "大阪府大阪市北区梅田0-0-1",
        region: "関西",
        items: [
          { productId: "momo-best", qty: 1 },
          { productId: "jam", qty: 1 },
        ],
        options: { box: true, wrap: false, noshi: { omote: "御中元", name: "山田" } },
        deliveryDate: "2026-07-20",
        timeSlot: "午前中",
        status: "梱包済み",
      }),
      dest({
        id: "o-a-2",
        name: "鈴木 美咲",
        phone: "03-0000-0002",
        postal: "150-0000",
        address: "東京都渋谷区神宮前0-0-2",
        region: "関東",
        items: [{ productId: "momo-best", qty: 1 }],
        options: { box: true, wrap: false, noshi: { omote: "御中元", name: "山田" } },
        status: "入金済み",
      }),
    ],
  },
  {
    id: "o-b",
    code: "B",
    channel: "LINE",
    receivedAt: "2026-07-09",
    customerId: "c-takahashi",
    payment: "振込",
    memo: "自宅用。梨が始まったら送ってほしい",
    destinations: [
      dest({
        id: "o-b-1",
        name: "高橋 里奈",
        phone: "090-0000-2222",
        postal: "220-0000",
        address: "神奈川県横浜市西区みなとみらい0-0-2",
        region: "関東",
        items: [{ productId: "nashi", qty: 1 }],
        status: "受付",
      }),
    ],
  },
  {
    id: "o-c",
    code: "C",
    channel: "FAX",
    receivedAt: "2025-12-05", // 前のシーズン（年をまたいだ完了済みの注文）
    customerId: "c-kimura",
    payment: "振込",
    memo: "",
    destinations: [
      dest({
        id: "o-c-1",
        name: "伊藤 誠",
        phone: "011-000-0003",
        postal: "060-0000",
        address: "北海道札幌市中央区北一条0-0-3",
        region: "北海道",
        items: [
          { productId: "ringo", qty: 1 },
          { productId: "jam", qty: 1 },
        ],
        status: "発送済み",
        doneAt: "2025-12-10",
      }),
    ],
  },
  {
    id: "o-d",
    code: "D",
    channel: "フォーム",
    receivedAt: "2026-06-18",
    customerId: "c-sato",
    payment: "振込",
    memo: "",
    destinations: [
      dest({
        id: "o-d-1",
        name: "中村 優",
        phone: "092-000-0004",
        postal: "810-0000",
        address: "福岡県福岡市中央区天神0-0-4",
        region: "九州",
        items: [{ productId: "ringo", qty: 1 }],
        options: { box: false, wrap: false, noshi: { omote: "御歳暮", name: "佐藤" } },
        status: "発送済み",
        doneAt: "2026-06-22",
      }),
      dest({
        id: "o-d-2",
        name: "小林 拓也",
        phone: "075-000-0005",
        postal: "600-0000",
        address: "京都府京都市下京区四条通0-0-5",
        region: "関西",
        items: [{ productId: "ringo", qty: 2 }],
        options: { box: false, wrap: false, noshi: { omote: "御歳暮", name: "佐藤" } },
        deliveryDate: "2026-12-22",
        timeSlot: "14〜16時",
        status: "梱包済み",
      }),
    ],
  },
  {
    id: "o-e",
    code: "E",
    channel: "LINE",
    receivedAt: "2026-07-03",
    customerId: "c-kato",
    payment: "振込",
    memo: "",
    destinations: [
      dest({
        id: "o-e-1",
        name: "渡辺 彩",
        phone: "098-000-0006",
        postal: "900-0000",
        address: "沖縄県那覇市久茂地0-0-6",
        region: "沖縄・離島",
        items: [{ productId: "momo-home", qty: 1 }],
        deliveryDate: "2026-08-05",
        timeSlot: "18〜20時",
        status: "入金待ち",
      }),
    ],
  },
  {
    id: "o-f",
    code: "F",
    channel: "電話",
    receivedAt: "2026-07-10",
    customerId: "c-kimura",
    payment: "代引き",
    memo: "自宅用。代引きで",
    destinations: [
      dest({
        id: "o-f-1",
        name: "木村 浩二",
        phone: "03-0000-3333",
        postal: "160-0000",
        address: "東京都新宿区西新宿0-0-3",
        region: "関東",
        items: [
          { productId: "jam", qty: 1 },
          { productId: "juice", qty: 1 },
        ],
        status: "発送済み",
      }),
    ],
  },
];

/** 今シーズンの受付上限（箱）。収穫量に上限がある桃だけ（想定） */
const LIMITS: Record<string, number> = { "momo-best": 20, "momo-home": 30 };

export function demoCatalog(): Record<string, CatalogEntry> {
  return Object.fromEntries(PRODUCTS.map((p) => [p.id, { shipWindow: p.shipWindow, limit: LIMITS[p.id] ?? null }]));
}

/** 注文の商品に、そのときの発送時期のめどを写す */
function withSnapshot(orders: Order[]): Order[] {
  const byId = new Map(PRODUCTS.map((p) => [p.id, p.shipWindow]));
  return orders.map((o) => ({
    ...o,
    destinations: o.destinations.map((d) => ({
      ...d,
      items: d.items.map((it) => ({ ...it, shipWindow: it.shipWindow ?? byId.get(it.productId) })),
    })),
  }));
}

export function createDemoState(): OrdersState {
  return structuredClone({ version: 2, orders: withSnapshot(ORDERS), customers: CUSTOMERS, nextCode: ORDERS.length, catalog: demoCatalog() });
}

/**
 * 前の版で保存されたデータを、今の版に合わせる。
 * - 版1（支払い方法がなく、後払いの流れだった）: 状態の意味が変わったので、デモを最初の状態に戻す
 * - よみがなを足す前に保存したデータでは、デモのお客さんのよみがなを補う
 */
export function upgradeState(s: { version?: number } & Partial<Omit<OrdersState, "version">>): OrdersState {
  if (s.version !== 2 || !s.orders || !s.customers) return createDemoState();
  const demo = new Map(CUSTOMERS.map((c) => [c.id, c]));
  return {
    ...(s as OrdersState),
    orders: withSnapshot(s.orders),
    catalog: s.catalog ?? demoCatalog(),
    customers: s.customers.map((c) => (c.kana || !demo.get(c.id)?.kana ? c : { ...c, kana: demo.get(c.id)!.kana })),
  };
}

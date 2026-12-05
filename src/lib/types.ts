/** 注文が届いた経路。入口は変えず、どこから来た注文も同じ一覧に入れる */
export const CHANNELS = ["電話", "FAX", "LINE", "フォーム"] as const;
export type Channel = (typeof CHANNELS)[number];

/** 温度帯。クール便は送料無料の対象外 */
export type Temp = "常温" | "クール";

/** 支払い方法。振込は先払い（入金を確認してから梱包・発送）、代引きはお届けのときに代金を受け取る */
export const PAYMENTS = ["振込", "代引き"] as const;
export type Payment = (typeof PAYMENTS)[number];

/** 届け先ごとの状態。支払い方法によって通る順番が違う（PAYMENT_FLOW） */
export type ShipStatus = "受付" | "確認済み" | "入金待ち" | "入金済み" | "梱包済み" | "発送済み" | "代金受取済み";

/** 状態の進む順番 */
export const PAYMENT_FLOW: Record<Payment, ShipStatus[]> = {
  振込: ["受付", "確認済み", "入金待ち", "入金済み", "梱包済み", "発送済み"],
  代引き: ["受付", "確認済み", "梱包済み", "発送済み", "代金受取済み"],
};

/** 一覧で件数を出すときの並び */
export const ALL_STATUSES: ShipStatus[] = ["受付", "確認済み", "入金待ち", "入金済み", "梱包済み", "発送済み", "代金受取済み"];

export const REGIONS = ["関東", "東北・中部", "関西", "中国・四国", "九州", "北海道", "沖縄・離島"] as const;
export type Region = (typeof REGIONS)[number];

export const OMOTE = ["御中元", "御歳暮", "御礼", "内祝", "無地"] as const;
export type Omote = (typeof OMOTE)[number];

export const TIME_SLOTS = ["午前中", "14〜16時", "16〜18時", "18〜20時", "19〜21時"] as const;
export type TimeSlot = (typeof TIME_SLOTS)[number];

export type Product = {
  id: string;
  name: string;
  temp: Temp;
  price: number; // 税込
  season: string;
  shipWindow: string; // 発送予定の目安（例: 7月中旬〜8月上旬ごろ）
  /** 発送時期の始まりと終わり "MM-DD"（年をまたいでもよい）。通年の商品は無し */
  shipSeason?: { from: string; to: string };
};

/**
 * shipWindow: 注文を受けた時点の発送時期のめど（スナップショット）。
 * あとで設定を変えても、お客さんに伝えた時期は変わらない。注文ごとに直すこともできる
 */
export type Item = { productId: string; qty: number; shipWindow?: string };

/** 商品ごとの設定（シーズン前に見直す）。発送時期のめどと、今シーズンの受付上限 */
export type CatalogEntry = { shipWindow: string; limit: number | null };

export type GiftOptions = {
  box: boolean; // 化粧箱
  wrap: boolean; // 包装紙
  noshi: { omote: Omote; name: string } | null; // のし（表書き・名入れ）
};

export type Destination = {
  id: string;
  name: string;
  phone: string;
  postal: string;
  address: string;
  region: Region;
  items: Item[];
  options: GiftOptions;
  deliveryDate: string | null; // 配達希望日 "YYYY-MM-DD"
  timeSlot: TimeSlot | null;
  status: ShipStatus;
  /** 完了した日（発送済み＋入金済み、代引きは代金受取済み）"YYYY-MM-DD" */
  doneAt?: string;
};

export type Order = {
  id: string;
  code: string; // 画面で呼ぶ短い番号（A, B, …）
  channel: Channel;
  receivedAt: string; // 受付日 "YYYY-MM-DD"
  customerId: string; // 注文者（請求先）
  destinations: Destination[];
  payment: Payment;
  memo: string;
  takenBy?: string; // 受けた人（家族・スタッフ）
  createdAt?: string; // 登録した日時（ISO）
};

/** 顧客台帳。過去の注文（アプリを使う前の記録）も持てる */
export type Customer = {
  id: string;
  name: string;
  kana?: string; // よみがな（電話で聞いた名前を、ひらがなで探せるように）
  phone: string;
  postal: string;
  address: string;
  note: string;
  history: { date: string; summary: string; amount: number }[];
};

/** 料金の設定。農家ごとに変えられる */
export type Pricing = {
  freeShippingMin: number; // 常温商品の合計がこの金額以上なら常温送料が無料
  shipping: Record<Region, { 常温: number; クール: number }>;
  options: { box: number; wrap: number; noshi: number };
  codFee: number; // 代引き手数料（届け先1か所ごと）
};

/** 請求書に載せる発行者の情報 */
export type Issuer = {
  name: string;
  registrationNo: string; // 適格請求書発行事業者の登録番号
  address: string;
  phone: string;
  bank: string;
  payDays: number; // 振込の期限（ご案内から何日以内）
};

export type OrdersState = {
  version: 2;
  orders: Order[];
  customers: Customer[];
  nextCode: number; // 次の注文番号（A=0）
  catalog: Record<string, CatalogEntry>;
};

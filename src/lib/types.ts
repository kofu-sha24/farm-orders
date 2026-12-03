/** 注文が届いた経路。入口は変えず、どこから来た注文も同じ一覧に入れる */
export const CHANNELS = ["電話", "FAX", "LINE", "フォーム"] as const;
export type Channel = (typeof CHANNELS)[number];

/** 温度帯。クール便は送料無料の対象外 */
export type Temp = "常温" | "クール";

/** 届け先ごとの状態（発送まで）。請求は注文者ごとに別に持つ */
export const SHIP_STATUSES = ["受付", "確認", "梱包", "発送"] as const;
export type ShipStatus = (typeof SHIP_STATUSES)[number];

export const BILL_STATUSES = ["未請求", "請求済み", "入金済み"] as const;
export type BillStatus = (typeof BILL_STATUSES)[number];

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
};

export type Item = { productId: string; qty: number };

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
};

export type Order = {
  id: string;
  code: string; // 画面で呼ぶ短い番号（A, B, …）
  channel: Channel;
  receivedAt: string; // 受付日 "YYYY-MM-DD"
  customerId: string; // 注文者（請求先）
  destinations: Destination[];
  billing: BillStatus;
  memo: string;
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
};

/** 請求書に載せる発行者の情報 */
export type Issuer = {
  name: string;
  registrationNo: string; // 適格請求書発行事業者の登録番号
  address: string;
  phone: string;
  bank: string;
};

export type OrdersState = {
  version: 1;
  orders: Order[];
  customers: Customer[];
  nextCode: number; // 次の注文番号（A=0）
};

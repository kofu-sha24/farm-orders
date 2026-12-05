import { describe, expect, it } from "vitest";
import { createDemoState, PRICING, ISSUER, DEMO_TODAY, DEMO_YEAR, upgradeState } from "./demo-data";
import {
  addOrder,
  advancePayment,
  buildInvoice,
  calcDestination,
  canAdvancePayment,
  codAllowed,
  codeFor,
  customerRows,
  invoiceChecks,
  needsInvitation,
  nextStatus,
  notReadyRows,
  orderTotal,
  parcelsOf,
  paymentState,
  readyToPack,
  regionFromAddress,
  searchCustomers,
  shipDateFor,
  shippingCsv,
  shippingGroups,
  statusCounts,
  taxIncluded,
  transferGuide,
  inShipSeason,
  matchesFilter,
  shipState,
  sortByDue,
  taskSummary,
  workRows,
  isComplete,
  splitPastDone,
  setShipStatus,
  lastOrderOf,
  lookupPostal,
  missingForOrder,
  orderReadback,
  orderedCount,
  remainingOf,
  setCatalog,
  setDestShipWindow,
  shipWindowOf,
} from "./orders";

const state = createDemoState();
const order = (code: string) => state.orders.find((o) => o.code === code)!;
const dest = (id: string) => state.orders.flatMap((o) => o.destinations).find((d) => d.id === id)!;

describe("送料と小計（計画書の期待値）", () => {
  it.each([
    ["o-a-1", 1800, 6600, 500, 1000, 1400, 9500],
    ["o-a-2", 0, 4800, 500, 0, 1200, 6500],
    ["o-b-1", 4500, 4500, 0, 800, 0, 5300],
    ["o-c-1", 5600, 5600, 0, 0, 0, 5600],
    ["o-d-1", 3800, 3800, 0, 1300, 0, 5100],
    ["o-d-2", 7600, 7600, 0, 0, 0, 7600],
    ["o-e-1", 0, 3200, 0, 0, 2400, 5600],
  ])("%s", (id, ambient, goods, options, ambientFee, coolFee, subtotal) => {
    const c = calcDestination(dest(id), PRICING);
    expect([c.ambientGoods, c.goods, c.options, c.ambientFee, c.coolFee, c.subtotal]).toEqual([
      ambient, goods, options, ambientFee, coolFee, subtotal,
    ]);
  });

  it.each([
    ["A", 16000],
    ["B", 5300],
    ["C", 5600],
    ["D", 12700],
    ["E", 5600],
  ])("注文%sの合計", (code, total) => {
    expect(orderTotal(order(code), PRICING)).toBe(total);
  });

  it("B は送料無料まであと500円", () => {
    expect(calcDestination(dest("o-b-1"), PRICING).untilFree).toBe(500);
  });

  it("送料無料の判定は届け先ごと（注文全体の常温合計では判定しない）", () => {
    expect(calcDestination(dest("o-d-1"), PRICING).ambientFee).toBe(1300);
    expect(calcDestination(dest("o-d-2"), PRICING).ambientFee).toBe(0);
  });

  it("クールは常に有料、常温だけなら untilFree は出ない", () => {
    expect(calcDestination(dest("o-e-1"), PRICING).untilFree).toBeNull();
  });
});

describe("住所から地域", () => {
  it("都道府県で決まる", () => {
    expect(regionFromAddress("大阪府大阪市")).toBe("関西");
    expect(regionFromAddress("三重県津市")).toBe("関西");
    expect(regionFromAddress(" 北海道札幌市")).toBe("北海道");
    expect(regionFromAddress("愛知県名古屋市")).toBe("東北・中部");
    expect(regionFromAddress("どこか")).toBeNull();
  });
});

describe("状態（振込・代引き）", () => {
  it("届け先ごとの状態を数える", () => {
    expect(statusCounts(state.orders)).toEqual({
      受付: 1, 確認済み: 0, 入金待ち: 1, 入金済み: 1, 梱包済み: 2, 発送済み: 3, 代金受取済み: 0,
    });
  });
  it("振込は入金のあとに梱包、代引きは確認のあとすぐ梱包", () => {
    expect(nextStatus("振込", "確認済み")).toBe("入金待ち");
    expect(nextStatus("振込", "入金済み")).toBe("梱包済み");
    expect(nextStatus("振込", "発送済み")).toBeNull();
    expect(nextStatus("代引き", "確認済み")).toBe("梱包済み");
    expect(nextStatus("代引き", "発送済み")).toBe("代金受取済み");
    expect(readyToPack("振込", "入金待ち")).toBe(false);
    expect(readyToPack("振込", "入金済み")).toBe(true);
    expect(readyToPack("代引き", "確認済み")).toBe(true);
    expect(readyToPack("代引き", "発送済み")).toBe(false);
  });
  it("振込の入金は注文ごと（届け先がそろっていないと進めない）", () => {
    expect(paymentState(order("A"))).toBe("入金済み");
    expect(paymentState(order("E"))).toBe("入金待ち");
    expect(paymentState(order("B"))).toBe("未案内");
    expect(paymentState(order("F"))).toBe("代引き（お届け時）");
    expect(canAdvancePayment(order("B"), "入金待ち")).toBe(false); // まだ内容確認前
    const next = advancePayment(state, "o-e", "入金済み");
    expect(next.orders.find((o) => o.id === "o-e")!.destinations[0].status).toBe("入金済み");
    expect(dest("o-e-1").status).toBe("入金待ち"); // 元のデータは変わらない
  });
  it("代引きは、届け先が注文者の自宅のときだけ", () => {
    const me = { name: "山田 花子", address: "埼玉県さいたま市" };
    expect(codAllowed(me, [{ name: "山田花子", address: "埼玉県さいたま市" }])).toBe(true);
    expect(codAllowed(me, [{ name: "田中 一郎", address: "大阪府" }])).toBe(false);
    expect(codAllowed(me, [me, { name: "田中 一郎", address: "大阪府" }])).toBe(false);
  });
  it("代引きは手数料が足される", () => {
    expect(calcDestination(dest("o-f-1"), PRICING, "代引き")).toMatchObject({ ambientFee: 800, codFee: 330, subtotal: 5330 });
    expect(orderTotal(order("F"), PRICING)).toBe(5330);
  });
});

describe("受注の登録", () => {
  it("新しい注文者は台帳に入り、番号は G から、状態は受付", () => {
    let n = 0;
    const { state: next, order: o } = addOrder(
      state,
      {
        channel: "電話",
        payment: "代引き",
        receivedAt: "2026-07-15",
        customerId: null,
        newCustomer: { name: "新井 一", phone: "090", postal: "", address: "埼玉県" },
        destinations: [
          {
            name: "新井 一", phone: "", postal: "", address: "埼玉県", region: "関東",
            items: [{ productId: "jam", qty: 1 }, { productId: "juice", qty: 0 }],
            options: { box: false, wrap: false, noshi: null }, deliveryDate: null, timeSlot: null,
          },
        ],
        memo: "",
      },
      () => String(++n),
    );
    expect(o.code).toBe("G");
    expect(o.payment).toBe("代引き");
    expect(o.destinations[0].items).toHaveLength(1);
    expect(o.destinations[0].status).toBe("受付");
    expect(next.customers).toHaveLength(state.customers.length + 1);
    expect(next.orders[0].id).toBe(o.id);
  });
  it("番号", () => {
    expect(codeFor(0)).toBe("A");
    expect(codeFor(25)).toBe("Z");
    expect(codeFor(26)).toBe("AA");
  });
});

describe("発送リスト", () => {
  it("遠い地域は早めに発送", () => {
    expect(shipDateFor({ deliveryDate: "2026-08-05", region: "沖縄・離島" })).toBe("2026-08-02");
    expect(shipDateFor({ deliveryDate: "2026-07-20", region: "関西" })).toBe("2026-07-19");
    expect(shipDateFor({ deliveryDate: null, region: "関東" })).toBeNull();
  });
  it("入金済み・梱包済みだけが入り、入金前の届け先は別にする", () => {
    const g = shippingGroups(state);
    expect(g.map((x) => x.shipDate)).toEqual(["2026-07-19", "2026-12-21", null]);
    expect(g.flatMap((x) => x.rows.map((r) => r.dest.id)).sort()).toEqual(["o-a-1", "o-a-2", "o-d-2"]);
    expect(notReadyRows(state).map((r) => r.dest.id).sort()).toEqual(["o-b-1", "o-e-1"]);
  });
  it("常温とクールが混ざる届け先は荷物2個", () => {
    expect(parcelsOf(dest("o-a-1")).map((p) => p.temp)).toEqual(["クール", "常温"]);
  });
  it("CSV は荷物1個につき1行、代引きの金額は1個目に", () => {
    const rows = shippingGroups(state).flatMap((x) => x.rows);
    const lines = shippingCsv(rows, PRICING).trim().split("\r\n");
    expect(lines).toHaveLength(1 + 4);
    expect(lines[1]).toContain("A-1,クール,田中 一郎");
    expect(lines[1]).toContain("化粧箱・のし（御中元・山田）");
    const b = { ...state, orders: state.orders.map((o) => (o.id === "o-f" ? { ...o, destinations: o.destinations.map((d) => ({ ...d, status: "梱包済み" as const })) } : o)) };
    const f = shippingCsv(shippingGroups(b).flatMap((x) => x.rows).filter((r) => r.order.id === "o-f"), PRICING).trim().split("\r\n");
    expect(f).toHaveLength(2); // ジャムもジュースも常温なので荷物1個
    expect(f[1].endsWith(",5330")).toBe(true);
    expect(lines.every((l, i) => i === 0 || l.endsWith(","))).toBe(true); // 振込の荷物は代引き金額なし
  });
});

describe("請求書・振込のご案内", () => {
  it("注文ごとに1枚、税率ごとに分ける", () => {
    const a = buildInvoice(state, "o-a", PRICING)!;
    expect(a.total).toBe(16000);
    // 商品 6,600+4,800 = 11,400 は8%、化粧箱500×2と送料 2,400+1,200 は10%
    expect(a.byRate).toEqual([
      { rate: 8, total: 11400, tax: 844 },
      { rate: 10, total: 4600, tax: 418 },
    ]);
  });
  it("代引き手数料は10%の行に入る", () => {
    const f = buildInvoice(state, "o-f", PRICING)!;
    expect(f.lines.at(-1)).toMatchObject({ label: "代引き手数料（木村 浩二様へ）", amount: 330, rate: 10 });
    expect(f.total).toBe(5330);
  });
  it("税込から消費税", () => {
    expect(taxIncluded(1080, 8)).toBe(80);
    expect(taxIncluded(1100, 10)).toBe(100);
  });
  it("住所がない注文者は、郵送先だけ注意（必須ではない）", () => {
    const e = buildInvoice(state, "o-e", PRICING)!;
    const checks = invoiceChecks(e, ISSUER);
    expect(checks.filter((c) => !c.ok).map((c) => [c.label, c.required])).toEqual([["郵送先の住所", false]]);
    expect(invoiceChecks(e, { ...ISSUER, registrationNo: "" }).find((c) => c.label.startsWith("登録番号"))!.ok).toBe(false);
  });
  it("振込のご案内に、金額・振込先・発送予定が入る", () => {
    const t = transferGuide(order("A"), state.customers.find((c) => c.id === "c-yamada"), PRICING, ISSUER);
    expect(t).toContain("ご請求金額: 16,000円");
    expect(t).toContain(ISSUER.bank);
    expect(t).toContain("発送予定: 7月中旬〜8月上旬ごろ／ご入金・ご注文の確認後3日以内");
    expect(t).toContain("■ 鈴木 美咲様へ");
  });
});

describe("顧客台帳", () => {
  it("前年に買って今年まだの人", () => {
    const rows = customerRows(state, PRICING, DEMO_YEAR);
    expect(needsInvitation(rows).map((r) => r.customer.name).sort()).toEqual(["井上 正", "松本 和子"].sort());
    expect(rows.find((r) => r.customer.id === "c-yamada")!.thisYear).toBe(16000);
  });
});

describe("顧客の検索", () => {
  const names = (q: string) => searchCustomers(state, q).map((h) => h.customer.name);
  it("漢字・ひらがな・カタカナ・空白なしで探せる", () => {
    expect(names("山田")).toEqual(["山田 花子"]);
    expect(names("やまだ")).toEqual(["山田 花子"]);
    expect(names("ヤマダ ハナコ")).toEqual(["山田 花子"]);
    expect(names("山田花子")).toEqual(["山田 花子"]);
  });
  it("「とう」は佐藤・加藤の両方（最近の注文が上）", () => {
    expect(names("とう")).toEqual(["加藤 恵", "佐藤 健"]);
  });
  it("電話番号はハイフンなし・一部でも探せる", () => {
    expect(names("09000001111")).toEqual(["山田 花子"]);
    expect(names("0000-3333")).toEqual(["木村 浩二"]);
    expect(names("０３")).toEqual([]); // 3けた未満は電話番号として探さない
  });
  it("住所や、前に送った届け先の名前でも探せる", () => {
    expect(names("熊谷")).toEqual(["松本 和子"]);
    const h = searchCustomers(state, "田中")[0];
    expect(h.customer.name).toBe("山田 花子");
    expect(h.matchedBy).toEqual(["届け先"]);
    expect(h.viaDest).toEqual(["田中 一郎"]);
  });
  it("空なら何も出さない", () => {
    expect(searchCustomers(state, "  ")).toEqual([]);
  });
});

describe("前の版のデータ", () => {
  it("版1（後払いの流れ）のデータは、デモを最初に戻す", () => {
    expect(upgradeState({ version: 1, orders: [], customers: [] })).toEqual(createDemoState());
  });
  it("よみがなが無いデモのお客さんにも、よみがなを補って探せる", () => {
    const old = { ...state, customers: state.customers.map((c) => ({ ...c, kana: undefined })) };
    expect(searchCustomers(old, "やまだ")).toEqual([]);
    expect(searchCustomers(upgradeState(old), "やまだ").map((h) => h.customer.name)).toEqual(["山田 花子"]);
  });
});

describe("台帳のお客さんで受注して、住所を直す", () => {
  it("台帳の電話・住所も新しくなる（メモと過去の注文は残る）", () => {
    const { state: next, order: o } = addOrder(
      state,
      {
        channel: "電話",
        payment: "振込",
        receivedAt: "2026-07-15",
        customerId: "c-yamada",
        newCustomer: { name: "山田 花子", kana: "やまだ はなこ", phone: "090-0000-9999", postal: "330-0001", address: "埼玉県さいたま市浦和区新町1" },
        destinations: [
          {
            name: "山田 花子", phone: "", postal: "", address: "埼玉県さいたま市浦和区新町1", region: "関東",
            items: [{ productId: "jam", qty: 1 }],
            options: { box: false, wrap: false, noshi: null }, deliveryDate: null, timeSlot: null,
          },
        ],
        memo: "",
      },
      () => "x",
    );
    expect(o.customerId).toBe("c-yamada");
    expect(next.customers).toHaveLength(state.customers.length);
    const c = next.customers.find((x) => x.id === "c-yamada")!;
    expect([c.phone, c.address]).toEqual(["090-0000-9999", "埼玉県さいたま市浦和区新町1"]);
    expect(c.note).toBe(state.customers.find((x) => x.id === "c-yamada")!.note);
    expect(c.history).toHaveLength(1);
  });
});

describe("今日やること（受注一覧）", () => {
  const rows = workRows(state, DEMO_TODAY);
  const row = (id: string) => rows.find((r) => r.dest.id === id)!;

  it("1行 = 1届け先。お金の状態は注文ごと、発送の状態は届け先ごとに分ける", () => {
    expect(rows).toHaveLength(8);
    expect([row("o-a-1").money, row("o-a-1").ship]).toEqual(["入金済み", "梱包済み"]);
    expect([row("o-a-2").money, row("o-a-2").ship]).toEqual(["入金済み", "確認済み"]);
    expect([row("o-e-1").money, row("o-e-1").ship]).toEqual(["入金待ち", "確認済み"]);
    expect([row("o-f-1").money, row("o-f-1").ship]).toEqual(["代引き（お届け時）", "発送済み"]);
    expect(shipState("代金受取済み")).toBe("発送済み");
  });

  it("次にやることは1つだけ", () => {
    expect(row("o-b-1").action?.label).toBe("内容を確認した");
    expect(row("o-e-1").action?.label).toBe("入金を確認した");
    expect(row("o-a-2").action?.label).toBe("梱包済みにする");
    expect(row("o-a-1").action?.label).toBe("送り状を作る");
    expect(row("o-f-1").action?.label).toBe("代金の受取を確認した");
    expect(row("o-c-1").action).toBeNull();
    const confirmed = { ...state, orders: state.orders.map((o) => (o.code === "B" ? { ...o, destinations: o.destinations.map((d) => ({ ...d, status: "確認済み" as const })) } : o)) };
    expect(workRows(confirmed, DEMO_TODAY).find((r) => r.dest.id === "o-b-1")!.action?.label).toBe("振込のご案内を送る");
  });

  it("上の件数（デモの今日 7/19）", () => {
    expect(taskSummary(rows, DEMO_TODAY)).toEqual({ 入金待ち: 1, 梱包待ち: 1, 本日発送: 1, 配達3日以内: 1 });
    expect(matchesFilter(row("o-a-1"), "本日発送", DEMO_TODAY)).toBe(true);
    expect(row("o-a-1").urgency).toBe("3日以内");
    expect(row("o-e-1").urgency).toBeNull();
    expect(workRows(state, "2026-07-21").find((r) => r.dest.id === "o-a-1")!.urgency).toBe("過ぎている");
  });

  it("期限が近い順。やることが残っていない発送ずみは下", () => {
    expect(sortByDue(rows).map((r) => r.dest.id)).toEqual(["o-a-2", "o-a-1", "o-e-1", "o-b-1", "o-d-2", "o-f-1", "o-c-1", "o-d-1"]);
  });

  it("贈答（のし有り）でしぼれる", () => {
    expect(rows.filter((r) => matchesFilter(r, "贈答", DEMO_TODAY)).map((r) => r.dest.id).sort()).toEqual(["o-a-1", "o-a-2", "o-d-1", "o-d-2"]);
  });

  it("発送時期は幅のまま持ち、始まったかだけを見る", () => {
    expect(inShipSeason(dest("o-a-1"), DEMO_TODAY)).toBe(true); // 桃（ジャムは通年）
    expect(inShipSeason(dest("o-b-1"), DEMO_TODAY)).toBe(false); // 梨は8月下旬から
    expect(inShipSeason({ items: [{ productId: "jam", qty: 1 }] }, DEMO_TODAY)).toBeNull();
    expect(inShipSeason({ items: [{ productId: "ichigo", qty: 1 }] }, "2027-01-10")).toBe(true); // 年をまたぐ
  });
});

describe("受注登録（電話で聞きながら）", () => {
  it("郵便番号から市区まで（全角・ハイフンなしでも）", () => {
    expect(lookupPostal("530-0001")).toBe("大阪府大阪市北区");
    expect(lookupPostal("５３００００１")).toBe("大阪府大阪市北区");
    expect(lookupPostal("530")).toBeNull();
    expect(lookupPostal("999-9999")).toBeNull();
  });
  it("前回の注文は、いちばん新しいもの", () => {
    expect(lastOrderOf(state, "c-sato")?.code).toBe("D");
    expect(lastOrderOf(state, "nobody")).toBeNull();
  });
  it("足りないものを数える", () => {
    const d = { ...order("B").destinations[0] };
    expect(missingForOrder({ name: "", phone: "" }, [{ ...d, items: [], address: "" }], true)).toEqual([
      "注文者の名前",
      "注文者の電話番号",
      "届け先の商品",
      "届け先の住所",
    ]);
    expect(missingForOrder({ name: "高橋 里奈", phone: "" }, [d], false)).toEqual([]);
  });
  it("読み上げのまとめ（注文A）", () => {
    const r = orderReadback("山田 花子", order("A").destinations, "振込", PRICING, ISSUER);
    expect(r.total).toBe(16000);
    expect(r.lines[0]).toBe("山田 花子様のご注文です。");
    expect(r.lines[1]).toContain("田中 一郎様へ");
    expect(r.lines[1]).toContain("配達希望 7月20日 午前中");
    expect(r.lines.at(-1)).toContain("ご入金を確認してから発送します");
    const f = orderReadback("木村 浩二", order("F").destinations, "代引き", PRICING, ISSUER);
    expect(f.total).toBe(5330);
    expect(f.breakdown.find((b) => b.label === "代引き手数料")?.amount).toBe(330);
  });
});

describe("商品の設定（発送時期のめど・受付上限）", () => {
  it("受付上限まであと何箱か（桃 秀品は上限20・想定）", () => {
    expect(orderedCount(state, "momo-best")).toBe(2);
    expect(remainingOf(state, "momo-best")).toBe(18);
    expect(remainingOf(state, "jam")).toBeNull();
  });
  it("設定を変えても、もう受けた注文の発送時期は変わらない。新しい注文には新しい時期", () => {
    const changed = setCatalog(state, "momo-best", { shipWindow: "7月上旬〜7月下旬ごろ" });
    expect(shipWindowOf(changed.orders.find((o) => o.code === "A")!.destinations[1])).toEqual(["7月中旬〜8月上旬ごろ"]);
    const r = addOrder(
      changed,
      {
        channel: "電話",
        payment: "振込",
        receivedAt: "2026-07-19",
        customerId: "c-yamada",
        newCustomer: null,
        destinations: [{ ...order("A").destinations[1], items: [{ productId: "momo-best", qty: 1 }] }],
        memo: "",
      },
      () => "x",
    );
    expect(shipWindowOf(r.order.destinations[0])).toEqual(["7月上旬〜7月下旬ごろ"]);
  });
  it("この注文だけ時期を直せる", () => {
    const s2 = setDestShipWindow(state, "o-e-1", "8月中旬ごろ（天候で遅れ）");
    expect(shipWindowOf(s2.orders.find((o) => o.code === "E")!.destinations[0])).toEqual(["8月中旬ごろ（天候で遅れ）"]);
    expect(shipWindowOf(dest("o-e-1"))).toEqual(["7月中旬〜8月上旬ごろ"]);
  });
});

describe("完了と、過去分に畳む", () => {
  const rows = workRows(state, DEMO_TODAY);
  it("完了は、発送済み＋入金済み（代引きは代金受取済み）。片方だけは未完了", () => {
    expect(isComplete("振込", "発送済み")).toBe(true);
    expect(isComplete("代引き", "発送済み")).toBe(false); // 発送したが代金はまだ
    expect(isComplete("代引き", "代金受取済み")).toBe(true);
    expect(isComplete("振込", "入金済み")).toBe(false); // 入金したが発送はまだ
    expect(rows.filter((r) => r.complete).map((r) => r.dest.id).sort()).toEqual(["o-c-1", "o-d-1"]);
  });
  it("完了から30日をこえたものだけ畳む。未完了は年をまたいでも残す", () => {
    const { shown, past } = splitPastDone(rows, DEMO_TODAY);
    expect(past.map((r) => r.dest.id)).toEqual(["o-c-1"]); // 前のシーズン（2025/12）の完了
    expect(shown.map((r) => r.dest.id)).toContain("o-d-1"); // 6/22 完了は直近
    const later = splitPastDone(workRows(state, "2027-03-01"), "2027-03-01");
    expect(later.shown.every((r) => !r.complete)).toBe(true);
    expect(later.shown.map((r) => r.dest.id)).toContain("o-b-1");
  });
  it("完了になった日を残す", () => {
    const s2 = setShipStatus(state, "o-f-1", "代金受取済み", "2026-07-19");
    expect(s2.orders.find((o) => o.code === "F")!.destinations[0].doneAt).toBe("2026-07-19");
  });
  it("しぼりこみは札の名前にそろえる", () => {
    expect(rows.filter((r) => matchesFilter(r, "未案内", DEMO_TODAY)).map((r) => r.dest.id)).toEqual(["o-b-1"]);
    expect(rows.filter((r) => matchesFilter(r, "受付", DEMO_TODAY)).map((r) => r.dest.id)).toEqual(["o-b-1"]);
    expect(rows.filter((r) => matchesFilter(r, "完了", DEMO_TODAY))).toHaveLength(2);
  });
});

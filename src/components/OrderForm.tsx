"use client";

import { useState } from "react";
import { PRICING, PRODUCTS } from "@/lib/demo-data";
import { addOrder, calcDestination, codAllowed, productOf, regionFromAddress, yen } from "@/lib/orders";
import { useOrders } from "@/lib/store";
import {
  CHANNELS,
  PAYMENTS,
  type Payment,
  OMOTE,
  REGIONS,
  TIME_SLOTS,
  type Channel,
  type Destination,
  type Omote,
  type Order,
  type OrdersState,
  type Region,
  type TimeSlot,
} from "@/lib/types";
import { CustomerSearch } from "./CustomerSearch";
import { btn, Field, inputCls, Notice } from "./ui";

type Person = { name: string; kana?: string; phone: string; postal: string; address: string };

type DestDraft = Person & {
  key: number;
  same: boolean; // 注文者と同じ（自宅に送る）
  region: Region;
  regionTouched: boolean;
  qty: Record<string, number>;
  box: boolean;
  wrap: boolean;
  noshi: boolean;
  omote: Omote;
  noshiName: string;
  deliveryDate: string;
  timeSlot: TimeSlot | "";
};

const EMPTY_PERSON: Person = { name: "", phone: "", postal: "", address: "" };

function newDest(key: number, same: boolean): DestDraft {
  return {
    ...EMPTY_PERSON,
    key,
    same,
    region: "関東",
    regionTouched: false,
    qty: {},
    box: false,
    wrap: false,
    noshi: false,
    omote: "御中元",
    noshiName: "",
    deliveryDate: "",
    timeSlot: "",
  };
}

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** 「2026/7/6(月) 桃 秀品 2kg×2（2か所へ）」のような、前回の注文の一言 */
function lastOrderText(state: OrdersState, customerId: string): string | null {
  const o = state.orders.filter((x) => x.customerId === customerId).sort((a, b) => b.receivedAt.localeCompare(a.receivedAt))[0];
  const c = state.customers.find((x) => x.id === customerId);
  const h = c?.history.slice().sort((a, b) => b.date.localeCompare(a.date))[0];
  if (o && (!h || o.receivedAt >= h.date)) {
    const items = o.destinations.flatMap((d) => d.items.map((it) => `${productOf(it.productId).name}×${it.qty}`));
    const to = o.destinations.length > 1 ? `（${o.destinations.length}か所へ）` : "";
    return `${o.receivedAt.slice(0, 4)}/${Number(o.receivedAt.slice(5, 7))}/${Number(o.receivedAt.slice(8))} ${items.join("、")}${to}`;
  }
  if (h) return `${h.date.slice(0, 4)}/${Number(h.date.slice(5, 7))}/${Number(h.date.slice(8))} ${h.summary}`;
  return null;
}

/** 台帳の内容から、入力欄で書きかえたところ */
function changedFields(c: Person, p: Person): string[] {
  const labels: [keyof Person, string][] = [
    ["name", "名前"],
    ["kana", "よみがな"],
    ["phone", "電話"],
    ["postal", "郵便番号"],
    ["address", "住所"],
  ];
  return labels.filter(([k]) => (c[k] ?? "").trim() !== (p[k] ?? "").trim()).map(([, l]) => l);
}

function makeId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

/** 下書きから、保存する届け先の形にする（注文者と同じなら、注文者の名前・住所を使う） */
function toDestination(d: DestDraft, orderer: Person): Omit<Destination, "id" | "status"> {
  const p = d.same ? orderer : d;
  const auto = regionFromAddress(p.address);
  return {
    name: p.name.trim(),
    phone: p.phone.trim(),
    postal: p.postal.trim(),
    address: p.address.trim(),
    region: d.regionTouched || !auto ? d.region : auto,
    items: PRODUCTS.filter((x) => (d.qty[x.id] ?? 0) > 0).map((x) => ({ productId: x.id, qty: d.qty[x.id] })),
    options: { box: d.box, wrap: d.wrap, noshi: d.noshi ? { omote: d.omote, name: d.noshiName.trim() } : null },
    deliveryDate: d.deliveryDate || null,
    timeSlot: d.timeSlot || null,
  };
}

/**
 * 注文の入力フォーム。農園の人が電話・FAXを見ながら入れる（admin）か、
 * お客さんが自分で入れる（customer）か。どちらも同じ受注一覧に入る。
 */
export function OrderForm({ mode, onDone }: { mode: "admin" | "customer"; onDone: (order: Order) => void }) {
  const [state, update] = useOrders();
  const [channel, setChannel] = useState<Channel>("電話");
  const [receivedAt, setReceivedAt] = useState(today);
  const [customerId, setCustomerId] = useState<string>(""); // "" = 新しいお客さん
  const [person, setPerson] = useState<Person>(EMPTY_PERSON);
  const [dests, setDests] = useState<DestDraft[]>([newDest(1, mode === "customer")]);
  const [memo, setMemo] = useState("");
  const [paymentChoice, setPaymentChoice] = useState<Payment>("振込");
  const [errors, setErrors] = useState<string[]>([]);

  const existing = state.customers.find((c) => c.id === customerId);
  const orderer: Person = person;
  const pastDests = existing
    ? state.orders
        .filter((o) => o.customerId === existing.id)
        .flatMap((o) => o.destinations)
        .filter((d, i, all) => all.findIndex((x) => x.name === d.name && x.address === d.address) === i)
    : [];

  const lastOrder = existing ? lastOrderText(state, existing.id) : null;

  const finals = dests.map((d) => toDestination(d, orderer));
  // 代引きは、届け先がすべて注文者の自宅のときだけ（贈答品は受け取る人が払うことになるため）
  // 「注文者と同じ」の届け先か、住所を入れて自宅と同じとわかる届け先だけなら代引きにできる
  const codOk = dests.every((d, i) => d.same || (finals[i].address.trim() !== "" && codAllowed(orderer, [finals[i]])));
  const payment: Payment = paymentChoice === "代引き" && !codOk ? "振込" : paymentChoice;
  const total = finals.reduce((n, d) => n + calcDestination(d, PRICING, payment).subtotal, 0);

  function patch(key: number, change: Partial<DestDraft>) {
    setDests((ds) => ds.map((d) => (d.key === key ? { ...d, ...change } : d)));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: string[] = [];
    if (!orderer.name.trim()) errs.push("注文者の名前を入れてください");
    if (mode === "customer" && !orderer.phone.trim()) errs.push("注文者の電話番号を入れてください");
    finals.forEach((d, i) => {
      const n = dests.length > 1 ? `届け先${i + 1}: ` : "届け先: ";
      if (!d.name) errs.push(`${n}名前を入れてください`);
      if (!d.address) errs.push(`${n}住所を入れてください`);
      if (d.items.length === 0) errs.push(`${n}商品の数を1つ以上にしてください`);
    });
    setErrors(errs);
    if (errs.length > 0) return;
    let created: Order | null = null;
    update((s) => {
      const r = addOrder(
        s,
        {
          channel: mode === "customer" ? "フォーム" : channel,
          payment,
          receivedAt: mode === "customer" ? today() : receivedAt,
          customerId: existing?.id ?? null,
          newCustomer: {
            name: person.name.trim(),
            kana: person.kana?.trim() || undefined,
            phone: person.phone.trim(),
            postal: person.postal.trim(),
            address: person.address.trim(),
          },
          destinations: finals,
          memo: memo.trim(),
        },
        makeId,
      );
      created = r.order;
      return r.state;
    });
    if (created) onDone(created);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      {mode === "admin" && (
        <fieldset className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
          <legend className="px-1 font-bold">受付</legend>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="受付経路">
            {CHANNELS.map((c) => (
              <label
                key={c}
                className={`flex min-h-11 cursor-pointer items-center rounded-lg border-2 px-4 ${
                  channel === c ? "border-primary bg-ok-bg font-bold" : "border-line"
                }`}
              >
                <input type="radio" name="channel" value={c} checked={channel === c} onChange={() => setChannel(c)} className="sr-only" />
                {c}
              </label>
            ))}
          </div>
          <Field label="受付日" htmlFor="receivedAt">
            <input id="receivedAt" type="date" className={inputCls} value={receivedAt} onChange={(e) => setReceivedAt(e.target.value)} />
          </Field>
        </fieldset>
      )}

      <fieldset className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
        <legend className="px-1 font-bold">{mode === "admin" ? "注文者（請求先）" : "ご注文者さま"}</legend>
        {existing ? (
          <div className="flex flex-col gap-1 rounded-lg border-2 border-primary bg-ok-bg p-3 text-ok-ink">
            <p>
              顧客台帳の <b>{existing.name}様</b> を選んでいます。下の欄に、台帳の名前・電話・住所を入れました。
            </p>
            {lastOrder && <p className="text-sm">前回: {lastOrder}</p>}
            {existing.note && <p className="text-sm">メモ: {existing.note}</p>}
            <button
              type="button"
              className="self-start text-sm underline"
              onClick={() => {
                setCustomerId("");
                setPerson(EMPTY_PERSON);
              }}
            >
              ちがう人を選びなおす
            </button>
          </div>
        ) : (
          mode === "admin" && (
            <CustomerSearch
              state={state}
              onPick={(c) => {
                setCustomerId(c.id);
                setPerson({ name: c.name, kana: c.kana ?? "", phone: c.phone, postal: c.postal, address: c.address });
              }}
              onNew={(q) => {
                // 探した言葉を、電話番号か名前として下の欄に入れておく
                const digits = q.replace(/[^0-9０-９-－]/g, "");
                if (q && digits === q) setPerson((x) => ({ ...x, phone: q }));
                else if (q) setPerson((x) => ({ ...x, name: q }));
                requestAnimationFrame(() => document.getElementById(q && digits === q ? "orderer-phone" : "orderer-name")?.focus());
              }}
            />
          )
        )}
        {mode === "admin" && (
          <p className="text-sm text-muted">
            {existing
              ? "電話番号や住所が変わっていたら、ここで直してください。登録すると台帳も新しくなります。"
              : "新しいお客さんは、下に入力してください。"}
          </p>
        )}
        {existing && changedFields(existing, person).length > 0 && (
          <p className="text-sm font-bold text-short">台帳から変わったところ: {changedFields(existing, person).join("・")}（登録すると台帳も直ります）</p>
        )}
        <PersonFields prefix="orderer" withKana={mode === "admin"} value={person} onChange={(p) => setPerson((x) => ({ ...x, ...p }))} />
      </fieldset>

      {dests.map((d, i) => {
        const fin = finals[i];
        const calc = calcDestination(fin, PRICING, payment);
        const auto = regionFromAddress((d.same ? orderer : d).address);
        return (
          <fieldset key={d.key} className="flex flex-col gap-3 rounded-xl border-2 border-primary/40 bg-surface p-4">
            <legend className="px-1 font-bold">{dests.length > 1 ? `届け先 ${i + 1}` : mode === "admin" ? "届け先" : "お届け先"}</legend>

            <label className="flex min-h-11 items-center gap-2">
              <input type="checkbox" className="size-5" checked={d.same} onChange={(e) => patch(d.key, { same: e.target.checked })} />
              注文者と同じ（自宅に送る）
            </label>

            {!d.same && (
              <>
                {pastDests.length > 0 && (
                  <div className="flex flex-col gap-1">
                    <span className="text-sm text-muted">前に送った相手（押すと、名前・電話・住所が入ります）</span>
                    <div className="flex flex-wrap gap-2">
                      {pastDests.map((p) => {
                        const on = d.name === p.name && d.address === p.address;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            aria-pressed={on}
                            onClick={() =>
                              patch(d.key, { name: p.name, phone: p.phone, postal: p.postal, address: p.address, region: p.region, regionTouched: true })
                            }
                            className={`min-h-11 rounded-lg border-2 px-3 text-left text-[15px] ${
                              on ? "border-primary bg-ok-bg font-bold" : "border-line bg-surface hover:border-primary"
                            }`}
                          >
                            {p.name}様<span className="ml-1 text-sm font-normal text-muted">{p.address.slice(0, 3)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                <PersonFields prefix={`d${d.key}`} value={d} onChange={(p) => patch(d.key, p)} />
              </>
            )}

            <Field label={`送料の地域${auto && !d.regionTouched ? "（住所から自動で選びました）" : ""}`} htmlFor={`region-${d.key}`}>
              <select
                id={`region-${d.key}`}
                className={inputCls}
                value={fin.region}
                onChange={(e) => patch(d.key, { region: e.target.value as Region, regionTouched: true })}
              >
                {REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}（常温{yen(PRICING.shipping[r].常温)}・クール{yen(PRICING.shipping[r].クール)}）
                  </option>
                ))}
              </select>
            </Field>

            <div className="flex flex-col gap-1">
              <span className="text-sm text-muted">商品と数</span>
              <ul className="flex flex-col divide-y divide-line rounded-lg border border-line">
                {PRODUCTS.map((p) => {
                  const q = d.qty[p.id] ?? 0;
                  return (
                    <li key={p.id} className="flex items-center gap-2 px-3 py-1.5">
                      <span className="flex-1">
                        {p.name}
                        <span className={`ml-1.5 whitespace-nowrap rounded px-1 text-[12px] ${p.temp === "クール" ? "bg-ok-bg text-ok-ink" : "bg-track"}`}>{p.temp}</span>
                        <span className="block text-[13px] text-muted">
                          {yen(p.price)}・{p.season}
                        </span>
                        <span className="block text-[13px] text-muted">発送予定: {p.shipWindow}</span>
                      </span>
                      <button type="button" aria-label={`${p.name}を1つ減らす`} className="size-10 rounded-lg border border-muted text-lg disabled:opacity-30" disabled={q === 0} onClick={() => patch(d.key, { qty: { ...d.qty, [p.id]: q - 1 } })}>
                        −
                      </button>
                      <span className="w-6 text-center font-bold tabular-nums" aria-live="polite">
                        {q}
                      </span>
                      <button type="button" aria-label={`${p.name}を1つ増やす`} className="size-10 rounded-lg border border-muted text-lg" onClick={() => patch(d.key, { qty: { ...d.qty, [p.id]: q + 1 } })}>
                        ＋
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-sm text-muted">贈答オプション</span>
              <div className="flex flex-wrap gap-x-5">
                <label className="flex min-h-11 items-center gap-2">
                  <input type="checkbox" className="size-5" checked={d.box} onChange={(e) => patch(d.key, { box: e.target.checked })} />
                  化粧箱（{yen(PRICING.options.box)}）
                </label>
                <label className="flex min-h-11 items-center gap-2">
                  <input type="checkbox" className="size-5" checked={d.wrap} onChange={(e) => patch(d.key, { wrap: e.target.checked })} />
                  包装紙（{yen(PRICING.options.wrap)}）
                </label>
                <label className="flex min-h-11 items-center gap-2">
                  <input type="checkbox" className="size-5" checked={d.noshi} onChange={(e) => patch(d.key, { noshi: e.target.checked })} />
                  のし（{PRICING.options.noshi === 0 ? "無料" : yen(PRICING.options.noshi)}）
                </label>
              </div>
              {d.noshi && (
                <div className="grid grid-cols-2 gap-3">
                  <Field label="表書き" htmlFor={`omote-${d.key}`}>
                    <select id={`omote-${d.key}`} className={inputCls} value={d.omote} onChange={(e) => patch(d.key, { omote: e.target.value as Omote })}>
                      {OMOTE.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="名入れ" htmlFor={`noshiName-${d.key}`}>
                    <input id={`noshiName-${d.key}`} className={inputCls} value={d.noshiName} placeholder="例: 山田" onChange={(e) => patch(d.key, { noshiName: e.target.value })} />
                  </Field>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="配達希望日" htmlFor={`date-${d.key}`}>
                <input id={`date-${d.key}`} type="date" className={inputCls} value={d.deliveryDate} onChange={(e) => patch(d.key, { deliveryDate: e.target.value })} />
              </Field>
              <Field label="時間帯" htmlFor={`slot-${d.key}`}>
                <select id={`slot-${d.key}`} className={inputCls} value={d.timeSlot} onChange={(e) => patch(d.key, { timeSlot: e.target.value as TimeSlot | "" })}>
                  <option value="">指定なし</option>
                  {TIME_SLOTS.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </Field>
            </div>

            <dl className="grid grid-cols-[1fr_auto] gap-x-4 rounded-lg bg-background p-3 text-[15px] tabular-nums">
              <dt>商品</dt>
              <dd className="text-right">{yen(calc.goods)}</dd>
              {calc.options > 0 && (
                <>
                  <dt>オプション</dt>
                  <dd className="text-right">{yen(calc.options)}</dd>
                </>
              )}
              <dt>常温の送料</dt>
              <dd className="text-right">{calc.ambientGoods === 0 ? "—" : calc.ambientFee === 0 ? "無料" : yen(calc.ambientFee)}</dd>
              <dt>クールの送料</dt>
              <dd className="text-right">{calc.coolGoods === 0 ? "—" : yen(calc.coolFee)}</dd>
              {calc.codFee > 0 && (
                <>
                  <dt>代引き手数料</dt>
                  <dd className="text-right">{yen(calc.codFee)}</dd>
                </>
              )}
              <dt className="border-t border-line pt-1 font-bold">この届け先の小計</dt>
              <dd className="border-t border-line pt-1 text-right font-bold">{yen(calc.subtotal)}</dd>
            </dl>
            {calc.untilFree !== null && (
              <Notice tone="short">
                常温の商品をあと<b>{yen(calc.untilFree)}</b>分ふやすと、常温の送料（{yen(calc.ambientFee)}）が無料になります。
              </Notice>
            )}
            {calc.coolGoods > 0 && calc.ambientGoods > 0 && (
              <p className="text-sm text-muted">クールと常温が混ざっているので、荷物は2個（送り状も2枚）になります。</p>
            )}

            {dests.length > 1 && (
              <button type="button" className={`${btn.danger} self-start`} onClick={() => setDests((ds) => ds.filter((x) => x.key !== d.key))}>
                この届け先を消す
              </button>
            )}
          </fieldset>
        );
      })}

      <button
        type="button"
        className={`${btn.sub} self-start`}
        onClick={() => setDests((ds) => [...ds, newDest(Math.max(...ds.map((x) => x.key)) + 1, false)])}
      >
        ＋ 別の届け先を足す（贈答で何か所かに送る）
      </button>

      <fieldset className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
        <legend className="px-1 font-bold">お支払い方法</legend>
        <div className="flex flex-col gap-2" role="radiogroup" aria-label="お支払い方法">
          {PAYMENTS.map((pm) => {
            const disabled = pm === "代引き" && !codOk;
            return (
              <label
                key={pm}
                className={`flex min-h-11 items-start gap-2 rounded-lg border-2 px-3 py-2 ${
                  payment === pm ? "border-primary bg-ok-bg" : "border-line"
                } ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
              >
                <input
                  type="radio"
                  name="payment"
                  value={pm}
                  checked={payment === pm}
                  disabled={disabled}
                  onChange={() => setPaymentChoice(pm)}
                  className="mt-1 size-5"
                />
                <span>
                  <b>{pm === "振込" ? "銀行振込（先払い）" : "代引き（お届けのときに払う）"}</b>
                  <span className="block text-sm text-muted">
                    {pm === "振込"
                      ? "入金を確認してから、梱包・発送します。"
                      : `代引き手数料 ${yen(PRICING.codFee)}（届け先1か所ごと）。届け先がご自宅のときだけ選べます。`}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
        {!codOk && (
          <p className="text-sm text-muted">
            {paymentChoice === "代引き" ? "届け先にご自宅以外が入ったので、振込に切りかえました。" : ""}
            贈答（ご自宅以外への届け先）があるときは、受け取る方が代金を払うことになるので代引きは使えません。
          </p>
        )}
      </fieldset>

      <Field label={mode === "admin" ? "メモ（FAXの補足、電話で聞いたことなど）" : "ご要望（任意）"} htmlFor="memo">
        <textarea id="memo" rows={2} className={inputCls} value={memo} onChange={(e) => setMemo(e.target.value)} />
      </Field>

      <div className="sticky bottom-0 -mx-4 flex flex-col gap-2 border-t border-line bg-background/95 px-4 py-3 backdrop-blur">
        {errors.length > 0 && (
          <div role="alert" className="rounded-lg border border-short bg-short-bg px-3 py-2 text-[15px] text-short-ink">
            <ul className="list-disc pl-5">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex items-center gap-3">
          <span className="flex-1">
            合計 <b className="text-xl tabular-nums">{yen(total)}</b>
            <span className="ml-1 text-sm text-muted">（税込・送料込み）</span>
          </span>
          <button type="submit" className={btn.main}>
            {mode === "admin" ? "受注を登録する" : "注文を送る"}
          </button>
        </div>
      </div>
    </form>
  );
}

function PersonFields({
  prefix,
  value,
  onChange,
  withKana = false,
}: {
  prefix: string;
  value: Person;
  onChange: (p: Partial<Person>) => void;
  withKana?: boolean;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="名前" htmlFor={`${prefix}-name`}>
        <input id={`${prefix}-name`} className={inputCls} autoComplete="off" value={value.name} onChange={(e) => onChange({ name: e.target.value })} />
      </Field>
      {withKana && (
        <Field label="よみがな（次から、ひらがなで探せます）" htmlFor={`${prefix}-kana`}>
          <input id={`${prefix}-kana`} className={inputCls} autoComplete="off" placeholder="例: やまだ はなこ" value={value.kana ?? ""} onChange={(e) => onChange({ kana: e.target.value })} />
        </Field>
      )}
      <Field label="電話" htmlFor={`${prefix}-phone`}>
        <input id={`${prefix}-phone`} type="tel" className={inputCls} autoComplete="off" value={value.phone} onChange={(e) => onChange({ phone: e.target.value })} />
      </Field>
      <Field label="郵便番号" htmlFor={`${prefix}-postal`}>
        <input id={`${prefix}-postal`} className={inputCls} inputMode="numeric" autoComplete="off" placeholder="例: 330-0000" value={value.postal} onChange={(e) => onChange({ postal: e.target.value })} />
      </Field>
      <Field label="住所（都道府県から）" htmlFor={`${prefix}-address`}>
        <input id={`${prefix}-address`} className={inputCls} autoComplete="off" placeholder="例: 大阪府大阪市北区…" value={value.address} onChange={(e) => onChange({ address: e.target.value })} />
      </Field>
    </div>
  );
}

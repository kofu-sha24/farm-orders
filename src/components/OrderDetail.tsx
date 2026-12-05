"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatLong } from "@/lib/dates";
import { PRICING } from "@/lib/demo-data";
import { calcDestination, orderTotal, parcelsOf, paymentState, removeOrder, setDestShipWindow, shipWindowOf, yen } from "@/lib/orders";
import { useOrders } from "@/lib/store";
import { DestRow, PaymentActions } from "./OrderCard";
import { btn, Card, ChannelChip, inputCls, Notice, StatusChip } from "./ui";

export function OrderDetail({ id, created }: { id: string; created: boolean }) {
  const [state, update] = useOrders();
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const order = state.orders.find((o) => o.id === id);

  if (!order) {
    return (
      <Card>
        <p>この注文は見つかりません。消されたか、デモを最初に戻した可能性があります。</p>
        <Link href="/admin" className="underline">
          受注一覧へ
        </Link>
      </Card>
    );
  }
  const customer = state.customers.find((c) => c.id === order.customerId);

  return (
    <>
      {created && <Notice>注文{order.code}を登録しました。受注一覧の「受付」に入っています。</Notice>}
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-xl font-bold">注文{order.code}</h1>
        <ChannelChip channel={order.channel} />
        <ChannelChip channel={order.payment} />
        <span className="text-sm text-muted">{formatLong(order.receivedAt)} 注文</span>
        {order.takenBy && (
          <span className="w-full text-sm text-muted">
            受けた人: {order.takenBy}
            {order.createdAt && `（登録 ${new Date(order.createdAt).toLocaleString("ja-JP", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}）`}
          </span>
        )}
        <Link href="/admin" className="ml-auto text-sm underline">
          受注一覧へ
        </Link>
      </div>

      <Card>
        <h2 className="font-bold">注文者（請求先）</h2>
        <p>
          <b>{customer?.name}様</b>
          <span className="ml-2 text-sm text-muted">{customer?.phone}</span>
        </p>
        <p className="text-sm text-muted">{customer?.address || "住所は未確認"}</p>
        {order.memo && <p className="rounded-lg bg-background p-2 text-[15px]">メモ: {order.memo}</p>}
      </Card>

      {order.destinations.map((d, i) => {
        const c = calcDestination(d, PRICING, order.payment);
        const parcels = parcelsOf(d);
        return (
          <Card key={d.id}>
            <h2 className="font-bold">
              届け先{order.destinations.length > 1 ? ` ${i + 1}` : ""}
              <span className="ml-2 text-sm font-normal text-muted">
                〒{d.postal || "—"} {d.address} / {d.phone || "電話なし"}
              </span>
            </h2>
            <ul>
              <DestRow order={order} d={d} />
            </ul>
            {d.status !== "発送済み" && d.status !== "代金受取済み" && <ShipWindowEditor destId={d.id} current={shipWindowOf(d).join("／")} />}
            <dl className="grid grid-cols-[1fr_auto] gap-x-4 rounded-lg bg-background p-3 text-[15px] tabular-nums">
              <dt>商品（常温 {yen(c.ambientGoods)}・クール {yen(c.coolGoods)}）</dt>
              <dd className="text-right">{yen(c.goods)}</dd>
              <dt>オプション</dt>
              <dd className="text-right">{yen(c.options)}</dd>
              <dt>常温の送料（{d.region}）</dt>
              <dd className="text-right">
                {c.ambientGoods === 0 ? "—" : c.ambientFee === 0 ? `無料（${yen(PRICING.freeShippingMin)}以上）` : yen(c.ambientFee)}
              </dd>
              <dt>クールの送料（{d.region}）</dt>
              <dd className="text-right">{c.coolGoods === 0 ? "—" : yen(c.coolFee)}</dd>
              {order.payment === "代引き" && (
                <>
                  <dt>代引き手数料</dt>
                  <dd className="text-right">{yen(c.codFee)}</dd>
                </>
              )}
              <dt className="border-t border-line pt-1 font-bold">小計</dt>
              <dd className="border-t border-line pt-1 text-right font-bold">{yen(c.subtotal)}</dd>
            </dl>
            {c.untilFree !== null && (
              <p className="text-sm text-short">常温の商品があと{yen(c.untilFree)}分で、常温の送料が無料になります（お客さんへの提案に）。</p>
            )}
            <p className="text-sm text-muted">荷物 {parcels.length}個（{parcels.map((p) => p.temp).join("・")}）</p>
          </Card>
        );
      })}

      <Card>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-bold">お支払い（{order.payment}）</h2>
          <StatusChip status={paymentState(order)} />
          <b className="ml-auto text-lg tabular-nums">合計 {yen(orderTotal(order, PRICING))}</b>
        </div>
        {order.payment === "振込" ? (
          <>
            <p className="text-sm text-muted">先払いです。入金を確認してから梱包・発送します。</p>
            <PaymentActions order={order} customer={customer} />
            <Link href={`/admin/invoices/${order.id}`} className="text-sm underline">
              請求書を見る・印刷する
            </Link>
          </>
        ) : (
          <p className="text-sm text-muted">
            お届けのときに、配送業者が代金を受け取ります（代引き手数料 {yen(PRICING.codFee)}／届け先1か所）。発送後、代金が入ったら届け先ごとに「代金の受取を確認した」を押します。
          </p>
        )}
      </Card>

      <div>
        {confirmDelete ? (
          <div className="flex flex-wrap items-center gap-2">
            <span>注文{order.code}を消します。よろしいですか？</span>
            <button
              type="button"
              className={btn.danger}
              onClick={() => {
                update((s) => removeOrder(s, order.id));
                router.push("/admin");
              }}
            >
              消す
            </button>
            <button type="button" className={btn.sub} onClick={() => setConfirmDelete(false)}>
              やめる
            </button>
          </div>
        ) : (
          <button type="button" className="text-sm text-short underline" onClick={() => setConfirmDelete(true)}>
            この注文を消す
          </button>
        )}
      </div>
    </>
  );
}

/** この届け先の発送時期のめどを、この注文だけ直す（天候で遅れる・早まるとき） */
function ShipWindowEditor({ destId, current }: { destId: string; current: string }) {
  const [, update] = useOrders();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(current);
  if (!editing)
    return (
      <p className="text-[15px]">
        <button
          type="button"
          className="text-sm text-primary underline"
          onClick={() => {
            setText(current);
            setEditing(true);
          }}
        >
          発送予定をこの注文だけ直す（天候で前後するとき）
        </button>
      </p>
    );
  return (
    <div className="flex flex-col gap-2 rounded-lg bg-background p-3">
      <label htmlFor={`win-${destId}`} className="text-sm text-muted">
        発送時期のめど（直したら、お客さんにも連絡してください）
      </label>
      <input id={`win-${destId}`} className={inputCls} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="flex gap-2">
        <button
          type="button"
          className={btn.main}
          disabled={!text.trim()}
          onClick={() => {
            update((s) => setDestShipWindow(s, destId, text.trim()));
            setEditing(false);
          }}
        >
          直す
        </button>
        <button type="button" className={btn.sub} onClick={() => setEditing(false)}>
          やめる
        </button>
      </div>
    </div>
  );
}

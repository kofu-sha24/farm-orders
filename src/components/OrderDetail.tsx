"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatLong } from "@/lib/dates";
import { PRICING } from "@/lib/demo-data";
import { calcDestination, orderTotal, parcelsOf, removeOrder, setBilling, yen } from "@/lib/orders";
import { useOrders } from "@/lib/store";
import { BILL_STATUSES } from "@/lib/types";
import { DestRow } from "./OrderCard";
import { btn, Card, ChannelChip, Notice, StatusChip } from "./ui";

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
        <span className="text-sm text-muted">{formatLong(order.receivedAt)} 受付</span>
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
        const c = calcDestination(d, PRICING);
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
              <DestRow d={d} />
            </ul>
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
          <h2 className="font-bold">請求</h2>
          <StatusChip status={order.billing} />
          <b className="ml-auto text-lg tabular-nums">合計 {yen(orderTotal(order, PRICING))}</b>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="請求の状態">
          {BILL_STATUSES.map((b) => (
            <button
              key={b}
              type="button"
              aria-pressed={order.billing === b}
              onClick={() => update((s) => setBilling(s, [order.id], b))}
              className={`min-h-10 rounded-lg border-2 px-3 text-sm ${order.billing === b ? "border-primary bg-ok-bg font-bold" : "border-line"}`}
            >
              {b}
            </button>
          ))}
        </div>
        <Link href={`/admin/invoices?month=${order.receivedAt.slice(0, 7)}`} className="text-sm underline">
          {Number(order.receivedAt.slice(5, 7))}月分の請求書を見る
        </Link>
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

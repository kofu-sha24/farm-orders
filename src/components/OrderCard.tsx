"use client";

import Link from "next/link";
import { formatShort } from "@/lib/dates";
import { PRICING } from "@/lib/demo-data";
import { calcDestination, nextShipStatus, optionLabels, orderTotal, productOf, setShipStatus, yen } from "@/lib/orders";
import { useOrders } from "@/lib/store";
import type { Customer, Destination, Order } from "@/lib/types";
import { ChannelChip, StatusChip } from "./ui";

export function itemsText(d: Destination): string {
  return d.items.map((it) => `${productOf(it.productId).name}×${it.qty}`).join("、");
}

export function deliveryText(d: Destination): string {
  if (!d.deliveryDate && !d.timeSlot) return "指定なし";
  return [d.deliveryDate ? formatShort(d.deliveryDate) : "日付指定なし", d.timeSlot ?? ""].filter(Boolean).join(" ");
}

/** 届け先1か所の行。状態を1つ先に進めるボタン付き */
export function DestRow({ d, showMoney = false }: { d: Destination; showMoney?: boolean }) {
  const [, update] = useOrders();
  const next = nextShipStatus(d.status);
  const opts = optionLabels(d);
  const c = calcDestination(d, PRICING);
  return (
    <li className="flex flex-col gap-1 border-t border-line pt-2 first:border-t-0 first:pt-0">
      <div className="flex flex-wrap items-center gap-2">
        <StatusChip status={d.status} />
        <b>{d.name}様</b>
        <span className="text-sm text-muted">{d.region}</span>
        {showMoney && <span className="ml-auto text-sm tabular-nums">{yen(c.subtotal)}</span>}
      </div>
      <p className="text-[15px]">{itemsText(d)}</p>
      <p className="text-sm text-muted">
        配達希望: {deliveryText(d)}
        {opts.length > 0 && <span className="ml-2 font-bold text-foreground">🎁 {opts.join("・")}</span>}
      </p>
      {next && (
        <button
          type="button"
          onClick={() => update((s) => setShipStatus(s, d.id, next))}
          className="self-start rounded-md border border-primary px-3 py-1 text-sm font-bold text-primary hover:bg-ok-bg"
        >
          「{next}」にする
        </button>
      )}
    </li>
  );
}

export function OrderCard({ order, customer }: { order: Order; customer: Customer | undefined }) {
  return (
    <article className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Link href={`/admin/orders/${order.id}`} className="text-lg font-bold text-primary underline">
          注文{order.code}
        </Link>
        <ChannelChip channel={order.channel} />
        <span className="text-sm text-muted">{formatShort(order.receivedAt)} 受付</span>
        <span className="ml-auto flex items-center gap-2">
          <b className="tabular-nums">{yen(orderTotal(order, PRICING))}</b>
          <StatusChip status={order.billing} />
        </span>
      </div>
      <p className="text-[15px]">
        注文者: <b>{customer?.name ?? "（不明）"}様</b>
        {order.destinations.length > 1 && <span className="ml-2 text-sm text-muted">届け先 {order.destinations.length}か所</span>}
      </p>
      <ul className="flex flex-col gap-2 rounded-lg bg-background p-3">
        {order.destinations.map((d) => (
          <DestRow key={d.id} d={d} />
        ))}
      </ul>
    </article>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { formatShort } from "@/lib/dates";
import { ISSUER, PRICING } from "@/lib/demo-data";
import {
  ACTION_LABEL,
  advancePayment,
  calcDestination,
  canAdvancePayment,
  isOrderStep,
  nextStatus,
  optionLabels,
  orderTotal,
  paymentState,
  productOf,
  setShipStatus,
  shipWindowOf,
  transferGuide,
  yen,
} from "@/lib/orders";
import { useOrders } from "@/lib/store";
import type { Customer, Destination, Order } from "@/lib/types";
import { btn, ChannelChip, CopyButton, StatusChip } from "./ui";

export function itemsText(d: Destination): string {
  return d.items.map((it) => `${productOf(it.productId).name}×${it.qty}`).join("、");
}

export function deliveryText(d: Destination): string {
  if (!d.deliveryDate && !d.timeSlot) return "指定なし";
  return [d.deliveryDate ? formatShort(d.deliveryDate) : "日付指定なし", d.timeSlot ?? ""].filter(Boolean).join(" ");
}

const actionCls =
  "self-start rounded-md border-2 border-primary bg-surface px-3 py-1 text-sm font-bold text-primary hover:bg-ok-bg";

/** 届け先1か所の行。次にやること（内容確認・梱包・発送・代金受取）のボタン付き */
export function DestRow({ order, d, showMoney = false }: { order: Order; d: Destination; showMoney?: boolean }) {
  const [, update] = useOrders();
  const next = nextStatus(order.payment, d.status);
  const opts = optionLabels(d);
  const c = calcDestination(d, PRICING, order.payment);
  const done = d.status === "発送済み" || d.status === "代金受取済み";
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
      {!done && <p className="text-sm text-muted">発送予定: {shipWindowOf(d).join("／")}</p>}
      {next && !isOrderStep(next) && (
        <button type="button" onClick={() => update((s) => setShipStatus(s, d.id, next))} className={actionCls}>
          {ACTION_LABEL[next]} →「{next}」へ
        </button>
      )}
    </li>
  );
}

/**
 * 振込の注文で、注文まとめて1回だけの手続き（振込のご案内・入金の確認）。
 * 届け先がすべて「確認済み」になったら案内を送れる。
 */
export function PaymentActions({ order, customer }: { order: Order; customer: Customer | undefined }) {
  const [, update] = useOrders();
  const [open, setOpen] = useState(false);
  if (order.payment !== "振込") return null;
  const total = orderTotal(order, PRICING);

  if (canAdvancePayment(order, "入金待ち")) {
    return (
      <div className="flex flex-col gap-2 rounded-lg border-2 border-short bg-short-bg p-3 text-short-ink">
        <p className="text-[15px]">
          内容の確認がすみました。お客さんに<b>振込のご案内</b>（金額 {yen(total)}・振込先）を送ってください。
        </p>
        {!open ? (
          <button type="button" className={`${btn.main} self-start`} onClick={() => setOpen(true)}>
            振込のご案内を送る
          </button>
        ) : (
          <GuidePanel order={order} customer={customer}>
            <button
              type="button"
              className={btn.main}
              onClick={() => update((s) => advancePayment(s, order.id, "入金待ち"))}
            >
              送ったので「入金待ち」にする
            </button>
          </GuidePanel>
        )}
      </div>
    );
  }
  if (canAdvancePayment(order, "入金済み")) {
    return (
      <div className="flex flex-col gap-2 rounded-lg border border-line bg-background p-3">
        <p className="text-[15px]">
          振込のご案内を送りました。<b>{yen(total)}</b> の入金を確認したら、梱包・発送に進めます。
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn.main} onClick={() => update((s) => advancePayment(s, order.id, "入金済み"))}>
            入金を確認した
          </button>
          <button type="button" className={btn.sub} onClick={() => setOpen((x) => !x)}>
            ご案内の文をもう一度見る
          </button>
        </div>
        {open && <GuidePanel order={order} customer={customer} />}
      </div>
    );
  }
  if (paymentState(order) === "入金前") {
    return <p className="text-sm text-muted">すべての届け先の内容を確認すると、振込のご案内を送れます。</p>;
  }
  return null;
}

function GuidePanel({ order, customer, children }: { order: Order; customer: Customer | undefined; children?: React.ReactNode }) {
  const text = transferGuide(order, customer, PRICING, ISSUER);
  return (
    <div className="flex flex-col gap-2 text-foreground">
      <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-lg border border-line bg-surface p-3 font-sans text-[14px]">
        {text}
      </pre>
      <div className="flex flex-wrap gap-2">
        <CopyButton text={text} label="文をコピー（LINE・メールに貼る）" />
        <Link href={`/admin/invoices/${order.id}`} className={btn.sub}>
          請求書を印刷する
        </Link>
        {children}
      </div>
    </div>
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
        <ChannelChip channel={order.payment} />
        <span className="text-sm text-muted">{formatShort(order.receivedAt)} 注文</span>
        <span className="ml-auto flex items-center gap-2">
          <b className="tabular-nums">{yen(orderTotal(order, PRICING))}</b>
          <StatusChip status={paymentState(order)} />
        </span>
      </div>
      <p className="text-[15px]">
        注文者: <b>{customer?.name ?? "（不明）"}様</b>
        {order.destinations.length > 1 && <span className="ml-2 text-sm text-muted">届け先 {order.destinations.length}か所</span>}
      </p>
      <PaymentActions order={order} customer={customer} />
      <ul className="flex flex-col gap-2 rounded-lg bg-background p-3">
        {order.destinations.map((d) => (
          <DestRow key={d.id} order={order} d={d} />
        ))}
      </ul>
    </article>
  );
}

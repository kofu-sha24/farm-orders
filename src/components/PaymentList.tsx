"use client";

import Link from "next/link";
import { formatShort } from "@/lib/dates";
import { PRICING } from "@/lib/demo-data";
import { calcDestination, canAdvancePayment, orderTotal, paymentState, setShipStatus, yen } from "@/lib/orders";
import { useOrders } from "@/lib/store";
import type { Customer, Order } from "@/lib/types";
import { PaymentActions } from "./OrderCard";
import { ChannelChip, StatusChip } from "./ui";

/** 入金の画面。振込はご案内と入金の確認、代引きは代金の受取の確認をする */
export function PaymentList() {
  const [state, update] = useOrders();
  const customerOf = (o: Order) => state.customers.find((c) => c.id === o.customerId);
  const newest = [...state.orders].sort((a, b) => b.receivedAt.localeCompare(a.receivedAt) || b.code.localeCompare(a.code));

  const toGuide = newest.filter((o) => canAdvancePayment(o, "入金待ち"));
  const toConfirm = newest.filter((o) => canAdvancePayment(o, "入金済み"));
  const beforeCheck = newest.filter((o) => o.payment === "振込" && paymentState(o) === "入金前" && !toGuide.includes(o));
  const codWaiting = newest.flatMap((o) =>
    o.payment === "代引き" ? o.destinations.filter((d) => d.status === "発送済み").map((d) => ({ order: o, dest: d })) : [],
  );
  const done = newest.filter((o) => paymentState(o) === "入金済み" || paymentState(o) === "代金受取済み");

  const head = (o: Order, customer: Customer | undefined) => (
    <div className="flex flex-wrap items-center gap-2">
      <Link href={`/admin/orders/${o.id}`} className="font-bold text-primary underline">
        注文{o.code}
      </Link>
      <ChannelChip channel={o.payment} />
      <b>{customer?.name ?? "（不明）"}様</b>
      <span className="text-sm text-muted">{formatShort(o.receivedAt)} 注文</span>
      <span className="ml-auto flex items-center gap-2">
        <b className="tabular-nums">{yen(orderTotal(o, PRICING))}</b>
        <StatusChip status={paymentState(o)} />
      </span>
    </div>
  );

  const section = (title: string, note: string, count: number, children: React.ReactNode) => (
    <section className="flex flex-col gap-2">
      <h2 className="font-bold">
        {title}
        <span className="ml-2 text-sm font-normal text-muted">{count}件</span>
      </h2>
      <p className="text-sm text-muted">{note}</p>
      {count === 0 ? <p className="text-muted">ありません。</p> : <ul className="flex flex-col gap-3">{children}</ul>}
    </section>
  );

  return (
    <>
      <div>
        <h1 className="text-xl font-bold">入金</h1>
        <p className="text-[15px] text-muted">
          振込は先払いです。内容を確認したら振込のご案内を送り、入金を確認してから梱包・発送します。代引きは、発送したあと代金が入ったら確認します。
        </p>
      </div>

      {section(
        "振込のご案内を送る",
        "届け先すべての内容を確認した注文です。金額と振込先をお客さんに送ります。",
        toGuide.length,
        toGuide.map((o) => (
          <li key={o.id} className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-4">
            {head(o, customerOf(o))}
            <PaymentActions order={o} customer={customerOf(o)} />
          </li>
        )),
      )}

      {section(
        "振込の入金待ち",
        "ご案内を送った注文です。通帳やネットバンキングで入金を確かめたら押します。",
        toConfirm.length,
        toConfirm.map((o) => (
          <li key={o.id} className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-4">
            {head(o, customerOf(o))}
            <PaymentActions order={o} customer={customerOf(o)} />
          </li>
        )),
      )}

      {section(
        "代引きの代金受取待ち",
        "発送ずみの代引きの届け先です。配送業者から代金が入ったら押します。",
        codWaiting.length,
        codWaiting.map(({ order: o, dest: d }) => (
          <li key={d.id} className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-4">
            {head(o, customerOf(o))}
            <p className="text-[15px]">
              {d.name}様へ・代引き金額 <b className="tabular-nums">{yen(calcDestination(d, PRICING, o.payment).subtotal)}</b>
            </p>
            <button
              type="button"
              className="self-start rounded-md border-2 border-primary bg-surface px-3 py-1 text-sm font-bold text-primary hover:bg-ok-bg"
              onClick={() => update((s) => setShipStatus(s, d.id, "代金受取済み"))}
            >
              代金の受取を確認した →「代金受取済み」へ
            </button>
          </li>
        )),
      )}

      {beforeCheck.length > 0 && (
        <p className="text-sm text-muted">
          まだ内容を確認していない振込の注文が{beforeCheck.length}件あります（
          {beforeCheck.map((o, i) => (
            <span key={o.id}>
              {i > 0 && "・"}
              <Link href={`/admin/orders/${o.id}`} className="underline">
                注文{o.code}
              </Link>
            </span>
          ))}
          ）。受注一覧で内容を確認すると、ここにご案内のボタンが出ます。
        </p>
      )}

      {section(
        "入金ずみ",
        "入金・代金の受取を確認した注文です。",
        done.length,
        done.map((o) => (
          <li key={o.id} className="flex flex-col gap-1 rounded-xl border border-line bg-surface p-3">
            {head(o, customerOf(o))}
            {o.payment === "振込" && (
              <Link href={`/admin/invoices/${o.id}`} className="self-start text-sm underline">
                請求書（領収の控えに）を見る
              </Link>
            )}
          </li>
        )),
      )}
    </>
  );
}

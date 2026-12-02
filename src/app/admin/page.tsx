"use client";

import { useState } from "react";
import { OrderCard } from "@/components/OrderCard";
import { ButtonLink } from "@/components/ui";
import { billCounts, shipCounts, slowestStatus } from "@/lib/orders";
import { useOrders } from "@/lib/store";
import { BILL_STATUSES, CHANNELS, SHIP_STATUSES, type BillStatus, type Channel, type ShipStatus } from "@/lib/types";

type Filter = { kind: "all" } | { kind: "ship"; status: ShipStatus } | { kind: "bill"; status: BillStatus };

export default function OrdersPage() {
  const [state] = useOrders();
  const [filter, setFilter] = useState<Filter>({ kind: "all" });
  const [channel, setChannel] = useState<Channel | "all">("all");

  const ship = shipCounts(state.orders);
  const bill = billCounts(state.orders);

  const orders = state.orders
    .filter((o) => channel === "all" || o.channel === channel)
    .filter((o) =>
      filter.kind === "all"
        ? true
        : filter.kind === "ship"
          ? o.destinations.some((d) => d.status === filter.status)
          : o.billing === filter.status,
    )
    .sort(
      (a, b) =>
        SHIP_STATUSES.indexOf(slowestStatus(a)) - SHIP_STATUSES.indexOf(slowestStatus(b)) ||
        b.receivedAt.localeCompare(a.receivedAt),
    );

  const isActive = (f: Filter) =>
    f.kind === filter.kind && (f.kind === "all" || (filter.kind !== "all" && f.status === filter.status));

  const tile = (f: Filter, label: string, count: number, unit: string) => (
    <button
      key={label}
      type="button"
      onClick={() => setFilter(isActive(f) ? { kind: "all" } : f)}
      aria-pressed={isActive(f)}
      className={`flex flex-col items-center rounded-lg border-2 px-1 py-2 ${
        isActive(f) ? "border-primary bg-ok-bg" : "border-line bg-surface hover:bg-track"
      }`}
    >
      <span className="text-[13px] text-muted">{label}</span>
      <b className="text-2xl tabular-nums">{count}</b>
      <span className="text-[11px] text-muted">{unit}</span>
    </button>
  );

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold">受注一覧</h1>
        <ButtonLink href="/admin/new">＋ 注文を登録する</ButtonLink>
      </div>

      <section aria-label="状態ごとの件数" className="flex flex-col gap-2">
        <p className="text-sm text-muted">発送まで（届け先ごと）</p>
        <div className="grid grid-cols-4 gap-2">
          {SHIP_STATUSES.map((s) => tile({ kind: "ship", status: s }, s, ship[s], "か所"))}
        </div>
        <p className="text-sm text-muted">請求（注文ごと）</p>
        <div className="grid grid-cols-3 gap-2">
          {BILL_STATUSES.map((s) => tile({ kind: "bill", status: s }, s, bill[s], "件"))}
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="受付経路でしぼる">
        <span className="text-sm text-muted">経路:</span>
        {(["all", ...CHANNELS] as const).map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={channel === c}
            onClick={() => setChannel(c)}
            className={`min-h-9 rounded-full border px-3 text-sm ${
              channel === c ? "border-primary bg-primary text-on-primary" : "border-line bg-surface"
            }`}
          >
            {c === "all" ? "すべて" : c}
            {c !== "all" && <span className="ml-1 tabular-nums">{state.orders.filter((o) => o.channel === c).length}</span>}
          </button>
        ))}
      </div>

      {filter.kind !== "all" && (
        <p className="text-sm">
          「{filter.status}」の{filter.kind === "ship" ? "届け先がある注文" : "注文"}だけを表示しています。
          <button type="button" className="ml-2 underline" onClick={() => setFilter({ kind: "all" })}>
            すべて表示
          </button>
        </p>
      )}

      <div className="flex flex-col gap-3">
        {orders.map((o) => (
          <OrderCard key={o.id} order={o} customer={state.customers.find((c) => c.id === o.customerId)} />
        ))}
        {orders.length === 0 && <p className="text-muted">あてはまる注文はありません。</p>}
      </div>
    </>
  );
}

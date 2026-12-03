"use client";

import { useState } from "react";
import { OrderCard } from "@/components/OrderCard";
import { ButtonLink } from "@/components/ui";
import { statusCounts } from "@/lib/orders";
import { useOrders } from "@/lib/store";
import { ALL_STATUSES, CHANNELS, PAYMENTS, type Channel, type Payment, type ShipStatus } from "@/lib/types";

type Filter = { kind: "all" } | { kind: "ship"; status: ShipStatus };

export default function OrdersPage() {
  const [state] = useOrders();
  const [filter, setFilter] = useState<Filter>({ kind: "all" });
  const [channel, setChannel] = useState<Channel | "all">("all");
  const [payment, setPayment] = useState<Payment | "all">("all");

  const counts = statusCounts(state.orders);

  const orders = state.orders
    .filter((o) => channel === "all" || o.channel === channel)
    .filter((o) => payment === "all" || o.payment === payment)
    .filter((o) => filter.kind === "all" || o.destinations.some((d) => d.status === filter.status))
    // 注文日の新しい順（同じ日なら注文番号の新しい順）
    .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt) || b.code.localeCompare(a.code));

  const isActive = (f: Filter) =>
    f.kind === filter.kind && (f.kind === "all" || (filter.kind !== "all" && f.status === filter.status));

  const chips = <T extends string>(label: string, values: readonly T[], value: T | "all", set: (v: T | "all") => void, count: (v: T) => number) => (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={`${label}でしぼる`}>
      <span className="text-sm text-muted">{label}:</span>
      {(["all", ...values] as const).map((c) => (
        <button
          key={c}
          type="button"
          aria-pressed={value === c}
          onClick={() => set(c)}
          className={`min-h-9 rounded-full border px-3 text-sm ${
            value === c ? "border-primary bg-primary text-on-primary" : "border-line bg-surface"
          }`}
        >
          {c === "all" ? "すべて" : c}
          {c !== "all" && <span className="ml-1 tabular-nums">{count(c as T)}</span>}
        </button>
      ))}
    </div>
  );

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
      <span className="text-[12px] tracking-tighter whitespace-nowrap text-muted sm:text-[13px]">{label}</span>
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
        <p className="text-sm text-muted">届け先ごとの状態（押すと、その状態の届け先がある注文だけ出ます）</p>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
          {ALL_STATUSES.map((s) => tile({ kind: "ship", status: s }, s, counts[s], "か所"))}
        </div>
      </section>

      {chips("経路", CHANNELS, channel, setChannel, (c) => state.orders.filter((o) => o.channel === c).length)}
      {chips("支払い", PAYMENTS, payment, setPayment, (p) => state.orders.filter((o) => o.payment === p).length)}
      <p className="text-sm text-muted">注文日の新しい順に並んでいます。</p>

      {filter.kind !== "all" && (
        <p className="text-sm">
          「{filter.status}」の届け先がある注文だけを表示しています。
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

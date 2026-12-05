"use client";

import { useState } from "react";
import { ButtonLink } from "@/components/ui";
import { WorkRowItem } from "@/components/WorkRowItem";
import { formatLong } from "@/lib/dates";
import { DEMO_TODAY } from "@/lib/demo-data";
import {
  matchesFilter,
  RECENT_DONE_DAYS,
  sortByDone,
  sortByDue,
  sortByReceived,
  splitPastDone,
  taskSummary,
  WORK_FILTERS,
  workRows,
  type WorkFilter,
} from "@/lib/orders";
import { useOrders } from "@/lib/store";
import { CHANNELS, PAYMENTS, type Channel, type Payment } from "@/lib/types";

const TODAY = DEMO_TODAY;

export default function OrdersPage() {
  const [state] = useOrders();
  const [filter, setFilter] = useState<WorkFilter>("すべて");
  const [sort, setSort] = useState<"due" | "received">("due");
  const [channel, setChannel] = useState<Channel | "all">("all");
  const [payment, setPayment] = useState<Payment | "all">("all");

  const all = workRows(state, TODAY);
  const summary = taskSummary(all, TODAY);
  const base = all.filter((r) => (channel === "all" || r.order.channel === channel) && (payment === "all" || r.order.payment === payment));
  const matched = base.filter((r) => matchesFilter(r, filter, TODAY));
  // 未完了は年をまたいでも残す。完了は直近30日まで出し、それより前は「完了（過去分）」に畳む。
  // 「完了（30日以内）」チップも同じ分け方で、過去分は下の折りたたみに残す
  const { shown, past } = splitPastDone(matched, TODAY);
  const rows = filter === "完了" ? sortByDone(shown) : (sort === "due" ? sortByDue : sortByReceived)(shown);
  const count = (f: WorkFilter) => splitPastDone(base.filter((r) => matchesFilter(r, f, TODAY)), TODAY).shown.length;

  const tile = (f: WorkFilter, label: string, n: number, unit: string, warn = false) => (
    <button
      key={f}
      type="button"
      onClick={() => setFilter(filter === f ? "すべて" : f)}
      aria-pressed={filter === f}
      className={`flex flex-col items-center rounded-lg border-2 px-1 py-2 ${
        filter === f ? "border-primary bg-ok-bg" : warn && n > 0 ? "border-short bg-short-bg" : "border-line bg-surface hover:bg-track"
      }`}
    >
      <span className="text-[12px] whitespace-nowrap text-muted sm:text-[13px]">{label}</span>
      <b className="text-2xl tabular-nums">{n}</b>
      <span className="text-[11px] text-muted">{unit}</span>
    </button>
  );

  const pill = (active: boolean, onClick: () => void, children: React.ReactNode, key: string) => (
    <button
      key={key}
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-11 shrink-0 whitespace-nowrap rounded-full border px-4 text-[15px] ${active ? "border-primary bg-primary text-on-primary" : "border-line bg-surface"}`}
    >
      {children}
    </button>
  );

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold">受注一覧</h1>
        <ButtonLink href="/admin/new">＋ 注文を登録する</ButtonLink>
      </div>

      <section aria-label="今日やること" className="flex flex-col gap-2">
        <p className="text-sm">
          <b>今日やること</b>
          <span className="ml-2 text-muted">デモの今日: {formatLong(TODAY)}（想定）</span>
        </p>
        <div className="grid grid-cols-4 gap-2">
          {tile("入金待ち", "入金待ち", summary.入金待ち, "件")}
          {tile("梱包待ち", "梱包待ち", summary.梱包待ち, "か所")}
          {tile("本日発送", "本日発送", summary.本日発送, "か所", true)}
          {tile("配達3日以内", "配達3日以内", summary.配達3日以内, "か所", true)}
        </div>
      </section>

      <div className="flex flex-wrap gap-2" role="group" aria-label="しぼりこみ">
        {WORK_FILTERS.map((f) =>
          pill(
            filter === f,
            () => setFilter(f),
            <>
              {f === "贈答" ? "贈答（のし有り）" : f === "完了" ? `完了（${RECENT_DONE_DAYS}日以内）` : f}
              {f !== "すべて" && <span className="ml-1 tabular-nums">{count(f)}</span>}
            </>,
            f,
          ),
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted">並び:</span>
        {pill(sort === "due", () => setSort("due"), "期限が近い順", "due")}
        {pill(sort === "received", () => setSort("received"), "注文日の新しい順", "received")}
      </div>

      <details className="rounded-lg border border-line bg-surface px-3 py-2 text-sm">
        <summary className="cursor-pointer">受付経路・支払い方法でしぼる</summary>
        <div className="mt-2 flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-muted">経路:</span>
            {(["all", ...CHANNELS] as const).map((c) => pill(channel === c, () => setChannel(c), c === "all" ? "すべて" : c, c))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-muted">支払い:</span>
            {(["all", ...PAYMENTS] as const).map((p) => pill(payment === p, () => setPayment(p), p === "all" ? "すべて" : p, p))}
          </div>
        </div>
      </details>

      <details className="text-sm text-muted">
        <summary className="cursor-pointer">
          {filter === "完了"
            ? `完了して${RECENT_DONE_DAYS}日以内の届け先です（${rows.length}か所）。`
            : `届け先ごとに1行、${sort === "due" ? "期限が近い順" : "注文日の新しい順"}。完了したものは下にまとめています。`}
          <span className="ml-1 underline">くわしく</span>
        </summary>
        <p className="mt-1">
          1行に届け先1か所を出しています（{rows.length}か所）。
          {filter === "完了"
            ? "完了した日の新しい順です。"
            : sort === "due"
              ? "配達希望日（なければ発送時期の始まり）が近い順で、発送済みは下にあります。"
              : "注文日の新しい順です。"}
          完了してから{RECENT_DONE_DAYS}日をこえたものは、いちばん下の「完了（過去分）」にまとめています。
        </p>
      </details>

      <ul className="flex flex-col gap-3">
        {rows.map((r) => (
          <WorkRowItem key={r.dest.id} r={r} today={TODAY} />
        ))}
        {rows.length === 0 && <p className="text-muted">あてはまる届け先はありません。</p>}
      </ul>

      {past.length > 0 && (
        <details className="rounded-xl border border-line bg-surface px-3 py-2">
          <summary className="min-h-11 cursor-pointer py-2 font-bold">
            完了（過去分）{past.length}か所
            <span className="ml-2 text-sm font-normal text-muted">完了から{RECENT_DONE_DAYS}日をこえたもの</span>
          </summary>
          <p className="mb-2 text-sm text-muted">お客さんごとの過去の注文は、「顧客」からも年をまたいで見られます。</p>
          <ul className="flex flex-col gap-3 pb-2">
            {sortByDone(past).map((r) => (
              <WorkRowItem key={r.dest.id} r={r} today={TODAY} />
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

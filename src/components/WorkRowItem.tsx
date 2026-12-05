"use client";

import Link from "next/link";
import { useState } from "react";
import { formatShort } from "@/lib/dates";
import { advancePayment, optionLabels, setShipStatus, shipWindowOf, type WorkRow } from "@/lib/orders";
import { useOrders } from "@/lib/store";
import { daysBetween } from "@/lib/dates";
import { deliveryText, GuidePanel, itemsText } from "./OrderCard";
import { btn, ChannelChip, StatusChip } from "./ui";

const actionCls = "self-start rounded-lg border-2 border-primary bg-surface px-4 py-2 text-[15px] font-bold text-primary hover:bg-ok-bg";

/** 受注一覧の1行（= 届け先1か所）。お金と発送の状態を分けて出し、次にやることを1つだけボタンにする */
export function WorkRowItem({ r, today }: { r: WorkRow; today: string }) {
  const [, update] = useOrders();
  const [guide, setGuide] = useState(false);
  const { order, dest: d, action } = r;
  const multi = order.destinations.length > 1;
  const together = multi ? `（注文${order.code}の${order.destinations.length}か所まとめて）` : "";
  const opts = optionLabels(d);
  const left = d.deliveryDate ? daysBetween(today, d.deliveryDate) : null;

  return (
    <li
      className={`flex flex-col gap-1.5 rounded-xl border bg-surface p-3 ${
        r.urgency === "過ぎている" ? "border-2 border-short" : r.urgency === "3日以内" ? "border-2 border-demo-line" : "border-line"
      }`}
    >
      {r.urgency && (
        <p
          className={`-mx-3 -mt-3 rounded-t-[10px] px-3 py-1 text-sm font-bold ${
            r.urgency === "過ぎている" ? "bg-short-bg text-short-ink" : "bg-demo text-demo-ink"
          }`}
        >
          {r.urgency === "過ぎている" ? `配達希望日を${-left!}日過ぎています` : left === 0 ? "配達希望日は今日です" : `配達希望日まであと${left}日`}
        </p>
      )}
      <div className="flex flex-wrap items-baseline gap-x-2">
        <b className="text-[17px]">{d.name}様</b>
        <span className="text-sm text-muted">{d.region}</span>
      </div>
      <p className="text-[15px]">{itemsText(d)}</p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="flex items-center gap-1">
          <span className="text-muted">お金</span>
          <StatusChip status={r.money} />
        </span>
        <span className="flex items-center gap-1">
          <span className="text-muted">発送</span>
          <StatusChip status={r.ship} />
        </span>
        {r.complete && <span className="text-[13px] font-bold text-ok-ink">✓ 完了{r.doneAt ? `（${formatShort(r.doneAt)}）` : ""}</span>}
      </div>
      <p className="text-sm">
        <span className="text-muted">配達希望 </span>
        {deliveryText(d)}
        {r.shipDate && r.ship !== "発送済み" && <span className="text-muted">（{formatShort(r.shipDate)}発送）</span>}
      </p>
      {r.ship !== "発送済み" && (
        <p className="flex flex-wrap items-center gap-x-2 text-sm">
          <span>
            <span className="text-muted">発送予定 </span>
            {shipWindowOf(d).join("／")}
          </span>
          {r.inSeason && <span className="rounded bg-ok-bg px-1.5 text-[12px] font-bold text-ok-ink">発送時期</span>}
        </p>
      )}
      {opts.length > 0 && <p className="text-sm font-bold">🎁 {opts.join("・")}</p>}
      <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] text-muted">
        <Link href={`/admin/orders/${order.id}`} className="font-bold text-primary underline">
          注文{order.code}
        </Link>
        {multi && <span>（{order.destinations.length}か所のうち{r.index}）</span>}
        <span>{r.customer?.name ?? "（不明）"}様から</span>
        <ChannelChip channel={order.channel} />
        <ChannelChip channel={order.payment} />
        <span>{formatShort(order.receivedAt)} 注文</span>
      </p>

      {action?.kind === "確認" && (
        <button type="button" className={actionCls} onClick={() => update((s) => setShipStatus(s, d.id, "確認済み"))}>
          {action.label}
        </button>
      )}
      {action?.kind === "案内" &&
        (guide ? (
          <GuidePanel order={order} customer={r.customer}>
            <button type="button" className={btn.main} onClick={() => update((s) => advancePayment(s, order.id, "入金待ち"))}>
              送ったので「入金待ち」にする
            </button>
          </GuidePanel>
        ) : (
          <button type="button" className={actionCls} onClick={() => setGuide(true)}>
            {action.label}
            {together && <span className="block text-[13px] font-normal">{together}</span>}
          </button>
        ))}
      {action?.kind === "入金確認" && (
        <button type="button" className={actionCls} onClick={() => update((s) => advancePayment(s, order.id, "入金済み"))}>
          {action.label}
          {together && <span className="block text-[13px] font-normal">{together}</span>}
        </button>
      )}
      {action?.kind === "梱包" && (
        <button type="button" className={actionCls} onClick={() => update((s) => setShipStatus(s, d.id, "梱包済み"))}>
          {action.label}
        </button>
      )}
      {action?.kind === "送り状" && (
        <Link href="/admin/shipping" className={actionCls}>
          {action.label} →
        </Link>
      )}
      {action?.kind === "代金受取" && (
        <button type="button" className={actionCls} onClick={() => update((s) => setShipStatus(s, d.id, "代金受取済み"))}>
          {action.label}
        </button>
      )}
      {action?.kind === "待ち" && <p className="text-sm text-muted">{action.label}</p>}
    </li>
  );
}

"use client";

import Link from "next/link";
import { Card, CopyButton, StatusChip } from "@/components/ui";
import { formatShort } from "@/lib/dates";
import { DEMO_YEAR, FARM_NAME, PRICING } from "@/lib/demo-data";
import { customerRows, invitationMessage, needsInvitation, orderTotal, paymentState, yen } from "@/lib/orders";
import { useOrders } from "@/lib/store";

function dateText(date: string): string {
  return `${date.slice(0, 4)}/${formatShort(date)}`;
}

export default function CustomersPage() {
  const [state] = useOrders();
  const rows = customerRows(state, PRICING, DEMO_YEAR);
  const invite = needsInvitation(rows);

  return (
    <>
      <div>
        <h1 className="text-xl font-bold">顧客台帳</h1>
        <p className="text-[15px] text-muted">
          注文者ごとに、過去の注文を見られます。アプリを使う前の注文（{DEMO_YEAR - 1}年）は、紙の控えから入れた想定です。
        </p>
      </div>

      {invite.length > 0 && (
        <Card className="border-2 border-primary">
          <h2 className="font-bold">
            {DEMO_YEAR - 1}年に買ってくれて、{DEMO_YEAR}年はまだの人（{invite.length}人）
          </h2>
          <p className="text-[15px] text-muted">案内の文をコピーして、LINE・はがき・FAXで送れます。</p>
          <ul className="flex flex-col gap-2">
            {invite.map((r) => (
              <li key={r.customer.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-background p-3">
                <span className="flex-1">
                  <b>{r.customer.name}様</b>
                  <span className="ml-2 text-sm text-muted">
                    前年 {yen(r.lastYear)}・{r.customer.history.map((h) => h.summary).join("／")}
                  </span>
                </span>
                <CopyButton text={invitationMessage(r.customer.name, FARM_NAME, PRICING.freeShippingMin)} label="案内の文をコピー" />
              </li>
            ))}
          </ul>
          <details className="text-[15px]">
            <summary className="cursor-pointer text-sm text-muted">案内の文の例を見る</summary>
            <pre className="mt-2 whitespace-pre-wrap rounded-lg border border-line p-3 font-sans">
              {invitationMessage(invite[0].customer.name, FARM_NAME, PRICING.freeShippingMin)}
            </pre>
          </details>
        </Card>
      )}

      <ul className="flex flex-col gap-3">
        {rows.map(({ customer: c, orders, thisYear, lastYear }) => (
          <li key={c.id}>
            <details className="rounded-xl border border-line bg-surface p-4">
              <summary className="flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-1">
                <b className="text-lg">{c.name}様</b>
                {c.kana && <span className="text-sm text-muted">{c.kana}</span>}
                <span className="text-sm text-muted">{c.address ? c.address.slice(0, 3) : "住所なし"}</span>
                <span className="ml-auto text-sm tabular-nums">
                  {DEMO_YEAR}年 {yen(thisYear)}／{DEMO_YEAR - 1}年 {yen(lastYear)}
                </span>
              </summary>
              <div className="mt-3 flex flex-col gap-2 text-[15px]">
                <p className="text-sm text-muted">
                  {c.phone || "電話なし"} / 〒{c.postal || "—"} {c.address || "住所は未確認"}
                </p>
                {c.note && <p className="text-sm">メモ: {c.note}</p>}
                <ul className="flex flex-col divide-y divide-line rounded-lg border border-line">
                  {orders.map((o) => (
                    <li key={o.id} className="flex flex-wrap items-center gap-2 px-3 py-2">
                      <span className="text-sm text-muted">{dateText(o.receivedAt)}</span>
                      <Link href={`/admin/orders/${o.id}`} className="font-bold text-primary underline">
                        注文{o.code}
                      </Link>
                      <span className="text-sm">{o.destinations.map((d) => `${d.name}様`).join("・")}へ</span>
                      <span className="ml-auto tabular-nums">{yen(orderTotal(o, PRICING))}</span>
                      <StatusChip status={paymentState(o)} />
                    </li>
                  ))}
                  {c.history.map((h) => (
                    <li key={h.date + h.summary} className="flex flex-wrap items-center gap-2 px-3 py-2">
                      <span className="text-sm text-muted">{dateText(h.date)}</span>
                      <span className="text-sm">{h.summary}</span>
                      <span className="ml-auto tabular-nums">{yen(h.amount)}</span>
                      <span className="text-[12px] text-muted">紙の控え</span>
                    </li>
                  ))}
                  {orders.length + c.history.length === 0 && <li className="px-3 py-2 text-muted">まだ注文はありません。</li>}
                </ul>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </>
  );
}

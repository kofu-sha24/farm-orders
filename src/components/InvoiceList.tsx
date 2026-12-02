"use client";

import Link from "next/link";
import { useState } from "react";
import { ISSUER, PRICING } from "@/lib/demo-data";
import { buildInvoices, invoiceChecks, setBilling, yen } from "@/lib/orders";
import { useOrders } from "@/lib/store";
import { StatusChip } from "./ui";

export function invoicePath(key: string): string {
  return `/admin/invoices/${encodeURIComponent(key.replace(":", "_"))}`;
}

function monthLabel(m: string): string {
  return `${m.slice(0, 4)}年${Number(m.slice(5, 7))}月`;
}

export function InvoiceList({ initialMonth }: { initialMonth: string | null }) {
  const [state, update] = useOrders();
  const invoices = buildInvoices(state, PRICING);
  const months = [...new Set(invoices.map((i) => i.month))];
  const [picked, setPicked] = useState<string | null>(initialMonth);
  const month = picked && months.includes(picked) ? picked : (months[0] ?? null);
  const list = invoices.filter((i) => i.month === month);
  const monthTotal = list.reduce((n, i) => n + i.total, 0);
  const unbilled = list.filter((i) => i.status === "未請求");

  return (
    <>
      <div>
        <h1 className="text-xl font-bold">請求書</h1>
        <p className="text-[15px] text-muted">
          月締めで、注文者ごとに1枚にまとめます（受付日の月で締める想定）。届け先がいくつあっても、請求は注文者へ1枚です。
        </p>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="月を選ぶ">
        {months.map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={m === month}
            onClick={() => setPicked(m)}
            className={`min-h-10 rounded-full border px-4 text-sm ${m === month ? "border-primary bg-primary text-on-primary" : "border-line bg-surface"}`}
          >
            {monthLabel(m)}締め
          </button>
        ))}
      </div>

      {month && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface p-4">
          <span className="flex-1">
            {monthLabel(month)}分 <b>{list.length}</b>枚・合計 <b className="tabular-nums">{yen(monthTotal)}</b>
            {unbilled.length > 0 && <span className="ml-2 text-short">未請求 {unbilled.length}枚</span>}
          </span>
          {unbilled.length > 0 && (
            <button
              type="button"
              className="min-h-10 rounded-lg bg-primary px-4 text-sm font-bold text-on-primary"
              onClick={() => update((s) => setBilling(s, unbilled.flatMap((i) => i.orders.map((o) => o.id)), "請求済み"))}
            >
              未請求をまとめて「請求済み」にする
            </button>
          )}
        </div>
      )}

      <ul className="flex flex-col gap-3">
        {list.map((inv) => {
          const ng = invoiceChecks(inv, ISSUER).filter((c) => !c.ok);
          return (
            <li key={inv.key} className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-4">
              <div className="flex flex-wrap items-center gap-2">
                <b className="text-lg">{inv.customer?.name ?? "（不明）"}様</b>
                <StatusChip status={inv.status} />
                <b className="ml-auto text-lg tabular-nums">{yen(inv.total)}</b>
              </div>
              <p className="text-sm text-muted">
                注文 {inv.orders.map((o) => o.code).join("・")}／
                {inv.byRate.map((r) => `${r.rate}%対象 ${yen(r.total)}（うち消費税 ${yen(r.tax)}）`).join("・")}
              </p>
              {inv.unshipped > 0 && <p className="text-sm text-short">まだ発送していない届け先が{inv.unshipped}か所あります。</p>}
              {ng.length === 0 ? (
                <p className="text-sm text-ok-ink">✓ 記載事項はそろっています</p>
              ) : (
                ng.map((c) => (
                  <p key={c.label} className={`text-sm ${c.required ? "text-short" : "text-muted"}`}>
                    {c.required ? "✕" : "！"} {c.label}がありません{c.hint ? `（${c.hint}）` : ""}
                  </p>
                ))
              )}
              <div className="flex flex-wrap gap-2">
                <Link href={invoicePath(inv.key)} className="min-h-10 rounded-lg border-2 border-primary px-4 py-1.5 text-sm font-bold text-primary">
                  請求書を見る・印刷
                </Link>
                {inv.status !== "入金済み" && (
                  <button
                    type="button"
                    className="min-h-10 rounded-lg border-2 border-line px-4 text-sm"
                    onClick={() =>
                      update((s) => setBilling(s, inv.orders.map((o) => o.id), inv.status === "未請求" ? "請求済み" : "入金済み"))
                    }
                  >
                    {inv.status === "未請求" ? "「請求済み」にする" : "入金を記録する"}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

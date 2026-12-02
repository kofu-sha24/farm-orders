"use client";

import Link from "next/link";
import { formatLong } from "@/lib/dates";
import { ISSUER, PRICING } from "@/lib/demo-data";
import { buildInvoices, invoiceChecks, yen } from "@/lib/orders";
import { useOrders } from "@/lib/store";
import { btn, Card } from "./ui";

/** 請求書1枚。印刷すると、この部分だけが紙に出る */
export function InvoiceView({ invoiceKey }: { invoiceKey: string }) {
  const [state] = useOrders();
  const key = invoiceKey.replace("_", ":");
  const inv = buildInvoices(state, PRICING).find((i) => i.key === key);

  if (!inv) {
    return (
      <Card>
        <p>この請求書は見つかりません。</p>
        <Link href="/admin/invoices" className="underline">
          請求書の一覧へ
        </Link>
      </Card>
    );
  }

  const [y, m] = inv.month.split("-").map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const closing = `${inv.month}-${String(lastDay).padStart(2, "0")}`;
  const checks = invoiceChecks(inv, ISSUER);

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <Link href={`/admin/invoices?month=${inv.month}`} className="text-sm underline">
          ← 請求書の一覧へ
        </Link>
        <button type="button" className={`${btn.main} ml-auto`} onClick={() => window.print()}>
          印刷する
        </button>
      </div>

      <details className="rounded-xl border border-line bg-surface p-4 print:hidden" open={checks.some((c) => !c.ok)}>
        <summary className="cursor-pointer font-bold">記載事項のチェック</summary>
        <ul className="mt-2 flex flex-col gap-1 text-[15px]">
          {checks.map((c) => (
            <li key={c.label} className={c.ok ? "" : c.required ? "text-short" : "text-muted"}>
              {c.ok ? "✓" : c.required ? "✕" : "！"} {c.label}
              {!c.ok && c.hint && <span className="text-sm">（{c.hint}）</span>}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[13px] text-muted">
          適格請求書（インボイス）の記載事項をもとにした想定のチェックです。どこまで対応するかは事業者ごとに確認します。
        </p>
      </details>

      <article className="flex flex-col gap-5 rounded-xl border border-line bg-surface p-5 text-[14px] sm:p-8 print:rounded-none print:border-0 print:p-0">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-widest">請求書</h1>
            <p className="mt-3 border-b border-foreground pb-1 text-lg font-bold">{inv.customer?.name ?? ""} 様</p>
            {inv.customer?.address && (
              <p className="text-[13px]">
                〒{inv.customer.postal} {inv.customer.address}
              </p>
            )}
          </div>
          <div className="text-right text-[13px]">
            <p>請求日 {closing.replaceAll("-", "/")}</p>
            <p>
              {y}年{m}月分（{m}月末締め）
            </p>
            <p className="mt-2 font-bold">{ISSUER.name}</p>
            <p>登録番号 {ISSUER.registrationNo}</p>
            <p>{ISSUER.address}</p>
            <p>TEL {ISSUER.phone}</p>
          </div>
        </div>

        <div className="flex items-baseline gap-4 border-y-2 border-foreground py-2">
          <span>ご請求金額（税込）</span>
          <b className="text-2xl tabular-nums">{yen(inv.total)}</b>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse">
            <thead>
              <tr className="border-b border-foreground text-left">
                <th className="py-1 pr-2 font-normal">取引日</th>
                <th className="py-1 pr-2 font-normal">内容</th>
                <th className="py-1 pr-2 text-right font-normal">数</th>
                <th className="py-1 pr-2 text-right font-normal">単価</th>
                <th className="py-1 text-right font-normal">金額（税込）</th>
              </tr>
            </thead>
            <tbody>
              {inv.lines.map((l, i) => (
                <tr key={i} className="border-b border-line">
                  <td className="py-1 pr-2 whitespace-nowrap">{formatLong(l.date).replace(/\(.\)/, "")}</td>
                  <td className="py-1 pr-2">
                    {l.label}
                    {l.rate === 8 && <span className="ml-1 font-bold">※</span>}
                  </td>
                  <td className="py-1 pr-2 text-right tabular-nums">{l.qty}</td>
                  <td className="py-1 pr-2 text-right tabular-nums">{l.unit.toLocaleString("ja-JP")}</td>
                  <td className="py-1 text-right tabular-nums">{l.amount.toLocaleString("ja-JP")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col items-end gap-1">
          <table className="border-collapse text-right text-[13px] whitespace-nowrap tabular-nums sm:text-[14px]">
            <tbody>
              {inv.byRate.map((r) => (
                <tr key={r.rate}>
                  <td className="pr-3">
                    {r.rate}%対象{r.rate === 8 ? "（軽減税率）" : ""}
                  </td>
                  <td className="pr-3">{yen(r.total)}</td>
                  <td>うち消費税 {yen(r.tax)}</td>
                </tr>
              ))}
              <tr className="border-t border-foreground font-bold">
                <td className="pr-3">合計</td>
                <td className="pr-3">{yen(inv.total)}</td>
                <td>うち消費税 {yen(inv.byRate.reduce((n, r) => n + r.tax, 0))}</td>
              </tr>
            </tbody>
          </table>
          <p className="text-[12px]">※は軽減税率（8%）の対象です。金額はすべて税込です。</p>
        </div>

        <div className="text-[13px]">
          <p>お振込先: {ISSUER.bank}</p>
          <p>お支払い期限: 翌月末まで</p>
          <p className="mt-2 text-muted">これはデモの請求書です。発行者・登録番号・口座・金額はすべて架空の想定です。</p>
        </div>
      </article>
    </>
  );
}

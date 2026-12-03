"use client";

import Link from "next/link";
import { useState } from "react";
import { deliveryText } from "@/components/OrderCard";
import { btn, Card, Notice, StatusChip } from "@/components/ui";
import { formatLong } from "@/lib/dates";
import { PRICING } from "@/lib/demo-data";
import { ACTION_LABEL, nextStatus, notReadyRows, parcelsOf, setShipStatus, shippingCsv, shippingGroups } from "@/lib/orders";
import { useOrders } from "@/lib/store";

export default function ShippingPage() {
  const [state, update] = useOrders();
  const groups = shippingGroups(state);
  const allRows = groups.flatMap((g) => g.rows);
  const waiting = notReadyRows(state);
  // チェックを外した届け先だけ覚える（新しい届け先は最初から選ばれている）
  const [unchecked, setUnchecked] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState("");
  const selected = allRows.filter((r) => !unchecked.has(r.dest.id));
  const parcelCount = selected.reduce((n, r) => n + parcelsOf(r.dest).length, 0);
  const materials = {
    化粧箱: selected.filter((r) => r.dest.options.box).length,
    包装紙: selected.filter((r) => r.dest.options.wrap).length,
    のし: selected.filter((r) => r.dest.options.noshi).length,
  };

  function toggle(id: string) {
    setUnchecked((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  function download() {
    // Excel で文字化けしないよう、先頭に BOM を付ける
    const blob = new Blob(["﻿" + shippingCsv(selected, PRICING)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `送り状データ_${selected.length}件.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage(`荷物${parcelCount}個分の宛名データを出力しました。`);
  }

  function markShipped() {
    const ids = selected.map((r) => r.dest.id);
    update((s) => ids.reduce((acc, id) => setShipStatus(acc, id, "発送済み"), s));
    setMessage(`${ids.length}か所を「発送済み」にしました。`);
  }

  return (
    <>
      <div>
        <h1 className="text-xl font-bold">発送リスト</h1>
        <p className="text-[15px] text-muted">
          梱包・発送してよい届け先（振込は入金済み、代引きは内容確認済み）を、発送日ごとに並べています。発送日は、配達希望日から地域ごとの日数を引いた目安です（想定）。
        </p>
      </div>

      {message && <Notice>{message}</Notice>}

      <Card>
        <p>
          選んでいる届け先 <b className="tabular-nums">{selected.length}</b>か所・荷物 <b className="tabular-nums">{parcelCount}</b>個
        </p>
        <p className="text-sm text-muted">
          用意する資材: 化粧箱 {materials.化粧箱}・包装紙 {materials.包装紙}・のし {materials.のし}
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn.main} disabled={selected.length === 0} onClick={download}>
            送り状用の宛名データ（CSV）を出す
          </button>
          <button type="button" className={btn.sub} disabled={selected.length === 0} onClick={markShipped}>
            選んだ届け先を「発送済み」にする
          </button>
        </div>
        <p className="text-[13px] text-muted">
          クールと常温が混ざる届け先は、荷物2個（2行）で出します。代引きの届け先は「代引き金額」の列に金額が入ります。列の並びは汎用の形で、運送会社の取り込み形式に合わせる部分は要確認です。
        </p>
      </Card>

      {groups.length === 0 && <p className="text-muted">いま梱包・発送できる届け先はありません。</p>}

      {groups.map((g) => (
        <section key={g.shipDate ?? "none"} className="flex flex-col gap-2">
          <h2 className="font-bold">
            {g.shipDate ? `${formatLong(g.shipDate)} に発送` : "日付の指定なし（準備できしだい）"}
            <span className="ml-2 text-sm font-normal text-muted">{g.rows.length}か所</span>
          </h2>
          <ul className="flex flex-col gap-2">
            {g.rows.map(({ order, dest, customer }) => {
              const next = nextStatus(order.payment, dest.status);
              const checked = !unchecked.has(dest.id);
              return (
                <li key={dest.id} className={`flex gap-3 rounded-xl border bg-surface p-3 ${checked ? "border-primary" : "border-line"}`}>
                  <input
                    type="checkbox"
                    className="mt-1 size-5 shrink-0"
                    checked={checked}
                    onChange={() => toggle(dest.id)}
                    aria-label={`${dest.name}様を選ぶ`}
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusChip status={dest.status} />
                      <b>{dest.name}様</b>
                      {order.payment === "代引き" && <span className="rounded bg-short-bg px-1.5 text-[13px] font-bold text-short-ink">代引き</span>}
                      <span className="text-sm text-muted">
                        {dest.region}・
                        <Link href={`/admin/orders/${order.id}`} className="underline">
                          注文{order.code}
                        </Link>
                        （{customer?.name}様から）
                      </span>
                    </div>
                    {parcelsOf(dest).map((p) => (
                      <p key={p.temp} className="text-[15px]">
                        <span
                          className={`mr-1.5 rounded px-1.5 text-[13px] font-bold ${p.temp === "クール" ? "bg-primary text-on-primary" : "bg-track"}`}
                        >
                          {p.temp}
                        </span>
                        {p.items.map((x) => `${x.product.name}×${x.qty}`).join("、")}
                      </p>
                    ))}
                    {(dest.options.box || dest.options.wrap || dest.options.noshi) && (
                      <p className="rounded-md border border-demo-line bg-demo px-2 py-1 text-[15px] text-demo-ink">
                        🎁 {dest.options.box && "化粧箱 "}
                        {dest.options.wrap && "包装紙 "}
                        {dest.options.noshi && (
                          <>
                            のし: 表書き「<b>{dest.options.noshi.omote}</b>」 名入れ「<b>{dest.options.noshi.name || "なし"}</b>」
                          </>
                        )}
                      </p>
                    )}
                    <p className="text-sm text-muted">配達希望: {deliveryText(dest)}</p>
                    {next && (
                      <button
                        type="button"
                        onClick={() => update((s) => setShipStatus(s, dest.id, next))}
                        className="self-start rounded-md border border-primary px-3 py-1 text-sm font-bold text-primary hover:bg-ok-bg"
                      >
                        {ACTION_LABEL[next]} →「{next}」へ
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {waiting.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-bold">
            まだ梱包できない届け先
            <span className="ml-2 text-sm font-normal text-muted">{waiting.length}か所</span>
          </h2>
          <p className="text-sm text-muted">入金の確認（振込）や、内容の確認がすんだら、上のリストに出てきます。</p>
          <ul className="flex flex-col gap-2">
            {waiting.map(({ order, dest }) => (
              <li key={dest.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface p-3">
                <StatusChip status={dest.status} />
                <b>{dest.name}様</b>
                <Link href={`/admin/orders/${order.id}`} className="text-sm underline">
                  注文{order.code}（{order.payment}）
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

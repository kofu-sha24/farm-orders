"use client";

import { PRODUCTS } from "@/lib/demo-data";
import { orderedCount, remainingOf, setCatalog, yen } from "@/lib/orders";
import { useOrders } from "@/lib/store";
import { inputCls } from "@/components/ui";

/** 商品と発送時期の設定。シーズン前に見直すもので、ふだんの受注登録からは切り離している */
export default function SettingsPage() {
  const [state, update] = useOrders();
  return (
    <>
      <div>
        <h1 className="text-xl font-bold">商品と発送時期の設定</h1>
        <p className="text-[15px] text-muted">
          シーズン前に見直すところです。ここを変えると、<b>これから受ける注文</b>に使われます。もう受けた注文の発送時期は変わりません（お客さんに伝えた時期を勝手に変えないため）。
        </p>
      </div>
      <ul className="flex flex-col gap-3">
        {PRODUCTS.map((p) => {
          const c = state.catalog[p.id] ?? { shipWindow: p.shipWindow, limit: null };
          const left = remainingOf(state, p.id);
          return (
            <li key={p.id} className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
              <p>
                <b className="text-lg">{p.name}</b>
                <span className="ml-2 text-sm text-muted">
                  {p.temp}・{yen(p.price)}・旬 {p.season}
                </span>
              </p>
              <div className="flex flex-col gap-1">
                <label htmlFor={`win-${p.id}`} className="text-sm text-muted">
                  発送時期のめど（お客さんに伝える言葉）
                </label>
                <input
                  id={`win-${p.id}`}
                  className={inputCls}
                  value={c.shipWindow}
                  onChange={(e) => update((s) => setCatalog(s, p.id, { shipWindow: e.target.value }))}
                />
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor={`limit-${p.id}`} className="text-sm text-muted">
                    今シーズンの受付上限（箱）。空なら上限なし
                  </label>
                  <input
                    id={`limit-${p.id}`}
                    type="number"
                    min={0}
                    inputMode="numeric"
                    className={`${inputCls} w-32`}
                    value={c.limit ?? ""}
                    onChange={(e) => update((s) => setCatalog(s, p.id, { limit: e.target.value === "" ? null : Math.max(0, Number(e.target.value)) }))}
                  />
                </div>
                <p className="pb-2 text-[15px]">
                  受付ずみ <b className="tabular-nums">{orderedCount(state, p.id)}</b>箱
                  {left !== null && (
                    <span className={left <= 5 ? "ml-2 font-bold text-short" : "ml-2"}>{left === 0 ? "受付終了" : `あと${left}箱`}</span>
                  )}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-sm text-muted">デモでは、収穫量に限りがある桃だけに上限を入れています（想定）。商品名と価格の変更は、このデモでは扱いません。</p>
    </>
  );
}

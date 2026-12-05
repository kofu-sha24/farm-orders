"use client";

import { useState } from "react";
import { formatShort } from "@/lib/dates";
import { searchCustomers } from "@/lib/orders";
import type { Customer, OrdersState } from "@/lib/types";
import { inputCls } from "./ui";

function dateText(date: string): string {
  return `${date.slice(0, 4)}/${formatShort(date)}`;
}

/**
 * 電話で注文を受けながら、顧客台帳を探す欄。
 * 名前（ひらがな・カタカナでも）、電話番号の一部、住所、前に送った届け先の名前で探せる。
 * 見つからなければ、入れた言葉を新しいお客さんの名前・電話番号として使える。
 */
export function CustomerSearch({
  state,
  onPick,
  onNew,
}: {
  state: OrdersState;
  onPick: (c: Customer) => void;
  onNew: (query: string) => void;
}) {
  const [query, setQuery] = useState("");
  const hits = searchCustomers(state, query).slice(0, 8);
  const typed = query.trim() !== "";

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="customer-search" className="text-sm text-muted">
        電話番号（下4けたでも）か名前で探す。ひらがな・住所・前に送った相手の名前でも探せます
      </label>
      <input
        id="customer-search"
        type="search"
        className={inputCls}
        placeholder="例: やまだ / 1111 / 熊谷"
        autoComplete="off"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          // Enter で注文が送られないように。1件だけなら、その人を選ぶ
          if (e.key === "Enter") {
            e.preventDefault();
            if (hits.length === 1) onPick(hits[0].customer);
          }
        }}
      />
      {typed && (
        <ul className="flex flex-col gap-1.5" aria-label="見つかったお客さん" aria-live="polite">
          {hits.map((h) => (
            <li key={h.customer.id}>
              <button
                type="button"
                onClick={() => onPick(h.customer)}
                className="flex w-full flex-col items-start rounded-lg border-2 border-line bg-surface px-3 py-2 text-left hover:border-primary hover:bg-ok-bg"
              >
                <span>
                  <b>{h.customer.name}様</b>
                  {h.customer.kana && <span className="ml-2 text-sm text-muted">{h.customer.kana}</span>}
                </span>
                <span className="text-sm text-muted">
                  {h.customer.phone || "電話なし"}・{h.customer.address || "住所なし"}
                </span>
                <span className="text-[13px] text-muted">
                  {h.lastDate ? `前回 ${dateText(h.lastDate)}・これまで${h.orderCount}回` : "まだ注文なし"}
                  {h.viaDest.length > 0 && <b className="ml-2 text-foreground">{h.viaDest.join("・")}様へ送ったことあり</b>}
                </span>
                <span className="mt-1 font-bold text-primary">この人で注文する →</span>
              </button>
            </li>
          ))}
          {hits.length === 0 && <li className="text-[15px] text-muted">「{query.trim()}」に当たるお客さんは、台帳にいません。</li>}
          <li>
            <button type="button" onClick={() => {
                onNew(query.trim());
                setQuery("");
              }} className="text-[15px] text-primary underline">
              見つからないので、新しい注文者として入れる
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { OrderForm } from "@/components/OrderForm";
import { btn } from "@/components/ui";
import { PRICING } from "@/lib/demo-data";
import { orderTotal, yen } from "@/lib/orders";
import { useOrders } from "@/lib/store";
import type { Order } from "@/lib/types";

export default function NewOrderPage() {
  const [state] = useOrders();
  const [done, setDone] = useState<Order | null>(null);
  const [round, setRound] = useState(0);
  const customer = done ? state.customers.find((c) => c.id === done.customerId) : undefined;

  if (done) {
    return (
      <div className="flex flex-col gap-3 rounded-xl border-2 border-primary bg-surface p-5">
        <h1 className="text-xl font-bold">注文{done.code}を登録しました</h1>
        <p className="text-[16px]">
          {customer?.name}様・{done.destinations.length}か所・合計 <b>{yen(orderTotal(done, PRICING))}</b>（{done.payment}）
        </p>
        <p className="text-sm text-muted">受注一覧の「今日やること」に入りました。次は内容を確かめて、{done.payment === "振込" ? "振込のご案内を送ります" : "梱包に進みます"}。</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={btn.main}
            onClick={() => {
              setDone(null);
              setRound((n) => n + 1);
              window.scrollTo({ top: 0 });
            }}
          >
            続けて次の注文を登録
          </button>
          <Link href={`/admin/orders/${done.id}`} className={btn.sub}>
            この注文を見る・消す
          </Link>
          <Link href="/admin" className={btn.sub}>
            受注一覧へ
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <div>
        <h1 className="text-xl font-bold">受注登録</h1>
        <p className="text-[15px] text-muted">電話で聞く順に、上から入れていきます。合計と送料は入れながら計算され、最後に読み上げて確かめてから登録します。</p>
      </div>
      <OrderForm key={round} mode="admin" onDone={setDone} />
    </>
  );
}

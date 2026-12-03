"use client";

import Link from "next/link";
import { useState } from "react";
import { OrderForm } from "@/components/OrderForm";
import { btn } from "@/components/ui";
import { FARM_NAME, PRICING } from "@/lib/demo-data";
import { orderTotal, yen } from "@/lib/orders";
import type { Order } from "@/lib/types";

/** お客さんが使う注文フォーム（農園のホームページに置く想定）。送った注文は受注一覧に「フォーム」として入る */
export default function CustomerOrderPage() {
  const [sent, setSent] = useState<Order | null>(null);
  return (
    <div>
      <header className="bg-primary text-on-primary">
        <div className="mx-auto flex max-w-2xl items-start justify-between gap-2 px-4 py-5">
          <div>
            <p className="text-sm">{FARM_NAME}（架空）</p>
            <h1 className="text-lg font-bold sm:text-xl">果物のご注文フォーム</h1>
          </div>
          <Link
            href="/"
            className="flex min-h-9 shrink-0 items-center rounded-md border border-white/70 px-2.5 text-sm font-bold hover:bg-white/15"
          >
            ← 最初のページに戻る
          </Link>
        </div>
      </header>
      <main className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-5">
        {sent ? (
          <div className="flex flex-col gap-3 rounded-xl border-2 border-primary bg-surface p-5">
            <h2 className="text-lg font-bold">ご注文を受け付けました</h2>
            <p>
              注文番号 <b>{sent.code}</b>、合計 <b>{yen(orderTotal(sent, PRICING))}</b>（税込・送料込み）です。発送の前に、農園からお電話かLINEで確認します。
            </p>
            <p className="text-sm text-muted">デモ: 農園の画面の受注一覧に、この注文が「フォーム」「受付」で入っています。</p>
            <div className="flex flex-wrap gap-2">
              <Link href="/admin" className={btn.main}>
                農園の画面で見る
              </Link>
              <button type="button" className={btn.sub} onClick={() => setSent(null)}>
                もう1件注文する
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="text-[15px]">
              贈り物は、お届け先を何か所でも入れられます。常温の商品は、1か所あたり{yen(PRICING.freeShippingMin)}以上で送料無料です（クール便は送料がかかります）。
            </p>
            <OrderForm mode="customer" onDone={setSent} />
          </>
        )}
      </main>
    </div>
  );
}

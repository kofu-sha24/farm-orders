"use client";

import { useRouter } from "next/navigation";
import { OrderForm } from "@/components/OrderForm";

export default function NewOrderPage() {
  const router = useRouter();
  return (
    <>
      <div>
        <h1 className="text-xl font-bold">受注登録</h1>
        <p className="text-[15px] text-muted">電話やFAXの注文を、その場で入力します。合計と送料は入力しながら計算されます。</p>
      </div>
      <OrderForm mode="admin" onDone={(o) => router.push(`/admin/orders/${o.id}?created=1`)} />
    </>
  );
}

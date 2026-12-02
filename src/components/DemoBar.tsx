"use client";

import { resetDemo } from "@/lib/store";
import { useState } from "react";

/** すべての画面の上に出す、デモであることの説明と「最初に戻す」 */
export function DemoBar() {
  const [done, setDone] = useState(false);
  return (
    <div className="border-b border-demo-line bg-demo text-demo-ink print:hidden">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 text-[13px]">
        <span className="flex-1">
          デモ版です。農園・名前・住所・価格・送料はすべて架空の想定です。入力した内容は、このブラウザにだけ保存されます。
        </span>
        <button
          type="button"
          className="min-h-9 rounded-md border border-demo-line px-3 font-bold"
          onClick={() => {
            resetDemo();
            setDone(true);
            setTimeout(() => setDone(false), 2000);
          }}
        >
          {done ? "戻しました" : "最初の状態に戻す"}
        </button>
      </div>
    </div>
  );
}

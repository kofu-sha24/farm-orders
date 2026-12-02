import Link from "next/link";
import { FARM_NAME } from "@/lib/demo-data";

const FEATURES: [string, string][] = [
  ["受注を1か所に", "電話・FAX・LINE・フォームの注文を、同じ一覧に入れる。取引先に注文方法を変えてもらう必要はない。"],
  ["届け先ごとの送料", "1つの注文で複数の届け先へ。地域・常温/クールごとに送料を計算し、「あと○円で送料無料」も出す。"],
  ["贈答（化粧箱・のし）", "注文者（請求先）と届け先を分けて登録。化粧箱・包装紙・のしの表書きと名入れを届け先ごとに記録。"],
  ["発送リストと送り状データ", "発送日ごとに並べ、梱包のときにのし・化粧箱が一目でわかる。送り状用の宛名データをCSVで出す。"],
  ["月締めの請求書", "注文者ごと・月ごとに1枚にまとめ、8%と10%の税率ごとに合計と消費税を出す。記載事項もチェック。"],
  ["顧客台帳", "過去の注文を人ごとに見られる。前年に買ってくれて今年まだの人へ、案内の文をコピーして送る。"],
];

export default function Home() {
  return (
    <div>
      <div className="bg-primary text-on-primary">
        <div className="mx-auto flex max-w-3xl flex-col gap-3 px-4 py-10">
          <p className="text-sm">{FARM_NAME}（架空）/ ポートフォリオ作品</p>
          <h1 className="text-2xl leading-snug font-bold sm:text-3xl">
            FAX・電話・LINEの注文を、
            <br />
            1つの受注一覧にまとめる
          </h1>
          <p className="text-[15px]">
            直販・贈答の注文を受ける小規模農家のための、受注・発送・請求管理アプリです。注文の入口はそのままに、置き場所だけを1つにします。
          </p>
        </div>
      </div>

      <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-8">
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">触ってみる</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              href="/admin"
              className="flex flex-col gap-1 rounded-xl border-2 border-primary bg-surface p-4 hover:bg-ok-bg"
            >
              <b className="text-lg text-primary">農園の画面 →</b>
              <span className="text-sm text-muted">受注一覧、受注登録、発送リスト、請求書、顧客台帳</span>
            </Link>
            <Link
              href="/order"
              className="flex flex-col gap-1 rounded-xl border-2 border-primary bg-surface p-4 hover:bg-ok-bg"
            >
              <b className="text-lg text-primary">お客さんの注文フォーム →</b>
              <span className="text-sm text-muted">農園のホームページに置く想定のフォーム。送った注文は受注一覧に入る</span>
            </Link>
          </div>
          <p className="text-sm text-muted">
            おすすめの順番: 受注一覧で状態ごとの件数を見る → 「発送」で送り状用のCSVを出す → 「請求」で7月分の請求書を見る →
            注文フォームから1件送ると、受注一覧の「受付」が1つ増えます。
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">できること</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {FEATURES.map(([title, text]) => (
              <li key={title} className="rounded-xl border border-line bg-surface p-4">
                <b>{title}</b>
                <p className="text-[15px] text-muted">{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <p className="text-sm text-muted">
          価格・送料・税の扱いは想定です。インボイス（適格請求書）への対応範囲や、送り状の取り込み形式は、農家さん・運送会社ごとに確認して決めます。
          同じ農園の
          <a href="https://farm-shift-42nq.vercel.app" className="underline">
            繁忙期シフト
          </a>
          のデモもあります。
        </p>
      </div>
    </div>
  );
}

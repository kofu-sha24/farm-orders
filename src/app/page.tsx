import Link from "next/link";
import { FARM_NAME } from "@/lib/demo-data";

/** できること。「困りごと → 解決」の順に書く */
const FEATURES: [string, string][] = [
  ["受注を1か所に", "電話・FAX・LINEの注文がバラバラに置かれている問題を、入口は変えずに1つの一覧へ。取引先に注文方法を変えてもらう必要はない。"],
  ["今日やることが見える", "注文が時系列に並ぶだけで、今日の作業量がわからない。入金待ち・梱包待ち・本日発送・配達3日以内を上に出し、行ごとに次にやることを1つだけボタンにする。"],
  ["届け先ごとの送料", "地域と常温・クールで送料が変わり、案内をまちがえやすい。住所から地域を自動で決めて届け先ごとに計算し、「あと○円で送料無料」も出す。"],
  ["贈答（化粧箱・のし）", "1つの注文で何か所にも送り、のしの表書き・名入れが届け先ごとに違う。注文者と届け先を分けて、届け先ごとに記録する。"],
  ["発送リストと送り状データ", "送り状を手で書き写すと時間がかかり、まちがいも起きる。梱包してよい届け先を発送日ごとに並べ、送り状用の宛名データをCSVで出す。"],
  ["振込の案内と入金の確認", "入金の確認が漏れると、発送が止まったり、払う前に送ってしまったりする。金額と振込先の入った案内文をコピーして送り、入金を確かめてから梱包に進む。"],
  ["顧客台帳", "「去年と同じで」に応えられる。前年の注文を人ごとに呼び出せる。前年に買ってくれて今年まだの人へ、案内の文をコピーして送る。"],
];

export default function Home() {
  return (
    <div>
      <div className="bg-primary text-on-primary">
        <div className="mx-auto flex max-w-3xl flex-col gap-3 px-4 py-10">
          <p className="text-sm">{FARM_NAME}（架空）/ ポートフォリオ作品</p>
          <h1 className="text-2xl leading-snug font-bold sm:text-3xl">
            電話・FAX・LINEの注文を、
            <br />
            今日やることが見える一覧に
          </h1>
          <p className="text-[15px]">
            直販・贈答の注文を受ける小規模農家のための、受注・発送・入金管理アプリです。注文の入口はそのままに、置き場所だけを1つにします。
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
              <span className="text-sm text-muted">受注一覧、受注登録、発送リスト、入金、顧客台帳</span>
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
            おすすめの順番: 受注一覧で「今日やること」の件数を見る → 「受注登録」で「1111」と探して、前回と同じ注文を入れる →
            「発送」で送り状用のCSVを出す。注文フォームから送ると、受注一覧にすぐ現れます。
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
        <p className="border-t border-line pt-4 text-[15px]">
          つくった人: 光風舎 小原由加 —{" "}
          <a href="https://kofu-sha24.github.io/kofusha-portfolio/" className="font-bold text-primary underline">
            ほかの作品とご相談はポートフォリオサイトへ
          </a>
        </p>
      </div>
    </div>
  );
}

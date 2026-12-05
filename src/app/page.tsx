import Link from "next/link";
import { FARM_NAME } from "@/lib/demo-data";

const REPO = "https://github.com/kofu-sha24/farm-orders";
const VIDEO = "https://youtu.be/c-tmb5Ovi5c";
const PORTFOLIO = "https://kofu-sha24.github.io/kofusha-portfolio/";

const steps = [
  { title: "受ける", body: "電話・FAX・LINE・フォームの注文を、入口はそのままに1つの一覧へ" },
  { title: "進める", body: "今日やることを上に出し、行ごとに次にやることをボタン1つで" },
  { title: "送る", body: "入金を確かめてから梱包し、送り状のデータまで同じ画面で" },
];

/** できること。分野ごとに「困りごと」を1行、そのあとに解決を並べる */
const featureGroups: { title: string; problem: string; items: string[] }[] = [
  {
    title: "注文を受ける",
    problem: "注文が電話・FAX・LINEにバラバラに置かれ、聞き漏れや転記ミスが起きる",
    items: [
      "電話を受けながら、聞く順に入力できる。台帳から注文者を探し、「前回と同じ注文」もボタン1つ",
      "郵便番号から市区まで自動で入り、送料の地域も住所から自動で決まる",
      "登録の前に、電話口で読み上げて確かめる画面を出す。書きかけは自動で残る",
      "お客さん用の注文フォームから送られた注文も、同じ一覧に入る",
    ],
  },
  {
    title: "今日やることを進める",
    problem: "注文が時系列に並ぶだけで、今日の作業量がわからない",
    items: [
      "入金待ち・梱包待ち・本日発送・配達3日以内の件数を、いちばん上に出す",
      "お金の状態と発送の状態を分けて札にし、届け先ごとに1行で並べる",
      "行ごとに、次にやることを1つだけボタンにする。期限が近いものは色で知らせる",
    ],
  },
  {
    title: "送料と贈答",
    problem: "地域と常温・クールで送料が変わり、のしの表書きは届け先ごとに違う",
    items: [
      "届け先ごとに送料を計算し、「あと○円で送料無料」も出す",
      "化粧箱・のし（表書き・名入れ）を、届け先ごとに記録する",
    ],
  },
  {
    title: "発送と入金",
    problem: "送り状の書き写しに時間がかかり、入金の確認が漏れる",
    items: [
      "梱包してよい届け先を発送日ごとに並べ、送り状用の宛名データをCSVで出す",
      "金額と振込先の入った案内文をコピーして送り、入金を確かめてから梱包に進む。代引きにも対応",
    ],
  },
  {
    title: "お客さんを覚える",
    problem: "「去年と同じで」と言われても、前の注文がすぐに出てこない",
    items: [
      "お客さんごとに、年をまたいで過去の注文を見られる",
      "前年に買ってくれて今年まだの人へ、案内の文をコピーして送れる",
    ],
  },
];

const tech = [
  "Next.js 15（App Router）・React 19・TypeScript・Tailwind CSS",
  "デモはブラウザ（localStorage）に保存。本番は Supabase（東京）とログイン・行レベルセキュリティの想定",
  "郵便番号はアプリ内の表で引く（お客さんの住所を外部のサービスに送らない）",
  "Vitest による自動テスト（送料・合計・状態の流れ・発送リスト・CSV）",
];

export default function Home() {
  const featureCount = featureGroups.reduce((n, g) => n + g.items.length, 0);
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

      <div className="mx-auto flex max-w-3xl flex-col gap-10 px-4 py-8">
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">流れは3ステップ</h2>
          <ol className="grid gap-4 sm:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} className="rounded-lg border border-line bg-surface p-4">
                <p className="font-bold">
                  <span className="mr-2 text-primary">{i + 1}</span>
                  {s.title}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-muted">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="try-title" className="flex flex-col gap-4 rounded-2xl border-2 border-primary bg-primary/5 p-4 sm:p-6">
          <div className="flex flex-col gap-1">
            <p className="text-xs font-bold tracking-[0.2em] text-primary">TRY IT</p>
            <h2 id="try-title" className="text-xl font-bold sm:text-2xl">
              触ってみる
              <span className="ml-2 align-middle text-sm font-bold text-primary">ログイン不要・すぐ試せます</span>
            </h2>
            <p className="text-sm text-muted">農園と、注文するお客さん。2つの立場で使えます。</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Link href="/admin" className="group rounded-xl border-t-4 border-primary bg-surface p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <p className="flex items-center gap-2 text-lg font-bold text-primary">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm text-on-primary">1</span>
                農園として使う
              </p>
              <p className="mt-2 text-sm leading-relaxed">
                受注一覧で「今日やること」を見てから、「受注登録」で「やまだ」と探して、前回と同じ注文を入れてみてください。「発送」で送り状用のCSVも出せます。
              </p>
              <span className="mt-4 inline-block rounded-lg bg-primary px-4 py-2 text-sm font-bold text-on-primary group-hover:opacity-90">農園の画面を開く →</span>
            </Link>
            <Link href="/order" className="group rounded-xl border-t-4 border-primary bg-surface p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <p className="flex items-center gap-2 text-lg font-bold text-primary">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm text-on-primary">2</span>
                お客さんとして注文する
              </p>
              <p className="mt-2 text-sm leading-relaxed">農園のホームページに置く想定の注文フォームです。送った注文は、農園の受注一覧にすぐ現れます。</p>
              <span className="mt-4 inline-block rounded-lg bg-primary px-4 py-2 text-sm font-bold text-on-primary group-hover:opacity-90">注文フォームを開く →</span>
            </Link>
          </div>
          <p className="text-sm">
            先に流れを見たい方は{" "}
            <a href={VIDEO} className="font-bold text-primary underline" target="_blank" rel="noreferrer">
              使い方動画（32秒）
            </a>
            へ。
          </p>
          <p className="text-xs text-muted">デモのため、入力したデータはこのブラウザの中だけに保存されます。ほかの人には見えません。</p>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">なぜ作ったか</h2>
          <p className="leading-relaxed text-muted">
            直販の注文は、電話・FAX・LINEとばらばらに届きます。一人で何百件もの受注を受け、FAXの処理、送り状の作成、入金の確認に追われている農家さんは少なくありません。
            取引先に注文方法を変えてもらうのは難しい。だから入口はそのままに、置き場所だけを1つにして、「今日やること」が見える画面にする。それがこのアプリの考え方です。
          </p>
        </section>

        <section aria-labelledby="features-title" className="flex flex-col gap-4 rounded-2xl border-2 border-primary bg-primary/5 p-4 sm:p-6">
          <div className="flex flex-col gap-1">
            <p className="text-xs font-bold tracking-[0.2em] text-primary">FEATURES</p>
            <h2 id="features-title" className="text-xl font-bold sm:text-2xl">
              できること
              <span className="ml-2 align-middle text-sm font-bold text-primary">
                {featureGroups.length}つの分野・{featureCount}の機能
              </span>
            </h2>
            <p className="text-sm text-muted">注文を「受ける・進める・送る」と、その前後まで。</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {featureGroups.map((g, i) => (
              <div
                key={g.title}
                className={`rounded-xl border-t-4 border-primary bg-surface p-4 shadow-sm ${i === featureGroups.length - 1 && featureGroups.length % 2 === 1 ? "sm:col-span-2" : ""}`}
              >
                <p className="flex items-center gap-2 text-lg font-bold text-primary">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm text-on-primary">{i + 1}</span>
                  {g.title}
                </p>
                <p className="mt-2 text-sm text-muted">困りごと: {g.problem}</p>
                <ul className="mt-3 flex flex-col gap-2 text-sm leading-relaxed">
                  {g.items.map((item) => (
                    <li key={item} className="flex gap-2">
                      <span aria-hidden className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
                        ✓
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-5">
            <h2 className="font-bold">使った技術</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
              {tech.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-5">
            <h2 className="font-bold">なぜこう作ったか</h2>
            <p className="text-sm text-muted">
              お金と発送の状態を分けた理由、届け先ごとに1行にした理由、顧客データの置き場所など、設計の判断を理由つきでまとめています。
            </p>
            <div className="flex flex-wrap gap-3 text-sm">
              <a href={`${REPO}/blob/main/docs/design-decisions.md`} className="font-bold text-primary underline" target="_blank" rel="noreferrer">
                設計判断のメモ
              </a>
              <a href={REPO} className="font-bold text-primary underline" target="_blank" rel="noreferrer">
                ソースコード（GitHub）
              </a>
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-5">
          <h2 className="font-bold">ご相談について</h2>
          <p className="text-sm leading-relaxed text-muted">
            送料の決まりや支払い方法、送り状の取り込み形式は、農家さん・運送会社ごとに異なるため、実際の導入では運用に合わせて作り込みます。受注に限らず、人手の少ない現場の業務効率化（自動化・ツール開発）のご相談を承っています。
            同じ農園の
            <a href="https://farm-shift-42nq.vercel.app" className="underline">
              繁忙期シフト
            </a>
            のデモもあります。
          </p>
          <p className="border-t border-line pt-3 text-[15px]">
            つくった人: 光風舎 小原由加 —{" "}
            <a href={PORTFOLIO} className="font-bold text-primary underline">
              ほかの作品とご相談はポートフォリオサイトへ
            </a>
          </p>
        </section>

        <p className="text-xs text-muted">農園・お客さん・価格・送料はすべて架空の想定です。</p>
      </div>
    </div>
  );
}

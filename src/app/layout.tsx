import type { Metadata, Viewport } from "next";
import "./globals.css";
import { DemoBar } from "@/components/DemoBar";
import { SITE_TITLE } from "@/lib/demo-data";

export const metadata: Metadata = {
  title: { default: SITE_TITLE, template: `%s | ${SITE_TITLE}` },
  description:
    "電話・FAX・LINE・フォームで届く直販の注文を1か所に集め、発送と請求まで同じ状態で管理する、小規模農家向けの受注アプリ。届け先ごとの送料計算、贈答（化粧箱・のし）、送り状用CSV、月締めの請求書、顧客台帳を試せるポートフォリオ作品です。",
};

export const viewport: Viewport = {
  themeColor: "#2f6b3a",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen font-sans antialiased">
        <DemoBar />
        {children}
      </body>
    </html>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FARM_NAME } from "@/lib/demo-data";

const TABS: [string, string][] = [
  ["/admin", "受注一覧"],
  ["/admin/new", "受注登録"],
  ["/admin/shipping", "発送"],
  ["/admin/invoices", "入金"],
  ["/admin/customers", "顧客"],
];

export function AdminNav() {
  const path = usePathname();
  const active = (href: string) =>
    href === "/admin" ? path === "/admin" || path.startsWith("/admin/orders") : path.startsWith(href);
  return (
    <header className="bg-primary text-on-primary print:hidden">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 pt-3">
        <Link href="/admin" className="font-bold">
          {FARM_NAME}
          <span className="ml-2 text-sm font-normal">直販の受注</span>
        </Link>
        <Link
          href="/admin/settings"
          aria-current={path.startsWith("/admin/settings") ? "page" : undefined}
          className={`rounded-md border px-2.5 py-1 text-sm ${path.startsWith("/admin/settings") ? "border-white bg-white/20 font-bold" : "border-white/60"}`}
        >
          設定
        </Link>
      </div>
      <nav className="mx-auto flex max-w-3xl px-1" aria-label="メニュー">
        {TABS.map(([href, label]) => (
          <Link
            key={href}
            href={href}
            aria-current={active(href) ? "page" : undefined}
            className={`flex min-h-12 flex-1 items-center justify-center border-b-4 px-0.5 text-[14px] whitespace-nowrap sm:text-[15px] ${
              active(href) ? "border-white font-bold" : "border-transparent text-white/80 hover:text-white"
            }`}
          >
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`flex flex-col gap-2 rounded-xl border border-line bg-surface p-4 ${className}`}>{children}</div>
  );
}

const CHIP: Record<string, string> = {
  受付: "border-demo-line bg-demo text-demo-ink",
  確認済み: "border-muted bg-track text-foreground",
  入金待ち: "border-short bg-short-bg text-short-ink",
  未案内: "border-muted bg-track text-foreground",
  入金済み: "border-primary bg-ok-bg text-ok-ink",
  梱包済み: "border-primary bg-ok-bg text-ok-ink",
  発送済み: "border-primary bg-primary text-on-primary",
  代金受取済み: "border-primary bg-primary text-on-primary",
  "代引き（お届け時）": "border-muted bg-track text-foreground",
};

/** 状態の札（受付・確認済み・入金待ち・入金済み・梱包済み・発送済み・代金受取済み） */
export function StatusChip({ status, className = "" }: { status: string; className?: string }) {
  return (
    <span
      className={`inline-block shrink-0 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[13px] font-bold ${
        CHIP[status] ?? CHIP.確認済み
      } ${className}`}
    >
      {status}
    </span>
  );
}

/** 受付経路（電話・FAX・LINE・フォーム）や支払い方法 */
export function ChannelChip({ channel }: { channel: string }) {
  return (
    <span className="inline-block shrink-0 whitespace-nowrap rounded border border-line px-1.5 text-[12px] text-muted">
      {channel}
    </span>
  );
}

const btnBase =
  "inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2.5 text-center font-bold transition-colors disabled:opacity-50";

export const btn = {
  main: `${btnBase} bg-primary text-on-primary hover:bg-primary-dark`,
  sub: `${btnBase} border-2 border-muted bg-surface hover:bg-track`,
  line: `${btnBase} bg-line-app text-line-app-ink hover:brightness-95`,
  danger: `${btnBase} border-2 border-short bg-surface text-short hover:bg-short-bg`,
};

export function ButtonLink({
  href,
  children,
  variant = "main",
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  variant?: keyof typeof btn;
  className?: string;
}) {
  return (
    <Link href={href} className={`${btn[variant]} ${className}`}>
      {children}
    </Link>
  );
}

/** 文章をコピーするボタン。コピーできない環境では、手でコピーするよう案内する */
export function CopyButton({
  text,
  label = "コピー",
  variant = "sub",
  className = "",
}: {
  text: string;
  label?: string;
  variant?: keyof typeof btn;
  className?: string;
}) {
  const [state, setState] = useState<"idle" | "ok" | "ng">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("ok");
    } catch {
      setState("ng");
    }
    setTimeout(() => setState("idle"), 2500);
  }
  return (
    <button type="button" onClick={copy} className={`${btn[variant]} ${className}`} aria-live="polite">
      {state === "ok" ? "コピーしました" : state === "ng" ? "コピーできませんでした。手で選んでコピーしてください" : label}
    </button>
  );
}

export function Notice({ children, tone = "ok" }: { children: React.ReactNode; tone?: "ok" | "short" }) {
  return (
    <div
      role="status"
      className={`rounded-lg border px-3 py-2.5 text-[15px] ${
        tone === "short" ? "border-short bg-short-bg text-short-ink" : "border-primary bg-ok-bg text-ok-ink"
      }`}
    >
      {children}
    </div>
  );
}

export const inputCls =
  "min-h-11 w-full rounded-lg border border-muted bg-surface px-3 py-2 text-foreground focus:outline-2 focus:outline-primary";

export function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={htmlFor} className="text-sm text-muted">
        {label}
      </label>
      {children}
    </div>
  );
}

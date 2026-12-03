"use client";

import { useCallback, useSyncExternalStore } from "react";
import { createDemoState, upgradeState } from "./demo-data";
import type { OrdersState } from "./types";

/**
 * データの保存先。デモ版は、見ている人のブラウザ（localStorage）にだけ保存する。
 * アカウントなしで試せるようにするため。本番ではデータベースに置き換える予定なので、
 * 読み書きはこのファイルに閉じ込めている。
 */

const KEY = "farm-orders:v1";
const listeners = new Set<() => void>();
let cache: { raw: string | null; value: OrdersState } | null = null;
const SERVER_STATE = createDemoState();

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function load(): OrdersState {
  const raw = readRaw();
  if (cache && cache.raw === raw) return cache.value;
  let value: OrdersState | null = null;
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as { version?: number } & Partial<OrdersState>;
      if (parsed && typeof parsed === "object") value = upgradeState(parsed);
    } catch {
      value = null;
    }
  }
  cache = { raw, value: value ?? (cache && raw === null ? cache.value : createDemoState()) };
  return cache.value;
}

function save(next: OrdersState) {
  const raw = JSON.stringify(next);
  try {
    window.localStorage.setItem(KEY, raw);
    cache = { raw, value: next };
  } catch {
    // 保存できない環境（プライベートブラウズなど）では、開いている間だけ覚えておく
    cache = { raw: null, value: next };
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** 画面からデータを読み書きする */
export function useOrders(): [OrdersState, (change: (s: OrdersState) => OrdersState) => void] {
  const state = useSyncExternalStore(subscribe, load, () => SERVER_STATE);
  const update = useCallback((change: (s: OrdersState) => OrdersState) => save(change(load())), []);
  return [state, update];
}

/** デモを最初の状態に戻す */
export function resetDemo() {
  save(createDemoState());
}

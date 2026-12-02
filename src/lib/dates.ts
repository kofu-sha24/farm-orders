/**
 * 日付は "YYYY-MM-DD" の文字列で持つ。時差でずれないよう、計算はすべて UTC で行う。
 */

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

function toUtc(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function fromUtc(dt: Date): string {
  return dt.toISOString().slice(0, 10);
}

export function addDays(date: string, n: number): string {
  const dt = toUtc(date);
  dt.setUTCDate(dt.getUTCDate() + n);
  return fromUtc(dt);
}

/** b − a の日数 */
export function daysBetween(a: string, b: string): number {
  return Math.round((toUtc(b).getTime() - toUtc(a).getTime()) / 86400000);
}

export function weekday(date: string): string {
  return WEEKDAYS[toUtc(date).getUTCDay()];
}

/** "10/14(水)" */
export function formatShort(date: string): string {
  const dt = toUtc(date);
  return `${dt.getUTCMonth() + 1}/${dt.getUTCDate()}(${weekday(date)})`;
}

/** "10月14日(水)" */
export function formatLong(date: string): string {
  const dt = toUtc(date);
  return `${dt.getUTCMonth() + 1}月${dt.getUTCDate()}日(${weekday(date)})`;
}

/** "YYYY-MM" */
export function monthOf(date: string): string {
  return date.slice(0, 7);
}

/** "HH:MM" を0時からの分に */
export function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/** 分を "4時間30分" に */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}分`;
  return m === 0 ? `${h}時間` : `${h}時間${m}分`;
}

// 文言の取り出し（共通の決まり C7）。言語は起動時に1回だけ決める。公開時は常に ja
// 文言の JSON は入れ子。キーは "title.start" のように . でつなぐ

import ja from '../data/i18n/ja.json';

export type Messages = typeof ja;
export type Locale = 'ja';

/** 入れ子の JSON から、文字列の値までのキー（"title.start" など）を作る */
type Leaves<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string
    ? `${P}${K}`
    : T[K] extends readonly unknown[]
      ? never
      : Leaves<T[K], `${P}${K}.`>;
}[keyof T & string];

export type MessageKey = Leaves<Messages>;

/** 言語ごとの文言。言語を足すときは JSON を作ってここに1行足す（足りないキーは型エラー） */
export const messagesByLocale = { ja } satisfies Record<Locale, Messages>;

let messages: Messages = messagesByLocale.ja;

export function setLocale(next: Locale): void {
  messages = messagesByLocale[next];
  if (typeof document !== 'undefined') document.documentElement.lang = next;
}

export type Vars = Record<string, string | number>;

/** {name} の形の差し込みを置き換える。値がない差し込みはそのまま残す */
export function format(template: string, vars: Vars = {}): string {
  return template.replace(/\{(\w+)\}/g, (all, name: string) => (name in vars ? String(vars[name]) : all));
}

/** キーで入れ子をたどる */
function lookup(key: string): unknown {
  return key
    .split('.')
    .reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), messages);
}

export function t(key: MessageKey, vars?: Vars): string {
  const v = lookup(key);
  return format(typeof v === 'string' ? v : key, vars);
}

/** 文の一覧（記者会見の答えなど） */
export function list(key: 'press.answers' | 'how.more'): string[] {
  const v = lookup(key);
  return Array.isArray(v) ? (v as string[]) : [];
}

// 金額の表示（設計書 3 fundText・1.2 ポンポン）。単位の文字は呼ぶ側が文言ファイルから渡す

/** 「245.3兆円」：兆の単位で小数1けた */
export function fundText(yen: number, unitLabel: string): string {
  return `${(yen / 1e12).toFixed(1)}${unitLabel}`;
}

/** 頭の上のポンポン：「+1,200億」「−800億」「+1.2兆」。0なら符号なし */
export function popText(yen: number, units: { oku: string; cho: string }): { sign: string; amount: string } {
  const abs = Math.abs(yen);
  const sign = yen > 0 ? '+' : yen < 0 ? '−' : '';
  const amount = abs >= 1e12 ? `${(abs / 1e12).toFixed(1)}${units.cho}` : `${Math.round(abs / 1e8).toLocaleString('en-US')}${units.oku}`;
  return { sign, amount };
}

/** 年の増減率（0.123）→ 差し込み {sign}{pct}。「−0.0」にはしない */
export function pctVars(pct: number): { sign: string; pct: string } {
  const v = Math.abs(pct * 100).toFixed(1);
  return { sign: pct > 0 && v !== '0.0' ? '+' : pct < 0 && v !== '0.0' ? '−' : '', pct: v };
}

export type Outcome = 'win' | 'lose' | 'draw';

/**
 * 放っておく課長との勝ち負け（設計書 1.8）。差が元手の drawShare 未満なら引き分け。
 * diff は差の金額（円、正の数）。結果画面では「◯兆円多く残しました」と金額で言う（オーナー 2026-11-28）
 */
export function vsGhost(fund: number, ghost: number, fundStart: number, drawShare = 0.01): { outcome: Outcome; diff: number } {
  const d = fund - ghost;
  const diff = Math.abs(d);
  return { outcome: diff < fundStart * drawShare ? 'draw' : d > 0 ? 'win' : 'lose', diff };
}


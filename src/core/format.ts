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

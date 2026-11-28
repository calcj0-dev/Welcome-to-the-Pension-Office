// 金額の表示（設計書 3 fundText）。単位の文字は config.fund.unitLabel から渡す

/** 「245.3兆円」：兆の単位で小数1けた */
export function fundText(yen: number, unitLabel: string): string {
  return `${(yen / 1e12).toFixed(1)}${unitLabel}`;
}

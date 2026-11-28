// 称号の判定（本番の src/core/titles.ts の参照実装）
const GROUP = { stock: ['domStock', 'forStock'], bond: ['domBond', 'forBond'], cash: ['cash'] };
/** play = { avg: {チーム: 20年の平均人数}, moves: 5人の移動の回数 } */
export function titleFor(play, titles) {
  const g = (name) => GROUP[name].reduce((s, t) => s + play.avg[t], 0);
  for (const t of titles) {
    if (t.rule === 'movesAtLeast' && play.moves >= t.value) return t.id;
    if (t.rule === 'avgAtLeast' && g(t.group) >= t.value) return t.id;
    if (t.rule === 'allTeamsAvgBetween' && t.teams.every((x) => play.avg[x] >= t.min && play.avg[x] <= t.max)) return t.id;
    if (t.rule === 'else') return t.id;
  }
  throw new Error('称号が決まらない');
}
/** 金額の表示（兆円・小数1けた）：245.3兆円 */
export const fundText = (yen) => `${(yen / 1e12).toFixed(1)}兆円`;

// 称号の判定（設計書 1.8）。sim/rules.mjs と同じ

import type { Alloc, Group, Team, TitleRule } from './types';

const GROUP: Record<Group, Team[]> = { stock: ['domStock', 'forStock'], bond: ['domBond', 'forBond'], cash: ['cash'] };

/** 上から順に見て、最初に当てはまった称号の ID */
export function titleFor(play: { avg: Alloc; moves: number }, titles: TitleRule[]): string {
  const g = (name: Group) => GROUP[name].reduce((s, t) => s + play.avg[t], 0);
  for (const t of titles) {
    if (t.rule === 'movesAtLeast' && play.moves >= t.value) return t.id;
    if (t.rule === 'avgAtLeast' && g(t.group) >= t.value) return t.id;
    if (t.rule === 'allTeamsAvgBetween' && t.teams.every((x) => play.avg[x] >= t.min && play.avg[x] <= t.max)) return t.id;
    if (t.rule === 'else') return t.id;
  }
  throw new Error('no title matched');
}

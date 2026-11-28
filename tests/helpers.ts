import { gameRules, marketFor } from '../src/data';
import { Game } from '../src/core/game';
import { TEAMS, type Alloc, type Market, type News } from '../src/core/types';

export type Strategy = {
  init: () => Alloc;
  step: (s: { m: number; alloc: Alloc; news: News | undefined }) => Alloc | null;
};

/** 配置を目標の人数に合わせる（先に「−5」で待機へ戻し、次に「＋5」で連れてくる） */
export function setAlloc(game: Game, target: Alloc): void {
  for (const t of TEAMS) while (t !== 'cash' && game.alloc[t] > target[t]) game.minus(t);
  for (const t of TEAMS) while (t !== 'cash' && game.alloc[t] < target[t]) game.plus(t);
}

/** sim/strategies.mjs の遊び方で、本体の Game を20年動かす（sim/market.mjs の play と同じ順番） */
export function playWith(market: Market, strategy: Strategy): Game {
  const game = new Game(market, gameRules);
  setAlloc(game, strategy.init());
  game.start();
  let lastNews: News | undefined;
  while (!game.finished) {
    const m = game.month;
    const next = strategy.step({ m, alloc: { ...game.alloc }, news: lastNews?.month === m - 1 ? lastNews : undefined });
    if (next) setAlloc(game, next);
    for (const e of game.advance()) if (e.kind === 'news') lastNews = e.news;
  }
  return game;
}

export const fixedMarket = (id: string) => marketFor(id);

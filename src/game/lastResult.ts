// 終わった遊びを結果画面へ渡す（メモリの中だけ。端末には保存しない：設計書 5.3）

import type { Game } from '../core/game';

export type LastPlay = { scenario: string; game: Game };

let last: LastPlay | null = null;

export function setLastPlay(play: LastPlay): void {
  last = play;
}

export function getLastPlay(): LastPlay | null {
  return last;
}

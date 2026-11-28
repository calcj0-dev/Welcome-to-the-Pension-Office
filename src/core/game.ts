// 1回の遊び（設計書 1.1・1.3・1.6・3・5.3）。画面から切り離した計算だけを持つ。
// 進め方は sim/market.mjs の play と同じ：その月の配置で働き、12か月ごとに決算、ニュースは月の終わりに届く

import { monthReturn } from './market';
import { titleFor } from './titles';
import { TEAMS, type Alloc, type Market, type News, type Team, type TitleRule } from './types';

export type GameRules = {
  staffTotal: number;
  step: number;
  fundStart: number;
  ghost: Alloc;
  /** これ以下の年は記者会見（-0.1 = -10%） */
  pressAtMost: number;
  /** 顔を決める幅（%）。+この値より上で up、-この値より下で down */
  flatBandPct: number;
  /** いつも 😴 のチーム（待機。オーナー 2026-11-28） */
  alwaysFlat: Team[];
  titles: TitleRule[];
};

export type Face = 'up' | 'flat' | 'down';

/** その月のチームごとの値動き（ポンポンと顔に使う） */
export type TeamMonth = { pct: number; amount: number; face: Face };

export type GameEvent =
  | { kind: 'settlement'; year: number; pct: number; press: boolean }
  | { kind: 'news'; news: News }
  | { kind: 'finish' };

export type GameResult = {
  multiple: number;
  ghostMultiple: number;
  apologies: number;
  moves: number;
  worstYear: { year: number; pct: number };
  avg: Alloc;
  title: string;
};

const emptyAlloc = (): Alloc => ({ domStock: 0, forStock: 0, domBond: 0, forBond: 0, cash: 0 });

export class Game {
  /** 次に働く月（0〜239）。months になったら終わり */
  month = 0;
  started = false;
  alloc: Alloc;
  fund: number;
  ghost: number;
  /** 異動の回数：1人を動かした回数。1か月の間に押した分は差し引きで数える。最初の配置は数えない（オーナー 2026-11-28 案A） */
  moves = 0;
  apologies = 0;
  worstYear = { year: 0, pct: Infinity };
  /** 年ごとの増減率（0.12 = +12%） */
  yearly: number[] = [];
  allocSum: Alloc = emptyAlloc();
  /** 月末の年金と、放っておいた場合（最初の値を含む。折れ線用） */
  history: number[];
  ghostHistory: number[];
  lastMonth: Partial<Record<Team, TeamMonth>> = {};
  private yearStart: number;
  /** 前の月に働いた配置（異動の回数を数えるため） */
  private prevAlloc: Alloc | null = null;
  private newsAt: Map<number, News>;

  constructor(
    readonly market: Market,
    readonly rules: GameRules,
  ) {
    this.alloc = { ...emptyAlloc(), cash: rules.staffTotal };
    this.fund = rules.fundStart;
    this.ghost = rules.fundStart;
    this.yearStart = rules.fundStart;
    this.history = [this.fund];
    this.ghostHistory = [this.ghost];
    this.newsAt = new Map(market.news.map((n) => [n.month, n]));
  }

  get finished(): boolean {
    return this.month >= this.market.months;
  }

  canPlus(team: Team): boolean {
    return team !== 'cash' && !this.finished && this.alloc.cash >= this.rules.step;
  }

  canMinus(team: Team): boolean {
    return team !== 'cash' && !this.finished && this.alloc[team] >= this.rules.step;
  }

  /** 待機から1人連れてくる */
  plus(team: Team): boolean {
    if (!this.canPlus(team)) return false;
    this.alloc[team] += this.rules.step;
    this.alloc.cash -= this.rules.step;
    return true;
  }

  /** そのチームから1人を待機に戻す */
  minus(team: Team): boolean {
    if (!this.canMinus(team)) return false;
    this.alloc[team] -= this.rules.step;
    this.alloc.cash += this.rules.step;
    return true;
  }

  /** 運用開始（ここから異動を数える） */
  start(): void {
    this.started = true;
    this.prevAlloc = { ...this.alloc };
  }

  /** 前の月から動かした人数（チームからチームへ1人移すと1回）。sim/market.mjs の play と同じ */
  private countMoves(): void {
    const prev = this.prevAlloc;
    if (prev) this.moves += TEAMS.reduce((s, t) => s + Math.abs(this.alloc[t] - prev[t]), 0) / 2 / this.rules.step;
    this.prevAlloc = { ...this.alloc };
  }

  /** 1か月進める。起きたことを順に返す（決算 → ニュース → 終わり） */
  advance(): GameEvent[] {
    if (this.finished) return [];
    const m = this.month;
    const { returns } = this.market;
    const before = this.fund;
    if (this.started) this.countMoves();
    for (const t of TEAMS) {
      this.allocSum[t] += this.alloc[t];
      const pct = returns[t][m] ?? 0;
      const band = this.rules.flatBandPct;
      this.lastMonth[t] = {
        pct,
        amount: (before * (this.alloc[t] / this.rules.staffTotal) * pct) / 100,
        face: this.rules.alwaysFlat.includes(t) ? 'flat' : pct > band ? 'up' : pct < -band ? 'down' : 'flat',
      };
    }
    this.fund *= 1 + monthReturn(this.alloc, returns, m, this.rules.staffTotal) / 100;
    this.ghost *= 1 + monthReturn(this.rules.ghost, returns, m, this.rules.staffTotal) / 100;
    this.history.push(this.fund);
    this.ghostHistory.push(this.ghost);
    this.month++;

    const events: GameEvent[] = [];
    if (m % 12 === 11) {
      const pct = this.fund / this.yearStart - 1;
      const year = this.yearly.push(pct);
      if (pct < this.worstYear.pct) this.worstYear = { year, pct };
      const press = pct <= this.rules.pressAtMost;
      if (press) this.apologies++;
      this.yearStart = this.fund;
      events.push({ kind: 'settlement', year, pct, press });
    }
    const news = this.newsAt.get(m);
    if (news) events.push({ kind: 'news', news });
    if (this.finished) events.push({ kind: 'finish' });
    return events;
  }

  /** 20年の平均の人数（ここまでの月の平均） */
  average(): Alloc {
    const n = Math.max(1, this.month);
    return Object.fromEntries(TEAMS.map((t) => [t, this.allocSum[t] / n])) as Alloc;
  }

  result(): GameResult {
    const avg = this.average();
    return {
      multiple: this.fund / this.rules.fundStart,
      ghostMultiple: this.ghost / this.rules.fundStart,
      apologies: this.apologies,
      moves: this.moves,
      worstYear: this.worstYear,
      avg,
      title: titleFor({ avg, moves: this.moves }, this.rules.titles),
    };
  }
}

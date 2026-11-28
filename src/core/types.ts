// 計算で使う型（設計書 3・4）

export const TEAMS = ['domStock', 'forStock', 'domBond', 'forBond', 'cash'] as const;
export type Team = (typeof TEAMS)[number];
export type Group = 'stock' | 'bond' | 'cash';

/** チームごとの人数（合計100、5人単位） */
export type Alloc = Record<Team, number>;
/** チームごとの240か月分の値動き（%） */
export type Returns = Record<Team, number[]>;

export type EventKind = 'sudden' | 'notice';
export type EventType = { kind: EventKind; delay?: number; effects: Partial<Record<Team, number[]>> };
export type News = { month: number; type: string };

export type Annual = Record<Team, { mean: number; vol: number }>;

export type ScenarioJson = {
  id: string;
  fixed: boolean;
  annual: Annual;
  fxVolMonthly: number;
  seed?: number;
  events?: News[];
  returns?: Returns;
  randomEvents?: { perMonth: number; types: string[] };
};

export type ScenariosJson = {
  version: number;
  years: number;
  eventTypes: Record<string, EventType>;
  scenarios: ScenarioJson[];
};

/** 値動きを作るための設定（sim/specs.mjs と同じ形） */
export type Spec = {
  years: number;
  fxVolMonthly: number;
  annual: Annual;
  eventTypes: Record<string, EventType>;
  events?: News[];
  randomEvents?: { perMonth: number; types: string[] };
};

/** 遊ぶ20年分：値動きとニュース */
export type Market = { months: number; returns: Returns; news: News[] };

export type TitleRule =
  | { id: string; rule: 'movesAtLeast'; value: number }
  | { id: string; rule: 'avgAtLeast'; group: Group; value: number }
  | { id: string; rule: 'allTeamsAvgBetween'; teams: Team[]; min: number; max: number }
  | { id: string; rule: 'else' };

// JSON のデータを読み込み、確かめてから渡す窓口（設計書 4。共通の決まり C6）。
// 確かめる中身は sim/validate.mjs の「1.」と同じ（T-01）

import configJson from './data/config.json';
import jaJson from './data/i18n/ja.json';
import scenariosJson from './data/scenarios.json';
import { generate } from './core/market';
import type { GameRules } from './core/game';
import { TEAMS, type Alloc, type Market, type ScenarioJson, type ScenariosJson, type Spec, type Team, type TitleRule } from './core/types';
import type { Messages } from './i18n';

export type Config = {
  version: number;
  time: {
    msPerMonth: number;
    speeds: number[];
    pauseOnNews: boolean;
    settlementMs: number;
    pressConferenceMs: number;
    editWhilePaused: boolean;
  };
  staff: { total: number; step: number; perStaffShare: number };
  fund: { start: number; unitLabel: string };
  teams: { id: string; color: string; group: string }[];
  faces: { up: string; flat: string; down: string; flatBandPct: number; alwaysFlat: Team[] };
  ghost: Alloc;
  pressConference: { yearReturnAtMost: number };
  titles: TitleRule[];
  /** きっかけ → 音の名前（src/audio.ts の SOUNDS）。null なら鳴らさない */
  sounds: Record<'earn' | 'move' | 'newsSudden' | 'newsNotice' | 'settlementUp' | 'press' | 'finish', string | null>;
  soundIcons: { on: string; off: string };
  hashtag: string;
  storageKey: string;
  links: { portal: string; tameru: string; follow: string; vercelPrivacy: string; xIntent: string };
  /** ニュースへの職員の反応（見た目だけ。オーナー 2026-11-28） */
  reactions: Record<string, { teams: Team[]; kind: Reaction; months: number }>;
  /** 年金の額で事務所が育つ（見た目だけ） */
  officeGrowth: { atLeast: number; level: number }[];
  /** 月（1月〜12月）ごとの季節。窓の外の色 */
  seasons: Season[];
};

export type Reaction = 'run' | 'sweat' | 'money' | 'gift' | 'sulk' | 'jump';
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

const MONTHS = 240;
const PORTAL = 'https://app-lab-rust.vercel.app';

const isText = (v: unknown): boolean => typeof v === 'string' && v.trim() !== '';

/** データを確かめ、問題の一覧を返す（なければ空） */
export function validateData(config: Config, scenarios: ScenariosJson, ja: Messages): string[] {
  const errors: string[] = [];
  const need = (cond: boolean, msg: string) => {
    if (!cond) errors.push(msg);
  };
  const msg = ja as unknown as Record<string, Record<string, unknown>>;
  const text = (section: string, key: string) => isText(msg[section]?.[key]);

  need(config.staff.total === 20 && config.staff.step === 1, 'staff: 20 people in steps of 1');
  need(
    JSON.stringify(config.teams.map((t) => t.id)) === JSON.stringify(TEAMS) &&
      TEAMS.every((t) => text('teams', t) && text('teamLines', t)),
    'teams: 5 teams with name and line',
  );
  need(
    TEAMS.reduce((s, t) => s + (config.ghost[t] ?? 0), 0) === config.staff.total && config.ghost.cash === 0,
    'ghost: 5 people in each of 4 teams',
  );
  need(scenarios.scenarios.length === 4, 'scenarios: 4 scenarios');
  for (const s of scenarios.scenarios) {
    need(text('scenarios', s.id) && text('scenarioLines', s.id), `scenarios.${s.id}: name and line`);
    if (s.fixed) {
      need(
        !!s.returns && TEAMS.every((t) => s.returns?.[t]?.length === MONTHS),
        `scenarios.${s.id}: ${MONTHS} months of returns for 5 teams`,
      );
      need(
        !!s.events && s.events.every((e) => !!scenarios.eventTypes[e.type] && text('news', e.type) && e.month < MONTHS),
        `scenarios.${s.id}: events with known types and text`,
      );
    } else {
      need(
        !!s.randomEvents && s.randomEvents.types.every((k) => !!scenarios.eventTypes[k]),
        `scenarios.${s.id}: random events with known types`,
      );
    }
  }
  need(
    Object.keys(scenarios.eventTypes).every((k) => text('news', k)) &&
      Object.values(scenarios.eventTypes).every((e) => e.kind === 'sudden' || e.kind === 'notice'),
    'eventTypes: sudden/notice with headline',
  );
  need(
    config.titles.every((t) => text('titles', t.id) && text('titleLines', t.id)) &&
      config.titles[config.titles.length - 1]?.rule === 'else',
    'titles: text for each, last is "else"',
  );
  need(config.links.portal.startsWith(PORTAL), 'links.portal: Ted App Lab');
  need(
    Object.keys(config.reactions).every((k) => !!scenarios.eventTypes[k]) &&
      Object.keys(scenarios.eventTypes).every((k) => !!config.reactions[k]),
    'reactions: one for each news type',
  );
  need(config.seasons.length === 12, 'seasons: 12 months');
  return errors;
}

export const config = configJson as Config;
export const scenarioData = scenariosJson as ScenariosJson;

const problems = validateData(config, scenarioData, jaJson);
if (problems.length) throw new Error(`data check failed:\n${problems.join('\n')}`);

export const SCENARIO_IDS = scenarioData.scenarios.map((s) => s.id);

/** 時代をランダムに選ぶ。4つとも同じ確率（オーナー 2026-11-28） */
export function pickScenario(rand: () => number = Math.random): string {
  return SCENARIO_IDS[Math.floor(rand() * SCENARIO_IDS.length)] ?? SCENARIO_IDS[0]!;
}

/** ゲームの決まり（config から） */
export const gameRules: GameRules = {
  staffTotal: config.staff.total,
  step: config.staff.step,
  fundStart: config.fund.start,
  ghost: config.ghost,
  pressAtMost: config.pressConference.yearReturnAtMost,
  flatBandPct: config.faces.flatBandPct,
  alwaysFlat: config.faces.alwaysFlat,
  titles: config.titles,
};

/** 値動きを作るための設定（sim/specs.mjs と同じ形） */
export function specOf(s: ScenarioJson, data: ScenariosJson = scenarioData): Spec {
  return {
    years: data.years,
    fxVolMonthly: s.fxVolMonthly,
    annual: s.annual,
    eventTypes: data.eventTypes,
    events: s.events ?? [],
    ...(s.randomEvents ? { randomEvents: s.randomEvents } : {}),
  };
}

/** 遊ぶ20年分。固定の3つは JSON の値動き、普通は種から作る（設計書 1.4） */
export function marketFor(id: string, seed: number = Date.now()): Market {
  const s = scenarioData.scenarios.find((x) => x.id === id);
  if (!s) throw new Error(`unknown scenario: ${id}`);
  if (s.fixed && s.returns) return { months: MONTHS, returns: s.returns, news: s.events ?? [] };
  return generate(specOf(s), seed);
}

export const teamColor = (team: Team): string => config.teams.find((t) => t.id === team)?.color ?? '#999999';

/** 作品のURL（設計書 5.1）。VITE_SITE_URL がなければ今開いているページ */
export function siteUrl(): string {
  const v = (import.meta.env.VITE_SITE_URL as string | undefined)?.trim();
  if (v) return v;
  return typeof location === 'undefined' ? '' : location.origin + location.pathname;
}

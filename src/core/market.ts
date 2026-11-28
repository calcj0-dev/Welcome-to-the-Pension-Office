// 値動きとシナリオ（設計書 1.4・3）。sim/market.mjs の generate と同じ乱数の使い方で、同じ結果になる（T-03）

import seedrandom from 'seedrandom';
import { TEAMS, type Alloc, type Market, type Returns, type Spec, type Team } from './types';

type Rng = () => number;

const gauss = (rng: Rng) => Math.sqrt(-2 * Math.log(rng() || 1e-12)) * Math.cos(2 * Math.PI * rng());

/** シナリオの設定（年率）から、月ごとの値動き（%）とニュースを作る。普通のシナリオで使う */
export function generate(spec: Spec, seed: number | string): Market {
  const rng = seedrandom(String(seed));
  const months = spec.years * 12;
  const returns = Object.fromEntries(TEAMS.map((t) => [t, [] as number[]])) as unknown as Returns;
  const news: Market['news'] = [];
  const effects = Array.from({ length: months }, () => Object.fromEntries(TEAMS.map((t) => [t, 0])) as Record<Team, number>);
  const addEffect = (m: number, team: Team, pct: number) => {
    const e = effects[m];
    if (e) e[team] += pct;
  };
  // ニュースの予定：予告（次の月から効く）と突然（その月に効き、そのあと戻る）
  const placeEvent = (m: number, type: string) => {
    const T = spec.eventTypes[type];
    if (!T) throw new Error(`unknown event type: ${type}`);
    news.push({ month: m, type });
    for (const [team, path] of Object.entries(T.effects) as [Team, number[]][]) {
      path.forEach((pct, k) => addEffect(m + (T.delay ?? 0) + k, team, pct));
    }
  };
  for (const ev of spec.events ?? []) placeEvent(ev.month, ev.type);
  if (spec.randomEvents) {
    const { perMonth, types } = spec.randomEvents;
    for (let m = 6; m < months - 6; m++) {
      if (rng() < perMonth) placeEvent(m, types[Math.floor(rng() * types.length)] as string);
    }
  }
  for (let m = 0; m < months; m++) {
    const fx = gauss(rng) * spec.fxVolMonthly; // 為替（海外の2チームに同じだけ効く）
    const mkt = gauss(rng); // 株の共通のゆれ
    for (const t of TEAMS) {
      const a = spec.annual[t];
      const mean = a.mean / 12;
      const vol = a.vol / Math.sqrt(12);
      const common = t === 'domStock' || t === 'forStock' ? 0.7 * mkt + Math.sqrt(1 - 0.49) * gauss(rng) : gauss(rng);
      let x = mean + vol * common;
      if (t === 'forStock' || t === 'forBond') x += fx;
      x += (effects[m] as Record<Team, number>)[t];
      returns[t].push(Math.round(x * 100) / 100); // 小数2けた（%）
    }
  }
  return { months, returns, news };
}

/** その月の年金の増減率（%）＝Σ（チームの人数÷全員の人数 × チームの値動き） */
export function monthReturn(alloc: Alloc, returns: Returns, m: number, staffTotal: number): number {
  return TEAMS.reduce((s, t) => s + (alloc[t] / staffTotal) * (returns[t][m] ?? 0), 0);
}

// T-02〜T-07：計算が sim/market.mjs・sim/rules.mjs・validate_result.md と同じになる
import { describe, expect, it } from 'vitest';
import { generate as simGenerate, play as simPlay } from '../sim/market.mjs';
import { STRATEGIES } from '../sim/strategies.mjs';
import { SPECS } from '../sim/specs.mjs';
import { config, gameRules, marketFor, scenarioData, specOf } from '../src/data';
import { Game } from '../src/core/game';
import { generate } from '../src/core/market';
import { fundText } from '../src/core/format';
import { titleFor } from '../src/core/titles';
import { playWith, setAlloc, type Strategy } from './helpers';

const S = STRATEGIES as Record<string, Strategy>;
const FIXED = ['highGrowth', 'lowGrowth', 'turbulent'] as const;

describe('T-02 固定の3シナリオの倍率（validate_result.md の 2.）', () => {
  const table: Record<string, [number, number, number]> = {
    ghost: [4.79, 1.01, 2.45],
    stocks: [11.67, 0.91, 3.39],
    bonds: [1.73, 1.02, 1.4],
    cash: [0.65, 0.9, 0.84],
    stocky: [6.94, 0.98, 2.87],
  };
  for (const [k, want] of Object.entries(table)) {
    it(k, () => {
      FIXED.forEach((id, i) => {
        expect(playWith(marketFor(id), S[k] as Strategy).result().multiple.toFixed(2), id).toBe(want[i]?.toFixed(2));
      });
    });
  }

  it('慌てる・予告で寄せる遊び方も sim の play と同じ倍率・謝罪会見', () => {
    for (const k of ['panic', 'reactor', 'buyDip']) {
      for (const id of FIXED) {
        const m = marketFor(id);
        const mine = playWith(m, S[k] as Strategy).result();
        const ref = simPlay(m, S[k]);
        expect(mine.multiple, `${k} ${id}`).toBeCloseTo(ref.multiple, 10);
        expect(mine.apologies, `${k} ${id}`).toBe(ref.apologies);
      }
    }
  });

  it('放っておいた場合の額は、25人ずつで遊んだ額と同じ', () => {
    const g = playWith(marketFor('turbulent'), S.cash as Strategy);
    expect(g.result().ghostMultiple.toFixed(2)).toBe('2.45');
  });
});

describe('T-03 普通のシナリオ', () => {
  const normal = scenarioData.scenarios.find((s) => s.id === 'normal')!;
  it('同じ種なら sim の generate と同じ値動き・ニュース', () => {
    for (const seed of [1, 1000, 12345]) {
      const mine = generate(specOf(normal), seed);
      const ref = simGenerate(SPECS.normal, seed);
      expect(mine.returns).toEqual(ref.returns);
      expect(mine.news).toEqual(ref.news);
    }
  });

  it('普通の倍率（300回の中央値）が validate_result.md と同じ', () => {
    const mult = Array.from({ length: 300 }, (_, i) => playWith(marketFor('normal', 1000 + i), S.ghost as Strategy).result().multiple);
    mult.sort((a, b) => a - b);
    expect(mult[150]?.toFixed(2)).toBe('2.12');
  });

  it('固定のシナリオは JSON の値動きが、作り直しても同じ', () => {
    for (const id of FIXED) {
      const s = scenarioData.scenarios.find((x) => x.id === id)!;
      // JSON に書くと -0 は 0 になるので、sim/validate.mjs と同じく文字にして比べる
      expect(JSON.stringify(generate(specOf(s), s.seed!).returns)).toBe(JSON.stringify(s.returns));
    }
  });
});

describe('T-04 ニュースの時期', () => {
  it('m か月目のニュースは m か月目の値動きのあとに出る', () => {
    const g = new Game(marketFor('turbulent'), gameRules);
    g.start();
    let seenAt = -1;
    while (!g.finished) {
      const m = g.month;
      for (const e of g.advance()) if (e.kind === 'news' && seenAt < 0) seenAt = m;
    }
    expect(seenAt).toBe(24);
    expect(g.history).toHaveLength(241);
  });

  it('予告は翌月から、突然はその月から効く', () => {
    const flat = { domStock: { mean: 0, vol: 0 }, forStock: { mean: 0, vol: 0 }, domBond: { mean: 0, vol: 0 }, forBond: { mean: 0, vol: 0 }, cash: { mean: 0, vol: 0 } };
    const base = { years: 20, fxVolMonthly: 0, annual: flat, eventTypes: scenarioData.eventTypes };
    const sudden = generate({ ...base, events: [{ month: 10, type: 'recession' }] }, 1);
    expect(sudden.returns.domStock[9]).toBe(0);
    expect(sudden.returns.domStock[10]).toBe(-12);
    const notice = generate({ ...base, events: [{ month: 10, type: 'boom' }] }, 1);
    expect(notice.returns.domStock[10]).toBe(0);
    expect(notice.returns.domStock[11]).toBe(3);
  });
});

describe('T-05 配置（20人・1人単位。オーナー 2026-11-28）', () => {
  const g = () => new Game(marketFor('highGrowth'), gameRules);

  it('最初は全員待機、1人単位、合計20', () => {
    const game = g();
    expect(game.alloc.cash).toBe(20);
    game.plus('domStock');
    expect(game.alloc.domStock).toBe(1);
    expect(Object.values(game.alloc).reduce((a, b) => a + b, 0)).toBe(20);
  });

  it('待機0で＋5不可、チーム0で−5不可', () => {
    const game = g();
    expect(game.minus('domStock')).toBe(false);
    setAlloc(game, { domStock: 20, forStock: 0, domBond: 0, forBond: 0, cash: 0 });
    expect(game.plus('forStock')).toBe(false);
    expect(game.canPlus('forStock')).toBe(false);
  });

  it('異動は1人を動かした回数。1か月の中は差し引き、最初の配置は数えない', () => {
    const game = g();
    game.plus('domStock');
    game.plus('domBond');
    game.start();
    game.advance();
    expect(game.moves).toBe(0);
    // 債券から株へ1人（−1 と ＋1）＝1回
    game.minus('domBond');
    game.plus('domStock');
    game.advance();
    expect(game.moves).toBe(1);
    // ＋1 のあと −1 で戻した＝0回
    game.plus('forStock');
    game.minus('forStock');
    game.advance();
    expect(game.moves).toBe(1);
    // 一時停止中などに何回押しても、月の終わりの差し引き
    game.minus('domStock');
    game.minus('domStock');
    game.advance();
    expect(game.moves).toBe(3);
  });

  it('異動の回数が sim の play と同じ', () => {
    for (const k of ['panic', 'reactor', 'buyDip', 'mania']) {
      for (const id of FIXED) {
        const m = marketFor(id);
        expect(playWith(m, S[k] as Strategy).result().moves, `${k} ${id}`).toBe(simPlay(m, S[k]).moves);
      }
    }
  });
});

describe('T-06 決算と記者会見', () => {
  it('−10％以下の年で記者会見 +1、一番悪かった年', () => {
    const game = playWith(marketFor('turbulent'), S.stocks as Strategy);
    const pressYears = game.yearly.map((y, i) => (y <= -0.1 ? i + 1 : 0)).filter(Boolean);
    expect(game.apologies).toBe(4);
    expect(pressYears).toHaveLength(4);
    const worst = Math.min(...game.yearly);
    expect(game.worstYear.pct).toBe(worst);
    expect(game.worstYear.year).toBe(game.yearly.indexOf(worst) + 1);
  });

  it('決算は12か月ごと、ニュースより先、20年で20回', () => {
    const game = new Game(marketFor('highGrowth'), gameRules);
    game.start();
    const kinds: string[] = [];
    while (!game.finished) kinds.push(...game.advance().map((e) => e.kind));
    expect(kinds.filter((k) => k === 'settlement')).toHaveLength(20);
    expect(kinds[kinds.length - 1]).toBe('finish');
  });
});

describe('T-07 称号（validate_result.md の表、荒れる時代）', () => {
  const want: Record<string, string> = {
    ghost: 't_balance',
    stocks: 't_gamble',
    bonds: 't_safe',
    cash: 't_sleepy',
    stocky: 't_balance',
    panic: 't_mania',
    reactor: 't_balance',
    buyDip: 't_balance',
    mania: 't_mania',
  };
  for (const [k, id] of Object.entries(want)) {
    it(k, () => {
      expect(playWith(marketFor('turbulent'), S[k] as Strategy).result().title).toBe(id);
    });
  }

  it('どれにも当てはまらなければ新人課長', () => {
    const avg = { domStock: 10, forStock: 2, domBond: 4, forBond: 4, cash: 0 };
    expect(titleFor({ avg, moves: 0 }, config.titles)).toBe('t_rookie');
  });
});

describe('金額の表示', () => {
  it('245.3兆円', () => {
    expect(fundText(245.3e12, config.fund.unitLabel)).toBe('245.3兆円');
  });
});

describe('ポンポンと時代の選び方', () => {
  it('+1,200億・−800億・+1.2兆', async () => {
    const { popText } = await import('../src/core/format');
    const u = { oku: '億', cho: '兆' };
    expect(popText(1200e8, u)).toEqual({ sign: '+', amount: '1,200億' });
    expect(popText(-800e8, u)).toEqual({ sign: '−', amount: '800億' });
    expect(popText(1.23e12, u)).toEqual({ sign: '+', amount: '1.2兆' });
  });

  it('4つの時代を同じ確率で選ぶ', async () => {
    const { pickScenario, SCENARIO_IDS } = await import('../src/data');
    expect(SCENARIO_IDS).toHaveLength(4);
    expect([0, 0.25, 0.5, 0.75, 0.999].map((r) => pickScenario(() => r))).toEqual([...SCENARIO_IDS, SCENARIO_IDS[3]]);
  });
});

describe('顔', () => {
  it('待機はいつも 😴、ほかは値動きで変わる', () => {
    const game = new Game(marketFor('turbulent'), gameRules);
    game.start();
    const cash = new Set<string>();
    const dom = new Set<string>();
    while (!game.finished) {
      game.advance();
      cash.add(game.lastMonth.cash!.face);
      dom.add(game.lastMonth.domStock!.face);
    }
    expect([...cash]).toEqual(['flat']);
    expect(dom.size).toBeGreaterThan(1);
  });
});

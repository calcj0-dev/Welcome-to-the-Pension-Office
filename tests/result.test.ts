// 結果画面の判定と文（オーナー 2026-11-28：時代は出さない・差は金額で言う・20年の終わりの区切り）
import { describe, expect, it } from 'vitest';
import { config, gameRules, marketFor } from '../src/data';
import { Game } from '../src/core/game';
import { fundText, pctVars, vsGhost } from '../src/core/format';
import { list, t } from '../src/i18n';

const START = 100e12;
const CHO = 1e12;

describe('放っておく課長との勝ち負け', () => {
  it('差が元手の1％（1兆円）以上なら勝ち・負け、差は金額で返す', () => {
    expect(vsGhost(250 * CHO, 200 * CHO, START)).toEqual({ outcome: 'win', diff: 50 * CHO });
    expect(vsGhost(150 * CHO, 200 * CHO, START)).toEqual({ outcome: 'lose', diff: 50 * CHO });
  });

  it('差が1兆円未満なら引き分け。ちょうど1兆円は勝ち負けがつく', () => {
    expect(vsGhost(200.9 * CHO, 200 * CHO, START).outcome).toBe('draw');
    expect(vsGhost(199.1 * CHO, 200 * CHO, START).outcome).toBe('draw');
    expect(vsGhost(201 * CHO, 200 * CHO, START).outcome).toBe('win');
    expect(vsGhost(199 * CHO, 200 * CHO, START).outcome).toBe('lose');
  });

  it('勝ち負けの文は「◯兆円多く／少なく」と金額で言う', () => {
    const diff = fundText(35.4 * CHO, config.fund.unitLabel);
    expect(t('result.vsGhostWin', { diff })).toBe('放っておく課長より 35.4兆円多く残しました');
    expect(t('result.vsGhostLose', { diff })).toBe('放っておく課長より 35.4兆円少なくなりました');
  });

  it('遊んでいる間と結果で、呼び名が「放っておく課長」にそろっている', () => {
    for (const k of ['hud.ghost', 'result.vsGhostWin', 'result.vsGhostLose', 'result.vsGhostDraw'] as const) {
      expect(t(k)).toContain('放っておく課長');
    }
  });
});

describe('年の増減率の書き方', () => {
  it('符号と小数1けた', () => {
    expect(pctVars(0.123)).toEqual({ sign: '+', pct: '12.3' });
    expect(pctVars(-0.257)).toEqual({ sign: '−', pct: '25.7' });
  });

  it('0.0％には符号を付けない（「−0.0」「+0.0」にしない）', () => {
    expect(pctVars(0)).toEqual({ sign: '', pct: '0.0' });
    expect(pctVars(-0.0004)).toEqual({ sign: '', pct: '0.0' });
    expect(pctVars(0.0004)).toEqual({ sign: '', pct: '0.0' });
  });
});

describe('時代は結果に出さない（オーナー 2026-11-28）', () => {
  it('結果の見出しとシェアの文に時代の差し込みがない', () => {
    expect(t('result.heading')).not.toContain('{scenario}');
    expect(t('share.text')).not.toContain('{scenario}');
  });

  it('時代の名前に、かっこを重ねない', () => {
    for (const id of ['highGrowth', 'lowGrowth', 'turbulent', 'normal'] as const) {
      expect(t(`scenarios.${id}`)).not.toMatch(/[（(]/);
    }
  });
});

describe('遊び方', () => {
  it('1か月の秒数は設定から差し込む（文に数字を直書きしない）', () => {
    expect(t('how.body', { sec: config.time.msPerMonth / 1000 })).toContain('1.5秒＝1か月');
    expect(t('how.body')).toContain('{sec}');
  });

  it('ニュース・決算と記者会見・放っておく課長・称号を説明する', () => {
    const more = list('how.more').join('\n');
    for (const word of ['ニュース', '記者会見', '放っておく課長', '称号']) expect(more).toContain(word);
  });
});

describe('20年の終わり', () => {
  it('最後の月は、決算のあとに終わりが来る（終わりの区切りは決算・記者会見のあと）', () => {
    const game = new Game(marketFor('turbulent'), gameRules);
    game.start();
    let last: string[] = [];
    while (!game.finished) last = game.advance().map((e) => e.kind);
    expect(last[0]).toBe('settlement');
    expect(last[last.length - 1]).toBe('finish');
  });

  it('区切りの文がある', () => {
    expect(t('finish.heading')).not.toBe('finish.heading');
    expect(t('finish.sub')).not.toBe('finish.sub');
  });
});

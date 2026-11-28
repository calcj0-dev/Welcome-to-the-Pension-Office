// T-01 データの検査（sim/validate.mjs の 1. と同じ）。壊したデータで止まる
import { describe, expect, it } from 'vitest';
import { config, scenarioData, validateData, type Config } from '../src/data';
import { messagesByLocale } from '../src/i18n';
import type { ScenariosJson } from '../src/core/types';

const clone = <T>(x: T): T => structuredClone(x);
const ja = messagesByLocale.ja;

describe('T-01 データの検査', () => {
  it('今のデータは問題なし', () => {
    expect(validateData(config, scenarioData, ja)).toEqual([]);
  });

  it('値動きが239か月だと止まる', () => {
    const s = clone(scenarioData) as ScenariosJson;
    s.scenarios[0]!.returns!.domStock.pop();
    expect(validateData(config, s, ja).join()).toMatch(/240 months/);
  });

  it('ニュースの文がないと止まる', () => {
    const j = clone(ja);
    (j.news as Record<string, string>).recession = '';
    expect(validateData(config, scenarioData, j).length).toBeGreaterThan(0);
  });

  it('称号の最後が「それ以外」でないと止まる', () => {
    const c = clone(config) as Config;
    c.titles.pop();
    expect(validateData(c, scenarioData, ja).join()).toMatch(/last is "else"/);
  });

  it('職員が100人・5人単位でないと止まる', () => {
    const c = clone(config) as Config;
    c.staff.step = 10;
    expect(validateData(c, scenarioData, ja).length).toBeGreaterThan(0);
  });

  it('放っておくが25人ずつでないと止まる', () => {
    const c = clone(config) as Config;
    c.ghost.domStock = 30;
    expect(validateData(c, scenarioData, ja).length).toBeGreaterThan(0);
  });

  it('まとめサイトのリンクが違うと止まる', () => {
    const c = clone(config) as Config;
    c.links.portal = 'https://example.com/';
    expect(validateData(c, scenarioData, ja).length).toBeGreaterThan(0);
  });
});

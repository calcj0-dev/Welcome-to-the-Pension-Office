// specs.mjs（シナリオの設定）から data/scenarios.json を作る。固定の3シナリオは240か月分の値動きとニュースを書き出す
// 使い方：node build_data.mjs
import fs from 'node:fs';
import { generate } from './market.mjs';
import { SPECS } from './specs.mjs';
export const SEEDS = { highGrowth: 11, lowGrowth: 22, turbulent: 33 };
const out = { version: 1, years: 20, eventTypes: SPECS.normal.eventTypes, scenarios: [] };
for (const [id, spec] of Object.entries(SPECS)) {
  const s = { id, fixed: id !== 'normal', annual: spec.annual, fxVolMonthly: spec.fxVolMonthly };
  if (s.fixed) { const g = generate(spec, SEEDS[id]); s.seed = SEEDS[id]; s.events = spec.events; s.returns = g.returns; }
  else s.randomEvents = spec.randomEvents;
  out.scenarios.push(s);
}
fs.writeFileSync(new URL('../src/data/scenarios.json', import.meta.url), JSON.stringify(out, null, 1));
console.log('data/scenarios.json を書き出しました', out.scenarios.map((s) => s.id).join(', '));

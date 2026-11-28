// data/ の確かめと、自動で遊ばせた結果。使い方：node validate.mjs > validate_result.md
import fs from 'node:fs';
import { generate, play, TEAMS } from './market.mjs';
import { SPECS } from './specs.mjs';
import { STRATEGIES, LABEL } from './strategies.mjs';
import { titleFor, fundText } from './rules.mjs';
const load = (p) => JSON.parse(fs.readFileSync(new URL(p, import.meta.url), 'utf8'));
const C = load('../src/data/config.json'), J = load('../src/data/i18n/ja.json'), S = load('../src/data/scenarios.json');
let ok = true;
const check = (cond, msg) => { console.log(`${cond ? 'OK ' : '★NG'} ${msg}`); if (!cond) ok = false; };

console.log('<!-- node validate.mjs の出力（2026-11-28） -->\n# 確かめの結果\n\n## 1. データの検査');
check(C.staff.total === 100 && C.staff.step === 5, '職員100人・5人単位');
check(JSON.stringify(C.teams.map((t) => t.id)) === JSON.stringify(TEAMS) && TEAMS.every((t) => J.teams[t] && J.teamLines[t]), '5つのチーム（国内株・海外株・国内債券・海外債券・待機）に名前と一言');
check(Object.values(C.ghost).reduce((a, b) => a + b, 0) === 100 && C.ghost.cash === 0, '放っておく＝4チームに25人ずつ');
check(C.time.msPerMonth === 1500 && JSON.stringify(C.time.speeds) === '[1,2,4]' && C.time.startCountdownSec === 10, '1.5秒＝1か月・倍速2・4倍・運用開始まで10秒');
check(S.scenarios.length === 4 && S.scenarios.every((s) => J.scenarios[s.id] && J.scenarioLines[s.id]), '4つのシナリオに名前と一言');
for (const s of S.scenarios.filter((x) => x.fixed)) {
  const g = generate(SPECS[s.id], s.seed);
  check(TEAMS.every((t) => s.returns[t].length === 240 && JSON.stringify(s.returns[t]) === JSON.stringify(g.returns[t])), `${J.scenarios[s.id]}：240か月分の値動きがあり、作り直しても同じ`);
  check(s.events.every((e) => S.eventTypes[e.type] && J.news[e.type] && e.month < 240), `${J.scenarios[s.id]}：ニュース ${s.events.length}回、すべて文がある`);
}
check(Object.keys(S.eventTypes).every((k) => J.news[k]) && Object.values(S.eventTypes).every((e) => ['sudden', 'notice'].includes(e.kind)), 'ニュース6種類（突然・予告）に見出しがある');
check(C.titles.every((t) => J.titles[t.id] && J.titleLines[t.id]) && C.titles[C.titles.length - 1].rule === 'else', '称号の文がそろい、最後が「それ以外」');
check(C.links.portal.startsWith('https://app-lab-rust.vercel.app'), 'まとめサイトのリンク');
check(fundText(245.3e12) === '245.3兆円', '金額の表示 245.3兆円');

console.log('\n## 2. 自動で遊ばせた結果（20年後に何倍か。普通は300回の中央値）\n');
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const fixedScn = (id) => { const s = S.scenarios.find((x) => x.id === id); return { months: 240, returns: s.returns, news: s.events }; };
const ghostN = Array.from({ length: 300 }, (_, i) => play(generate(SPECS.normal, 1000 + i), STRATEGIES.ghost).multiple);
console.log('| 遊び方 | 高度成長 | 低成長 | 荒れる時代 | 普通 | 普通で放っておくに勝った割合 | 謝罪会見（荒れる） | 称号（荒れる） |');
console.log('| --- | --- | --- | --- | --- | --- | --- | --- |');
const titleCheck = {};
for (const k of Object.keys(STRATEGIES)) {
  const r = Object.fromEntries(['highGrowth', 'lowGrowth', 'turbulent'].map((id) => [id, play(fixedScn(id), STRATEGIES[k])]));
  const rn = Array.from({ length: 300 }, (_, i) => play(generate(SPECS.normal, 1000 + i), STRATEGIES[k]));
  const win = rn.filter((x, i) => x.multiple > ghostN[i]).length / 300;
  const title = J.titles[titleFor(r.turbulent, C.titles)]; titleCheck[k] = title;
  const f = (x) => x.toFixed(2) + '倍';
  console.log(`| ${LABEL[k]} | ${f(r.highGrowth.multiple)} | ${f(r.lowGrowth.multiple)} | ${f(r.turbulent.multiple)} | ${f(med(rn.map((x) => x.multiple)))} | ${k === 'ghost' ? '−' : Math.round(win * 100) + '%'} | ${r.turbulent.apologies}回 | ${title} |`);
}
console.log('');
check(titleCheck.stocks === 'ギャンブル課長' && titleCheck.bonds === '安全運転課長' && titleCheck.cash === 'おやすみ課長' && titleCheck.ghost === '分散の達人' && titleCheck.mania === '人事異動マニア', '称号：株だけ＝ギャンブル課長、債券だけ＝安全運転課長、全員待機＝おやすみ課長、放っておく＝分散の達人、毎月異動＝人事異動マニア');
console.log(`\n結果：${ok ? 'すべて OK' : '★ NG あり'}`);
process.exit(ok ? 0 : 1);

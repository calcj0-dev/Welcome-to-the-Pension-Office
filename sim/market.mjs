// BAKA-109 国民の年金を運用せよ：値動きとシナリオの参照実装
// 職員は20人。1人＝年金全体の5％（オーナー 2026-11-28。もとは100人・1人1％）。毎月、配置どおりの割合で働く（配置を変えなければ割合はそのまま）
import seedrandom from 'seedrandom';

export const TEAMS = ['domStock', 'forStock', 'domBond', 'forBond', 'cash'];
/** 職員の人数 */
export const STAFF = 20;

const gauss = (rng) => Math.sqrt(-2 * Math.log(rng() || 1e-12)) * Math.cos(2 * Math.PI * rng());

/** シナリオの設定（年率）から、240か月分の月ごとの値動き（%）とニュースを作る */
export function generate(spec, seed) {
  const rng = seedrandom(String(seed));
  const months = spec.years * 12;
  const r = Object.fromEntries(TEAMS.map((t) => [t, []]));
  const news = [];
  // ニュースの予定：予告型（次の月から効く）と突然型（その月に効き、そのあと戻る）
  const effects = Array.from({ length: months }, () => Object.fromEntries(TEAMS.map((t) => [t, 0])));
  const addEffect = (m, team, pct) => { if (m < months) effects[m][team] += pct; };
  for (const ev of spec.events ?? []) placeEvent(ev.month, ev.type);
  if (spec.randomEvents) {
    for (let m = 6; m < months - 6; m++) if (rng() < spec.randomEvents.perMonth) {
      const types = spec.randomEvents.types; placeEvent(m, types[Math.floor(rng() * types.length)]);
    }
  }
  function placeEvent(m, type) {
    const T = spec.eventTypes[type];
    news.push({ month: m, type });
    for (const [team, path] of Object.entries(T.effects)) path.forEach((pct, k) => addEffect(m + (T.delay ?? 0) + k, team, pct));
  }
  for (let m = 0; m < months; m++) {
    const fx = gauss(rng) * spec.fxVolMonthly; // 為替（海外の2チームに同じだけ効く）
    const mkt = gauss(rng); // 株の共通のゆれ
    for (const t of TEAMS) {
      const a = spec.annual[t];
      const mean = a.mean / 12, vol = a.vol / Math.sqrt(12);
      const common = t === 'domStock' || t === 'forStock' ? 0.7 * mkt + Math.sqrt(1 - 0.49) * gauss(rng) : gauss(rng);
      let x = mean + vol * common;
      if (t === 'forStock' || t === 'forBond') x += fx;
      x += effects[m][t];
      r[t].push(Math.round(x * 100) / 100); // 小数2けた（%）
    }
  }
  return { months, returns: r, news };
}

/** 配置（各チームの人数。合計20）で1か月働かせる */
export const monthReturn = (alloc, ret, m) => TEAMS.reduce((s, t) => s + (alloc[t] / STAFF) * ret[t][m], 0);

/** 20年を通して遊ぶ。strategy(state) が新しい配置を返す（1人単位） */
export function play(scn, strategy, start = 100) {
  let fund = start, alloc = strategy.init(), moves = 0, worstYear = Infinity, worstYearNo = 0, yearStart = fund, apologies = 0;
  const sum = Object.fromEntries(TEAMS.map((t) => [t, 0]));
  const yearly = [];
  const newsAt = new Map(scn.news.map((n) => [n.month, n]));
  for (let m = 0; m < scn.months; m++) {
    const n = newsAt.get(m - 1); // ニュースは月の終わりに届く（その月の値動きにはもう間に合わない）
    const next = strategy.step({ m, alloc: { ...alloc }, news: n, fund, scn });
    if (next) { moves += TEAMS.reduce((s, t) => s + Math.abs(next[t] - alloc[t]), 0) / 2; alloc = next; }
    for (const t of TEAMS) sum[t] += alloc[t];
    fund *= 1 + monthReturn(alloc, scn.returns, m) / 100;
    if (m % 12 === 11) {
      const y = fund / yearStart - 1; yearly.push(y); if (y < worstYear) { worstYear = y; worstYearNo = yearly.length; }
      if (y <= -0.1) apologies++; // 記者会見（config.pressConference.yearReturnAtMost）
      yearStart = fund;
    }
  }
  const avg = Object.fromEntries(TEAMS.map((t) => [t, sum[t] / scn.months]));
  return { multiple: fund / start, worstYear, worstYearNo, apologies, moves: Math.round(moves), yearly, avg };
}

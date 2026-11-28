// 自動で遊ぶ人（配置の変え方）。配置は5人単位、合計100人
const A = (d, f, db, fb, c = 0) => ({ domStock: d, forStock: f, domBond: db, forBond: fb, cash: c });
const constant = (a) => ({ init: () => a, step: () => null });
const shift = (alloc, to, from, n) => { const a = { ...alloc }; for (const f of from) { const k = Math.min(a[f], n); a[f] -= k; a[to] += k; n -= k; if (!n) break; } return a; };

export const STRATEGIES = {
  ghost: constant(A(25, 25, 25, 25)),
  stocks: constant(A(50, 50, 0, 0)),
  bonds: constant(A(0, 0, 50, 50)),
  cash: constant(A(0, 0, 0, 0, 100)),
  stocky: constant(A(35, 35, 15, 15)),
  // 不況のニュースで株を全員待機へ。12か月後に戻す（慌てて動かす）
  panic: (() => { let back = -1; return { init: () => A(25, 25, 25, 25), step: ({ m, alloc, news }) => {
    if (news?.type === 'recession') { back = m + 12; return A(0, 0, 25, 25, 50); }
    if (m === back) return A(25, 25, 25, 25); return null; } }; })(),
  // 予告のニュースのときだけ、得をするチームへ10人寄せて3か月後に戻す（突然のニュースでは動かない）
  reactor: (() => { let back = -1; const base = A(25, 25, 25, 25); return { init: () => base, step: ({ m, news }) => {
    if (news?.type === 'yenWeak') { back = m + 3; return A(20, 30, 20, 30); }
    if (news?.type === 'yenStrong') { back = m + 3; return A(30, 20, 30, 20); }
    if (news?.type === 'boom') { back = m + 3; return A(35, 25, 20, 20); }
    if (m === back) return base; return null; } }; })(),
  // 不況のあとに株を買い増す（逆張り）。12か月後に戻す
  buyDip: (() => { let back = -1; const base = A(25, 25, 25, 25); return { init: () => base, step: ({ m, news }) => {
    if (news?.type === 'recession') { back = m + 12; return A(35, 35, 15, 15); }
    if (m === back) return base; return null; } }; })(),
  // 毎月どこかの5人を適当に異動（人事異動マニア）
  mania: (() => { let rng = 1; const rnd = () => ((rng = (rng * 16807) % 2147483647) / 2147483647);
    const T = ['domStock', 'forStock', 'domBond', 'forBond', 'cash'];
    return { init: () => { rng = 7; return A(25, 25, 25, 25); }, step: ({ alloc }) => {
      const from = T.filter((t) => alloc[t] >= 5); const f = from[Math.floor(rnd() * from.length)]; const to = T[Math.floor(rnd() * 5)];
      if (f === to) return null; const a = { ...alloc }; a[f] -= 5; a[to] += 5; return a; } }; })(),
};
export const LABEL = { ghost: '放っておく（25人ずつ）', stocks: '株だけ（50・50）', bonds: '債券だけ（50・50）', cash: '全員待機', stocky: '株多め（35・35・15・15）', panic: '不況で株を全員待機へ（慌てる）', reactor: '予告ニュースで10人だけ寄せる', buyDip: '不況のあと株を増やす', mania: '毎月適当に異動' };

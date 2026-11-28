// 自動で遊ぶ人（配置の変え方）。配置は1人単位、合計20人
const A = (d, f, db, fb, c = 0) => ({ domStock: d, forStock: f, domBond: db, forBond: fb, cash: c });
const constant = (a) => ({ init: () => a, step: () => null });
const shift = (alloc, to, from, n) => { const a = { ...alloc }; for (const f of from) { const k = Math.min(a[f], n); a[f] -= k; a[to] += k; n -= k; if (!n) break; } return a; };

export const STRATEGIES = {
  ghost: constant(A(5, 5, 5, 5)),
  stocks: constant(A(10, 10, 0, 0)),
  bonds: constant(A(0, 0, 10, 10)),
  cash: constant(A(0, 0, 0, 0, 20)),
  stocky: constant(A(7, 7, 3, 3)),
  // 不況のニュースで株を全員待機へ。12か月後に戻す（慌てて動かす）
  panic: (() => { let back = -1; return { init: () => A(5, 5, 5, 5), step: ({ m, alloc, news }) => {
    if (news?.type === 'recession') { back = m + 12; return A(0, 0, 5, 5, 10); }
    if (m === back) return A(5, 5, 5, 5); return null; } }; })(),
  // 予告のニュースのときだけ、得をするチームへ2人寄せて3か月後に戻す（突然のニュースでは動かない）
  reactor: (() => { let back = -1; const base = A(5, 5, 5, 5); return { init: () => base, step: ({ m, news }) => {
    if (news?.type === 'yenWeak') { back = m + 3; return A(4, 6, 4, 6); }
    if (news?.type === 'yenStrong') { back = m + 3; return A(6, 4, 6, 4); }
    if (news?.type === 'boom') { back = m + 3; return A(7, 5, 4, 4); }
    if (m === back) return base; return null; } }; })(),
  // 不況のあとに株を買い増す（逆張り）。12か月後に戻す
  buyDip: (() => { let back = -1; const base = A(5, 5, 5, 5); return { init: () => base, step: ({ m, news }) => {
    if (news?.type === 'recession') { back = m + 12; return A(7, 7, 3, 3); }
    if (m === back) return base; return null; } }; })(),
  // 毎月どこかの1人を適当に異動（人事異動マニア）
  mania: (() => { let rng = 1; const rnd = () => ((rng = (rng * 16807) % 2147483647) / 2147483647);
    const T = ['domStock', 'forStock', 'domBond', 'forBond', 'cash'];
    return { init: () => { rng = 7; return A(5, 5, 5, 5); }, step: ({ alloc }) => {
      const from = T.filter((t) => alloc[t] >= 1); const f = from[Math.floor(rnd() * from.length)]; const to = T[Math.floor(rnd() * 5)];
      if (f === to) return null; const a = { ...alloc }; a[f] -= 1; a[to] += 1; return a; } }; })(),
};
export const LABEL = { ghost: '放っておく（5人ずつ）', stocks: '株だけ（10・10）', bonds: '債券だけ（10・10）', cash: '全員待機', stocky: '株多め（7・7・3・3）', panic: '不況で株を全員待機へ（慌てる）', reactor: '予告ニュースで2人だけ寄せる', buyDip: '不況のあと株を増やす', mania: '毎月適当に異動' };

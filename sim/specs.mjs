// シナリオの設定のたたき台（年率・％）。本番では data/scenarios.json になる
const base = {
  years: 20, fxVolMonthly: 2.0,
  eventTypes: {
    recession: { kind: 'sudden', effects: { domStock: [-12, -4, 3, 3, 3, 3, 2, 2], forStock: [-10, -4, 3, 3, 2, 2, 2, 2], domBond: [1], forBond: [1] } },
    rateUp: { kind: 'sudden', effects: { domBond: [-3, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2], forBond: [-2] } },
    inflation: { kind: 'sudden', effects: { cash: [-1, -1, -1], domBond: [-1] } },
    yenWeak: { kind: 'notice', delay: 1, effects: { forStock: [3, 3], forBond: [3, 3] } },
    yenStrong: { kind: 'notice', delay: 1, effects: { forStock: [-3, -3], forBond: [-3, -3] } },
    boom: { kind: 'notice', delay: 1, effects: { domStock: [3, 3, 2] } },
  },
};
const normalAnnual = { domStock: { mean: 6, vol: 18 }, forStock: { mean: 7, vol: 16 }, domBond: { mean: 1, vol: 2 }, forBond: { mean: 2, vol: 4 }, cash: { mean: -1, vol: 0.3 } };
export const SPECS = {
  highGrowth: { ...base, name: '高度成長', annual: { domStock: { mean: 12, vol: 18 }, forStock: { mean: 9, vol: 16 }, domBond: { mean: 3, vol: 2 }, forBond: { mean: 3, vol: 4 }, cash: { mean: -2, vol: 0.3 } },
    events: [{ month: 20, type: 'boom' }, { month: 55, type: 'rateUp' }, { month: 80, type: 'yenWeak' }, { month: 110, type: 'recession' }, { month: 150, type: 'boom' }, { month: 190, type: 'inflation' }, { month: 215, type: 'boom' }] },
  lowGrowth: { ...base, name: '低成長', annual: { domStock: { mean: 2, vol: 15 }, forStock: { mean: 4, vol: 15 }, domBond: { mean: 0.5, vol: 1.5 }, forBond: { mean: 1.5, vol: 4 }, cash: { mean: -0.5, vol: 0.2 } },
    events: [{ month: 30, type: 'yenWeak' }, { month: 70, type: 'recession' }, { month: 120, type: 'yenStrong' }, { month: 160, type: 'yenWeak' }, { month: 200, type: 'rateUp' }] },
  turbulent: { ...base, name: '荒れる時代', annual: { domStock: { mean: 6, vol: 24 }, forStock: { mean: 7, vol: 22 }, domBond: { mean: 1, vol: 2 }, forBond: { mean: 2, vol: 5 }, cash: { mean: -1, vol: 0.3 } },
    events: [{ month: 24, type: 'recession' }, { month: 60, type: 'yenStrong' }, { month: 84, type: 'recession' }, { month: 130, type: 'rateUp' }, { month: 150, type: 'recession' }, { month: 200, type: 'yenWeak' }, { month: 215, type: 'recession' }] },
  normal: { ...base, name: '普通（ランダム）', annual: normalAnnual, events: [],
    randomEvents: { perMonth: 0.025, types: ['recession', 'rateUp', 'inflation', 'yenWeak', 'yenStrong', 'boom'] } },
};

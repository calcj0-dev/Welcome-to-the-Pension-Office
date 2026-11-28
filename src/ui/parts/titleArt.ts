// タイトル画面の事務所の絵（#7b。オーナー 2026-11-28）。どんなゲームか絵でわかるように、
// 運用画面と同じ並び（四隅に4つの部屋、真ん中に待機の部屋）と色で、職員を少しだけ描く。見た目だけ
// 図形と絵文字の顔だけで描く（要件 P7：画像生成なし）

import { config, teamColor } from '../../data';
import type { Face } from '../../core/game';
import type { Team } from '../../core/types';

const NS = 'http://www.w3.org/2000/svg';
const W = 300;
const H = 176;
const GAP = 8;
const RW = (W - GAP * 3) / 2;
const RH = (H - GAP * 3) / 2;

/** 部屋ごとの人数と顔（調子の良い部屋・寝ている部屋・へこんでいる部屋がそろうように） */
const ROOMS: { team: Team; col: number; row: number; n: number; face: Face }[] = [
  { team: 'domStock', col: 0, row: 0, n: 3, face: 'up' },
  { team: 'forStock', col: 1, row: 0, n: 3, face: 'up' },
  { team: 'domBond', col: 0, row: 1, n: 3, face: 'flat' },
  { team: 'forBond', col: 1, row: 1, n: 2, face: 'down' },
];

function svgEl(tag: string, attrs: Record<string, string | number>, text?: string): SVGElement {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  if (text) e.textContent = text;
  return e;
}

/** 職員1人。(x, y) は体の下の真ん中。cls で動き方を変える */
function person(x: number, y: number, color: string, face: string, cls: string, delay: number): SVGElement {
  const g = svgEl('g', { class: `ta-person ${cls}`, style: `animation-delay:${delay}s` });
  g.append(
    svgEl('rect', { x: x - 8, y: y - 13, width: 16, height: 13, rx: 6, fill: color }),
    svgEl('text', { x, y: y - 14, 'text-anchor': 'middle', 'font-size': 15 }, face),
  );
  return g;
}

export function titleArt(): SVGElement {
  const svg = svgEl('svg', { class: 'title-art', viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' });
  svg.append(svgEl('rect', { x: 0, y: 0, width: W, height: H, rx: 16, fill: '#ece6dc' }));
  let k = 0;
  for (const r of ROOMS) {
    const x = GAP + r.col * (RW + GAP);
    const y = GAP + r.row * (RH + GAP);
    const color = teamColor(r.team);
    svg.append(svgEl('rect', { x, y, width: RW, height: RH, rx: 10, fill: '#fff', stroke: color, 'stroke-width': 3 }));
    // 外側の端に寄せて並べる（真ん中は待機の部屋が重なるので空ける）
    const fromLeft = r.col === 0;
    for (let i = 0; i < r.n; i++) {
      const px = fromLeft ? x + 22 + i * 30 : x + RW - 22 - i * 30;
      const py = y + RH / 2 + 18;
      svg.append(
        svgEl('rect', { x: px - 13, y: py - 2, width: 26, height: 7, rx: 2, fill: '#c9b79c' }),
        person(px, py, color, config.faces[r.face], 'ta-work', (k++ % 5) * 0.23),
      );
    }
  }
  // 真ん中の待機の部屋：寝ている職員2人と Zzz
  const lw = 74;
  const lh = 46;
  const lx = (W - lw) / 2;
  const ly = (H - lh) / 2;
  const cash = teamColor('cash');
  svg.append(
    svgEl('rect', { x: lx - 5, y: ly - 5, width: lw + 10, height: lh + 10, rx: 14, fill: '#ece6dc' }),
    svgEl('rect', { x: lx, y: ly, width: lw, height: lh, rx: 11, fill: '#fff', stroke: cash, 'stroke-width': 3 }),
    person(lx + 24, ly + lh - 8, cash, config.faces.flat, 'ta-sleep', 0),
    person(lx + 50, ly + lh - 8, cash, config.faces.flat, 'ta-sleep', 0.8),
    svgEl('text', { class: 'ta-zzz', x: lx + lw - 10, y: ly + 14, 'font-size': 11, 'font-weight': 700, fill: cash }, 'z'),
  );
  return svg;
}

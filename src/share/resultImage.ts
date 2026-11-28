// 結果画像 1200×630（設計書 6）。画面に出さない Canvas に描いて PNG にする。
// 時代は入れない（オーナー 2026-11-28）。左に2本の折れ線、右に何倍・放っておく課長との差・称号・謝罪会見、
// 右下に平均の配置を職員20人の人型で描く。下に作品名・URL・「すべて架空です」

import { config, siteUrl, teamColor } from '../data';
import { fundText, roundAlloc, vsGhost } from '../core/format';
import { TEAMS } from '../core/types';
import type { LastPlay } from '../game/lastResult';
import { t } from '../i18n';
import { CHART_STYLE, drawChartOn } from '../ui/parts/chart';

export const IMAGE_W = 1200;
export const IMAGE_H = 630;
const FONT = 'system-ui, "Hiragino Sans", "Noto Sans JP", sans-serif';
const TEXT = '#1a1f2b';
const SUB = '#5f6779';
const SURFACE = '#f5f7fa';
const LOSE = '#b42318';
const SKIN = '#f2d3b3';

/** 幅に収まるよう、文字を小さくする（最小 min px）。決まった大きさを返す */
function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, size: number, weight: number, min = 16): number {
  let s = size;
  for (; s > min; s -= 2) {
    ctx.font = `${weight} ${s}px ${FONT}`;
    if (ctx.measureText(text).width <= maxWidth) break;
  }
  ctx.font = `${weight} ${s}px ${FONT}`;
  return s;
}

/** 職員1人（頭と体）。(x, y) は体の下の真ん中 */
function drawPerson(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, size: number): void {
  const bodyW = size * 0.72;
  const bodyH = size * 0.62;
  const r = size * 0.24;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x - bodyW / 2, y - bodyH, bodyW, bodyH, [bodyW / 2, bodyW / 2, 3, 3]);
  ctx.fill();
  ctx.fillStyle = SKIN;
  ctx.beginPath();
  ctx.arc(x, y - bodyH - r * 0.9, r, 0, Math.PI * 2);
  ctx.fill();
}

export async function renderResultImage(play: LastPlay): Promise<Blob | null> {
  try {
    await document.fonts?.ready;
  } catch {
    // フォントの読み込みを待てなくても描く
  }
  const canvas = document.createElement('canvas');
  canvas.width = IMAGE_W;
  canvas.height = IMAGE_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const { game } = play;
  const r = game.result();
  const money = (yen: number) => fundText(yen, config.fund.unitLabel);
  const { outcome, diff } = vsGhost(game.fund, game.ghost, game.rules.fundStart);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, IMAGE_W, IMAGE_H);

  // ---- 左：2本の折れ線と凡例 ----
  const cx = 40;
  const cy = 40;
  const cw = 620;
  const ch = 470;
  ctx.fillStyle = SURFACE;
  ctx.beginPath();
  ctx.roundRect(cx, cy, cw, ch, 20);
  ctx.fill();
  ctx.save();
  ctx.translate(cx + 24, cy + 28);
  drawChartOn(ctx, cw - 48, ch - 96, game.market.months, game.history, game.ghostHistory, CHART_STYLE, 2);
  ctx.restore();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  let lx = cx + 28;
  const ly = cy + ch - 34;
  for (const [label, color, dash] of [
    [t('hud.fund', { amount: money(game.fund) }), CHART_STYLE.self, []],
    [t('hud.ghost', { amount: money(game.ghost) }), CHART_STYLE.ghost, [8, 8]],
  ] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.setLineDash([...dash]);
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + 30, ly);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = TEXT;
    ctx.font = `600 20px ${FONT}`;
    ctx.fillText(label, lx + 40, ly);
    lx += 40 + ctx.measureText(label).width + 28;
  }

  // ---- 右：何倍・元手 → 最後・差・称号・謝罪会見 ----
  const x = 700;
  const right = IMAGE_W - 40;
  const maxW = right - x;
  let y = 44;
  ctx.textBaseline = 'top';
  ctx.fillStyle = SUB;
  ctx.font = `600 22px ${FONT}`;
  ctx.fillText(t('result.heading'), x, y);
  y += 34;

  ctx.fillStyle = TEXT;
  const mult = t('image.mult', { mult: r.multiple.toFixed(2) });
  fitText(ctx, mult, maxW, 92, 800, 48);
  ctx.fillText(mult, x, y);
  y += 100;

  const fund = t('image.fund', { start: money(game.rules.fundStart), end: money(game.fund) });
  ctx.fillStyle = SUB;
  fitText(ctx, fund, maxW, 24, 600);
  ctx.fillText(fund, x, y);
  y += 38;

  const vs = outcome === 'draw' ? t('result.vsGhostDraw') : t(outcome === 'win' ? 'result.vsGhostWin' : 'result.vsGhostLose', { diff: money(diff) });
  ctx.fillStyle = outcome === 'lose' ? LOSE : TEXT;
  fitText(ctx, vs, maxW, 24, 700);
  ctx.fillText(vs, x, y);
  y += 46;

  // 称号：黒い札
  const title = t('result.title', { title: t(`titles.${r.title}` as 'titles.t_rookie') });
  const ts = fitText(ctx, title, maxW - 36, 30, 800, 18);
  const tw = ctx.measureText(title).width + 36;
  ctx.fillStyle = TEXT;
  ctx.beginPath();
  ctx.roundRect(x, y, tw, ts + 22, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(title, x + 18, y + 11);
  y += ts + 32;

  const line = t(`titleLines.${r.title}` as 'titleLines.t_rookie');
  ctx.fillStyle = SUB;
  fitText(ctx, line, maxW, 20, 500, 14);
  ctx.fillText(line, x, y);
  y += 36;

  const apologies = t('result.apologies', { n: r.apologies });
  ctx.fillStyle = r.apologies > 0 ? LOSE : TEXT;
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText(apologies, x, y);

  // ---- 右下：平均の配置（職員20人の人型） ----
  ctx.fillStyle = SUB;
  ctx.font = `600 18px ${FONT}`;
  ctx.fillText(t('result.avgAlloc'), x, 440);
  const people = roundAlloc(r.avg, game.rules.staffTotal, TEAMS);
  const colors = TEAMS.flatMap((team) => Array.from({ length: people[team] }, () => teamColor(team)));
  const step = maxW / game.rules.staffTotal;
  colors.forEach((c, i) => drawPerson(ctx, x + step * (i + 0.5), 510, c, step * 1.05));

  // ---- 下：作品名・URL・架空の断り ----
  ctx.fillStyle = '#e3e7ed';
  ctx.fillRect(40, 540, IMAGE_W - 80, 1);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = TEXT;
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText(t('meta.name'), 40, 584);
  const nameW = ctx.measureText(t('meta.name')).width;
  ctx.fillStyle = SUB;
  ctx.font = `500 20px ${FONT}`;
  ctx.fillText(siteUrl().replace(/^https?:\/\//, '').replace(/\/$/, ''), 40 + nameW + 20, 586);
  ctx.textAlign = 'right';
  ctx.fillText(t('image.note'), right, 586);

  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
}

const cache = new WeakMap<LastPlay, Promise<Blob | null>>();

/** 1回の遊びにつき1回だけ作る（結果画面を開いたときに作り始め、シェアのときにすぐ使えるようにする） */
export function resultImage(play: LastPlay): Promise<Blob | null> {
  let p = cache.get(play);
  if (!p) {
    p = renderResultImage(play);
    cache.set(play, p);
  }
  return p;
}

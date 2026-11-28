// 年金の折れ線（設計書 2 S3）：自分（実線）と放っておく課長（点線）。横軸は20年で固定。
// 描く部分は結果画像（src/share/resultImage.ts）でも使う

export type ChartStyle = { self: string; ghost: string; grid: string };

export const CHART_STYLE: ChartStyle = { self: '#1a1f2b', ghost: '#8a93a3', grid: '#e3e7ed' };

/** ctx の (0,0)〜(w,h) に2本の線を描く。lineScale は線の太さの倍率（結果画像で太くする） */
export function drawChartOn(
  ctx: CanvasRenderingContext2D,
  w: number,
  hgt: number,
  months: number,
  self: number[],
  ghost: number[],
  style: ChartStyle,
  lineScale = 1,
): void {
  const start = self[0] ?? 1;
  const all = [...self, ...ghost, start];
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  // 始めたばかりで幅が小さいときに、ゆれが大きく見えすぎないよう、元手の±10%は必ず入れる
  const pad = Math.max((hi - lo) * 0.08, (start * 0.2 - (hi - lo)) / 2, 0);
  const edge = 6 * lineScale;
  const top = edge;
  const bottom = hgt - edge;
  const x = (i: number) => edge / 3 + (i / months) * (w - (edge * 2) / 3);
  const y = (v: number) => bottom - ((v - (lo - pad)) / (hi - lo + 2 * pad)) * (bottom - top);

  // 元手の高さに薄い線
  ctx.strokeStyle = style.grid;
  ctx.lineWidth = lineScale;
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(0, y(start));
  ctx.lineTo(w, y(start));
  ctx.stroke();

  const line = (data: number[], color: string, dash: number[]) => {
    if (data.length < 2) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2 * lineScale;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.setLineDash(dash.map((d) => d * lineScale));
    ctx.beginPath();
    data.forEach((v, i) => (i ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(i), y(v))));
    ctx.stroke();
  };
  line(ghost, style.ghost, [4, 4]);
  line(self, style.self, []);
  ctx.setLineDash([]);
}

export function createChart(months: number, style: ChartStyle = CHART_STYLE) {
  const canvas = document.createElement('canvas');
  canvas.className = 'chart';
  let self: number[] = [];
  let ghost: number[] = [];

  const draw = () => {
    const w = canvas.clientWidth;
    const hgt = canvas.clientHeight;
    if (!w || !hgt) return;
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
    if (canvas.height !== Math.round(hgt * dpr)) canvas.height = Math.round(hgt * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, hgt);
    drawChartOn(ctx, w, hgt, months, self, ghost, style);
  };

  const onResize = () => draw();
  window.addEventListener('resize', onResize);

  return {
    el: canvas,
    update(nextSelf: number[], nextGhost: number[]) {
      self = nextSelf;
      ghost = nextGhost;
      draw();
    },
    dispose() {
      window.removeEventListener('resize', onResize);
    },
  };
}

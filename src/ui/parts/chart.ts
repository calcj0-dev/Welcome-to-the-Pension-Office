// 年金の折れ線（設計書 2 S3）：自分（実線）と放っておいた場合（点線）。横軸は20年で固定

export type ChartStyle = { self: string; ghost: string; grid: string };

export function createChart(months: number, style: ChartStyle) {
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
    const start = self[0] ?? 1;
    const all = [...self, ...ghost, start];
    const lo = Math.min(...all);
    const hi = Math.max(...all);
    // 始めたばかりで幅が小さいときに、ゆれが大きく見えすぎないよう、元手の±10%は必ず入れる
    const pad = Math.max((hi - lo) * 0.08, (start * 0.2 - (hi - lo)) / 2, 0);
    const top = 6;
    const bottom = hgt - 6;
    const x = (i: number) => 2 + (i / months) * (w - 4);
    const y = (v: number) => bottom - ((v - (lo - pad)) / (hi - lo + 2 * pad)) * (bottom - top);

    // 元手の高さに薄い線
    ctx.strokeStyle = style.grid;
    ctx.lineWidth = 1;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(0, y(start));
    ctx.lineTo(w, y(start));
    ctx.stroke();

    const line = (data: number[], color: string, dash: number[]) => {
      if (data.length < 2) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.setLineDash(dash);
      ctx.beginPath();
      data.forEach((v, i) => (i ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(i), y(v))));
      ctx.stroke();
    };
    line(ghost, style.ghost, [4, 4]);
    line(self, style.self, []);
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

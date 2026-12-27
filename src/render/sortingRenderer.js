import { getPalette } from './palette.js';

/**
 * 排序柱状图渲染器：只负责画，不持有任何算法状态。
 * draw(state) 的 state 由 ui/sortingController.js 提供：
 *   { array, sorted:boolean[], active:{i,j,kind}|null, pivot, range:{lo,hi}|null }
 */
export function createSortingRenderer(canvas, getTheme) {
  const ctx = canvas.getContext('2d');
  let width = 1;
  let height = 1;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, Math.floor(rect.width));
    height = Math.max(1, Math.floor(rect.height));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function colorFor(index, state, palette) {
    const active = state.active;
    if (active && (index === active.i || index === active.j)) {
      return active.kind === 'compare' ? palette.barCompare : palette.barSwap;
    }
    if (state.pivot === index) return palette.barPivot;
    if (state.sorted && state.sorted[index]) return palette.barSorted;
    return palette.bar;
  }

  function draw(state) {
    const palette = getPalette(getTheme());
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = palette.background;
    ctx.fillRect(0, 0, width, height);

    const values = state.array || [];
    const n = values.length;
    const padX = 14;
    const padTop = 18;
    const padBottom = 14;
    const plotW = Math.max(1, width - padX * 2);
    const plotH = Math.max(1, height - padTop - padBottom);
    const baseline = height - padBottom;

    if (state.range && n > 0) {
      const slot = plotW / n;
      ctx.fillStyle = palette.rangeBand;
      ctx.fillRect(
        padX + state.range.lo * slot,
        0,
        (state.range.hi - state.range.lo + 1) * slot,
        height
      );
    }

    if (n === 0) return;

    let max = 1;
    for (const v of values) if (v > max) max = v;

    const slot = plotW / n;
    const gap = n > 140 ? 0 : n > 70 ? 1 : 2;
    const barW = Math.max(1, slot - gap);
    const showLabels = n <= 32;

    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';

    for (let i = 0; i < n; i++) {
      const value = values[i];
      const barH = Math.max(2, (value / max) * plotH);
      const x = padX + i * slot + gap / 2;
      const y = baseline - barH;
      ctx.fillStyle = colorFor(i, state, palette);
      ctx.fillRect(x, y, barW, barH);
      if (showLabels) {
        ctx.fillStyle = palette.label;
        ctx.fillText(String(value), x + barW / 2, y - 3);
      }
    }

    ctx.fillStyle = palette.axis;
    ctx.fillRect(padX, baseline, plotW, 1);
  }

  return { draw, resize };
}

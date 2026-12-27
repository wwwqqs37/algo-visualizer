import { getPalette } from './palette.js';

/**
 * 寻路网格渲染器：只负责画，不持有任何算法状态。
 * draw(model) 的 model 由 ui/pathfindingController.js 提供：
 *   { rows, cols, walls, start, goal,
 *     visited:Set<string>, frontier:Set<string>, path:[{r,c}] }
 */
export function createPathfindingRenderer(canvas, getTheme) {
  const ctx = canvas.getContext('2d');
  let width = 1;
  let height = 1;
  let layout = { cell: 1, offsetX: 0, offsetY: 0, rows: 0, cols: 0 };

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, Math.floor(rect.width));
    height = Math.max(1, Math.floor(rect.height));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function computeLayout(model) {
    const cell = Math.max(2, Math.min(width / model.cols, height / model.rows));
    layout = {
      cell,
      offsetX: (width - cell * model.cols) / 2,
      offsetY: (height - cell * model.rows) / 2,
      rows: model.rows,
      cols: model.cols
    };
  }

  function center(cell) {
    return {
      x: layout.offsetX + (cell.c + 0.5) * layout.cell,
      y: layout.offsetY + (cell.r + 0.5) * layout.cell
    };
  }

  function draw(model) {
    const palette = getPalette(getTheme());
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = palette.background;
    ctx.fillRect(0, 0, width, height);
    computeLayout(model);
    const { cell, offsetX, offsetY, rows, cols } = layout;
    const visited = model.visited || new Set();
    const frontier = model.frontier || new Set();
    const path = model.path || [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const key = `${r},${c}`;
        let color = palette.cell;
        if (model.walls[r][c] === 1) color = palette.wall;
        else if (visited.has(key)) color = palette.visited;
        else if (frontier.has(key)) color = palette.frontier;
        ctx.fillStyle = color;
        ctx.fillRect(offsetX + c * cell, offsetY + r * cell, cell, cell);
      }
    }

    if (path.length > 0) {
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = palette.path;
      for (const node of path) {
        ctx.fillRect(offsetX + node.c * cell, offsetY + node.r * cell, cell, cell);
      }
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = palette.path;
      ctx.lineWidth = Math.max(2, cell * 0.34);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      path.forEach((node, index) => {
        const p = center(node);
        if (index === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
      ctx.restore();
    }

    if (cell >= 9) {
      ctx.strokeStyle = palette.gridLine;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let r = 0; r <= rows; r++) {
        const y = Math.round(offsetY + r * cell) + 0.5;
        ctx.moveTo(offsetX, y);
        ctx.lineTo(offsetX + cols * cell, y);
      }
      for (let c = 0; c <= cols; c++) {
        const x = Math.round(offsetX + c * cell) + 0.5;
        ctx.moveTo(x, offsetY);
        ctx.lineTo(x, offsetY + rows * cell);
      }
      ctx.stroke();
    }

    for (const [cellPos, color] of [
      [model.start, palette.start],
      [model.goal, palette.goal]
    ]) {
      if (!cellPos) continue;
      const p = center(cellPos);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(3, cell * 0.4), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = palette.marker;
      ctx.lineWidth = Math.max(1.5, cell * 0.1);
      ctx.stroke();
    }
  }

  /** 把屏幕坐标转换成网格坐标；落在网格外返回 null。 */
  function cellAt(clientX, clientY) {
    if (layout.rows === 0 || layout.cols === 0) return null;
    const rect = canvas.getBoundingClientRect();
    const c = Math.floor((clientX - rect.left - layout.offsetX) / layout.cell);
    const r = Math.floor((clientY - rect.top - layout.offsetY) / layout.cell);
    if (r < 0 || r >= layout.rows || c < 0 || c >= layout.cols) return null;
    return { r, c };
  }

  return { draw, resize, cellAt };
}

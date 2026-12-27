import {
  PATHFINDING_ALGORITHMS,
  PATHFINDING_ALGORITHM_IDS,
  createGrid,
  findPath,
  generateMaze,
  sameCell
} from '../algorithms/pathfinding.js';
import { createPathfindingRenderer } from '../render/pathfindingRenderer.js';
import { createPlayer } from './player.js';
import { renderAlgorithmInfo } from './info.js';

/**
 * 寻路模式：管理网格、拖拽交互与状态，把算法步骤交给播放器与渲染器。
 */
export function createPathfindingController({ getTheme, onProgress, onToast }) {
  const el = {
    canvas: document.getElementById('pathfinding-canvas'),
    algorithm: document.getElementById('path-algorithm'),
    rows: document.getElementById('path-rows'),
    rowsValue: document.getElementById('path-rows-value'),
    cols: document.getElementById('path-cols'),
    colsValue: document.getElementById('path-cols-value'),
    speed: document.getElementById('path-speed'),
    speedValue: document.getElementById('path-speed-value'),
    play: document.getElementById('path-play'),
    step: document.getElementById('path-step'),
    reset: document.getElementById('path-reset'),
    clear: document.getElementById('path-clear'),
    maze: document.getElementById('path-maze'),
    obstacles: document.getElementById('path-obstacles'),
    visited: document.getElementById('path-visited'),
    length: document.getElementById('path-length'),
    time: document.getElementById('path-time'),
    status: document.getElementById('path-status'),
    walls: document.getElementById('path-walls'),
    size: document.getElementById('path-size'),
    info: document.getElementById('path-info')
  };

  const renderer = createPathfindingRenderer(el.canvas, getTheme);
  let algorithmId = 'astar';
  let rows = Number(el.rows.value) || 21;
  let cols = Number(el.cols.value) || 31;
  let grid = createGrid(rows, cols);
  let start = { r: Math.floor(rows / 2), c: Math.floor(cols * 0.2) };
  let goal = { r: Math.floor(rows / 2), c: Math.floor(cols * 0.8) };
  const visited = new Set();
  const frontier = new Set();
  let path = [];
  let lastResult = null;
  let status = '就绪';

  const player = createPlayer({
    onStep(step) {
      const key = `${step.cell.r},${step.cell.c}`;
      if (step.type === 'frontier') {
        frontier.add(key);
      } else if (step.type === 'visit') {
        frontier.delete(key);
        visited.add(key);
      } else if (step.type === 'path') {
        path.push(step.cell);
      }
    },
    onStateChange(snapshot) {
      updateStats(snapshot);
      draw();
    },
    onFinish() {
      status = lastResult && lastResult.found ? `找到路径（${lastResult.pathLength} 步）` : '无法到达终点';
      updateStats(player.state);
      updatePlayButton();
      if (onToast) onToast(status);
    }
  });

  function model() {
    return { rows: grid.rows, cols: grid.cols, walls: grid.walls, start, goal, visited, frontier, path };
  }

  function draw() {
    renderer.draw(model());
  }

  function updatePlayButton() {
    const s = player.state;
    const label = s.playing ? '暂停' : s.done ? '重新开始' : '开始';
    if (el.play.firstChild) el.play.firstChild.nodeValue = `${label} `;
  }

  function updateStats(snapshot) {
    el.visited.textContent = String(visited.size);
    el.length.textContent = String(path.length > 0 ? path.length - 1 : 0);
    el.time.textContent = `${Math.round(snapshot.elapsed)} ms`;
    el.status.textContent = snapshot.playing ? '搜索中…' : status;
    if (el.walls) el.walls.textContent = String(countWalls());
    if (el.size) el.size.textContent = `${grid.rows} × ${grid.cols}`;
    if (onProgress) onProgress(snapshot.total ? snapshot.index / snapshot.total : 0);
    updatePlayButton();
  }

  function countWalls() {
    let total = 0;
    for (const row of grid.walls) {
      for (const value of row) if (value === 1) total++;
    }
    return total;
  }

  function updateInfo() {
    const meta = PATHFINDING_ALGORITHMS[algorithmId];
    renderAlgorithmInfo(el.info, meta, [
      ['时间复杂度', meta.time],
      ['空间复杂度', meta.space],
      ['适用场景', meta.weighted ? '可处理非负权图' : '等权网格（最短路径）']
    ]);
  }

  /** 清空搜索结果（墙不变）。 */
  function clearSearch() {
    visited.clear();
    frontier.clear();
    path = [];
    lastResult = null;
    status = '就绪';
    player.load([]);
  }

  /** 重新计算步骤序列（不开始播放）。 */
  function prepare() {
    visited.clear();
    frontier.clear();
    path = [];
    lastResult = findPath(algorithmId, grid, start, goal);
    status = '就绪';
    player.load(lastResult.steps);
  }

  function reset() {
    clearSearch();
    prepare();
  }

  function togglePlay() {
    if (player.state.done) reset();
    else if (player.state.total === 0) prepare();
    player.toggle();
  }

  function stepOnce() {
    if (player.state.total === 0) prepare();
    if (player.state.done) return;
    player.stepOnce();
  }

  function rebuildGrid() {
    grid = createGrid(rows, cols);
    start = {
      r: Math.min(rows - 1, Math.max(0, start.r)),
      c: Math.min(cols - 1, Math.max(0, start.c))
    };
    goal = {
      r: Math.min(rows - 1, Math.max(0, goal.r)),
      c: Math.min(cols - 1, Math.max(0, goal.c))
    };
    if (sameCell(start, goal)) goal = { r: rows - 1, c: cols - 1 };
    clearSearch();
    prepare();
  }

  /* ---------------- 拖拽交互：画墙 / 擦除 / 拖动起点终点 ---------------- */

  let drag = null;

  function applyDrag(cell) {
    if (!cell || !drag) return;
    if (drag.kind === 'start' || drag.kind === 'goal') {
      const other = drag.kind === 'start' ? goal : start;
      if (sameCell(cell, other)) return;
      grid.walls[cell.r][cell.c] = 0;
      if (drag.kind === 'start') start = { r: cell.r, c: cell.c };
      else goal = { r: cell.r, c: cell.c };
      clearSearch();
      return;
    }
    if (sameCell(cell, start) || sameCell(cell, goal)) return;
    const value = drag.kind === 'wall' ? 1 : 0;
    if (grid.walls[cell.r][cell.c] === value) return;
    grid.walls[cell.r][cell.c] = value;
    clearSearch();
  }

  el.canvas.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const cell = renderer.cellAt(event.clientX, event.clientY);
    if (!cell) return;
    try {
      el.canvas.setPointerCapture(event.pointerId);
    } catch {
      /* 某些环境下不支持指针捕获，忽略即可 */
    }
    if (sameCell(cell, start)) drag = { kind: 'start' };
    else if (sameCell(cell, goal)) drag = { kind: 'goal' };
    else {
      drag = { kind: grid.walls[cell.r][cell.c] === 1 ? 'erase' : 'wall' };
      applyDrag(cell);
    }
    event.preventDefault();
  });

  el.canvas.addEventListener('pointermove', (event) => {
    if (!drag) return;
    applyDrag(renderer.cellAt(event.clientX, event.clientY));
  });

  function endDrag() {
    if (!drag) return;
    drag = null;
    prepare();
  }

  el.canvas.addEventListener('pointerup', endDrag);
  el.canvas.addEventListener('pointercancel', endDrag);

  /* ---------------- 控件绑定 ---------------- */

  function bindClick(button, handler) {
    button.addEventListener('click', () => {
      handler();
      button.blur();
    });
  }

  function clearWalls() {
    grid = createGrid(rows, cols);
    clearSearch();
    prepare();
    if (onToast) onToast('已清空所有墙');
  }

  function randomMaze() {
    grid = generateMaze(grid, { method: 'recursive-division', start, goal });
    clearSearch();
    prepare();
    if (onToast) onToast('已生成随机迷宫（递归分割）');
  }

  function randomObstacles() {
    grid = generateMaze(grid, {
      method: 'random-obstacles',
      density: 0.3,
      start,
      goal
    });
    clearSearch();
    prepare();
    if (onToast) onToast('已生成随机障碍');
  }

  for (const id of PATHFINDING_ALGORITHM_IDS) {
    const meta = PATHFINDING_ALGORITHMS[id];
    const option = document.createElement('option');
    option.value = id;
    option.textContent = `${meta.name} · ${meta.en}`;
    el.algorithm.append(option);
  }
  el.algorithm.value = algorithmId;

  el.algorithm.addEventListener('change', () => {
    algorithmId = el.algorithm.value;
    updateInfo();
    prepare();
  });

  el.rows.addEventListener('input', () => {
    rows = Number(el.rows.value);
    el.rowsValue.textContent = String(rows);
    rebuildGrid();
  });

  el.cols.addEventListener('input', () => {
    cols = Number(el.cols.value);
    el.colsValue.textContent = String(cols);
    rebuildGrid();
  });

  el.speed.addEventListener('input', () => {
    el.speedValue.textContent = el.speed.value;
    player.setSpeed(el.speed.value);
  });

  bindClick(el.play, togglePlay);
  bindClick(el.step, stepOnce);
  bindClick(el.reset, reset);
  bindClick(el.clear, clearWalls);
  bindClick(el.maze, randomMaze);
  bindClick(el.obstacles, randomObstacles);

  el.rowsValue.textContent = String(rows);
  el.colsValue.textContent = String(cols);
  el.speedValue.textContent = el.speed.value;
  player.setSpeed(el.speed.value);
  updateInfo();
  prepare();

  return {
    resize() {
      renderer.resize();
      draw();
    },
    draw,
    reset,
    randomize: randomMaze,
    togglePlay,
    stepOnce,
    pause() {
      player.pause();
    },
    get playing() {
      return player.state.playing;
    }
  };
}

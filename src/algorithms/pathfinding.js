/**
 * 寻路算法：纯函数，只产出"步骤序列"，不依赖 DOM / Canvas。
 *
 * 网格：{ rows, cols, walls }，walls 是 rows×cols 的二维数组，1 表示墙。
 * 坐标：cell = { r, c }，r 为行（向下增大），c 为列（向右增大）。
 *
 * 步骤类型（step）：
 *   { type: 'frontier', cell }        该格子被加入待访问队列
 *   { type: 'visit',    cell }        该格子被正式展开（出队 / 关闭）
 *   { type: 'path',     cell }        最终路径上的格子，按起点→终点顺序
 *
 * 返回值：{ algorithm, found, path, steps, visitedCount, frontierCount, pathLength }
 *   pathLength 为路径边数（path.length - 1），未找到时为 0。
 */

export const PATHFINDING_ALGORITHMS = {
  bfs: {
    id: 'bfs',
    name: '广度优先搜索',
    en: 'BFS',
    time: 'O(V + E)',
    space: 'O(V)',
    weighted: false,
    description:
      '从起点开始按"层"向外扩散，先访问所有距离为 1 的格子，再访问距离为 2 的……在等权网格上保证找到最短路径。'
  },
  dfs: {
    id: 'dfs',
    name: '深度优先搜索',
    en: 'DFS',
    time: 'O(V + E)',
    space: 'O(V)',
    weighted: false,
    description:
      '一条路走到黑：每次从栈顶取一个格子，深入它的邻居，走不动了再回溯。能找到通路，但不保证最短，搜索顺序也不稳定。'
  },
  astar: {
    id: 'astar',
    name: 'A* 搜索',
    en: 'A*',
    time: 'O(E log V)',
    space: 'O(V)',
    weighted: false,
    description:
      '在 Dijkstra 的代价上加一个曼哈顿启发函数 h(n)，优先朝终点方向扩展。启发函数可采纳时同样保证最短路径，通常比 BFS 展开更少的节点。'
  },
  dijkstra: {
    id: 'dijkstra',
    name: 'Dijkstra 算法',
    en: 'Dijkstra',
    time: 'O(E log V)',
    space: 'O(V)',
    weighted: true,
    description:
      '每次取出当前累计代价最小的节点并松弛它的邻居。在非负权图上保证最短路径；等权网格上结果与 BFS 相同，但要多维护一个优先队列。'
  }
};

export const PATHFINDING_ALGORITHM_IDS = Object.keys(PATHFINDING_ALGORITHMS);

/** 四方向：上、右、下、左。 */
export const DIRECTIONS = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1]
];

/** 创建一个空网格。 */
export function createGrid(rows, cols) {
  const walls = [];
  for (let r = 0; r < rows; r++) walls.push(new Array(cols).fill(0));
  return { rows, cols, walls };
}

/** 深拷贝网格。 */
export function cloneGrid(grid) {
  return { rows: grid.rows, cols: grid.cols, walls: grid.walls.map((row) => row.slice()) };
}

export function inBounds(grid, r, c) {
  return r >= 0 && r < grid.rows && c >= 0 && c < grid.cols;
}

export function isWall(grid, r, c) {
  if (!inBounds(grid, r, c)) return true;
  return grid.walls[r][c] === 1;
}

export function cellKey(cell) {
  return `${cell.r},${cell.c}`;
}

export function sameCell(a, b) {
  return !!a && !!b && a.r === b.r && a.c === b.c;
}

/** 取某个格子四方向上可行走的邻居（按 上/右/下/左 顺序）。 */
export function getNeighbors(grid, cell) {
  const out = [];
  for (const [dr, dc] of DIRECTIONS) {
    const r = cell.r + dr;
    const c = cell.c + dc;
    if (inBounds(grid, r, c) && grid.walls[r][c] !== 1) out.push({ r, c });
  }
  return out;
}

/** 曼哈顿距离（四方向移动）。 */
export function manhattan(a, b) {
  return Math.abs(a.r - b.r) + Math.abs(a.c - b.c);
}

/** 可复现的伪随机数发生器（mulberry32）。 */
export function createRng(seed = 1) {
  let s = seed >>> 0;
  return function rng() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/* 内部工具                                                            */
/* ------------------------------------------------------------------ */

function emptyResult(algorithm) {
  return {
    algorithm,
    found: false,
    path: [],
    steps: [],
    visitedCount: 0,
    frontierCount: 0,
    pathLength: 0
  };
}

function buildPath(parent, start, goal) {
  const path = [];
  let cur = goal;
  let guard = 0;
  const limit = parent.size + 2;
  while (cur) {
    path.push({ r: cur.r, c: cur.c });
    if (sameCell(cur, start)) break;
    cur = parent.get(cellKey(cur));
    if (++guard > limit) throw new Error('路径回溯失败：parent 链出现环');
  }
  path.reverse();
  return path;
}

function finalize(algorithm, start, goal, steps, parent, found, visitedCount) {
  const path = found ? buildPath(parent, start, goal) : [];
  for (const cell of path) steps.push({ type: 'path', cell });
  let frontierCount = 0;
  for (const step of steps) if (step.type === 'frontier') frontierCount++;
  return {
    algorithm,
    found,
    path,
    steps,
    visitedCount,
    frontierCount,
    pathLength: found ? path.length - 1 : 0
  };
}

/** 起点或终点越界 / 在墙上时，直接返回"无路径"。 */
function endpointsBlocked(grid, start, goal) {
  return (
    !start ||
    !goal ||
    !inBounds(grid, start.r, start.c) ||
    !inBounds(grid, goal.r, goal.c) ||
    isWall(grid, start.r, start.c) ||
    isWall(grid, goal.r, goal.c)
  );
}

/** 校验一条路径是否合法：首尾正确、相邻、不穿墙（测试与调试用）。 */
export function isValidPath(grid, path, start, goal) {
  if (!Array.isArray(path) || path.length === 0) return false;
  if (!sameCell(path[0], start) || !sameCell(path[path.length - 1], goal)) return false;
  for (let i = 0; i < path.length; i++) {
    const cell = path[i];
    if (!inBounds(grid, cell.r, cell.c) || isWall(grid, cell.r, cell.c)) return false;
    if (i > 0) {
      const prev = path[i - 1];
      if (manhattan(prev, cell) !== 1) return false;
    }
  }
  return true;
}

/* ------------------------------------------------------------------ */
/* 搜索算法                                                            */
/* ------------------------------------------------------------------ */

export function bfs(grid, start, goal) {
  if (endpointsBlocked(grid, start, goal)) return emptyResult('bfs');
  const steps = [];
  const parent = new Map();
  const seen = new Set([cellKey(start)]);
  parent.set(cellKey(start), null);
  const queue = [start];
  steps.push({ type: 'frontier', cell: start });
  let found = false;
  let visitedCount = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    steps.push({ type: 'visit', cell: cur });
    visitedCount++;
    if (sameCell(cur, goal)) {
      found = true;
      break;
    }
    for (const nb of getNeighbors(grid, cur)) {
      const key = cellKey(nb);
      if (seen.has(key)) continue;
      seen.add(key);
      parent.set(key, cur);
      queue.push(nb);
      steps.push({ type: 'frontier', cell: nb });
    }
  }
  return finalize('bfs', start, goal, steps, parent, found, visitedCount);
}

export function dfs(grid, start, goal) {
  if (endpointsBlocked(grid, start, goal)) return emptyResult('dfs');
  const steps = [];
  const parent = new Map();
  const seen = new Set([cellKey(start)]);
  parent.set(cellKey(start), null);
  const stack = [start];
  steps.push({ type: 'frontier', cell: start });
  let found = false;
  let visitedCount = 0;
  while (stack.length > 0) {
    const cur = stack.pop();
    steps.push({ type: 'visit', cell: cur });
    visitedCount++;
    if (sameCell(cur, goal)) {
      found = true;
      break;
    }
    const neighbors = getNeighbors(grid, cur);
    // 逆序入栈，保证出栈顺序与 getNeighbors 的顺序一致（先上后右）
    for (let i = neighbors.length - 1; i >= 0; i--) {
      const nb = neighbors[i];
      const key = cellKey(nb);
      if (seen.has(key)) continue;
      seen.add(key);
      parent.set(key, cur);
      stack.push(nb);
      steps.push({ type: 'frontier', cell: nb });
    }
  }
  return finalize('dfs', start, goal, steps, parent, found, visitedCount);
}

/**
 * 带优先队列的最佳优先搜索：heuristic 为 0 时即 Dijkstra，
 * 为曼哈顿距离时即 A*。网格规模较小，用线性扫描取最小值即可。
 */
function bestFirst(grid, start, goal, heuristic, algorithm) {
  if (endpointsBlocked(grid, start, goal)) return emptyResult(algorithm);
  const steps = [];
  const parent = new Map();
  const gScore = new Map();
  const closed = new Set();
  let seq = 0;
  const h0 = heuristic(start, goal);
  const open = [{ cell: start, g: 0, h: h0, f: h0, seq: seq++ }];
  parent.set(cellKey(start), null);
  gScore.set(cellKey(start), 0);
  steps.push({ type: 'frontier', cell: start });
  let found = false;
  let visitedCount = 0;
  while (open.length > 0) {
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      const a = open[i];
      const b = open[bestIdx];
      if (
        a.f < b.f ||
        (a.f === b.f && (a.h < b.h || (a.h === b.h && a.seq < b.seq)))
      ) {
        bestIdx = i;
      }
    }
    const cur = open.splice(bestIdx, 1)[0];
    const key = cellKey(cur.cell);
    if (closed.has(key)) continue;
    closed.add(key);
    steps.push({ type: 'visit', cell: cur.cell });
    visitedCount++;
    if (sameCell(cur.cell, goal)) {
      found = true;
      break;
    }
    for (const nb of getNeighbors(grid, cur.cell)) {
      const nbKey = cellKey(nb);
      if (closed.has(nbKey)) continue;
      const g = cur.g + 1;
      const known = gScore.get(nbKey);
      if (known !== undefined && known <= g) continue;
      gScore.set(nbKey, g);
      parent.set(nbKey, cur.cell);
      const h = heuristic(nb, goal);
      open.push({ cell: nb, g, h, f: g + h, seq: seq++ });
      steps.push({ type: 'frontier', cell: nb });
    }
  }
  return finalize(algorithm, start, goal, steps, parent, found, visitedCount);
}

export function astar(grid, start, goal) {
  return bestFirst(grid, start, goal, manhattan, 'astar');
}

export function dijkstra(grid, start, goal) {
  return bestFirst(grid, start, goal, () => 0, 'dijkstra');
}

const IMPLEMENTATIONS = { bfs, dfs, astar, dijkstra };

/**
 * 统一的寻路入口。
 * @param {string} algorithmId PATHFINDING_ALGORITHM_IDS 之一
 */
export function findPath(algorithmId, grid, start, goal) {
  const impl = IMPLEMENTATIONS[algorithmId];
  if (!impl) throw new Error(`未知的寻路算法: ${algorithmId}`);
  return impl(grid, start, goal);
}

/* ------------------------------------------------------------------ */
/* 迷宫生成                                                            */
/* ------------------------------------------------------------------ */

function clearCell(grid, cell) {
  if (cell && inBounds(grid, cell.r, cell.c)) grid.walls[cell.r][cell.c] = 0;
}

/** 返回一个同尺寸、无墙的网格。 */
export function clearWalls(grid) {
  return createGrid(grid.rows, grid.cols);
}

/**
 * 随机障碍：每个格子以 density 的概率变成墙。
 * @returns 新的网格（不修改入参）
 */
export function generateRandomObstacles(grid, options = {}) {
  const { density = 0.28, rng = Math.random, start, goal } = options;
  const out = createGrid(grid.rows, grid.cols);
  for (let r = 0; r < out.rows; r++) {
    for (let c = 0; c < out.cols; c++) {
      if (rng() < density) out.walls[r][c] = 1;
    }
  }
  clearCell(out, start);
  clearCell(out, goal);
  return out;
}

/**
 * 递归分割的内部实现。
 * protected 记录"必须保持空地"的格子：每条墙上缺口两侧的格子。
 * 否则子区域的墙可能正好堵住父区域留下的缺口，导致迷宫不连通。
 */
function divide(grid, r0, c0, r1, c1, rng, protectedKeys) {
  const height = r1 - r0 + 1;
  const width = c1 - c0 + 1;
  if (height < 3 || width < 3) return;
  const horizontal = height > width ? true : height < width ? false : rng() < 0.5;
  if (horizontal) {
    const r = r0 + 1 + Math.floor(rng() * (height - 2));
    const gap = c0 + Math.floor(rng() * width);
    for (let c = c0; c <= c1; c++) {
      if (c !== gap && !protectedKeys.has(`${r},${c}`)) grid.walls[r][c] = 1;
    }
    protectedKeys.add(`${r - 1},${gap}`);
    protectedKeys.add(`${r + 1},${gap}`);
    divide(grid, r0, c0, r - 1, c1, rng, protectedKeys);
    divide(grid, r + 1, c0, r1, c1, rng, protectedKeys);
  } else {
    const c = c0 + 1 + Math.floor(rng() * (width - 2));
    const gap = r0 + Math.floor(rng() * height);
    for (let r = r0; r <= r1; r++) {
      if (r !== gap && !protectedKeys.has(`${r},${c}`)) grid.walls[r][c] = 1;
    }
    protectedKeys.add(`${gap},${c - 1}`);
    protectedKeys.add(`${gap},${c + 1}`);
    divide(grid, r0, c0, r1, c - 1, rng, protectedKeys);
    divide(grid, r0, c + 1, r1, c1, rng, protectedKeys);
  }
}

/**
 * 递归分割迷宫：在区域内部随机画一整条墙并留一个缺口，然后递归处理两侧。
 * 生成的迷宫保证连通（起点到终点一定可达）。
 * @returns 新的网格（不修改入参）
 */
export function generateMazeRecursiveDivision(grid, options = {}) {
  const { rng = Math.random, start, goal } = options;
  const out = createGrid(grid.rows, grid.cols);
  const protectedKeys = new Set();
  for (const cell of [start, goal]) {
    if (cell && inBounds(out, cell.r, cell.c)) protectedKeys.add(`${cell.r},${cell.c}`);
  }
  divide(out, 0, 0, out.rows - 1, out.cols - 1, rng, protectedKeys);
  clearCell(out, start);
  clearCell(out, goal);
  return out;
}

/** 迷宫生成统一入口。 */
export function generateMaze(grid, options = {}) {
  const method = options.method || 'recursive-division';
  if (method === 'random-obstacles') return generateRandomObstacles(grid, options);
  if (method === 'recursive-division') return generateMazeRecursiveDivision(grid, options);
  throw new Error(`未知的迷宫生成方式: ${method}`);
}

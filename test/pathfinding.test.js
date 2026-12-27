import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PATHFINDING_ALGORITHMS,
  PATHFINDING_ALGORITHM_IDS,
  DIRECTIONS,
  createGrid,
  cloneGrid,
  inBounds,
  isWall,
  getNeighbors,
  manhattan,
  sameCell,
  createRng,
  bfs,
  dfs,
  astar,
  dijkstra,
  findPath,
  isValidPath,
  clearWalls,
  generateMaze,
  generateRandomObstacles,
  generateMazeRecursiveDivision
} from '../src/algorithms/pathfinding.js';

const START = { r: 1, c: 1 };
const GOAL = { r: 8, c: 9 };

function assertStepsWellFormed(grid, result) {
  const seenVisit = new Set();
  let visits = 0;
  let frontiers = 0;
  let pathSteps = 0;
  for (const step of result.steps) {
    assert.ok(['frontier', 'visit', 'path'].includes(step.type), `未知步骤类型 ${step.type}`);
    const cell = step.cell;
    assert.ok(inBounds(grid, cell.r, cell.c), `步骤格子越界 ${JSON.stringify(cell)}`);
    assert.ok(!isWall(grid, cell.r, cell.c), `步骤格子在墙上 ${JSON.stringify(cell)}`);
    if (step.type === 'visit') {
      const key = `${cell.r},${cell.c}`;
      assert.ok(!seenVisit.has(key), `重复访问 ${key}`);
      seenVisit.add(key);
      visits++;
    } else if (step.type === 'frontier') {
      frontiers++;
    } else {
      pathSteps++;
    }
  }
  assert.equal(visits, result.visitedCount);
  assert.equal(frontiers, result.frontierCount);
  assert.equal(pathSteps, result.path.length);
}

test('算法元数据完整', () => {
  assert.ok(PATHFINDING_ALGORITHM_IDS.length >= 4);
  for (const id of ['bfs', 'dfs', 'astar', 'dijkstra']) {
    assert.ok(PATHFINDING_ALGORITHM_IDS.includes(id));
    const meta = PATHFINDING_ALGORITHMS[id];
    assert.equal(meta.id, id);
    assert.ok(meta.name.length > 0);
    assert.ok(meta.description.length > 10);
    assert.ok(meta.time.length > 0);
    assert.ok(meta.space.length > 0);
  }
  assert.equal(DIRECTIONS.length, 4);
});

test('空网格：四种算法都能找到最短路径', () => {
  const grid = createGrid(10, 12);
  const shortest = manhattan(START, GOAL);
  for (const id of PATHFINDING_ALGORITHM_IDS) {
    const result = findPath(id, grid, START, GOAL);
    assert.ok(result.found, `${id} 应该找到路径`);
    assert.ok(isValidPath(grid, result.path, START, GOAL), `${id} 路径不合法`);
    assertStepsWellFormed(grid, result);
    if (id !== 'dfs') {
      assert.equal(result.pathLength, shortest, `${id} 路径长度不是最短`);
    } else {
      assert.ok(result.pathLength >= shortest, 'DFS 路径不可能短于最短路径');
    }
  }
});

test('空网格：A* 展开的节点不多于 BFS', () => {
  const grid = createGrid(20, 24);
  const start = { r: 2, c: 2 };
  const goal = { r: 17, c: 20 };
  const b = bfs(grid, start, goal);
  const a = astar(grid, start, goal);
  assert.equal(a.pathLength, b.pathLength);
  assert.ok(a.visitedCount <= b.visitedCount, `A*(${a.visitedCount}) 不应多于 BFS(${b.visitedCount})`);
});

test('有墙网格：A* / Dijkstra / BFS 路径长度一致，且路径合法', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const rng = createRng(seed);
    const base = createGrid(18, 22);
    const grid = generateRandomObstacles(base, { density: 0.3, rng, start: START, goal: GOAL });
    const b = bfs(grid, START, GOAL);
    const a = astar(grid, START, GOAL);
    const d = dijkstra(grid, START, GOAL);
    for (const result of [b, a, d]) {
      assertStepsWellFormed(grid, result);
      if (result.found) assert.ok(isValidPath(grid, result.path, START, GOAL));
    }
    assert.equal(a.found, b.found, `seed=${seed} A* 与 BFS 可达性不一致`);
    assert.equal(d.found, b.found, `seed=${seed} Dijkstra 与 BFS 可达性不一致`);
    assert.equal(a.pathLength, b.pathLength, `seed=${seed} A* 与 BFS 路径长度不一致`);
    assert.equal(d.pathLength, b.pathLength, `seed=${seed} Dijkstra 与 BFS 路径长度不一致`);
  }
});

test('完全被墙封死的终点：所有算法都返回未找到', () => {
  const grid = createGrid(7, 7);
  // 用一圈墙把 (3,3) 包起来
  for (const [dr, dc] of DIRECTIONS) {
    grid.walls[3 + dr][3 + dc] = 1;
  }
  const start = { r: 0, c: 0 };
  const goal = { r: 3, c: 3 };
  for (const id of PATHFINDING_ALGORITHM_IDS) {
    const result = findPath(id, grid, start, goal);
    assert.equal(result.found, false, `${id} 不应找到路径`);
    assert.deepEqual(result.path, []);
    assert.equal(result.pathLength, 0);
    assertStepsWellFormed(grid, result);
  }
});

test('整列墙但留有缺口：可以绕过', () => {
  const grid = createGrid(9, 9);
  for (let r = 0; r < 9; r++) grid.walls[r][4] = 1;
  grid.walls[0][4] = 0; // 顶部留缺口
  const start = { r: 8, c: 0 };
  const goal = { r: 8, c: 8 };
  const result = bfs(grid, start, goal);
  assert.ok(result.found);
  assert.ok(isValidPath(grid, result.path, start, goal));
  assert.equal(result.pathLength, 8 + 8 + 8); // 必须绕到顶行再下来
  assert.ok(astar(grid, start, goal).pathLength >= result.pathLength);
});

test('起点等于终点：路径长度为 0', () => {
  const grid = createGrid(5, 5);
  const cell = { r: 2, c: 2 };
  for (const id of PATHFINDING_ALGORITHM_IDS) {
    const result = findPath(id, grid, cell, cell);
    assert.ok(result.found);
    assert.equal(result.pathLength, 0);
    assert.equal(result.path.length, 1);
    assert.ok(sameCell(result.path[0], cell));
  }
});

test('起点或终点在墙上 / 越界：返回未找到且无步骤', () => {
  const grid = createGrid(5, 5);
  grid.walls[2][2] = 1;
  for (const id of PATHFINDING_ALGORITHM_IDS) {
    assert.equal(findPath(id, grid, { r: 2, c: 2 }, { r: 0, c: 0 }).found, false);
    assert.equal(findPath(id, grid, { r: 0, c: 0 }, { r: 2, c: 2 }).found, false);
    const out = findPath(id, grid, { r: -1, c: 0 }, { r: 0, c: 0 });
    assert.equal(out.found, false);
    assert.equal(out.steps.length, 0);
  }
});

test('DFS 找到的路径合法，但不一定最短', () => {
  const grid = createGrid(12, 12);
  const start = { r: 0, c: 0 };
  const goal = { r: 11, c: 11 };
  const d = dfs(grid, start, goal);
  const b = bfs(grid, start, goal);
  assert.ok(d.found);
  assert.ok(isValidPath(grid, d.path, start, goal));
  assert.ok(d.pathLength >= b.pathLength);
});

test('网格工具函数', () => {
  const grid = createGrid(4, 5);
  assert.equal(grid.rows, 4);
  assert.equal(grid.cols, 5);
  assert.ok(grid.walls.every((row) => row.length === 5 && row.every((v) => v === 0)));
  grid.walls[1][1] = 1;
  assert.ok(isWall(grid, 1, 1));
  assert.ok(isWall(grid, -1, 0));
  assert.ok(!inBounds(grid, 4, 0));
  assert.equal(getNeighbors(grid, { r: 0, c: 0 }).length, 2);
  assert.equal(getNeighbors(grid, { r: 2, c: 2 }).length, 4);
  assert.equal(getNeighbors(grid, { r: 0, c: 1 }).length, 2, '(1,1) 是墙，不应出现在邻居里');
  const copy = cloneGrid(grid);
  copy.walls[0][0] = 1;
  assert.equal(grid.walls[0][0], 0, 'cloneGrid 必须是深拷贝');
  assert.equal(manhattan({ r: 0, c: 0 }, { r: 3, c: 4 }), 7);
  const cleared = clearWalls(grid);
  assert.ok(cleared.walls.flat().every((v) => v === 0));
  assert.equal(cleared.rows, 4);
});

test('createRng 可复现', () => {
  const a = createRng(42);
  const b = createRng(42);
  const seqA = Array.from({ length: 20 }, () => a());
  const seqB = Array.from({ length: 20 }, () => b());
  assert.deepEqual(seqA, seqB);
  assert.ok(seqA.every((v) => v >= 0 && v < 1));
  assert.notDeepEqual(seqA, Array.from({ length: 20 }, () => createRng(43)()));
});

test('递归分割迷宫：起点终点保持空地、可复现、结果连通', () => {
  const base = createGrid(21, 27);
  const start = { r: 0, c: 0 };
  const goal = { r: 20, c: 26 };
  const mazeA = generateMazeRecursiveDivision(base, { rng: createRng(5), start, goal });
  const mazeB = generateMazeRecursiveDivision(base, { rng: createRng(5), start, goal });
  assert.deepEqual(mazeA, mazeB);
  assert.equal(mazeA.walls[start.r][start.c], 0);
  assert.equal(mazeA.walls[goal.r][goal.c], 0);
  assert.equal(base.walls.flat().every((v) => v === 0), true, '不应修改传入网格');
  const result = bfs(mazeA, start, goal);
  assert.ok(result.found, '递归分割迷宫应当连通');
  assert.ok(isValidPath(mazeA, result.path, start, goal));
});

test('随机障碍迷宫：密度大致符合、起点终点为空地', () => {
  const base = createGrid(30, 40);
  const grid = generateRandomObstacles(base, { density: 0.3, rng: createRng(11), start: START, goal: GOAL });
  const walls = grid.walls.flat().filter((v) => v === 1).length;
  const ratio = walls / (grid.rows * grid.cols);
  assert.ok(ratio > 0.2 && ratio < 0.4, `墙占比 ${ratio}`);
  assert.equal(grid.walls[START.r][START.c], 0);
  assert.equal(grid.walls[GOAL.r][GOAL.c], 0);
});

test('generateMaze 分发到正确的实现，未知方式抛错', () => {
  const base = createGrid(9, 9);
  const rng = () => 0.999; // 几乎不生成墙
  const obstacles = generateMaze(base, { method: 'random-obstacles', density: 0.5, rng });
  assert.equal(obstacles.walls.flat().filter((v) => v === 1).length, 0);
  const division = generateMaze(base, { method: 'recursive-division', rng: createRng(2) });
  assert.ok(division.walls.flat().some((v) => v === 1));
  assert.throws(() => generateMaze(base, { method: 'nope' }), /未知的迷宫生成方式/);
});

test('未知寻路算法 id 抛错', () => {
  const grid = createGrid(3, 3);
  assert.throws(() => findPath('bellman-ford', grid, { r: 0, c: 0 }, { r: 2, c: 2 }), /未知的寻路算法/);
});

test('isValidPath：拒绝穿墙、跳格与首尾不符', () => {
  const grid = createGrid(5, 5);
  grid.walls[1][1] = 1;
  const start = { r: 0, c: 0 };
  const goal = { r: 0, c: 2 };
  assert.ok(isValidPath(grid, [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 }], start, goal));
  assert.ok(!isValidPath(grid, [{ r: 0, c: 0 }, { r: 1, c: 1 }, { r: 0, c: 2 }], start, goal));
  assert.ok(!isValidPath(grid, [{ r: 0, c: 0 }, { r: 0, c: 2 }], start, goal));
  assert.ok(!isValidPath(grid, [{ r: 0, c: 1 }, { r: 0, c: 2 }], start, goal));
  assert.ok(!isValidPath(grid, [], start, goal));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SORTING_ALGORITHMS,
  SORTING_ALGORITHM_IDS,
  generateRandomArray,
  generateSteps,
  createPlaybackState,
  applyStep,
  simulate,
  countSteps,
  isValidStep,
  isSorted
} from '../src/algorithms/sorting.js';
import { createRng } from '../src/algorithms/pathfinding.js';

const SIZES = [0, 1, 2, 3, 10, 37, 120, 200];

test('算法元数据完整', () => {
  assert.ok(SORTING_ALGORITHM_IDS.length >= 6);
  for (const id of ['bubble', 'selection', 'insertion', 'quick', 'merge', 'heap']) {
    assert.ok(SORTING_ALGORITHM_IDS.includes(id), `缺少算法 ${id}`);
    const meta = SORTING_ALGORITHMS[id];
    assert.equal(meta.id, id);
    assert.ok(meta.name.length > 0);
    assert.ok(meta.description.length > 10);
    assert.ok(meta.time.avg.length > 0);
    assert.ok(meta.time.worst.length > 0);
    assert.ok(meta.space.length > 0);
    assert.equal(typeof meta.stable, 'boolean');
  }
});

test('每个算法都能把随机数组排好序', () => {
  const rng = createRng(20260101);
  for (const id of SORTING_ALGORITHM_IDS) {
    for (const size of SIZES) {
      const input = generateRandomArray(size, rng);
      const expected = input.slice().sort((a, b) => a - b);
      const steps = generateSteps(id, input);
      const state = simulate(input, steps);
      assert.deepEqual(state.array, expected, `${id} size=${size} 排序结果错误`);
      assert.ok(isSorted(state.array));
    }
  }
});

test('步骤序列合法：索引在界内、类型已知、不修改入参', () => {
  const rng = createRng(7);
  for (const id of SORTING_ALGORITHM_IDS) {
    const input = generateRandomArray(60, rng);
    const snapshot = input.slice();
    const steps = generateSteps(id, input);
    assert.deepEqual(input, snapshot, `${id} 修改了传入的数组`);
    assert.ok(steps.length > 0, `${id} 没有产出步骤`);
    for (const step of steps) {
      assert.ok(isValidStep(step, input.length), `${id} 非法步骤 ${JSON.stringify(step)}`);
    }
    const state = simulate(input, steps);
    assert.ok(state.sorted.every(Boolean), `${id} 结束时没有把所有元素标记为已排序`);
  }
});

test('步骤生成是确定性的', () => {
  const input = [42, 7, 19, 3, 88, 25, 61, 12];
  for (const id of SORTING_ALGORITHM_IDS) {
    assert.deepEqual(generateSteps(id, input), generateSteps(id, input), `${id} 两次生成结果不一致`);
  }
});

test('countSteps 与回放统计一致', () => {
  const input = [5, 4, 3, 2, 1];
  for (const id of SORTING_ALGORITHM_IDS) {
    const steps = generateSteps(id, input);
    const counts = countSteps(steps);
    const state = simulate(input, steps);
    assert.equal(state.comparisons, counts.comparisons);
    assert.equal(state.swaps, counts.swaps);
    assert.equal(state.writes, counts.writes);
    assert.equal(counts.total, steps.length);
  }
});

test('冒泡排序：已有序数组只比较 n-1 次且不交换', () => {
  const input = [1, 2, 3, 4, 5, 6];
  const counts = countSteps(generateSteps('bubble', input));
  assert.equal(counts.comparisons, input.length - 1);
  assert.equal(counts.swaps, 0);
});

test('选择排序：交换次数不超过 n-1', () => {
  const rng = createRng(99);
  const input = generateRandomArray(80, rng);
  const counts = countSteps(generateSteps('selection', input));
  assert.ok(counts.swaps <= input.length - 1);
  assert.equal(counts.writes, 0);
});

test('插入排序：已有序数组不发生写入', () => {
  const input = [1, 2, 3, 4, 5];
  const counts = countSteps(generateSteps('insertion', input));
  assert.equal(counts.writes, 0);
  assert.equal(counts.comparisons, input.length - 1);
});

test('归并排序：通过写入完成合并，结果正确', () => {
  const input = [9, 1, 8, 2, 7, 3, 6, 4, 5];
  const steps = generateSteps('merge', input);
  const counts = countSteps(steps);
  assert.ok(counts.writes > 0);
  assert.equal(counts.swaps, 0);
  assert.deepEqual(simulate(input, steps).array, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
});

test('快速排序：已有序（最坏情况）仍然正确', () => {
  const input = Array.from({ length: 120 }, (_, i) => i);
  const state = simulate(input, generateSteps('quick', input));
  assert.deepEqual(state.array, input);
});

test('堆排序：包含下沉比较与交换', () => {
  const input = [3, 9, 2, 7, 1, 8, 5];
  const counts = countSteps(generateSteps('heap', input));
  assert.ok(counts.comparisons > 0);
  assert.ok(counts.swaps > 0);
});

test('generateRandomArray：规模与值域正确', () => {
  const rng = createRng(3);
  const arr = generateRandomArray(200, rng, 8, 100);
  assert.equal(arr.length, 200);
  assert.ok(arr.every((v) => Number.isInteger(v) && v >= 8 && v <= 100));
  assert.equal(generateRandomArray(0, rng).length, 0);
});

test('isSorted：识别有序与乱序', () => {
  assert.ok(isSorted([]));
  assert.ok(isSorted([1]));
  assert.ok(isSorted([1, 1, 2, 3]));
  assert.ok(!isSorted([2, 1]));
  assert.ok(!isSorted([1, 3, 2]));
});

test('applyStep：未知步骤类型抛错；回放不修改入参', () => {
  const input = [3, 1, 2];
  const state = createPlaybackState(input);
  assert.throws(() => applyStep(state, { type: 'bogus' }), /未知步骤类型/);
  const steps = generateSteps('bubble', input);
  const before = input.slice();
  simulate(input, steps);
  assert.deepEqual(input, before);
});

test('isValidStep：拒绝越界索引与未知类型', () => {
  assert.ok(isValidStep({ type: 'compare', i: 0, j: 1 }, 2));
  assert.ok(!isValidStep({ type: 'compare', i: 0, j: 2 }, 2));
  assert.ok(!isValidStep({ type: 'swap', i: -1, j: 1 }, 2));
  assert.ok(!isValidStep({ type: 'write', i: 0, value: NaN }, 2));
  assert.ok(!isValidStep({ type: 'range', lo: 2, hi: 1 }, 3));
  assert.ok(!isValidStep({ type: 'nope' }, 2));
});

test('未知算法 id 抛错', () => {
  assert.throws(() => generateSteps('radix', [3, 1]), /未知的排序算法/);
});

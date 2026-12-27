/**
 * 排序算法：纯函数，只产出"步骤序列"，不依赖 DOM / Canvas。
 *
 * 步骤类型（step）：
 *   { type: 'compare', i, j }        比较 a[i] 与 a[j]
 *   { type: 'swap',    i, j }        交换 a[i] 与 a[j]
 *   { type: 'write',   i, value }    把 value 写入 a[i]
 *   { type: 'sorted',  i }           a[i] 已就位
 *   { type: 'pivot',   i }           a[i] 是当前枢轴
 *   { type: 'range',   lo, hi }      当前处理的子区间 [lo, hi]
 *
 * 所有算法函数都【不修改】传入的数组，返回新的 steps 数组。
 * 渲染层通过 applyStep() 把步骤回放到一个工作数组上，
 * 因此"生成步骤"与"绘制"完全解耦，便于单元测试。
 */

export const SORTING_ALGORITHMS = {
  bubble: {
    id: 'bubble',
    name: '冒泡排序',
    en: 'Bubble Sort',
    time: { best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)' },
    space: 'O(1)',
    stable: true,
    description:
      '反复比较相邻两项，把较大的一项向右"冒泡"。每一趟结束后，右侧未排序部分的最大值就位。最好情况（已有序）只需一趟扫描。'
  },
  selection: {
    id: 'selection',
    name: '选择排序',
    en: 'Selection Sort',
    time: { best: 'O(n²)', avg: 'O(n²)', worst: 'O(n²)' },
    space: 'O(1)',
    stable: false,
    description:
      '每一趟在未排序区间里线性扫描出最小值，放到已排序区间的末尾。比较次数固定为 n(n-1)/2，交换次数只有 n-1 次。'
  },
  insertion: {
    id: 'insertion',
    name: '插入排序',
    en: 'Insertion Sort',
    time: { best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)' },
    space: 'O(1)',
    stable: true,
    description:
      '像整理扑克牌：从左到右取一张，在左侧有序区间里从右往左找到插入位置，途中把更大的元素逐个右移。对近乎有序的数据非常快。'
  },
  quick: {
    id: 'quick',
    name: '快速排序',
    en: 'Quick Sort',
    time: { best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n²)' },
    space: 'O(log n)',
    stable: false,
    description:
      '选定枢轴，把比它小的元素换到左侧、比它大的换到右侧，枢轴就位后递归处理两侧。平均极快；数组已有序且取末位作枢轴时退化到 O(n²)。'
  },
  merge: {
    id: 'merge',
    name: '归并排序',
    en: 'Merge Sort',
    time: { best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n log n)' },
    space: 'O(n)',
    stable: true,
    description:
      '分治法：先把区间一分为二递归排序，再把两个有序子区间合并。代价稳定在 O(n log n)，但需要 O(n) 额外空间。'
  },
  heap: {
    id: 'heap',
    name: '堆排序',
    en: 'Heap Sort',
    time: { best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n log n)' },
    space: 'O(1)',
    stable: false,
    description:
      '先把数组原地建成大顶堆，再反复把堆顶（最大值）换到末尾并重新下沉。无需额外空间，最坏情况也稳定在 O(n log n)。'
  }
};

export const SORTING_ALGORITHM_IDS = Object.keys(SORTING_ALGORITHMS);

/** 生成一个规模为 size 的随机整数数组（值域 [min, max]）。 */
export function generateRandomArray(size, rng = Math.random, min = 8, max = 100) {
  const out = new Array(size);
  for (let i = 0; i < size; i++) {
    out[i] = min + Math.floor(rng() * (max - min + 1));
  }
  return out;
}

/** 判断数组是否非递减。 */
export function isSorted(arr) {
  for (let i = 1; i < arr.length; i++) {
    if (arr[i - 1] > arr[i]) return false;
  }
  return true;
}

/** 记录器：算法内部通过它产出步骤，同时维护工作数组。 */
function createRecorder(work) {
  const steps = [];
  const sortedFlags = new Array(work.length).fill(false);
  return {
    steps,
    compare(i, j) {
      steps.push({ type: 'compare', i, j });
    },
    swap(i, j) {
      steps.push({ type: 'swap', i, j });
      const t = work[i];
      work[i] = work[j];
      work[j] = t;
    },
    write(i, value) {
      steps.push({ type: 'write', i, value });
      work[i] = value;
    },
    sorted(i) {
      if (sortedFlags[i]) return;
      sortedFlags[i] = true;
      steps.push({ type: 'sorted', i });
    },
    pivot(i) {
      steps.push({ type: 'pivot', i });
    },
    range(lo, hi) {
      steps.push({ type: 'range', lo, hi });
    },
    finish() {
      for (let i = 0; i < work.length; i++) this.sorted(i);
    }
  };
}

/* ------------------------------------------------------------------ */
/* 各种排序算法：输入工作数组 a 与记录器 r，产出步骤                    */
/* ------------------------------------------------------------------ */

function bubbleSort(a, r) {
  const n = a.length;
  for (let i = 0; i < n - 1; i++) {
    let swapped = false;
    for (let j = 0; j < n - 1 - i; j++) {
      r.compare(j, j + 1);
      if (a[j] > a[j + 1]) {
        r.swap(j, j + 1);
        swapped = true;
      }
    }
    r.sorted(n - 1 - i);
    if (!swapped) break;
  }
  r.finish();
}

function selectionSort(a, r) {
  const n = a.length;
  for (let i = 0; i < n - 1; i++) {
    let min = i;
    for (let j = i + 1; j < n; j++) {
      r.compare(min, j);
      if (a[j] < a[min]) min = j;
    }
    if (min !== i) r.swap(i, min);
    r.sorted(i);
  }
  r.finish();
}

function insertionSort(a, r) {
  const n = a.length;
  for (let i = 1; i < n; i++) {
    const key = a[i];
    let j = i - 1;
    while (j >= 0) {
      r.compare(j, j + 1);
      if (a[j] > key) {
        r.write(j + 1, a[j]);
        j--;
      } else {
        break;
      }
    }
    if (j + 1 !== i) r.write(j + 1, key);
  }
  r.finish();
}

function partition(a, r, lo, hi) {
  const pivot = a[hi];
  r.pivot(hi);
  let i = lo;
  for (let j = lo; j < hi; j++) {
    r.compare(j, hi);
    if (a[j] <= pivot) {
      if (i !== j) r.swap(i, j);
      i++;
    }
  }
  if (i !== hi) r.swap(i, hi);
  return i;
}

function quickSortRec(a, r, lo, hi) {
  if (lo > hi) return;
  if (lo === hi) {
    r.sorted(lo);
    return;
  }
  r.range(lo, hi);
  const p = partition(a, r, lo, hi);
  r.sorted(p);
  quickSortRec(a, r, lo, p - 1);
  quickSortRec(a, r, p + 1, hi);
}

function quickSort(a, r) {
  quickSortRec(a, r, 0, a.length - 1);
  r.finish();
}

function merge(a, r, lo, mid, hi) {
  r.range(lo, hi);
  const left = a.slice(lo, mid + 1);
  const right = a.slice(mid + 1, hi + 1);
  let i = 0;
  let j = 0;
  let k = lo;
  while (i < left.length && j < right.length) {
    r.compare(lo + i, mid + 1 + j);
    if (left[i] <= right[j]) {
      r.write(k, left[i]);
      i++;
    } else {
      r.write(k, right[j]);
      j++;
    }
    k++;
  }
  while (i < left.length) {
    r.write(k, left[i]);
    i++;
    k++;
  }
  while (j < right.length) {
    r.write(k, right[j]);
    j++;
    k++;
  }
}

function mergeSortRec(a, r, lo, hi) {
  if (lo >= hi) return;
  const mid = (lo + hi) >> 1;
  mergeSortRec(a, r, lo, mid);
  mergeSortRec(a, r, mid + 1, hi);
  merge(a, r, lo, mid, hi);
}

function mergeSort(a, r) {
  mergeSortRec(a, r, 0, a.length - 1);
  r.finish();
}

function siftDown(a, r, root, size) {
  for (;;) {
    const left = 2 * root + 1;
    const right = 2 * root + 2;
    let largest = root;
    if (left < size) {
      r.compare(left, largest);
      if (a[left] > a[largest]) largest = left;
    }
    if (right < size) {
      r.compare(right, largest);
      if (a[right] > a[largest]) largest = right;
    }
    if (largest === root) return;
    r.swap(root, largest);
    root = largest;
  }
}

function heapSort(a, r) {
  const n = a.length;
  for (let i = (n >> 1) - 1; i >= 0; i--) siftDown(a, r, i, n);
  for (let end = n - 1; end > 0; end--) {
    r.swap(0, end);
    r.sorted(end);
    siftDown(a, r, 0, end);
  }
  r.finish();
}

const IMPLEMENTATIONS = {
  bubble: bubbleSort,
  selection: selectionSort,
  insertion: insertionSort,
  quick: quickSort,
  merge: mergeSort,
  heap: heapSort
};

/**
 * 生成排序步骤序列。
 * @param {string} algorithmId  SORTING_ALGORITHM_IDS 之一
 * @param {number[]} input     原始数组（不会被修改）
 * @returns {object[]} steps
 */
export function generateSteps(algorithmId, input) {
  const impl = IMPLEMENTATIONS[algorithmId];
  if (!impl) throw new Error(`未知的排序算法: ${algorithmId}`);
  const work = Array.from(input);
  const recorder = createRecorder(work);
  impl(work, recorder);
  return recorder.steps;
}

/* ------------------------------------------------------------------ */
/* 回放：把步骤序列应用到状态对象上（渲染层与测试共用）                */
/* ------------------------------------------------------------------ */

/** 创建回放状态。 */
export function createPlaybackState(input) {
  return {
    array: Array.from(input),
    comparisons: 0,
    swaps: 0,
    writes: 0,
    sorted: new Array(input.length).fill(false),
    pivot: -1,
    range: null,
    active: null
  };
}

/** 应用一个步骤，返回更新后的 state（原地修改并返回，便于链式调用）。 */
export function applyStep(state, step) {
  const n = state.array.length;
  switch (step.type) {
    case 'compare':
      state.comparisons++;
      state.active = { i: step.i, j: step.j, kind: 'compare' };
      break;
    case 'swap': {
      state.swaps++;
      const t = state.array[step.i];
      state.array[step.i] = state.array[step.j];
      state.array[step.j] = t;
      state.active = { i: step.i, j: step.j, kind: 'swap' };
      break;
    }
    case 'write':
      state.writes++;
      state.array[step.i] = step.value;
      state.active = { i: step.i, j: step.i, kind: 'write' };
      break;
    case 'sorted':
      if (step.i >= 0 && step.i < n) state.sorted[step.i] = true;
      break;
    case 'pivot':
      state.pivot = step.i;
      break;
    case 'range':
      state.range = { lo: step.lo, hi: step.hi };
      break;
    default:
      throw new Error(`未知步骤类型: ${step.type}`);
  }
  return state;
}

/** 一次性回放全部步骤，返回最终状态。 */
export function simulate(input, steps) {
  const state = createPlaybackState(input);
  for (const step of steps) applyStep(state, step);
  return state;
}

/** 统计步骤序列里的比较 / 交换 / 写入次数。 */
export function countSteps(steps) {
  const counts = { comparisons: 0, swaps: 0, writes: 0, total: steps.length };
  for (const step of steps) {
    if (step.type === 'compare') counts.comparisons++;
    else if (step.type === 'swap') counts.swaps++;
    else if (step.type === 'write') counts.writes++;
  }
  return counts;
}

/** 校验一个步骤在长度为 length 的数组上是否合法（测试与调试用）。 */
export function isValidStep(step, length) {
  const okIndex = (v) => Number.isInteger(v) && v >= 0 && v < length;
  switch (step.type) {
    case 'compare':
    case 'swap':
      return okIndex(step.i) && okIndex(step.j);
    case 'write':
      return okIndex(step.i) && Number.isFinite(step.value);
    case 'sorted':
    case 'pivot':
      return okIndex(step.i);
    case 'range':
      return okIndex(step.lo) && okIndex(step.hi) && step.lo <= step.hi;
    default:
      return false;
  }
}

import {
  SORTING_ALGORITHMS,
  SORTING_ALGORITHM_IDS,
  generateRandomArray,
  generateSteps,
  createPlaybackState,
  applyStep
} from '../algorithms/sorting.js';
import { createSortingRenderer } from '../render/sortingRenderer.js';
import { createPlayer } from './player.js';
import { renderAlgorithmInfo } from './info.js';

/**
 * 排序模式：管理控件与状态，把算法步骤交给播放器，再交给渲染器。
 * 这里不做任何排序逻辑，也不直接画布。
 */
export function createSortingController({ getTheme, onProgress, onToast }) {
  const el = {
    canvas: document.getElementById('sorting-canvas'),
    algorithm: document.getElementById('sort-algorithm'),
    size: document.getElementById('sort-size'),
    sizeValue: document.getElementById('sort-size-value'),
    speed: document.getElementById('sort-speed'),
    speedValue: document.getElementById('sort-speed-value'),
    random: document.getElementById('sort-random'),
    play: document.getElementById('sort-play'),
    step: document.getElementById('sort-step'),
    reset: document.getElementById('sort-reset'),
    comparisons: document.getElementById('sort-comparisons'),
    swaps: document.getElementById('sort-swaps'),
    time: document.getElementById('sort-time'),
    progress: document.getElementById('sort-progress'),
    info: document.getElementById('sort-info')
  };

  const renderer = createSortingRenderer(el.canvas, getTheme);
  let algorithmId = 'bubble';
  let size = Number(el.size.value) || 60;
  let source = [];
  let steps = [];
  let playback = createPlaybackState([]);

  const player = createPlayer({
    onStep(step) {
      applyStep(playback, step);
    },
    onStateChange(snapshot) {
      updateStats(snapshot);
      draw();
    },
    onFinish() {
      updatePlayButton();
      if (onToast) onToast('排序完成');
    }
  });

  function draw() {
    renderer.draw(playback);
  }

  function updatePlayButton() {
    const s = player.state;
    const label = s.playing ? '暂停' : s.done ? '重新开始' : '开始';
    if (el.play.firstChild) el.play.firstChild.nodeValue = `${label} `;
  }

  function updateStats(snapshot) {
    el.comparisons.textContent = String(playback.comparisons);
    el.swaps.textContent = `${playback.swaps} / ${playback.writes}`;
    el.time.textContent = `${Math.round(snapshot.elapsed)} ms`;
    el.progress.textContent = `${snapshot.index} / ${snapshot.total}`;
    if (onProgress) onProgress(snapshot.total ? snapshot.index / snapshot.total : 0);
    updatePlayButton();
  }

  function updateInfo() {
    const meta = SORTING_ALGORITHMS[algorithmId];
    renderAlgorithmInfo(el.info, meta, [
      ['平均时间', meta.time.avg],
      ['最好 / 最坏', `${meta.time.best} / ${meta.time.worst}`],
      ['空间复杂度', meta.space],
      ['稳定性', meta.stable ? '稳定' : '不稳定']
    ]);
  }

  function build() {
    source = generateRandomArray(size);
    steps = generateSteps(algorithmId, source);
    playback = createPlaybackState(source);
    player.load(steps);
  }

  function resetPlayback() {
    playback = createPlaybackState(source);
    player.reset();
  }

  function randomize() {
    build();
    if (onToast) onToast(`已生成 ${size} 个随机数据`);
  }

  function reset() {
    resetPlayback();
  }

  function togglePlay() {
    if (player.state.done) resetPlayback();
    player.toggle();
  }

  function stepOnce() {
    if (player.state.done) return;
    player.stepOnce();
  }

  function bindClick(button, handler) {
    button.addEventListener('click', () => {
      handler();
      button.blur();
    });
  }

  for (const id of SORTING_ALGORITHM_IDS) {
    const meta = SORTING_ALGORITHMS[id];
    const option = document.createElement('option');
    option.value = id;
    option.textContent = `${meta.name} · ${meta.en}`;
    el.algorithm.append(option);
  }
  el.algorithm.value = algorithmId;

  el.algorithm.addEventListener('change', () => {
    algorithmId = el.algorithm.value;
    updateInfo();
    build();
  });

  el.size.addEventListener('input', () => {
    size = Number(el.size.value);
    el.sizeValue.textContent = String(size);
    build();
  });

  el.speed.addEventListener('input', () => {
    el.speedValue.textContent = el.speed.value;
    player.setSpeed(el.speed.value);
  });

  bindClick(el.random, randomize);
  bindClick(el.play, togglePlay);
  bindClick(el.step, stepOnce);
  bindClick(el.reset, reset);

  el.sizeValue.textContent = String(size);
  el.speedValue.textContent = el.speed.value;
  player.setSpeed(el.speed.value);
  updateInfo();
  build();

  return {
    resize() {
      renderer.resize();
      draw();
    },
    draw,
    randomize,
    reset,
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

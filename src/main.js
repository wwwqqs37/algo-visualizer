import { createTheme } from './ui/theme.js';
import { createSortingController } from './ui/sortingController.js';
import { createPathfindingController } from './ui/pathfindingController.js';
import { resolveShortcut } from './ui/shortcuts.js';

/**
 * 入口：装配主题、两个模式的控制器、模式切换与键盘快捷键。
 */

const progressBar = document.getElementById('progress-bar');
const toastEl = document.getElementById('stage-toast');
const hintEl = document.getElementById('stage-hint');
const wrapEl = document.getElementById('canvas-wrap');
const modeButtons = Array.from(document.querySelectorAll('.tab[data-mode]'));
const panels = {
  sorting: document.getElementById('sorting-controls'),
  pathfinding: document.getElementById('pathfinding-controls')
};
const canvases = {
  sorting: document.getElementById('sorting-canvas'),
  pathfinding: document.getElementById('pathfinding-canvas')
};

const HINTS = {
  sorting: '提示：空格 开始 / 暂停，R 重置，N 换一组随机数据，1 / 2 切换模式。',
  pathfinding:
    '提示：在网格上拖拽即可画墙或擦除，绿色是起点、红色是终点，两者都可以拖动；空格开始搜索，N 随机迷宫。'
};

let toastTimer = 0;
function showToast(text) {
  if (!toastEl) return;
  toastEl.textContent = text;
  toastEl.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove('show'), 1800);
}

function setProgress(ratio) {
  if (!progressBar) return;
  const clamped = Math.min(1, Math.max(0, ratio || 0));
  progressBar.style.width = `${(clamped * 100).toFixed(1)}%`;
}

/** 运行时错误直接显示在提示行里，方便定位问题。 */
function reportError(message) {
  if (!hintEl) return;
  hintEl.textContent = `运行时错误：${message}`;
  hintEl.classList.add('error');
}

window.addEventListener(
  'error',
  (event) => {
    reportError(event.message || '未知错误');
  },
  true
);

window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason;
  reportError(reason && reason.message ? reason.message : String(reason));
});

let currentTheme = 'dark';

const sorting = createSortingController({
  getTheme: () => currentTheme,
  onProgress: setProgress,
  onToast: showToast
});

const pathfinding = createPathfindingController({
  getTheme: () => currentTheme,
  onProgress: setProgress,
  onToast: showToast
});

const theme = createTheme(document.getElementById('theme-toggle'), {
  onChange(next) {
    currentTheme = next;
    sorting.draw();
    pathfinding.draw();
  }
});
currentTheme = theme.current;

let mode = 'sorting';

function setMode(next) {
  if (next !== 'sorting' && next !== 'pathfinding') return;
  if (next === mode) return;
  (mode === 'sorting' ? sorting : pathfinding).pause();
  mode = next;
  for (const button of modeButtons) {
    button.setAttribute('aria-selected', String(button.dataset.mode === mode));
  }
  for (const key of ['sorting', 'pathfinding']) {
    panels[key].hidden = key !== mode;
    canvases[key].hidden = key !== mode;
  }
  hintEl.textContent = HINTS[mode];
  setProgress(0);
  (mode === 'sorting' ? sorting : pathfinding).resize();
}

for (const button of modeButtons) {
  button.addEventListener('click', () => {
    setMode(button.dataset.mode);
    button.blur();
  });
}

window.addEventListener('keydown', (event) => {
  const action = resolveShortcut(event);
  if (!action) return;
  const controller = mode === 'sorting' ? sorting : pathfinding;
  if (action === 'toggle') {
    event.preventDefault();
    controller.togglePlay();
  } else if (action === 'reset') {
    event.preventDefault();
    controller.reset();
  } else if (action === 'randomize') {
    event.preventDefault();
    controller.randomize();
  } else if (action === 'mode-sorting') {
    setMode('sorting');
  } else if (action === 'mode-pathfinding') {
    setMode('pathfinding');
  }
});

function handleResize() {
  sorting.resize();
  pathfinding.resize();
}

if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(handleResize).observe(wrapEl);
}
window.addEventListener('resize', handleResize);

hintEl.textContent = HINTS[mode];
handleResize();

// 便于在控制台里调试与自动化验证
window.algoVisualizer = { setMode, sorting, pathfinding, theme };

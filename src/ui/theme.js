/**
 * 主题切换：把选择写进 localStorage，下次打开时恢复。
 */
const STORAGE_KEY = 'algo-visualizer:theme';

function readStored() {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

function writeStored(theme) {
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* 隐私模式下 localStorage 不可用时忽略 */
  }
}

export function createTheme(toggleEl, { onChange } = {}) {
  let theme = readStored() || 'dark';

  function apply(next) {
    theme = next;
    document.documentElement.setAttribute('data-theme', theme);
    if (toggleEl) toggleEl.setAttribute('aria-pressed', String(theme === 'light'));
    if (onChange) onChange(theme);
  }

  if (toggleEl) {
    toggleEl.addEventListener('click', () => {
      const next = theme === 'dark' ? 'light' : 'dark';
      writeStored(next);
      apply(next);
      toggleEl.blur();
    });
  }

  apply(theme);

  return {
    get current() {
      return theme;
    },
    set(next) {
      if (next !== 'dark' && next !== 'light') return;
      writeStored(next);
      apply(next);
    }
  };
}

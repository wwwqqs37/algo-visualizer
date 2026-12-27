/**
 * 键盘快捷键映射：把 keydown 事件翻译成动作名。
 * 纯函数，便于单元测试；真正的执行在 main.js 里。
 *
 * 焦点在 <select> / 文本输入框里时不拦截，避免影响下拉框的类型查找。
 */
export function resolveShortcut(event) {
  if (!event || event.defaultPrevented) return null;
  if (event.ctrlKey || event.metaKey || event.altKey) return null;

  const target = event.target;
  const tag = target && target.tagName;
  if (tag === 'SELECT' || tag === 'TEXTAREA') return null;
  if (tag === 'INPUT' && target.type !== 'range') return null;

  const key = event.key;
  if (key === ' ' || key === 'Spacebar') return 'toggle';
  if (key === 'r' || key === 'R') return 'reset';
  if (key === 'n' || key === 'N') return 'randomize';
  if (key === '1') return 'mode-sorting';
  if (key === '2') return 'mode-pathfinding';
  return null;
}

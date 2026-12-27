/**
 * 画布配色。渲染层只依赖这里，不直接读 CSS 变量，
 * 这样切换主题时重新 draw 一次即可。
 */
export const PALETTES = {
  dark: {
    background: '#0b1120',
    gridLine: '#1b2740',
    axis: '#334155',
    bar: '#64748b',
    barCompare: '#f59e0b',
    barSwap: '#ef4444',
    barSorted: '#22c55e',
    barPivot: '#a855f7',
    rangeBand: 'rgba(56, 189, 248, 0.10)',
    label: '#cbd5e1',
    cell: '#0f172a',
    wall: '#475569',
    frontier: 'rgba(56, 189, 248, 0.55)',
    visited: 'rgba(129, 140, 248, 0.55)',
    path: '#facc15',
    start: '#22c55e',
    goal: '#ef4444',
    marker: '#0b1120'
  },
  light: {
    background: '#ffffff',
    gridLine: '#e2e8f0',
    axis: '#cbd5e1',
    bar: '#94a3b8',
    barCompare: '#d97706',
    barSwap: '#dc2626',
    barSorted: '#16a34a',
    barPivot: '#7c3aed',
    rangeBand: 'rgba(2, 132, 199, 0.10)',
    label: '#334155',
    cell: '#f8fafc',
    wall: '#334155',
    frontier: 'rgba(2, 132, 199, 0.45)',
    visited: 'rgba(99, 102, 241, 0.40)',
    path: '#eab308',
    start: '#16a34a',
    goal: '#dc2626',
    marker: '#ffffff'
  }
};

export function getPalette(theme) {
  return PALETTES[theme] || PALETTES.dark;
}

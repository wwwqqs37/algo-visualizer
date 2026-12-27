import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveShortcut } from '../src/ui/shortcuts.js';

function keyEvent(key, extra = {}) {
  return { key, target: { tagName: 'BODY' }, ...extra };
}

test('快捷键映射到正确的动作', () => {
  assert.equal(resolveShortcut(keyEvent(' ')), 'toggle');
  assert.equal(resolveShortcut(keyEvent('Spacebar')), 'toggle');
  assert.equal(resolveShortcut(keyEvent('r')), 'reset');
  assert.equal(resolveShortcut(keyEvent('R')), 'reset');
  assert.equal(resolveShortcut(keyEvent('n')), 'randomize');
  assert.equal(resolveShortcut(keyEvent('N')), 'randomize');
  assert.equal(resolveShortcut(keyEvent('1')), 'mode-sorting');
  assert.equal(resolveShortcut(keyEvent('2')), 'mode-pathfinding');
});

test('未绑定的按键不产生动作', () => {
  for (const key of ['a', '3', 'Enter', 'ArrowLeft', 'Escape', 'Tab']) {
    assert.equal(resolveShortcut(keyEvent(key)), null, `${key} 不应触发动作`);
  }
  assert.equal(resolveShortcut(null), null);
  assert.equal(resolveShortcut({}), null);
});

test('带修饰键时不拦截', () => {
  assert.equal(resolveShortcut(keyEvent('r', { ctrlKey: true })), null);
  assert.equal(resolveShortcut(keyEvent('n', { metaKey: true })), null);
  assert.equal(resolveShortcut(keyEvent('1', { altKey: true })), null);
});

test('已被处理过的事件不重复响应', () => {
  assert.equal(resolveShortcut(keyEvent(' ', { defaultPrevented: true })), null);
});

test('焦点在下拉框或文本输入框时不拦截', () => {
  assert.equal(resolveShortcut(keyEvent('1', { target: { tagName: 'SELECT' } })), null);
  assert.equal(resolveShortcut(keyEvent('n', { target: { tagName: 'TEXTAREA' } })), null);
  assert.equal(
    resolveShortcut(keyEvent('n', { target: { tagName: 'INPUT', type: 'text' } })),
    null
  );
  assert.equal(
    resolveShortcut(keyEvent(' ', { target: { tagName: 'INPUT', type: 'range' } })),
    'toggle',
    '滑块上按空格仍然应该开始/暂停'
  );
  assert.equal(
    resolveShortcut(keyEvent('2', { target: { tagName: 'BUTTON' } })),
    'mode-pathfinding'
  );
});

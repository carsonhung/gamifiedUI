// Controller support: the button and direction rules, then a pad steering a small page. Run against dist/.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';

import { el, Element, openPage } from './dom.mjs';

const { gamepad, gridNav, holdButton } = await import('../dist/index.js');
const { createPresses, heldActions, nextBox, padBrand, padNames } = await import('../dist/pad-nav.js');

// Rules

test('a held direction repeats after a pause, and other buttons fire once', () => {
  const presses = createPresses();
  const held = new Set(['down', 'confirm']);
  assert.deepEqual(presses(held, 0).pressed, ['down', 'confirm']);
  assert.deepEqual(presses(held, 379), { pressed: [], repeated: [], released: [] });
  assert.deepEqual(presses(held, 380).repeated, ['down']);
  assert.deepEqual(presses(held, 489).repeated, []);
  assert.deepEqual(presses(held, 490).repeated, ['down']);
  assert.deepEqual(presses(new Set(), 500).released, ['down', 'confirm']);
});

test('the stick counts past its push, along its stronger side', () => {
  const held = (x, y) => [...heldActions([], [x, y], 0.55)];
  assert.deepEqual(held(0.3, 0.3), []);
  assert.deepEqual(held(0.9, 0.4), ['right']);
  assert.deepEqual(held(-0.2, -0.8), ['up']);
});

test('swapping trades confirm and back, in the presses and in the names', () => {
  assert.deepEqual([...heldActions([true], [], 0.55)], ['confirm']);
  assert.deepEqual([...heldActions([true], [], 0.55, true)], ['back']);
  assert.equal(padNames('xbox').confirm, 'A');
  assert.equal(padNames('xbox', true).confirm, 'B');
});

test('pads are named by who made them', () => {
  assert.equal(padBrand('Xbox 360 Controller (XInput STANDARD GAMEPAD)'), 'xbox');
  assert.equal(padBrand('Xbox Wireless Controller'), 'xbox');
  assert.equal(padBrand('DualSense Wireless Controller (Vendor: 054c Product: 0ce6)'), 'playstation');
  assert.equal(padBrand('Pro Controller (Vendor: 057e Product: 2009)'), 'nintendo');
});

test('a push prefers what is in line over what is merely near', () => {
  const box = (left, top) => ({ left, top, right: left + 50, bottom: top + 20 });
  const from = box(100, 100);
  assert.equal(nextBox(from, [box(180, 150), box(240, 100)], 'right'), 1);
  assert.equal(nextBox(from, [box(0, 100)], 'right'), -1);
});

test('a box that only touches the line does not beat the one on it', () => {
  const [score, level] = [{ left: 316, top: 812, right: 492, bottom: 856 }, { left: 316, top: 860, right: 492, bottom: 904 }];
  const beside = { left: 492, top: 852, right: 536, bottom: 896 };
  assert.equal(nextBox(score, [beside, level], 'down'), 1);
});

// A page

let pad;
let now;
let frames;
let body;
let handle;
let windowEvents;

/** Holds the given buttons for one frame. */
function hold(...buttons) {
  pad.buttons = Array.from({ length: 16 }, (_, i) => ({ pressed: buttons.includes(i) }));
  now += 16;
  const due = frames;
  frames = [];
  due.forEach((callback) => callback(now));
}
const tap = (...buttons) => {
  hold(...buttons);
  hold();
};
const [A, B, RB, UP, DOWN, LEFT, RIGHT] = [0, 1, 5, 12, 13, 14, 15];

beforeEach(() => {
  body = openPage();
  pad = { id: 'Xbox', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: [] };
  now = 1000;
  frames = [];
  windowEvents = new Element('window');
  document.hasFocus = () => true;
  document.scrollingElement = { scrollBy: (options) => (document.scrolled = options.top) };
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { getGamepads: () => [null, pad] } });
  Object.assign(globalThis, {
    innerHeight: 600,
    addEventListener: (...args) => windowEvents.addEventListener(...args),
    removeEventListener: (type, listener) => (windowEvents.listeners = windowEvents.listeners.filter((l) => l.listener !== listener)),
    requestAnimationFrame: (callback) => frames.push(callback),
    cancelAnimationFrame: () => (frames = []),
    KeyboardEvent: class {
      constructor(type, { key }) { Object.assign(this, { type, key }); }
    },
  });
});
afterEach(() => handle?.destroy());

function place(node, ...rect) {
  node.rect = [...rect, 80, 20];
  return node;
}
/** Two buttons side by side and one below. */
function buttons() {
  const made = [place(el('button'), 0, 0), place(el('button', { class: 'gx-btn-primary' }), 100, 0), place(el('button'), 0, 50)];
  body.append(...made);
  return made;
}
const focused = () => document.activeElement;

test('the first press only shows the focus, on the primary button; the next ones move and press', () => {
  const [left, primary, below] = buttons();
  const clicks = [];
  [left, primary, below].forEach((node, i) => node.addEventListener('click', () => clicks.push(i)));
  handle = gamepad();
  tap(A);
  assert.equal(focused(), primary);
  assert.deepEqual(clicks, []);
  tap(LEFT);
  assert.equal(focused(), left);
  tap(DOWN);
  assert.equal(focused(), below);
  tap(A);
  assert.deepEqual(clicks, [2]);
  tap(DOWN);
  assert.ok(document.scrolled > 0, 'nothing below: the page scrolls');
});

test('hidden, disabled and inert controls are passed over', () => {
  const [left, primary, below] = buttons();
  handle = gamepad();
  tap(A);
  below.rect = null;
  left.disabled = true;
  tap(LEFT);
  assert.equal(focused(), primary, 'hidden and disabled');
  left.disabled = false;
  left.setAttribute('inert', '');
  tap(LEFT);
  assert.equal(focused(), primary, 'inert');
  left.removeAttribute('inert');
  tap(LEFT);
  assert.equal(focused(), left);
});

test('the brand is on <html> while the pad is in use, and the mouse or keyboard takes over', () => {
  buttons();
  const changes = [];
  handle = gamepad({ onChange: (names) => changes.push(names?.confirm ?? null) });
  tap(A);
  assert.equal(document.documentElement.getAttribute('data-gx-pad'), 'xbox');
  windowEvents.fire('keydown', { key: 'Enter', isTrusted: false });
  windowEvents.fire('pointermove', { isTrusted: true, screenX: 10, screenY: 10 });
  windowEvents.fire('pointermove', { isTrusted: true, screenX: 12, screenY: 10 });
  assert.ok(handle.names, 'its own keys and a knocked desk do not count');
  windowEvents.fire('pointermove', { isTrusted: true, screenX: 40, screenY: 10 });
  assert.equal(handle.names, null);
  assert.equal(document.documentElement.hasAttribute('data-gx-pad'), false);
  tap(A);
  windowEvents.fire('keydown', { key: 'Tab', isTrusted: true });
  assert.deepEqual(changes, ['A', null, 'A', null]);
});

test('back closes the dialog on top unless it refuses, and a button still held is not for the page behind', () => {
  const [, primary] = buttons();
  const dialog = el('dialog');
  const inside = place(el('button'), 0, 0);
  dialog.append(inside);
  body.append(dialog);
  let stays = true;
  dialog.addEventListener('cancel', (e) => stays && e.preventDefault());
  let isDown = 0;
  body.addEventListener('keydown', (e) => e.key === 'ArrowDown' && isDown++);
  handle = gamepad();
  tap(A);
  dialog.showModal();
  tap(DOWN);
  assert.equal(focused(), inside);
  tap(B);
  assert.equal(dialog.open, true);
  stays = false;
  isDown = 0;
  hold(DOWN);
  hold(DOWN, B);
  assert.equal(dialog.open, false);
  now += 1000;
  hold(DOWN);
  assert.equal(isDown, 1);
  hold();
  assert.notEqual(focused(), inside);
  assert.ok(primary.isConnected);
});

test('left and right change a list, skipping disabled choices, and leave it at its end', () => {
  const list = place(el('select'), 0, 0);
  list.options = [{}, { disabled: true }, {}];
  list.selectedIndex = 0;
  const next = place(el('button'), 200, 0);
  body.append(list, next);
  let changes = 0;
  list.addEventListener('change', () => changes++);
  handle = gamepad({ first: ['select'] });
  tap(A);
  tap(RIGHT);
  assert.deepEqual([list.selectedIndex, changes, focused()], [2, 1, list]);
  tap(RIGHT);
  assert.deepEqual([list.selectedIndex, changes, focused()], [2, 1, next]);
});

test('the shoulders turn the tabs', () => {
  const list = el('div', { role: 'tablist' });
  const tabs = [0, 100, 200].map((x, i) => place(el('button', { role: 'tab', 'aria-selected': String(i === 2), tabindex: i === 2 ? '0' : '-1' }), x, 0));
  list.append(...tabs);
  body.append(list);
  const clicks = [];
  tabs.forEach((tab, i) => tab.addEventListener('click', () => clicks.push(i)));
  handle = gamepad();
  tap(A);
  tap(RB);
  assert.deepEqual(clicks, [0]);
  assert.equal(focused(), tabs[0]);
});

test('confirm works a holdButton for as long as it is down', () => {
  const button = place(el('button'), 0, 0);
  body.append(button);
  const log = [];
  const held = holdButton(button, { onPress: () => log.push('press'), onRelease: () => log.push('release') });
  handle = gamepad();
  tap(A);
  hold(A);
  hold(A);
  assert.deepEqual(log, ['press']);
  hold();
  assert.deepEqual(log, ['press', 'release']);
  held.destroy();
});

test('onPress can take a press, and with a null root the focus is left alone', () => {
  const [, primary] = buttons();
  const seen = [];
  let isWalking = true;
  handle = gamepad({
    root: (found) => (isWalking ? null : found),
    onPress: (action) => void seen.push(action),
    onRelease: (action) => seen.push(`-${action}`),
  });
  hold(UP);
  assert.equal(handle.isHeld('up'), true);
  hold();
  assert.deepEqual(seen, ['up', '-up']);
  assert.equal(focused(), body);
  isWalking = false;
  tap(A);
  assert.equal(focused(), primary);
});

test('a redraw keeps the focus near where it was', () => {
  const [, , below] = buttons();
  handle = gamepad();
  tap(A);
  tap(LEFT);
  tap(DOWN);
  assert.equal(focused(), below);
  body.replaceChildren();
  const copies = buttons();
  hold();
  assert.equal(focused(), copies[2]);
});

test('what an open panel covers is passed over', () => {
  const panel = el('div', { class: 'panel' });
  const [first, second] = [place(el('button'), 0, 0), place(el('button'), 0, 60)];
  panel.append(first, second);
  const under = place(el('button'), 0, 30);
  body.append(panel, under);
  globalThis.getComputedStyle = (node) => ({ direction: 'ltr', overflowY: 'visible', position: node === panel ? 'absolute' : 'static' });
  document.elementFromPoint = () => panel;
  handle = gamepad();
  tap(A);
  assert.equal(focused(), first);
  tap(DOWN);
  assert.equal(focused(), second);
});

test('a pad can leave a gridNav grid at its edge', () => {
  const grid = el('div');
  grid.append(place(el('button', { class: 'gx-slot' }), 0, 0), place(el('button', { class: 'gx-slot' }), 100, 0));
  const beside = place(el('button'), 300, 0);
  body.append(grid, beside);
  globalThis.getComputedStyle = () => ({ direction: 'ltr', gridTemplateColumns: '80px 80px', overflowY: 'visible' });
  const nav = gridNav(grid, { selector: '.gx-slot' });
  grid.children.forEach((cell) => cell.setAttribute('tabindex', '0'));
  nav.focus(1);
  handle = gamepad();
  tap(A);
  tap(RIGHT);
  assert.equal(focused(), beside);
});

test('unplugging or destroying it lets go of everything', () => {
  buttons();
  const released = [];
  handle = gamepad({ onRelease: (action) => released.push(action) });
  tap(A);
  hold(UP);
  pad.connected = false;
  hold(UP);
  assert.deepEqual(released, ['up']);
  assert.equal(handle.names, null);
  assert.equal(frames.length, 0, 'stops polling');
  pad.connected = true;
  windowEvents.fire('gamepadconnected');
  tap(A);
  handle.destroy();
  assert.equal(windowEvents.listeners.length, 0);
  assert.equal(document.documentElement.hasAttribute('data-gx-pad'), false);
});

test('a panel the page focused gives way to the controls in it', () => {
  const panel = place(el('section', { tabindex: '-1' }), 0, 0);
  const [first, second] = [place(el('button'), 0, 0), place(el('button'), 0, 60)];
  panel.append(first, second);
  body.append(panel);
  handle = gamepad();
  tap(A);
  assert.equal(focused(), first);
  panel.focus();
  tap(DOWN);
  assert.equal(focused(), second);
});

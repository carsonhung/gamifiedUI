// Runs against dist/ with a few hand-made DOM stand-ins, so the package keeps zero test dependencies.
import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';

class FakeElement extends EventTarget {
  dataset = {};
  attributes = new Map();
  children = [];
  parent = null;
  textContent = '';
  offsetWidth = 0;
  style = { values: new Map(), setProperty: (name, value) => this.style.values.set(name, value) };

  setAttribute(name, value) {
    this.attributes.set(name, value);
  }
  getAttribute(name) {
    return this.attributes.get(name) ?? null;
  }
  removeAttribute(name) {
    this.attributes.delete(name);
  }
  append(...nodes) {
    for (const node of nodes) {
      node.parent = this;
      this.children.push(node);
    }
  }
  remove() {
    if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this);
    this.parent = null;
  }
  get firstElementChild() {
    return this.children[0] ?? null;
  }
  closest() {
    return null;
  }
  querySelector() {
    return null;
  }
}

let isReduced = false;
globalThis.window = globalThis;
globalThis.matchMedia = () => ({ matches: isReduced });
globalThis.document = { createElement: () => new FakeElement(), documentElement: new FakeElement() };

const { autoAdvanceMs, cooldown, dropzone, fitWidthZoom, formatBytes, formatDuration, graphemes, isCoolingDown, matchesAccept, rollNumber, timer, toast, typewriter, zoomAround } =
  await import('../dist/index.js');

let now = 0;
performance.now = () => now;
/** Moves the mocked timers and the clock together, in steps small enough for every interval. */
function advance(ms) {
  for (let t = 0; t < ms; t += 10) {
    now += 10;
    mock.timers.tick(10);
  }
}

beforeEach(() => {
  isReduced = false;
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
});

test('toast dismisses after its duration', () => {
  const stack = new FakeElement();
  const { element } = toast({ title: 'Saved', duration: 1000, stack });
  advance(990);
  assert.equal(element.dataset.leaving, undefined);
  advance(20);
  assert.equal(element.dataset.leaving, '');
});

test('toast stays while focused even after the pointer leaves', () => {
  const { element } = toast({ title: 'Saved', duration: 1000, stack: new FakeElement() });
  element.dispatchEvent(new Event('pointerenter'));
  element.dispatchEvent(new Event('focusin'));
  element.dispatchEvent(new Event('pointerleave'));
  advance(5000);
  assert.equal(element.dataset.leaving, undefined);
  element.dispatchEvent(new Event('focusout'));
  advance(1010);
  assert.equal(element.dataset.leaving, '');
});

test('toast leaves no older timeout behind when hover and focus both end', () => {
  const { element } = toast({ title: 'Saved', duration: 1000, stack: new FakeElement() });
  element.dispatchEvent(new Event('pointerleave'));
  advance(500);
  element.dispatchEvent(new Event('focusout'));
  advance(500);
  element.dispatchEvent(new Event('pointerenter'));
  advance(5000);
  assert.equal(element.dataset.leaving, undefined);
});

test('rollNumber: a second roll takes over and both promises resolve', async () => {
  const el = new FakeElement();
  el.textContent = '0';
  const first = rollNumber(el, 100);
  advance(230);
  const midway = Number(el.textContent);
  assert.ok(midway > 0 && midway < 100);
  const second = rollNumber(el, 10);
  let last = midway;
  for (let i = 0; i < 100; i++) {
    advance(10);
    const shown = Number(el.textContent);
    assert.ok(shown <= last, `went back up from ${last} to ${shown}`);
    last = shown;
  }
  await Promise.all([first, second]);
  assert.equal(el.textContent, '10');
});

test('cooldown: a restart is not ended by the first one', () => {
  const button = new FakeElement();
  let readyCount = 0;
  const onReady = () => readyCount++;
  const first = cooldown(button, 2, { onReady });
  advance(1500);
  cooldown(button, 2, { onReady });
  first.cancel();
  advance(1000);
  assert.equal(isCoolingDown(button), true);
  advance(1200);
  assert.equal(isCoolingDown(button), false);
  assert.equal(readyCount, 1);
});

test('typewriter types by grapheme, and shows the line at once under reduced motion', () => {
  const el = new FakeElement();
  const typed = typewriter(el, 'a👩‍🍳b', { charsPerSecond: 10 });
  advance(200);
  assert.equal(el.textContent, 'a👩‍🍳');
  typed.skip();
  assert.equal(typed.done, true);
  isReduced = true;
  typewriter(el, 'Hello');
  assert.equal(el.textContent, 'Hello');
});

test('timer: pausing after time ran out, before the next tick, still reports done once', () => {
  globalThis.HTMLTimeElement ??= class {};
  let doneCount = 0;
  const handle = timer(new FakeElement(), 1, { onDone: () => doneCount++, autoStart: true });
  advance(500);
  handle.pause();
  assert.equal(doneCount, 0);
  handle.start();
  now += 600;
  handle.pause();
  handle.pause();
  handle.start();
  advance(1000);
  assert.equal(doneCount, 1);
});

test('timer: pausing from a callback on the last tick reports done once', () => {
  let doneCount = 0;
  const handle = timer(new FakeElement(), 1, {
    onDone: () => doneCount++,
    onStateChange: (state) => state === 'done' && handle.pause(),
  });
  handle.start();
  advance(2000);
  assert.equal(doneCount, 1);
});

test('dropzone: a disabled zone claims the drop but takes no files', () => {
  const zone = new FakeElement();
  const input = Object.assign(new FakeElement(), { disabled: true, accept: '', multiple: true });
  const taken = [];
  dropzone(zone, { input, onFiles: (files) => taken.push(...files) });
  const send = (type) => {
    const event = new Event(type, { cancelable: true });
    event.dataTransfer = { types: ['Files'], files: [{ name: 'a.png', type: 'image/png', size: 1 }], dropEffect: '' };
    zone.dispatchEvent(event);
    return event;
  };
  assert.equal(send('dragover').dataTransfer.dropEffect, 'none');
  assert.equal(send('drop').defaultPrevented, true);
  assert.equal(taken.length, 0);
  input.disabled = false;
  assert.equal(send('dragover').dataTransfer.dropEffect, 'copy');
  send('drop');
  assert.equal(taken.length, 1);
});

test('matchesAccept follows the accept attribute', () => {
  const png = { name: 'Hero.PNG', type: 'image/png' };
  assert.equal(matchesAccept(png, 'image/*'), true);
  assert.equal(matchesAccept(png, '.png, .jpg'), true);
  assert.equal(matchesAccept(png, 'application/json'), false);
  assert.equal(matchesAccept(png, '*/*'), true);
  assert.equal(matchesAccept(png, ''), true);
});

test('formatting and geometry helpers', () => {
  assert.equal(formatDuration(90), '01:30');
  assert.equal(formatDuration(3725), '1:02:05');
  assert.equal(formatBytes(1536, 'en'), '1.5 KB');
  assert.equal(graphemes('蛋仔').length, 2);
  assert.ok(autoAdvanceMs('蛋'.repeat(500)) <= 8000);
  assert.equal(fitWidthZoom(800, 1000, { min: 0.5, max: 2, step: 0.25 }), 0.75);
  assert.deepEqual(zoomAround({ left: 0, top: 0 }, { left: 100, top: 50 }, 1, 2), { left: 100, top: 50 });
});

// Runs against dist/ with a small Web Audio stand-in, so the package keeps zero test dependencies.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';

const { createMusic, createSfx, createVoice } = await import('../dist/index.js');

let contexts = [];

class FakeNode {
  gain = new FakeParam();
  frequency = new FakeParam();
  target = null;
  connect(target) {
    this.target = target;
    return target;
  }
  disconnect() {
    this.target = null;
  }
  stop() {}
}

class FakeParam {
  value = 0;
  setValueAtTime() {}
  linearRampToValueAtTime() {}
  exponentialRampToValueAtTime() {}
  cancelScheduledValues() {}
}

class FakeAudioContext {
  currentTime = 0;
  sampleRate = 100;
  state = 'running';
  destination = { isSpeaker: true };
  sources = [];
  isClosed = false;

  constructor() {
    contexts.push(this);
  }
  createGain() {
    return new FakeNode();
  }
  createBiquadFilter() {
    return new FakeNode();
  }
  createOscillator() {
    const node = new FakeNode();
    node.start = () => this.sources.push(node);
    return node;
  }
  createBufferSource() {
    return this.createOscillator();
  }
  createBuffer() {
    return { getChannelData: () => new Float32Array(10) };
  }
  async resume() {
    this.state = 'running';
  }
  async close() {
    this.isClosed = true;
  }
  /** Sources that still have a path to the speakers. */
  get audible() {
    return this.sources.filter((source) => {
      let node = source;
      while (node && !node.isSpeaker) node = node.target;
      return Boolean(node);
    }).length;
  }
}

function openPage() {
  const win = new EventTarget();
  for (const name of ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval']) {
    win[name] = (...args) => globalThis[name](...args);
  }
  globalThis.window = win;
  globalThis.document = Object.assign(new EventTarget(), { hidden: false });
}

const setHidden = (hidden) => {
  document.hidden = hidden;
  document.dispatchEvent(new Event('visibilitychange'));
};

beforeEach(() => {
  contexts = [];
  globalThis.AudioContext = FakeAudioContext;
  mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  openPage();
});

afterEach(() => mock.timers.reset());

/** One very short note, so a single tick plays the whole fanfare. */
const FANFARE = { bpm: 6000, lead: 'C5', isLoop: false };

function startFanfare() {
  const music = createMusic();
  music.define('win', FANFARE);
  window.dispatchEvent(new Event('pointerdown'));
  music.play('win');
  return { music, notes: () => contexts[0].sources.length };
}

test('everything can be created and called on a server', () => {
  delete globalThis.window;
  delete globalThis.document;
  delete globalThis.AudioContext;
  const music = createMusic();
  music.define('win', FANFARE);
  music.play('win');
  music.muted = true;
  music.volume = 0.2;
  music.destroy();
  createSfx().play('click');
  createVoice().say('Hello');
});

test('a fanfare plays once, and again only with restart', () => {
  const { music, notes } = startFanfare();
  assert.equal(notes(), 1);
  music.play('win');
  assert.equal(notes(), 1);
  music.play('win', { restart: true });
  assert.equal(notes(), 2);
  music.play(null);
  music.play('win');
  assert.equal(notes(), 3);
});

test('a finished fanfare does not replay after hiding the tab or muting', () => {
  const { music, notes } = startFanfare();
  setHidden(true);
  setHidden(false);
  music.muted = true;
  music.muted = false;
  assert.equal(notes(), 1);
});

test('looped music picks up again when the tab is shown', () => {
  const music = createMusic();
  music.define('town', { bpm: 120, lead: 'C5 - - -' });
  music.play('town');
  window.dispatchEvent(new Event('keydown'));
  assert.equal(contexts[0].sources.length, 1);
  setHidden(true);
  setHidden(false);
  assert.equal(contexts[0].sources.length, 2);
});

test('music.destroy() closes the audio and stops listening', () => {
  const { music } = startFanfare();
  music.destroy();
  mock.timers.tick(1000);
  assert.equal(contexts[0].isClosed, true);
  window.dispatchEvent(new Event('keydown'));
  window.dispatchEvent(new Event('pointerdown'));
  setHidden(false);
  music.play('win', { restart: true });
  assert.equal(contexts.length, 1);
});

test('muting or cancelling a voice silences the blips still to come', () => {
  const voice = createVoice();
  voice.blips('hello');
  assert.equal(contexts[0].audible, 5);
  voice.muted = true;
  assert.equal(contexts[0].audible, 0);
  voice.muted = false;
  voice.blips('hi');
  assert.equal(contexts[0].audible, 2);
  voice.cancel();
  assert.equal(contexts[0].audible, 0);
});

test('blips resume a suspended context without playing the ones that piled up', () => {
  const voice = createVoice();
  voice.blips('a');
  contexts[0].state = 'suspended';
  voice.blips('bcd');
  assert.equal(contexts[0].state, 'running');
  assert.equal(contexts[0].audible, 3);
});

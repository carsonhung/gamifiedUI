// Calendar, time picker, dropdown and tooltip behaviour, run against dist/.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';

import { el, openPage } from './dom.mjs';

const { calendar, datePicker, dropdown, formatTime, parseISODate, parseTime, timeList, timePicker, timeRange, toISODate, tooltips } =
  await import('../dist/index.js');

const day = (text) => parseISODate(text);
let body;

beforeEach(() => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: new Date(2026, 4, 20, 9, 40) });
  body = openPage();
});
afterEach(() => mock.timers.reset());

function mount(options) {
  const root = el('div');
  body.append(root);
  const cal = calendar(root, { firstDay: 1, ...options });
  const button = (iso) => root.querySelector(`[data-date="${iso}"]`);
  return { root, cal, button, focused: () => document.activeElement.dataset.date, press: (key, props) => document.activeElement.press(key, props) };
}

// Dates

test('ISO dates are local and reject impossible days', () => {
  assert.equal(toISODate(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  assert.equal(toISODate(day('2028-02-29')), '2028-02-29');
  for (const bad of ['2026-02-29', '2026-13-01', '2026-1-5', 'soon', '']) assert.equal(day(bad), null, bad);
});

test('calendar: draws six weeks from the first weekday, with today and outside days marked', () => {
  const { root, button } = mount();
  const days = root.querySelectorAll('.gx-day');
  assert.equal(days.length, 42);
  assert.equal(days[0].dataset.date, '2026-04-27');
  assert.equal(days[0].dataset.outside, '');
  assert.equal(button('2026-05-20').getAttribute('aria-current'), 'date');
  assert.equal(root.querySelector('.gx-calendar-title').textContent, 'May 2026');
  assert.deepEqual(days.filter((d) => d.tabIndex === 0).map((d) => d.dataset.date), ['2026-05-20']);
});

test('calendar: the week starts on the locale\'s first day', () => {
  const first = (locale) => {
    const root = el('div');
    calendar(root, { locale });
    return root.querySelector('th').textContent;
  };
  assert.equal(first('en-US'), 'Sun');
  assert.equal(first('en-GB'), 'Mon');
});

test('calendar: keys move the focus across weeks, months and years', () => {
  const { cal, focused, press } = mount({ value: day('2026-01-31') });
  cal.focus();
  const steps = [
    ['ArrowRight', {}, '2026-02-01'],
    ['ArrowLeft', {}, '2026-01-31'],
    ['PageDown', {}, '2026-02-28'],
    ['ArrowDown', {}, '2026-03-07'],
    ['ArrowUp', {}, '2026-02-28'],
    ['Home', {}, '2026-02-23'],
    ['End', {}, '2026-03-01'],
    ['PageUp', { shiftKey: true }, '2025-03-01'],
  ];
  for (const [key, props, expected] of steps) {
    assert.equal(press(key, props).defaultPrevented, true);
    assert.equal(focused(), expected, key);
  }
  assert.equal(press('a').defaultPrevented, false);
});

test('calendar: left and right swap in right-to-left pages', () => {
  body.setAttribute('dir', 'rtl');
  const { cal, focused, press } = mount({ value: day('2026-05-10') });
  cal.focus();
  press('ArrowLeft');
  assert.equal(focused(), '2026-05-11');
});

test('calendar: picking a day selects it, and blocked days are ignored', () => {
  const picked = [];
  const { cal, button, root } = mount({
    min: day('2026-05-05'),
    max: day('2026-05-25'),
    isDisabled: (d) => d.getDay() === 0,
    onSelect: (d) => picked.push(toISODate(d)),
  });
  for (const iso of ['2026-05-04', '2026-05-26', '2026-05-10', '2026-05-12']) button(iso).click();
  assert.deepEqual(picked, ['2026-05-12']);
  assert.equal(toISODate(cal.value), '2026-05-12');
  assert.equal(button('2026-05-12').getAttribute('aria-pressed'), 'true');
  assert.deepEqual(root.querySelectorAll('.gx-calendar-nav').map((b) => b.disabled), [true, true]);
});

test('calendar: keys stop at min and max', () => {
  const { cal, focused, press } = mount({ value: day('2026-05-24'), max: day('2026-05-25') });
  cal.focus();
  press('ArrowDown');
  assert.equal(focused(), '2026-05-25');
});

test('calendar: a range previews, completes, and restarts when the second pick is earlier', () => {
  const ranges = [];
  const { cal, button } = mount({
    mode: 'range',
    onRangeSelect: ({ start, end }) => ranges.push(`${toISODate(start)}/${toISODate(end)}`),
  });
  button('2026-05-12').click();
  button('2026-05-14').fire('pointerover');
  assert.equal(button('2026-05-13').dataset.range, 'preview');
  button('2026-05-10').click();
  assert.deepEqual(ranges, []);
  button('2026-05-12').click();
  assert.deepEqual(ranges, ['2026-05-10/2026-05-12']);
  assert.deepEqual(['10', '11', '12', '13'].map((d) => button(`2026-05-${d}`).dataset.range), ['start', 'middle', 'end', undefined]);
  button('2026-05-20').click();
  assert.equal(cal.range.end, null);
});

test('calendar: destroy stops everything and empties the root', () => {
  const { cal, root } = mount();
  cal.destroy();
  assert.equal(root.children.length, 0);
});

// Date and time fields

function picker(create, options = {}, texts = ['']) {
  const [input, endInput] = texts.map((text) => Object.assign(el('input'), { value: text }));
  const toggle = el('button', { 'aria-label': 'Open' });
  const panel = el('div');
  body.append(input, toggle, panel);
  const changes = [];
  const inputs = [];
  input.addEventListener('input', () => inputs.push(input.value));
  const handle = create(input, toggle, panel, { ...options, ...(endInput ? { endInput } : {}), onChange: (v) => changes.push(v) });
  return { input, endInput, toggle, panel, handle, changes, inputs };
}

test('datePicker: opens on the typed date, fills the field and returns focus', () => {
  const { input, toggle, panel, handle, changes, inputs } = picker(datePicker);
  input.value = '2026-07-04';
  input.fire('change');
  toggle.focus();
  toggle.click();
  assert.equal(toggle.getAttribute('aria-expanded'), 'true');
  assert.equal(document.activeElement.dataset.date, '2026-07-04');
  panel.querySelector('[data-date="2026-07-08"]').click();
  assert.equal(input.value, '2026-07-08');
  assert.deepEqual(inputs, ['2026-07-08']);
  assert.equal(toISODate(changes[0]), '2026-07-08');
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  assert.equal(document.activeElement, toggle);
  input.value = 'nonsense';
  input.fire('change');
  assert.equal(handle.calendar.value, null);
});

test('datePicker: a starting value fills an empty field but never replaces typed text', () => {
  const empty = picker(datePicker, { value: day('2026-06-01') });
  assert.equal(empty.input.value, '2026-06-01');
  assert.equal(toISODate(empty.handle.calendar.value), '2026-06-01');
  assert.equal(empty.inputs.length, 0);
  const typed = picker(datePicker, { value: day('2026-06-01') }, ['2026-06-09']);
  assert.equal(typed.input.value, '2026-06-09');
  assert.equal(toISODate(typed.handle.calendar.value), '2026-06-09');
});

test('datePicker: a range uses one field or two', () => {
  const range = { start: day('2026-05-02'), end: day('2026-05-04') };
  assert.equal(picker(datePicker, { mode: 'range', range }).input.value, '2026-05-02 – 2026-05-04');
  const two = picker(datePicker, { mode: 'range', range }, ['', '']);
  assert.deepEqual([two.input.value, two.endInput.value], ['2026-05-02', '2026-05-04']);
  two.panel.querySelector('[data-date="2026-05-10"]').click();
  two.panel.querySelector('[data-date="2026-05-12"]').click();
  assert.deepEqual([two.input.value, two.endInput.value], ['2026-05-10', '2026-05-12']);
  assert.equal(two.changes.length, 1);
});

// Times

test('times parse, format and count through midnight', () => {
  const cases = { '9:30': 570, '0930': 570, '9:30 pm': 1290, '12:00 am': 0, '12:15 p.m.': 735, '24:00': null, '9:60': null, '13:00 pm': null, noon: null };
  for (const [text, minutes] of Object.entries(cases)) assert.equal(parseTime(text), minutes, text);
  assert.equal(formatTime(-30), '23:30');
  assert.deepEqual(timeRange('22:00', '06:00'), { start: '22:00', end: '06:00', minutes: 480, isOvernight: true });
  assert.throws(() => timeRange('22:00', 'late'), /late/);
});

function mountTimes(options) {
  const root = el('div');
  body.append(root);
  const list = timeList(root, options);
  return { root, list, option: (time) => root.querySelector(`[data-time="${time}"]`), focused: () => document.activeElement.dataset.time, press: (key) => document.activeElement.press(key) };
}

test('timeList: starts near the current time, and keys and digits move the focus', () => {
  const { list, focused, press } = mountTimes({ step: 15 });
  list.focus();
  assert.equal(focused(), '09:45');
  for (const [key, expected] of [['ArrowDown', '10:00'], ['ArrowUp', '09:45'], ['PageDown', '10:45'], ['PageUp', '09:45'], ['End', '23:45'], ['ArrowDown', '23:45'], ['Home', '00:00']]) {
    press(key);
    assert.equal(focused(), expected, key);
  }
  for (const digit of '930') press(digit);
  assert.equal(focused(), '09:30');
});

test('timeList: Enter picks, and blocked times are ignored', () => {
  const picked = [];
  const { list, option, press } = mountTimes({ min: '08:00', max: '18:00', isDisabled: (t) => t === '12:00', onSelect: (t) => picked.push(t) });
  for (const time of ['07:30', '12:00', '18:30']) option(time).click();
  assert.deepEqual(picked, []);
  option('09:00').focus();
  press('Enter');
  assert.deepEqual(picked, ['09:00']);
  assert.equal(list.value, '09:00');
  assert.equal(option('09:00').getAttribute('aria-selected'), 'true');
  assert.throws(() => timeList(el('div'), { step: 0 }), /step/);
});

test('timeList: an overnight range tags the next day; without it an earlier pick restarts', () => {
  const ranges = [];
  const night = mountTimes({ mode: 'range', onRangeSelect: (r) => ranges.push(r) });
  night.option('22:00').click();
  night.option('06:00').click();
  assert.equal(ranges[0].minutes, 480);
  assert.equal(night.option('23:00').dataset.range, 'middle');
  assert.equal(night.option('06:00').getAttribute('aria-label'), '06:00, next day');
  assert.match(night.root.querySelector('.gx-time-summary').textContent, /22:00 – 06:00 \(next day\) · 8h/);
  const sameDay = mountTimes({ mode: 'range', allowOvernight: false });
  sameDay.option('22:00').click();
  sameDay.option('06:00').click();
  assert.deepEqual(sameDay.list.range, { start: '06:00', end: null });
});

test('timePicker: typing, picking and starting values', () => {
  const { input, toggle, panel, handle, changes } = picker(timePicker, { value: '8:00' });
  assert.equal(input.value, '08:00');
  input.value = '9:30 pm';
  input.fire('change');
  assert.equal(handle.list.value, '21:30');
  toggle.focus();
  toggle.click();
  assert.equal(document.activeElement.dataset.time, '21:30');
  panel.querySelector('[data-time="07:00"]').click();
  assert.equal(input.value, '07:00');
  assert.deepEqual(changes, ['07:00']);
  assert.equal(document.activeElement, toggle);
  const range = { start: '22:00', end: '06:00' };
  assert.equal(picker(timePicker, { mode: 'range', range }).input.value, '22:00 – 06:00');
});

test('timePicker: a typed end before the start only counts when overnight is allowed', () => {
  const typed = ['22:00 – 06:00'];
  assert.deepEqual(picker(timePicker, { mode: 'range' }, typed).handle.list.range, { start: '22:00', end: '06:00' });
  assert.deepEqual(picker(timePicker, { mode: 'range', allowOvernight: false }, typed).handle.list.range, { start: '22:00', end: null });
});

// Dropdown and tooltip

function mountDropdown() {
  const summary = el('summary');
  const score = el('button', { class: 'gx-menu-item' }, 'Score');
  const locked = el('button', { class: 'gx-menu-item', 'aria-disabled': 'true' }, 'Locked');
  const details = el('details', { class: 'gx-dropdown' }, summary, score, locked);
  const outside = el('button');
  body.append(details, outside);
  const picked = [];
  const handle = dropdown(details, { onSelect: (item) => picked.push(item.textContent) });
  details.open = true;
  return { details, summary, score, locked, outside, picked, handle };
}

test('dropdown: Escape closes it, keeps outer layers open and returns focus', () => {
  const { details, summary, score } = mountDropdown();
  let outerCount = 0;
  body.addEventListener('keydown', () => outerCount++);
  score.focus();
  assert.equal(score.press('Escape').defaultPrevented, true);
  assert.equal(details.open, false);
  assert.equal(document.activeElement, summary);
  assert.equal(outerCount, 0);
  assert.equal(summary.press('Escape').defaultPrevented, false);
  assert.equal(outerCount, 1);
});

test('dropdown: choosing an item closes it, a disabled one does not', () => {
  const { details, summary, score, locked, picked } = mountDropdown();
  locked.click();
  assert.equal(details.open, true);
  score.focus();
  score.click();
  assert.equal(details.open, false);
  assert.deepEqual(picked, ['Score']);
  assert.equal(document.activeElement, summary);
});

test('dropdown: an outside click or focus moving on closes it without stealing focus', () => {
  const { details, score, outside, handle } = mountDropdown();
  outside.click();
  assert.equal(details.open, false);
  details.open = true;
  score.focus();
  outside.focus();
  assert.equal(details.open, false);
  assert.equal(document.activeElement, outside);
  handle.destroy();
  details.open = true;
  outside.click();
  assert.equal(details.open, true);
});

test('tooltips: Escape dismisses the showing tip until pointer and focus have left', () => {
  const trigger = el('button');
  const tip = el('span', { class: 'gx-tooltip' }, trigger);
  body.append(tip);
  const stop = tooltips();
  assert.equal(body.press('Escape').defaultPrevented, false);
  tip.isHovered = true;
  trigger.focus();
  assert.equal(body.press('Escape').defaultPrevented, true);
  assert.equal(tip.hasAttribute('data-dismissed'), true);
  assert.equal(body.press('Escape').defaultPrevented, false);
  tip.isHovered = false;
  tip.fire('pointerleave');
  mock.timers.tick(1);
  assert.equal(tip.hasAttribute('data-dismissed'), true);
  body.focus();
  mock.timers.tick(1);
  assert.equal(tip.hasAttribute('data-dismissed'), false);
  tip.isHovered = true;
  body.press('Escape');
  stop();
  assert.equal(tip.hasAttribute('data-dismissed'), false);
  assert.equal(body.press('Escape').defaultPrevented, false);
});

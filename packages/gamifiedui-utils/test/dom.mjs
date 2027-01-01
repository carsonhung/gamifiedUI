// A small DOM for the widget tests: a tree, simple selectors, focus and bubbling events.
// It covers what the helpers use and nothing more, so the package keeps zero test dependencies.

const kebab = (name) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** One compound selector: tag, .class, [attr], [attr="value"]. */
function matchesCompound(el, selector) {
  const parts = selector.match(/^[a-z]+|^\*|\.[\w-]+|\[[^\]]+\]|:[\w-]+/g) ?? [];
  if (parts.join('') !== selector) throw new Error(`[test dom] unsupported selector "${selector}"`);
  return parts.every((part) => {
    if (part === ':hover') return el.isHovered;
    if (part === ':focus-within') return el.contains(document.activeElement);
    if (part === ':popover-open') return el.isPopoverOpen;
    if (part === ':modal') return el.isModal;
    if (part === ':disabled') return el.disabled;
    if (part === '*') return true;
    if (part[0] === '.') return el.classList.contains(part.slice(1));
    if (part[0] === '[') {
      const [, name, value] = /^\[([\w-]+)(?:="([^"]*)")?\]$/.exec(part);
      return value === undefined ? el.hasAttribute(name) : el.getAttribute(name) === value;
    }
    return el.localName === part;
  });
}

export class Element {
  constructor(tag) {
    this.localName = tag;
    this.attributes = new Map();
    this.childNodes = [];
    this.parentNode = null;
    this.listeners = [];
    this.isHovered = false;
    this.isPopoverOpen = false;
    this.isModal = false;
    /** [left, top, width, height] on the page; null while hidden. */
    this.rect = [0, 0, 0, 0];
    this.value = '';
    this.tabIndex = -1;
    this.disabled = false;
    this.open = false;
    this.scrollTop = 0;
    this.offsetTop = 0;
    this.offsetHeight = 0;
    this.clientHeight = 0;
    this.style = { setProperty() {} };
    this.dataset = new Proxy({}, {
      get: (_, key) => this.getAttribute(`data-${kebab(key)}`) ?? undefined,
      set: (_, key, value) => (this.setAttribute(`data-${kebab(key)}`, value), true),
      deleteProperty: (_, key) => (this.removeAttribute(`data-${kebab(key)}`), true),
    });
    const classes = () => (this.getAttribute('class') ?? '').split(' ').filter(Boolean);
    this.classList = {
      contains: (name) => classes().includes(name),
      add: (name) => this.setAttribute('class', [...new Set([...classes(), name])].join(' ')),
      remove: (name) => this.setAttribute('class', classes().filter((c) => c !== name).join(' ')),
    };
  }

  get parentElement() { return this.parentNode; }
  get isConnected() { return document.contains(this); }
  get className() { return this.getAttribute('class') ?? ''; }
  set className(value) { this.setAttribute('class', value); }
  get id() { return this.getAttribute('id') ?? ''; }
  set id(value) { this.setAttribute('id', value); }
  set popover(value) { this.setAttribute('popover', value); }
  get children() { return this.childNodes.filter((n) => n instanceof Element); }
  get textContent() { return this.childNodes.map((n) => (n instanceof Element ? n.textContent : n)).join(''); }
  set textContent(value) { this.replaceChildren(String(value)); }

  hasAttribute(name) { return this.attributes.has(name); }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  removeAttribute(name) { this.attributes.delete(name); }

  append(...nodes) {
    for (const node of nodes) {
      if (node instanceof Element) node.parentNode = this;
      this.childNodes.push(node);
    }
  }
  appendChild(node) {
    this.append(node);
    return node;
  }
  replaceChildren(...nodes) {
    // As in a browser, focus falls back to the body when the focused element is removed.
    if (this !== document.activeElement && this.contains(document.activeElement)) document.activeElement = document.body;
    this.children.forEach((child) => { child.parentNode = null; });
    this.childNodes = [];
    this.append(...nodes);
  }
  contains(node) {
    for (let el = node; el; el = el.parentNode) if (el === this) return true;
    return false;
  }
  matches(selector) { return selector.split(',').some((part) => matchesCompound(this, part.trim())); }
  closest(selector) {
    for (let el = this; el instanceof Element; el = el.parentNode) if (el.matches(selector)) return el;
    return null;
  }
  querySelectorAll(selector) {
    return this.children.flatMap((child) => [...(child.matches(selector) ? [child] : []), ...child.querySelectorAll(selector)]);
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }

  addEventListener(type, listener, options = false) {
    const isCapture = typeof options === 'object' ? Boolean(options.capture) : options;
    this.listeners.push({ type, listener, isCapture });
  }
  removeEventListener(type, listener, isCapture = false) {
    this.listeners = this.listeners.filter((l) => l.type !== type || l.listener !== listener || l.isCapture !== isCapture);
  }
  /** Fires an event with capture and bubble phases; returns it so tests can look at defaultPrevented. */
  fire(type, props = {}) {
    const event = {
      type, target: this, defaultPrevented: false, isStopped: false,
      preventDefault() { this.defaultPrevented = true; },
      stopPropagation() { this.isStopped = true; },
      ...props,
    };
    const path = [];
    for (let el = this; el; el = el.parentNode) path.push(el);
    const run = (el, isCapture) => {
      if (event.isStopped) return;
      event.currentTarget = el;
      el.listeners.filter((l) => l.type === type && l.isCapture === isCapture).forEach((l) => l.listener(event));
    };
    [...path].reverse().forEach((el) => run(el, true));
    const doesBubble = !['pointerleave', 'toggle'].includes(type);
    path.slice(0, doesBubble ? undefined : 1).forEach((el) => run(el, false));
    return event;
  }
  dispatchEvent(event) {
    return !this.fire(event.type, event.key === undefined ? {} : { key: event.key }).defaultPrevented;
  }
  getBoundingClientRect() {
    const [left, top, width, height] = this.rect ?? [0, 0, 0, 0];
    return { left, top, right: left + width, bottom: top + height };
  }
  getClientRects() { return this.rect ? [this.rect] : []; }
  scrollIntoView() {}
  showModal() { this.open = this.isModal = true; }
  close() {
    this.open = this.isModal = false;
    if (this.contains(document.activeElement)) document.activeElement = document.body;
  }
  press(key, props = {}) { return this.fire('keydown', { key, ...props }); }
  click() {
    if (!this.disabled) this.fire('click');
  }
  focus() {
    const last = document.activeElement;
    if (last === this) return;
    document.activeElement = this;
    last?.fire('focusout', { relatedTarget: this });
  }

  showPopover() { this.setPopover(true); }
  hidePopover() { this.setPopover(false); }
  togglePopover() { this.setPopover(!this.isPopoverOpen); }
  setPopover(isOpen) {
    this.isPopoverOpen = isOpen;
    this.fire('toggle');
  }
}

/** Installs a fresh page and returns its body. Call it before each test. */
export function openPage() {
  const doc = new Element('document');
  globalThis.document = doc;
  doc.documentElement = new Element('html');
  doc.documentElement.lang = 'en-GB';
  doc.body = new Element('body');
  doc.append(doc.documentElement);
  doc.documentElement.append(doc.body);
  doc.activeElement = doc.body;
  doc.createElement = (tag) => new Element(tag);
  Object.assign(globalThis, {
    window: globalThis,
    Element,
    HTMLElement: Element,
    HTMLButtonElement: Element,
    CSS: { supports: () => false },
    getComputedStyle: (el) => ({ direction: el.closest('[dir="rtl"]') ? 'rtl' : 'ltr' }),
    requestAnimationFrame: (callback) => callback(0),
  });
  return doc.body;
}

/** el('button', { class: 'gx-btn' }, 'Text', child) */
export function el(tag, attributes = {}, ...children) {
  const node = new Element(tag);
  Object.entries(attributes).forEach(([name, value]) => node.setAttribute(name, value));
  node.append(...children);
  return node;
}

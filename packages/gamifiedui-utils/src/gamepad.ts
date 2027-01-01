import {
  createPresses,
  heldActions,
  isDirection,
  nextBox,
  padBrand,
  padNames,
  type Box,
  type PadAction,
  type PadDirection,
  type PadNames,
} from './pad-nav.js';

/** Read on every press, so a settings screen can change them on the object it passed in. */
export interface GamepadOptions {
  /**
   * The part of the page the pad steers. It gets the part found by default (the open popover or modal
   * dialog, or else the body) and returns it, a smaller one, or null where the game moves by itself:
   * then no focus is touched and every press goes to `onPress` alone.
   */
  root?: (found: HTMLElement) => HTMLElement | null;
  /** Called first for every press; return true to handle it yourself. Held directions repeat. */
  onPress?: (action: PadAction, isRepeat: boolean) => boolean | void;
  /** Called when a button that `onPress` heard is let go. */
  onRelease?: (action: PadAction) => void;
  /** Called with the names printed on the buttons when the pad takes over, and with null when the mouse or keyboard does. */
  onChange?: (names: PadNames | null) => void;
  /** Selectors for where the focus starts on a new screen, best first. Defaults to the primary button. */
  first?: readonly string[];
  /** Swaps confirm and back. */
  isSwapped?: boolean;
  /** How far the stick must be pushed before it counts, from 0 to 1. Defaults to 0.55. */
  stickPush?: number;
}

export interface GamepadHandle {
  /** The pad while it is what the player last touched, e.g. to make it rumble. */
  readonly pad: Gamepad | null;
  /** What is printed on its buttons, or null while the pad is not in use. */
  readonly names: PadNames | null;
  /** True while the button is down, for movement that runs on the game's own clock. */
  isHeld(action: PadAction): boolean;
  destroy(): void;
}

const FOCUSABLE = 'button, a[href], input, select, textarea, summary, [tabindex]';
const FIRST_CHOICES = ['.gx-btn-primary', '.gx-btn-success', 'button', '*'];
const ARROW: Record<PadDirection, string> = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
const STICK_PUSH = 0.55;
const RIGHT_STICK_REST = 0.3;
const SCROLL_PX_PER_MS = 0.75;
/** A push with nothing left to land on scrolls this far instead, to read what lies past the last button. */
const SCROLL_PUSH_PX = 120;
/** A knock on the desk, or the page sliding under a still pointer, is not a hand on the mouse. */
const MOUSE_WAKE_PX = 8;

const isReachable = (node: HTMLElement): boolean => {
  if (node.matches(':disabled') || node.closest('[inert]')) return false;
  // Every tab counts although only the chosen one is a tab stop; other -1s are reached through their own keys.
  if (node.getAttribute('tabindex') === '-1' && node.getAttribute('role') !== 'tab') return false;
  return node.getClientRects().length > 0 && (node.checkVisibility?.({ visibilityProperty: true }) ?? true);
};

const reachable = (root: HTMLElement): HTMLElement[] => Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(isReachable);

/** A control hidden behind its label is where the label is. */
function boxOf(node: HTMLElement): Box {
  const box = node.getBoundingClientRect();
  const isHidden = box.right - box.left <= 2 || box.bottom - box.top <= 2;
  return (isHidden ? node.closest('label')?.getBoundingClientRect() : null) ?? box;
}

const centreGap = (a: Box, b: Box): number => Math.hypot(a.left + a.right - b.left - b.right, a.top + a.bottom - b.top - b.bottom);

/** The floating panel a node is in, such as an open dropdown, which may cover other controls. */
function floatAround(node: HTMLElement): HTMLElement | null {
  for (let el = node.parentElement; el && el !== document.body; el = el.parentElement) {
    if (/absolute|fixed/.test(getComputedStyle(el).position)) return el;
  }
  return null;
}

function isCoveredBy(float: HTMLElement, node: HTMLElement): boolean {
  if (float.contains(node)) return false;
  const { left, top, right, bottom } = boxOf(node);
  return float.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2));
}

/** What is on top: the open popover or modal dialog around the focus, else the last modal dialog, else the page. */
function topLayer(): HTMLElement {
  const active = document.activeElement;
  const around = active?.closest<HTMLElement>('[popover]');
  if (around?.matches(':popover-open')) return around;
  const dialogs = Array.from(document.querySelectorAll<HTMLElement>('dialog')).filter((dialog) => dialog.matches(':modal'));
  return dialogs.find((dialog) => dialog === active?.closest('dialog')) ?? dialogs[dialogs.length - 1] ?? document.body;
}

/** The focused control, if it is one the pad can use inside root. */
function focusedIn(root: HTMLElement): HTMLElement | null {
  const node = document.activeElement as HTMLElement | null;
  if (!node || node === root || !root.contains(node) || !node.matches(FOCUSABLE) || !node.getClientRects().length) return null;
  // A panel the page focused is not a control: taken for one, it would keep the focus from what is in it.
  return node.getAttribute('tabindex') === '-1' && reachable(node).length ? null : node;
}

/** Presses a key for the page; true when something used it. */
const sendKey = (target: HTMLElement, type: 'keydown' | 'keyup', key: string): boolean =>
  !target.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, cancelable: true }));

/** Sideways on a slider, number or list changes it; false at its end, or on anything else. */
function adjust(node: HTMLElement, way: PadDirection): boolean {
  if (way === 'up' || way === 'down') return false;
  const isNext = (way === 'right') !== (getComputedStyle(node).direction === 'rtl');
  const field = node as HTMLInputElement;
  const before = field.value;
  if (node.localName === 'select') {
    const list = node as HTMLSelectElement;
    const options = Array.from(list.options);
    const ahead = isNext ? options.slice(list.selectedIndex + 1) : options.slice(0, Math.max(0, list.selectedIndex)).reverse();
    const next = ahead.find((option) => !option.disabled);
    if (!next) return false;
    list.selectedIndex = options.indexOf(next);
  } else if (node.localName === 'input' && (field.type === 'range' || field.type === 'number') && !field.readOnly && field.step !== 'any') {
    if (isNext) field.stepUp();
    else field.stepDown();
    if (field.value === before) return false;
  } else return false;
  node.dispatchEvent(new Event('input', { bubbles: true }));
  node.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

/** What scrolls around a node, up to the window or dialog it is in. */
function scrollerOf(node: HTMLElement): Element | null {
  for (let el: HTMLElement | null = node; el && el !== document.body; el = el.parentElement) {
    if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return el;
    if (el.matches('dialog, [popover]')) return null;
  }
  return document.scrollingElement;
}

function readPads(): Gamepad[] {
  try {
    return Array.from(navigator.getGamepads?.() ?? []).filter((pad): pad is Gamepad => Boolean(pad?.connected && pad.mapping === 'standard'));
  } catch {
    // An iframe may not be allowed to read controllers.
    return [];
  }
}

/**
 * Plays any page from a controller: the stick or D-pad moves the focus to the nearest control that
 * way, and the buttons press it, go back, and turn tabs. Each press is offered to the page as a key
 * first (arrows, Enter, Escape), so whatever already works from the keyboard works from the pad.
 * While the pad is in use, `<html>` has `data-gx-pad` with its brand. Call it once per page.
 */
export function gamepad(options: GamepadOptions = {}): GamepadHandle {
  let pad: Gamepad | null = null;
  let names: PadNames | null = null;
  /** The pad and setting the names were drawn up for. */
  let shownFor: string | null = null;
  let isDestroyed = false;
  let frame = 0;
  let lastTick = 0;
  let held: ReadonlySet<PadAction> = new Set<PadAction>();
  const presses = createPresses();
  /** Presses the page has heard, which must hear the button let go. */
  const heard = new Set<PadAction>();
  /** Held since the screen before, and not meant for this one: ignored until let go. */
  let stale = new Set<PadAction>();
  let confirming: HTMLElement | null = null;
  let lastRoot: HTMLElement | null = null;
  /** Where the focus last was, to carry on from there when a redraw takes the focused control away. */
  let lastBox: Box | null = null;
  let mouseFrom: { x: number; y: number } | null = null;

  const rootNow = (): HTMLElement | null => {
    const found = topLayer();
    return options.root ? options.root(found) : found;
  };

  const focus = (node: HTMLElement): void => {
    // focusVisible draws the focus ring even if the last thing used was the mouse.
    node.focus({ preventScroll: true, focusVisible: true } as FocusOptions);
    node.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    lastBox = boxOf(node);
  };

  const settle = (root: HTMLElement | null, isNew: boolean): void => {
    lastRoot = root;
    if (!root) return;
    const current = focusedIn(root);
    if (current) {
      if (isNew) focus(current);
      lastBox = boxOf(current);
      return;
    }
    const all = reachable(root);
    const from = isNew ? null : lastBox;
    if (from) {
      const nearest = all.reduce<HTMLElement | null>(
        (best, node) => (best && centreGap(from, boxOf(best)) <= centreGap(from, boxOf(node)) ? best : node),
        null,
      );
      if (nearest) focus(nearest);
      return;
    }
    const shown = all.filter((node) => {
      const box = boxOf(node);
      return box.bottom > 0 && box.top < window.innerHeight;
    });
    const pool = shown.length ? shown : all;
    for (const choice of [...(options.first ?? []), ...FIRST_CHOICES]) {
      const node = pool.find((one) => one.matches(choice));
      if (node) return focus(node);
    }
  };

  const release = (action: PadAction): void => {
    if (action === 'confirm' && confirming) {
      sendKey(confirming, 'keyup', 'Enter');
      confirming = null;
    }
    if (heard.delete(action)) options.onRelease?.(action);
  };

  const setInUse = (next: Gamepad | null): void => {
    pad = next;
    const key = next && `${next.id} ${Boolean(options.isSwapped)}`;
    if (key === shownFor) return;
    shownFor = key;
    const html = document.documentElement;
    if (next) {
      const brand = padBrand(next.id);
      names = padNames(brand, options.isSwapped);
      html.setAttribute('data-gx-pad', brand);
    } else {
      names = null;
      html.removeAttribute('data-gx-pad');
      [...heard, 'confirm' as const].forEach(release);
    }
    mouseFrom = null;
    options.onChange?.(names);
  };

  const move = (root: HTMLElement, way: PadDirection, isRepeat: boolean): void => {
    const from = focusedIn(root);
    if (sendKey(from ?? root, 'keydown', ARROW[way]) || (from && focusedIn(root) !== from)) return;
    if (from) {
      if (adjust(from, way)) return;
      // A held direction stops at a slider's end rather than running on past it.
      if (isRepeat && (way === 'left' || way === 'right') && from.matches('input, select')) return;
      const float = floatAround(from);
      const others = reachable(root).filter(
        (node) => node !== from && !node.contains(from) && !from.contains(node) && !(float && isCoveredBy(float, node)),
      );
      const found = others[nextBox(boxOf(from), others.map(boxOf), way)];
      if (found) return focus(found);
    }
    if (way === 'up' || way === 'down') {
      scrollerOf(from ?? root)?.scrollBy({ top: way === 'down' ? SCROLL_PUSH_PX : -SCROLL_PUSH_PX, behavior: 'instant' });
    }
  };

  const turnTab = (root: HTMLElement, step: 1 | -1): void => {
    const all = Array.from(root.querySelectorAll<HTMLElement>('[role="tab"]')).filter(
      (tab) => isReachable(tab) && tab.getAttribute('aria-disabled') !== 'true',
    );
    const active = document.activeElement;
    const panel = active?.closest('[role="tabpanel"]')?.id;
    const near = all.find((tab) => tab === active) ?? all.find((tab) => panel && tab.getAttribute('aria-controls') === panel) ?? all[0];
    const list = near?.closest('[role="tablist"]');
    const tabs = all.filter((tab) => tab.closest('[role="tablist"]') === list);
    const at = tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true');
    const next = tabs[at < 0 ? 0 : (at + step + tabs.length) % tabs.length];
    if (!next) return;
    next.click();
    if (next.isConnected) focus(next);
  };

  const goBack = (root: HTMLElement): void => {
    if (sendKey(focusedIn(root) ?? root, 'keydown', 'Escape')) return;
    if (root.matches(':popover-open')) root.hidePopover();
    else if (root.localName === 'dialog') {
      const dialog = root as HTMLDialogElement;
      // As Escape does, for a dialog that has something to say before it goes.
      if (dialog.open && dialog.dispatchEvent(new Event('cancel', { cancelable: true })) && dialog.open) dialog.close();
    }
  };

  const press = (action: PadAction, root: HTMLElement | null, isRepeat: boolean): void => {
    heard.add(action);
    if (options.onPress?.(action, isRepeat) === true || !root) return;
    if (isDirection(action)) return move(root, action, isRepeat);
    if (action === 'confirm') {
      const target = focusedIn(root);
      confirming = target ?? root;
      if (!sendKey(confirming, 'keydown', 'Enter') && target?.isConnected) target.click();
    } else if (action === 'back') goBack(root);
    else if (action === 'previousTab' || action === 'nextTab') turnTab(root, action === 'nextTab' ? 1 : -1);
  };

  const tick = (now: number): void => {
    frame = 0;
    const pads = readPads();
    if (!pads.length) {
      held = new Set();
      presses(held, now);
      setInUse(null);
      return;
    }
    // Asked for first, so an error in a handler cannot stop the pad.
    frame = requestAnimationFrame(tick);
    const elapsed = Math.min(now - lastTick, 50);
    lastTick = now;

    const read = (one: Gamepad): Set<PadAction> =>
      heldActions(one.buttons.map((button) => button.pressed), one.axes, options.stickPush ?? STICK_PUSH, options.isSwapped);
    const current = pads.find((one) => read(one).size > 0) ?? pads.find((one) => one.index === pad?.index) ?? pads[0]!;
    held = document.hasFocus() ? read(current) : new Set();
    const { pressed, repeated, released } = presses(held, now);
    released.forEach(release);
    stale = new Set([...stale].filter((action) => held.has(action)));

    const isWaking = pressed.length > 0 && !names;
    if (names || isWaking) setInUse(current);
    if (!names) return;

    let root = rootNow();
    if (root !== lastRoot && !isWaking) stale = new Set([...held].filter((action) => !pressed.includes(action)));
    settle(root, isWaking || root !== lastRoot);
    // The first press after the mouse only shows where the focus is, so nothing is pressed unseen.
    if (isWaking && root) return;
    for (const action of [...pressed, ...repeated]) {
      if (stale.has(action)) continue;
      press(action, root, repeated.includes(action));
      if (isDestroyed || !names) return;
      const next = rootNow();
      settle(next, next !== root);
      if (next === root) continue;
      root = next;
      stale = new Set(held);
      break;
    }
    const y = current.axes[3] ?? 0;
    if (root && Math.abs(y) >= RIGHT_STICK_REST) {
      scrollerOf(focusedIn(root) ?? root)?.scrollBy({ top: y * SCROLL_PX_PER_MS * elapsed, behavior: 'instant' });
    }
  };

  const watch = (): void => {
    if (!frame && !isDestroyed) frame = requestAnimationFrame(tick);
  };
  /** The mouse or keyboard takes over at once. The keys the pad sends are not trusted events. */
  const onOther = (e: Event): void => {
    if (!e.isTrusted || !names) return;
    if (e.type === 'pointermove') {
      const { screenX: x, screenY: y } = e as PointerEvent;
      mouseFrom ??= { x, y };
      if (Math.hypot(x - mouseFrom.x, y - mouseFrom.y) < MOUSE_WAKE_PX) return;
    }
    setInUse(null);
  };
  const OTHER = ['pointermove', 'pointerdown', 'keydown'] as const;

  // Nothing to listen to during server-side rendering.
  const hasWindow = typeof window !== 'undefined';
  if (hasWindow) {
    window.addEventListener('gamepadconnected', watch);
    OTHER.forEach((type) => window.addEventListener(type, onOther, { capture: true, passive: true }));
    if (readPads().length) watch();
  }

  return {
    get pad() {
      return names && pad;
    },
    get names() {
      return names;
    },
    isHeld: (action) => names !== null && held.has(action),
    destroy() {
      if (isDestroyed || !hasWindow) return;
      isDestroyed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener('gamepadconnected', watch);
      OTHER.forEach((type) => window.removeEventListener(type, onOther, { capture: true }));
      setInUse(null);
    },
  };
}

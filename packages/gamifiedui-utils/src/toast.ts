import { prefersReducedMotion } from './motion.js';

export type ToastTone = 'info' | 'success' | 'warning' | 'danger' | 'achievement';

export interface ToastOptions {
  title: string;
  body?: string;
  tone?: ToastTone;
  /** Short decorative glyph shown in the icon box. */
  icon?: string;
  /** Auto-dismiss delay in ms; 0 keeps it until closed. Paused while hovered or focused. */
  duration?: number;
  /** Oldest toasts are removed past this count. */
  limit?: number;
  dismissLabel?: string;
  /** Defaults to the first .gx-toast-stack, created on <body> when missing. */
  stack?: HTMLElement;
}

export interface ToastHandle {
  element: HTMLElement;
  dismiss(): void;
}

const TONE_CLASS: Record<ToastTone, string> = {
  info: 'gx-toast gx-toast-info',
  success: 'gx-toast gx-toast-success',
  warning: 'gx-toast gx-toast-warning',
  danger: 'gx-toast gx-toast-danger',
  achievement: 'gx-toast gx-toast-achievement',
};

const DEFAULT_ICON: Record<ToastTone, string> = {
  info: 'i',
  success: '+',
  warning: '!',
  danger: 'x',
  achievement: '★',
};

function defaultStack(): HTMLElement {
  const existing = document.querySelector<HTMLElement>('.gx-toast-stack');
  if (existing) return existing;
  const stack = document.createElement('div');
  stack.className = 'gx-toast-stack';
  stack.setAttribute('role', 'region');
  stack.setAttribute('aria-label', 'Notifications');
  document.body.append(stack);
  return stack;
}

function textPart(className: string, text: string): HTMLParagraphElement {
  const p = document.createElement('p');
  p.className = className;
  p.textContent = text;
  return p;
}

/** Shows a gx-toast. Errors use role="alert", everything else role="status". */
export function toast(options: ToastOptions): ToastHandle {
  const tone = options.tone ?? 'info';
  const stack = options.stack ?? defaultStack();
  const duration = options.duration ?? 4000;

  const element = document.createElement('div');
  element.className = TONE_CLASS[tone];
  element.setAttribute('role', tone === 'danger' ? 'alert' : 'status');

  const icon = document.createElement('span');
  icon.className = 'gx-toast-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = options.icon ?? DEFAULT_ICON[tone];

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'gx-toast-close';
  close.setAttribute('aria-label', options.dismissLabel ?? 'Dismiss');
  close.textContent = 'x';

  element.append(icon, textPart('gx-toast-title', options.title));
  if (options.body) element.append(textPart('gx-toast-body', options.body));
  element.append(close);

  let timer: number | undefined;
  let isHovered = false;
  let isFocused = false;
  const dismiss = (): void => {
    window.clearTimeout(timer);
    if (element.dataset.leaving !== undefined) return;
    if (prefersReducedMotion(element)) {
      element.remove();
      return;
    }
    element.dataset.leaving = '';
    element.addEventListener('animationend', (e) => {
      if (e.animationName === 'gx-toast-out') element.remove();
    });
  };
  // Hover and focus overlap (click the toast, then move away), so wait until both have left, and
  // never leave an older timeout running behind the new one.
  const schedule = (): void => {
    window.clearTimeout(timer);
    if (duration > 0 && !isHovered && !isFocused) timer = window.setTimeout(dismiss, duration);
  };

  close.addEventListener('click', dismiss);
  const hover = (isOver: boolean) => (): void => {
    isHovered = isOver;
    schedule();
  };
  const focus = (isIn: boolean) => (): void => {
    isFocused = isIn;
    schedule();
  };
  element.addEventListener('pointerenter', hover(true));
  element.addEventListener('pointerleave', hover(false));
  element.addEventListener('focusin', focus(true));
  element.addEventListener('focusout', focus(false));

  stack.append(element);
  const limit = options.limit ?? 4;
  while (stack.children.length > limit) stack.firstElementChild?.remove();
  schedule();

  return { element, dismiss };
}

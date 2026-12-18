import { replay } from './motion.js';

export interface CooldownOptions {
  /** The sweep moves in this many steps (pixel look). */
  steps?: number;
  tickMs?: number;
  onReady?: () => void;
}

export interface CooldownHandle {
  cancel(): void;
}

/** Each button's running interval, so a restart replaces it and the first one cannot end it early. */
const ticking = new WeakMap<HTMLElement, number>();

/**
 * Puts a .gx-skill on cooldown: aria-disabled, --gx-cooldown sweep, seconds in .gx-skill-timer.
 * Calling it again while cooling restarts the cooldown; the earlier onReady does not fire.
 */
export function cooldown(button: HTMLElement, seconds: number, options: CooldownOptions = {}): CooldownHandle {
  const steps = options.steps ?? 16;
  const total = seconds * 1000;
  const start = performance.now();
  const timer = button.querySelector<HTMLElement>('.gx-skill-timer');

  const render = (remaining: number): void => {
    button.style.setProperty('--gx-cooldown', String(total > 0 ? Math.ceil((remaining / total) * steps) / steps : 0));
    if (timer) timer.textContent = remaining > 0 ? String(Math.ceil(remaining / 1000)) : '';
  };

  window.clearInterval(ticking.get(button));
  button.setAttribute('aria-disabled', 'true');
  render(total);
  const tick = window.setInterval(() => {
    const remaining = Math.max(0, total - (performance.now() - start));
    render(remaining);
    if (remaining > 0) return;
    window.clearInterval(tick);
    ticking.delete(button);
    button.removeAttribute('aria-disabled');
    replay(button, 'data-ready');
    options.onReady?.();
  }, options.tickMs ?? 100);

  ticking.set(button, tick);

  return {
    cancel() {
      if (ticking.get(button) !== tick) return;
      window.clearInterval(tick);
      ticking.delete(button);
      render(0);
      button.removeAttribute('aria-disabled');
    },
  };
}

/** True while a skill is cooling down. */
export function isCoolingDown(button: HTMLElement): boolean {
  return button.getAttribute('aria-disabled') === 'true';
}

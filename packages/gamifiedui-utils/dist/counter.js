import { prefersReducedMotion, replay } from './motion.js';
/** The roll each element is in, so a new one can end it instead of fighting over the text. */
const rolling = new WeakMap();
/**
 * Rolls the number in el up or down to `to`, then pops the surrounding .gx-counter. Rolling again
 * mid-roll carries on from the number on screen; the earlier promise resolves at that point.
 */
export function rollNumber(el, to, options = {}) {
    rolling.get(el)?.();
    const from = options.from ?? Number(el.textContent?.replace(/[^\d.-]/g, '') || 0);
    const steps = options.steps ?? 12;
    const duration = options.duration ?? 600;
    const format = options.format ?? String;
    const counter = el.closest('.gx-counter');
    return new Promise((resolve) => {
        const finish = () => {
            rolling.delete(el);
            el.textContent = format(to);
            if (counter)
                replay(counter, 'data-bump');
            resolve();
        };
        if (prefersReducedMotion(el) || from === to) {
            finish();
            return;
        }
        let step = 0;
        const timer = window.setInterval(() => {
            step++;
            el.textContent = format(Math.round(from + ((to - from) * step) / steps));
            if (step < steps)
                return;
            window.clearInterval(timer);
            finish();
        }, duration / steps);
        rolling.set(el, () => {
            window.clearInterval(timer);
            rolling.delete(el);
            resolve();
        });
    });
}

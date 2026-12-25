const SHOWN = ':hover, :focus-within';
/**
 * Lets Escape dismiss any `gx-tooltip` that is showing, without moving the pointer or focus. It can
 * show again once both have left. Call it once per page; tooltips added later work too.
 * Returns a cleanup function.
 */
export function tooltips() {
    const cleanups = new Map();
    const dismiss = (tooltip) => {
        const restore = () => {
            tooltip.removeAttribute('data-dismissed');
            tooltip.removeEventListener('pointerleave', onLeave);
            tooltip.removeEventListener('focusout', onLeave);
            cleanups.delete(tooltip);
        };
        // :hover and :focus-within settle after the event, so look on the next task.
        const onLeave = () => {
            window.setTimeout(() => {
                if (cleanups.has(tooltip) && !tooltip.matches(SHOWN))
                    restore();
            });
        };
        tooltip.setAttribute('data-dismissed', '');
        tooltip.addEventListener('pointerleave', onLeave);
        tooltip.addEventListener('focusout', onLeave);
        cleanups.set(tooltip, restore);
    };
    const onKey = (e) => {
        if (e.key !== 'Escape')
            return;
        const shown = Array.from(document.querySelectorAll('.gx-tooltip')).filter((tooltip) => !cleanups.has(tooltip) && tooltip.matches(SHOWN));
        if (!shown.length)
            return;
        // One Escape closes one layer: a dialog around the tooltip stays open.
        e.preventDefault();
        e.stopPropagation();
        shown.forEach(dismiss);
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
        document.removeEventListener('keydown', onKey, true);
        cleanups.forEach((restore) => restore());
    };
}

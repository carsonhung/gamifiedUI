/**
 * Closes a `<details class="gx-dropdown">` the way people expect: on Escape, on a click outside,
 * when focus moves on, and when a `.gx-menu-item` is chosen. Escape and choosing hand focus back to the summary.
 */
export function dropdown(details, { onSelect } = {}) {
    const summary = details.querySelector('summary');
    const close = () => {
        if (!details.open)
            return;
        const hadFocus = details.contains(document.activeElement);
        details.open = false;
        if (hadFocus)
            summary?.focus();
    };
    const onKey = (e) => {
        if (e.key !== 'Escape' || !details.open)
            return;
        // One Escape closes one layer: a dialog around the dropdown stays open.
        e.preventDefault();
        e.stopPropagation();
        close();
    };
    const onClick = (e) => {
        const item = e.target.closest('.gx-menu-item');
        if (!item || !details.contains(item) || item.getAttribute('aria-disabled') === 'true')
            return;
        close();
        onSelect?.(item);
    };
    const onFocusOut = (e) => {
        if (e.relatedTarget && !details.contains(e.relatedTarget))
            details.open = false;
    };
    const onOutside = (e) => {
        if (details.open && !details.contains(e.target))
            details.open = false;
    };
    details.addEventListener('keydown', onKey);
    details.addEventListener('click', onClick);
    details.addEventListener('focusout', onFocusOut);
    // Capture, so a handler that stops the click cannot leave the panel open.
    document.addEventListener('click', onOutside, true);
    return {
        close,
        destroy() {
            details.removeEventListener('keydown', onKey);
            details.removeEventListener('click', onClick);
            details.removeEventListener('focusout', onFocusOut);
            document.removeEventListener('click', onOutside, true);
        },
    };
}

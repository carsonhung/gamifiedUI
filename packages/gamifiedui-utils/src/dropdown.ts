export interface DropdownOptions {
  /** Called with the `.gx-menu-item` that was chosen, after the panel closed. */
  onSelect?: (item: HTMLElement) => void;
}

export interface DropdownHandle {
  close(): void;
  destroy(): void;
}

/**
 * Closes a `<details class="gx-dropdown">` the way people expect: on Escape, on a click outside,
 * when focus moves on, and when a `.gx-menu-item` is chosen. Escape and choosing hand focus back to the summary.
 */
export function dropdown(details: HTMLDetailsElement, { onSelect }: DropdownOptions = {}): DropdownHandle {
  const summary = details.querySelector<HTMLElement>('summary');

  const close = (): void => {
    if (!details.open) return;
    const hadFocus = details.contains(document.activeElement);
    details.open = false;
    if (hadFocus) summary?.focus();
  };

  const onKey = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape' || !details.open) return;
    // One Escape closes one layer: a dialog around the dropdown stays open.
    e.preventDefault();
    e.stopPropagation();
    close();
  };
  const onClick = (e: Event): void => {
    const item = (e.target as Element).closest<HTMLElement>('.gx-menu-item');
    if (!item || !details.contains(item) || item.getAttribute('aria-disabled') === 'true') return;
    close();
    onSelect?.(item);
  };
  const onFocusOut = (e: FocusEvent): void => {
    if (e.relatedTarget && !details.contains(e.relatedTarget as Node)) details.open = false;
  };
  const onOutside = (e: Event): void => {
    if (details.open && !details.contains(e.target as Node)) details.open = false;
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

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
export declare function dropdown(details: HTMLDetailsElement, { onSelect }?: DropdownOptions): DropdownHandle;

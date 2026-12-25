/**
 * Lets Escape dismiss any `gx-tooltip` that is showing, without moving the pointer or focus. It can
 * show again once both have left. Call it once per page; tooltips added later work too.
 * Returns a cleanup function.
 */
export declare function tooltips(): () => void;

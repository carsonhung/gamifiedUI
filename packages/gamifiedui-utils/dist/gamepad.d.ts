import { type PadAction, type PadNames } from './pad-nav.js';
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
/**
 * Plays any page from a controller: the stick or D-pad moves the focus to the nearest control that
 * way, and the buttons press it, go back, and turn tabs. Each press is offered to the page as a key
 * first (arrows, Enter, Escape), so whatever already works from the keyboard works from the pad.
 * While the pad is in use, `<html>` has `data-gx-pad` with its brand. Call it once per page.
 */
export declare function gamepad(options?: GamepadOptions): GamepadHandle;

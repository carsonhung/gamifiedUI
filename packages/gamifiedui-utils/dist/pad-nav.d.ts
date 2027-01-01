export type PadDirection = 'up' | 'down' | 'left' | 'right';
/** `third` and `fourth` are the left and top face buttons (X and Y on an Xbox pad); `view` and `menu` sit beside the logo. */
export type PadAction = PadDirection | 'confirm' | 'back' | 'third' | 'fourth' | 'previousTab' | 'nextTab' | 'view' | 'menu';
export type PadBrand = 'xbox' | 'playstation' | 'nintendo';
export type PadNames = Record<Exclude<PadAction, PadDirection>, string>;
export declare const isDirection: (action: PadAction) => action is PadDirection;
export declare function stickDirection(x: number, y: number, push: number): PadDirection | null;
/** Everything held on the pad right now. */
export declare function heldActions(pressed: readonly boolean[], axes: readonly number[], push: number, isSwapped?: boolean): Set<PadAction>;
export interface PadSteps {
    pressed: PadAction[];
    repeated: PadAction[];
    released: PadAction[];
}
/** Turns what is held into single presses; a held direction repeats, every other button fires once. */
export declare function createPresses(): (held: ReadonlySet<PadAction>, now: number) => PadSteps;
export interface Box {
    left: number;
    top: number;
    right: number;
    bottom: number;
}
/** Which box a push lands on: the nearest one that way, preferring those in line. -1 when there is none. */
export declare function nextBox(from: Box, boxes: readonly Box[], way: PadDirection): number;
export declare function padBrand(id: string): PadBrand;
/** What is printed on each button, by who made the pad. */
export declare function padNames(brand: PadBrand, isSwapped?: boolean): PadNames;

// What a controller's buttons mean and where a push of the stick lands. No DOM, so it can be tested alone.
/** Button numbers of the W3C standard gamepad. */
const BUTTONS = [
    [0, 'confirm'],
    [1, 'back'],
    [2, 'third'],
    [3, 'fourth'],
    [4, 'previousTab'],
    [5, 'nextTab'],
    [8, 'view'],
    [9, 'menu'],
    [12, 'up'],
    [13, 'down'],
    [14, 'left'],
    [15, 'right'],
];
const SWAPPED = { confirm: 'back', back: 'confirm' };
export const isDirection = (action) => action === 'up' || action === 'down' || action === 'left' || action === 'right';
export function stickDirection(x, y, push) {
    if (Math.hypot(x, y) < push)
        return null;
    if (Math.abs(x) > Math.abs(y))
        return x > 0 ? 'right' : 'left';
    return y > 0 ? 'down' : 'up';
}
/** Everything held on the pad right now. */
export function heldActions(pressed, axes, push, isSwapped = false) {
    const held = new Set();
    for (const [index, action] of BUTTONS)
        if (pressed[index])
            held.add((isSwapped && SWAPPED[action]) || action);
    const pushed = stickDirection(axes[0] ?? 0, axes[1] ?? 0, push);
    if (pushed)
        held.add(pushed);
    return held;
}
const REPEAT_DELAY_MS = 380;
const REPEAT_EVERY_MS = 110;
/** Turns what is held into single presses; a held direction repeats, every other button fires once. */
export function createPresses() {
    const nextAt = new Map();
    return (held, now) => {
        const pressed = [];
        const repeated = [];
        const released = [...nextAt.keys()].filter((action) => !held.has(action));
        released.forEach((action) => nextAt.delete(action));
        for (const action of held) {
            const due = nextAt.get(action);
            if (due === undefined) {
                nextAt.set(action, isDirection(action) ? now + REPEAT_DELAY_MS : Infinity);
                pressed.push(action);
            }
            else if (now >= due) {
                nextAt.set(action, now + REPEAT_EVERY_MS);
                repeated.push(action);
            }
        }
        return { pressed, repeated, released };
    };
}
/** A step sideways off the line costs this much more than a step along it. */
const OFF_LINE_COST = 3;
/** And this much at once, so a box that only touches the line never beats one that is on it. */
const OFF_LINE_START = 16;
/** Edges may overlap by this much and still count as beyond, since buttons sink and shadows grow. */
const EDGE_SLACK = 4;
/** Which box a push lands on: the nearest one that way, preferring those in line. -1 when there is none. */
export function nextBox(from, boxes, way) {
    const isAcross = way === 'left' || way === 'right';
    let best = -1;
    let bestCost = Infinity;
    boxes.forEach((box, i) => {
        const along = { up: from.top - box.bottom, down: box.top - from.bottom, left: from.left - box.right, right: box.left - from.right }[way];
        if (along < -EDGE_SLACK)
            return;
        const [a0, a1, b0, b1] = isAcross
            ? [from.top, from.bottom, box.top, box.bottom]
            : [from.left, from.right, box.left, box.right];
        const gap = Math.max(b0 - a1, a0 - b1);
        const sideways = gap < 0 ? 0 : OFF_LINE_START + gap * OFF_LINE_COST;
        const drift = Math.abs((a0 + a1) / 2 - (b0 + b1) / 2) / 100;
        const cost = Math.max(0, along) + sideways + drift;
        if (cost < bestCost) {
            bestCost = cost;
            best = i;
        }
    });
    return best;
}
export function padBrand(id) {
    if (/054c|dualshock|dualsense|playstation|wireless controller/i.test(id) && !/xbox/i.test(id))
        return 'playstation';
    if (/057e|nintendo|joy-con|switch/i.test(id))
        return 'nintendo';
    return 'xbox';
}
const NAMES = {
    xbox: { confirm: 'A', back: 'B', third: 'X', fourth: 'Y', previousTab: 'LB', nextTab: 'RB', view: '⧉', menu: '☰' },
    playstation: { confirm: '✕', back: '○', third: '□', fourth: '△', previousTab: 'L1', nextTab: 'R1', view: 'CREATE', menu: 'OPTIONS' },
    nintendo: { confirm: 'B', back: 'A', third: 'Y', fourth: 'X', previousTab: 'L', nextTab: 'R', view: '−', menu: '+' },
};
/** What is printed on each button, by who made the pad. */
export function padNames(brand, isSwapped = false) {
    const names = { ...NAMES[brand] };
    return isSwapped ? { ...names, confirm: names.back, back: names.confirm } : names;
}

function frame(className, label, tone) {
    const node = document.createElement('span');
    node.className = `${className}${tone ? ` gx-stat-${tone}` : ''}`;
    node.title = label;
    node.setAttribute('aria-label', label);
    node.setAttribute('role', 'img');
    return node;
}
function glyph(name, iconSize) {
    const node = document.createElement('span');
    node.className = `gx-icon${iconSize ? ` gx-icon-${iconSize}` : ''} gx-i-${name}`;
    node.setAttribute('aria-hidden', 'true');
    return node;
}
/**
 * A gx-stat: an icon and a number standing in for a sentence. The icon is decoration, so the
 * sentence becomes the label screen readers read and the title pointer users see on hover.
 */
export function stat(icon, value, label, { tone, iconSize } = {}) {
    const node = frame('gx-stat', label, tone);
    node.append(glyph(icon, iconSize), String(value));
    return node;
}
/** A framed gx-stat-chip of one or more icons with no number, such as a trait or a weakness; the words are its label. */
export function statChip(icons, label, { tone, iconSize } = {}) {
    const node = frame('gx-stat gx-stat-chip', label, tone);
    for (const name of typeof icons === 'string' ? [icons] : icons)
        node.append(glyph(name, iconSize));
    return node;
}

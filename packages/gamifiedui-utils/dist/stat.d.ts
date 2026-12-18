export type StatTone = 'hp' | 'mp' | 'xp' | 'gold' | 'good' | 'bad' | 'muted';
export interface StatOptions {
    tone?: StatTone;
    /** gx-icon-sm or gx-icon-lg for the icon; the default is the plain gx-icon size. */
    iconSize?: 'sm' | 'lg';
}
/**
 * A gx-stat: an icon and a number standing in for a sentence. The icon is decoration, so the
 * sentence becomes the label screen readers read and the title pointer users see on hover.
 */
export declare function stat(icon: string, value: string | number, label: string, { tone, iconSize }?: StatOptions): HTMLSpanElement;
/** A framed gx-stat-chip of one or more icons with no number, such as a trait or a weakness; the words are its label. */
export declare function statChip(icons: string | readonly string[], label: string, { tone, iconSize }?: StatOptions): HTMLSpanElement;

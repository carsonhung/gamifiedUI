// Checks WCAG contrast for the colour pairs the components rely on, in every theme.
import { readFile } from 'node:fs/promises';

const read = (file) => readFile(new URL(`../packages/gamifiedui-css/src/${file}`, import.meta.url), 'utf8');
const TEXT = 4.5;
const GRAPHIC = 3;

/** [foreground, background, minimum ratio] */
const PAIRS = [
  ...['page', 'surface', 'primary', 'danger', 'success', 'warning', 'selected'].map((bg) => [`on-${bg}`, bg, TEXT]),
  ['on-accent', 'accent', TEXT],
  ['danger-text', 'surface', TEXT],
  ['danger-text', 'chip', TEXT],
  ['neon-text', 'surface', TEXT],
  ['gold-text', 'surface', TEXT],
  ['diamond-text', 'surface', TEXT],
  ['focus', 'surface', GRAPHIC],
  ['focus', 'page', GRAPHIC],
  ...['hp', 'mp', 'xp'].map((fill) => [fill, 'track', GRAPHIC]),
];

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

/** "#rrggbb" or "rgb(r g b / a)" -> [r, g, b, a], each 0 to 1. */
function parseColour(value) {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(value);
  if (hex) return [...hex.slice(1).map((h) => parseInt(h, 16) / 255), 1];
  const rgb = /^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)$/.exec(value);
  if (rgb) return [...rgb.slice(1, 4).map((n) => Number(n) / 255), Number(rgb[4])];
  throw new Error(`[check-contrast] cannot read colour "${value}"`);
}

const over = (top, under) => [...top.slice(0, 3).map((c, i) => c * top[3] + under[i] * (1 - top[3])), 1];

function toOklab([r, g, b]) {
  const [lr, lg, lb] = [r, g, b].map(toLinear);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function fromOklab([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((c) => Math.min(1, Math.max(0, toGamma(c)))).concat(1);
}

/** color-mix(in oklab, a share, b) for opaque colours. */
function mix(a, share, b) {
  const [from, to] = [toOklab(a), toOklab(b)];
  return fromOklab(from.map((c, i) => c * share + to[i] * (1 - share)));
}

const luminance = ([r, g, b]) => 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const tokens = (block) =>
  Object.fromEntries([...block.matchAll(/--(?:color-gx-|gx-(?=tone-text|on-accent))([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));

const defaults = tokens(/@theme\s*\{([^}]*)\}/.exec(strip(await read('tokens.css')))[1]);
const themes = [...strip(await read('themes.css')).matchAll(/\[data-gx-theme="([\w-]+)"\]\s*\{([^}]*)\}/g)];
if (!themes.length) throw new Error('[check-contrast] no themes found');

// The share of danger in every component that uses it as text; all must agree with what is checked here.
const DANGER_TEXT = /color-mix\(in oklab, var\(--color-gx-danger\) (\d+)%, var\(--color-gx-on-surface\)\)/g;
const shares = new Set();
for (const file of ['stat', 'shop', 'upload']) {
  const found = [...(await read(`components/${file}.css`)).matchAll(DANGER_TEXT)];
  if (!found.length) throw new Error(`[check-contrast] ${file}.css no longer mixes danger text`);
  found.forEach((m) => shares.add(Number(m[1]) / 100));
}

const NEON_TEXT = /color-mix\(in oklab, var\(--gx-neon\) (\d+)%, var\(--color-gx-on-surface\)\)/;
const neonShare = NEON_TEXT.exec(await read('components/neon.css'));
if (!neonShare) throw new Error('[check-contrast] neon.css no longer mixes its lettering');

const failures = [];
for (const [name, theme] of [['default', {}], ...themes.map((m) => [m[1], tokens(m[2])])]) {
  const values = { ...defaults, ...theme };
  if (!values['on-accent'] || values['on-accent'] === 'initial') values['on-accent'] = values.ink;
  const page = parseColour(values.page);
  const surface = over(parseColour(values.surface), page);
  const colour = (token, under) => over(parseColour(values[token]), under);
  const backgrounds = { page, surface, chip: mix(surface, 0.85, [1, 1, 1, 1]) };

  for (const [fg, bg, min] of PAIRS) {
    const back = backgrounds[bg] ?? colour(bg, surface);
    const asText = (token, share) => mix(colour(token, surface), share, colour('on-surface', surface));
    const toneShare = values['tone-text']?.endsWith('%') ? parseFloat(values['tone-text']) / 100 : 1;
    const fronts =
      fg === 'danger-text' ? [...shares].map((share) => asText('danger', share))
      : fg === 'neon-text' ? [asText('accent', Number(neonShare[1]) / 100)]
      : fg.endsWith('-text') ? [asText(fg.replace('-text', ''), toneShare)]
      : [colour(fg, back)];
    for (const front of fronts) {
      const ratio = contrast(front, back);
      if (ratio < min) failures.push(`${name}: ${fg} on ${bg} is ${ratio.toFixed(2)}:1, needs ${min}:1`);
    }
  }
}

if (failures.length) {
  console.error(`[check-contrast] ${failures.length} problem(s):\n- ${failures.join('\n- ')}`);
  process.exit(1);
}
console.log('[check-contrast] ok');

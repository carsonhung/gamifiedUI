// Fails when the READMEs or the demo quote an icon, category, sound or version number that is out of date.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFile(path.join(ROOT, file), 'utf8');
const readJson = async (file) => JSON.parse(await read(file));

const iconList = await readJson('packages/gamifiedui-icons/icons.json');
const categories = await readJson('packages/gamifiedui-icons/categories.json');
const { SOUNDS } = await import(pathToFileURL(path.join(ROOT, 'packages/gamifiedui-sfx/dist/sounds.js')));

/** Icons that exist only as an animation are left out of the headline number. */
const icons = iconList.filter((icon) => icon.set !== 'animated').length;
const hongKong = iconList.filter((icon) => icon.set === 'hk').length;
const sounds = Object.keys(SOUNDS).length;

const RULES = [
  { label: 'icon count', expected: icons, pattern: /(\d+) (?:pixel icons|個像素圖示|个像素图标|個 16px|个 16px)/g },
  { label: 'category count', expected: categories.length, pattern: /(\d+) categories/g },
  { label: 'Hong Kong icon count', expected: hongKong, pattern: /(\d+) (?:local|Hong Kong) icons/g },
  { label: 'sound count', expected: sounds, pattern: /(\d+) (?:chiptune|built-in) sounds/g },
];
const FILES = [
  'README.md',
  'packages/gamifiedui-icons/README.md',
  'packages/gamifiedui-sfx/README.md',
  'demo/index.html',
  'demo/src/i18n.ts',
  'demo/src/i18n-pages.ts',
];

const failures = [];
for (const file of FILES) {
  const text = await read(file);
  for (const { label, expected, pattern } of RULES) {
    for (const [quote, number] of text.matchAll(pattern)) {
      if (Number(number) !== expected) failures.push(`${file}: "${quote}", but the ${label} is ${expected}`);
    }
  }
}

const readme = await read('README.md');
for (const name of ['gamifiedui-css', 'gamifiedui-icons', 'gamifiedui-utils', 'gamifiedui-sfx']) {
  const { version } = await readJson(`packages/${name}/package.json`);
  if (!readme.includes(`(packages/${name}) | ${version} |`)) failures.push(`README.md: the package table should list ${name} ${version}`);
}

if (failures.length) {
  console.error(`[check-docs] ${failures.length} problem(s):\n- ${failures.join('\n- ')}`);
  process.exit(1);
}
console.log('[check-docs] ok');

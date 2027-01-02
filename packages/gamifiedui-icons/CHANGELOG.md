# gamifiedui-icons

## 0.3.2

- Published from GitHub with provenance, so npm shows the commit and workflow it was built from.

## 0.3.1

- The license is now MIT. Earlier versions stay under the Apache License 2.0.

## 0.3.0

- Icons stay visible under `forced-colors: active` (Windows High Contrast), where they used to turn
  into blank squares. They take the text colour; set `--gx-icon-forced` on a parent to change it.
- A hanging `price-tag`, a receding `queue` of three heads, a `handshake`, and a `cash-register`
  with the drawer open. `fortune-sticks` is a 籤筒 with one stick out, in the Hong Kong set.
- Three more Hong Kong snacks: `street-soup` (碗仔翅), `bowl-pudding` (砵仔糕) and `herbal-jelly` (龜苓膏).
- Six cooking staples in the food category: `egg`, `shrimp`, `tofu`, `noodles`, `flour` and `soybean`.
- New `neon-sign` icon (a hanging lightbox) in the shopping category, animated with `blink`.
- Eight Hong Kong snacks: `grid-waffle`, `stinky-tofu`, `siu-mai`, `xiaolongbao`, `char-siu-bao`,
  `har-gow`, `tofu-pudding` and `chestnut`.
- New `exit` icon (a figure stepping out of an open door) in the navigation category, animated
  with `nudge-right`, for leaving a place or a screen where `logout` would read as signing out.
- New `whatsapp`, `facebook`, `threads` and `x-com` icons (one-colour pixel marks for share buttons) in the communication category.
- New `basket` icon (a woven basket with a handle) in the shop category, animated with `bob`.
- New `taste` category (Tastes and textures, in the life group) with 10 icons for food games:
  `fluffy`, `crunchy`, `aroma`, `bouncy`, `rich`, `silky`, `wok`, `candy`, `chili` and
  `homemade`.
- New `bubbles` (nature), `layers` (actions) and `crowd` (people) icons.

## 0.2.0

- Breaking: the `interface` category is split into `navigation`, `actions` and `alerts-time`.
  Tools (hammer, axe, rod, dig, stick) move from `equipment` to a new `tools` category, and
  celebrations (gift, balloon, kite, christmas-tree) move from `awards` to `celebrations`.
- Categories now belong to one of five groups (interface, game, world, life, culture). Each
  entry in `categories.json` has a `group`, and the new `groups.json` export lists the groups
  with 繁體 and 简体 names.
- New `fast-forward` icon, animated with `nudge-right`.
- `egg-waffle` is redrawn as staggered round bubbles on a scalloped sheet, so it no longer
  looks like a square grid waffle.

## 0.1.0

- First release, under the Apache License 2.0.
- 349 icons on a 16×16 grid: 317 common UI and game icons in 23 categories (interface, media,
  files, equipment, creatures, classes and magic, flags, sports, places, weather and more),
  10 emoji faces and 22 Hong Kong icons. Shipped as Tailwind `@utility` classes
  (`src/index.css`), plain CSS (`src/all.css`), SVG files and `icons.json` with 繁體 and 简体
  labels and a `category` per icon.
- Every icon has an animated `gx-ia-*` version, driven by 20 pixel-snapped motion presets
  (`gx-im-*`) or hand-drawn frames (fire, laugh, wink, write, tablet, heartbeat, coin-spin,
  bell-ring, typing, loading). They respect reduced motion and can be stopped with
  `gx-icon-paused`, `gx-icon-hover-play` or `gx-icons-paused`.

# gamifiedui-css

## 0.6.1

- Published from GitHub with provenance, so npm shows the commit and workflow it was built from.
- The README's CDN links point at 0.6.

## 0.6.0

- The license is now MIT. Earlier versions stay under the Apache License 2.0.
- The focus ring always shows while `gamepad()` from `gamifiedui-utils` is in use (`data-gx-pad` on `<html>`).

## 0.5.0

- Tooltip: a `gx-tooltip` stays open while the pointer is on the tip, and hides with `data-dismissed`,
  which `tooltips()` from `gamifiedui-utils` sets on Escape.
- Contrast: `vintage` gets a darker `--color-gx-success`, `--color-gx-hp` and `--color-gx-xp`, and
  the default theme a darker `--color-gx-track`, so white on success reads at 4.5:1 and the HP, MP
  and XP fills stand out from their track at 3:1.
- Contrast: the red text of `gx-stat-bad`, a `short` shop price and file errors is mixed towards the
  theme's text colour, so it is readable on panels.
- Contrast: `gx-currency` numbers are darkened in `vintage` by the new `--gx-tone-text` theme hook, and
  their drop shadow follows `--gx-depth`, so flat themes no longer show the number twice.
- Contrast: the default `gx-badge` and the `gx-flip` face use white text on `vintage`'s dark accent, set
  by the new `--gx-on-accent` theme hook.
- Contrast: `gx-neon` lettering is mixed with the theme's text colour instead of white, so signs are
  readable in `vintage`.
- High contrast: under `forced-colors: active` (Windows High Contrast) frames become outlines, and
  bars, sliders, ratings, switches, spinners, calendars and every pressed, selected or current part
  are redrawn in system colours. Before, bars and frames disappeared.
- Fix: `gx-neon-flicker` now stops inside `data-gx-motion="reduce"`, not only for the system setting.
- Fix: `gx-map-glyph` text takes the theme's text colour instead of SVG's default black, which was
  hard to read on dark markers.
- The README documents the currency, shop, hint, credit, status bar, neon, quote, desktop, window
  and map classes.
- Chip: `gx-chip-flat` drops the pixel frame from a static chip that only states a fact, so
  the framed look is left to chips and buttons that can be pressed. Tones and `gx-rarity-*`
  tint a flat chip instead of filling it.
- Badge: `gx-badge-flat` removes the frame and margin, for a badge that sits inside a button.
- Accordion: `gx-accordion-media` leads each entry with a framed picture (`gx-accordion-art`,
  sized by `--gx-accordion-art`) and a `gx-accordion-title` that keeps its case and stacks a chip
  or stat under the name; the body lines up under the title. For order queues, contacts and
  bestiaries.
- Stats: `gx-stat`, an icon and a number for when a sentence would say less (HP, price, days
  left), with icon tones `gx-stat-{hp,mp,xp,gold,good,bad}`, `gx-stat-muted`, a framed
  `gx-stat-chip`, and `gx-stats` for a wrapping row.
- Picker: `gx-picker` holds `gx-pick` tiles (`gx-pick-art`, `gx-pick-label`, `gx-pick-badge`)
  to choose by picture instead of from a dropdown; `aria-pressed` raises the accent frame,
  `disabled` greys a tile, `gx-picker-lg` and `--gx-pick-size` resize them.
- Versus: `gx-versus`, a head-to-head bar whose `--gx-versus` share fills from the start in
  `--gx-versus-us` and the rest in `--gx-versus-them`, with a tie tick in the middle and
  `data-lead` on the leading side.

- Day cycle: `gx-daycycle`, a framed window on the sky with a `gx-daycycle-wheel` that carries
  the sun and moon icons round behind a line of hills. `--gx-daycycle-turn` (degrees) turns the
  wheel in stepped motion, `data-part="morning|noon|afternoon|evening|night"` recolours the sky,
  and `gx-daycycle-sm` / `-lg` resize it. Its colours are new theme tokens:
  `--color-gx-sky-{morning,noon,afternoon,evening,night}`, `--color-gx-ground`,
  `--color-gx-sun` and `--color-gx-moon` (so `bg-gx-sky-night` and friends work too).
  `data-weather="cloudy|rain|storm"` greys the sky, draws pixel clouds in a `gx-daycycle-clouds`
  part, and lets rain fall (slanting in a storm; still under reduced motion), with the tokens
  `--color-gx-overcast`, `--color-gx-cloud`, `--color-gx-storm-cloud` and `--color-gx-rain`.
- Sound controls: `gx-sound`, a mute `gx-sound-toggle` whose `gx-sound-on` / `gx-sound-off`
  icons swap on `aria-pressed`, beside a `gx-sound-volume` slider that greys out while muted.

## 0.4.0

- Quantity: `gx-quantity`, a `− N +` stepper with raised `gx-quantity-btn` buttons, a recessed
  number field without native spinners, and a `data-bump` pop on change.
- Confetti: `gx-particle-confetti` (five theme colours by position, a longer fall) and
  `gx-particle-ribbon` (a 3 x 8 pixel zigzag streamer) for bursts, and a CSS-only
  `gx-ambient-confetti` loop whose pieces tumble as they fall. Hidden under reduced motion,
  like the other particles.
- `gx-card-grid`: a responsive grid for `gx-card` (directly or in `<li>`). Columns fill from
  `--gx-card-grid-min` (12rem; `gx-card-grid-sm` 8rem, `gx-card-grid-lg` 18rem), cards in a row
  share a height, and the gap leaves room for each card's raised depth.
- `gx-inventory`: a recessed tray of `gx-slot` cells with a fixed column count
  (`--gx-inventory-cols`, default 6). Slots shrink rather than wrap on narrow screens, so the
  layout keeps matching arrow-key movement; below a 44px touch target the tray scrolls
  sideways instead of the page. `aria-disabled="true"` dims locked cells.
  Pair either with `gridNav()` in gamifiedui-utils.
- `gx-time` and `gx-timepicker`: a time list (`gx-time-option` with selected, range, disabled
  and next-day `gx-time-tag` states, plus `gx-time-summary`) and a field + toggle + popover
  that shares the `gx-datepicker` look and anchoring. `timeList()` / `timePicker()` in
  gamifiedui-utils render and wire them.

## 0.3.0

- Mini-game parts: `gx-gauge` (a timing gauge with a target zone, a sweet spot and a marker;
  `gx-gauge-vertical` with `gx-gauge-fill` for hold-to-fill), `gx-lane` (a rhythm lane with a
  hit line and notes), `gx-dpad` (four buttons in a cross that light up to show a pattern) and
  `gx-btn-hold` (no long-press menu or text selection on phones). The game loop writes
  `--gx-value`, `--gx-zone-*` and `--gx-at` every frame, so none of them transition.
- `gx-dialog` parts for questions: `gx-dialog-scene` (a portrait beside a `gx-textbox`, which
  widens the dialog on larger screens), `gx-dialog-text` and `gx-dialog-actions` (buttons
  aligned right). `confirmDialog()` in gamifiedui-utils builds them.
- `gx-flip`: a card draw / reveal. Each card shows its back, then turns over once when
  inserted; stagger a row with `--gx-flip-delay`, frame it with `gx-rarity-*`. Reduced motion
  shows the face at once. Pair it with the new `flip` sound in gamifiedui-sfx.

## 0.2.0

- New `glass` theme (XR-style): lightly translucent flat surfaces, a thin light rim, soft
  depth, no bevels or gradients, pill controls and sentence-case labels.
- New `vintage` theme: a classic Windows PC game desktop (white window frames, thin grey
  borders, soft shadows, rounded tiles, light blue taskbar tone).
- Breaking: the `gameboy` and `parchment` themes are removed; elements using them fall back to
  `arcade`. Use `vintage`, or copy their old `--color-gx-*` values from 0.1.0 into your own theme.
- `--color-gx-page` / `--color-gx-on-page` (utilities `bg-gx-page`, `text-gx-on-page`) for
  the background behind panels, so light-surface themes keep readable page text. HUD wells
  (`gx-counter`, `gx-quest`, `gx-timer`, `gx-skill-key`) now use them, and `--color-gx-on-ink`
  colours text on dark scrims (video overlays, skill cooldowns), so all stay legible on light
  themes.
- Desktop shell: `gx-desktop` with `gx-desktop-icon` launchers, `gx-window` (title bar,
  controls, body), `gx-taskbar` and `gx-start-menu`.
- Shape hooks any theme can set (all default to the existing pixel look, so nothing changes
  without them): `--gx-radius`, `--gx-radius-control`, `--gx-radius-field`,
  `--gx-radius-check`, `--gx-backdrop`, `--gx-elevation`,
  `--gx-case`, `--color-gx-frame`, `--gx-line`, `--gx-focus-width`, `--gx-bevel`,
  `--gx-sheen`, `--gx-bar-height`, `--gx-bar-texture`, `--gx-bar-easing`, `--gx-stripe`.
- Rounded themes now round alert and toast icon badges and the toast close button, and drop the
  tone stripe (`--gx-stripe: 0`) that bent into a crescent at large radii.
- Toggled ghost buttons (`aria-pressed="true"`) take an accent tint, so the state shows in
  themes without depth.
- `gx-map`: a themed world-map viewport and toolbar plus SVG parts (land, roads, places with
  current / visited / unexplored / locked states, pin, name plates).
- `gx-hint` (control hint line that fades with `data-hidden`), `gx-credit` (corner info chip)
  and `gx-statusbar` (status line under a window or panel).
- Visual-novel reader controls: `gx-textbox-controls` (text speed, Auto, Skip, Log) and the
  `gx-textbox-log` history list.
- `gx-btn-tint` with `--gx-btn-tint`: give a button any colour in one property; hover follows
  it and the label turns black or white by the tint's lightness (`--gx-btn-tint-fg` to
  override).
- `gx-btn-tile`: an item, shop or level button with a picture (`gx-btn-art`) beside a label
  (`gx-btn-label`) and a meta line (`gx-btn-meta`). `gx-btn-tile-stacked` puts the picture on
  top as a postcard; `--gx-btn-art-size` and `--gx-btn-art-ratio` size it.

## 0.1.0

- First release, under the Apache License 2.0.
- Tokens (`--color-gx-*` including `--color-gx-track` for empty bars, `--font-gx`, `--gx-px`, `--gx-depth`, motion and z-index scales) and
  three era themes: `arcade` (default), `gameboy`, `parchment` via `data-gx-theme`.
- Components: `gx-btn` (2.5D press), `gx-panel`, `gx-bar` (HP/MP/XP), `gx-badge`,
  `gx-dialog` (native `<dialog>`), `gx-textbox` (RPG dialogue box).
- Feedback: `gx-alert`, `gx-toast` in a `gx-toast-stack` (with an "achievement unlocked"
  variant and a stepped slide-in / slide-out), `gx-spinner`.
- Navigation and overlays: `gx-tabs` / `gx-tab`, `gx-tooltip` (hover and focus).
- Forms: `gx-field`, `gx-input`, `gx-checkbox`, `gx-radio`, `gx-switch`.
- Game parts: `gx-card`, `gx-slot` (inventory cell with count), `gx-kbd`, and the shared
  `gx-rarity-{common,rare,epic,legendary}` modifier with `--color-gx-*` rarity tokens.
- Media: `gx-frame` (pixel picture frame with caption, aspect and pixelated modifiers),
  `gx-avatar`, `gx-video` (frame for native `<video controls>` plus a `gx-video-play` overlay).
- Chinese / CJK: Fusion Pixel 12px fallback in `--font-gx`, Simplified glyphs under
  `:lang(zh-Hans)`, `--gx-text-{sm,md,lg}` size tokens that snap to 12px / 24px for
  `zh`, `ja` and `ko`, and `line-break: strict`.
- Utilities: `gx-depth-*`, `gx-pixel-frame`, `gx-pixelated`, `gx-iso`, `gx-sprite` with
  `gx-sprite-{w,h,frames,scale,ms}-*`.
- Menus and navigation: `gx-menu` (blinking ▶ cursor), `gx-dropdown`, `gx-accordion`,
  `gx-pagination`, `gx-breadcrumb`, `gx-drawer`, `gx-stepper`.
- Data display: `gx-slider`, `gx-table` with `gx-rank-{1,2,3}`, `gx-chip`, `gx-divider`,
  `gx-skeleton`.
- Game UI: `gx-rating` (hearts or stars), `gx-counter`, `gx-reward` (level-up / loot modal),
  `gx-quest` / `gx-objective`, `gx-skill` (cooldown sweep), `gx-float` (damage and heal numbers).
- `gx-icon` sizes snap to the 16px icon grid (16 / 32 / 48 / 64px), plus tones,
  `gx-icon-shadow` and `gx-icon-tile`. Icons themselves come from `gamifiedui-icons`.
- Time and dates: `gx-timer` (countdown / stopwatch readout with warning, critical and done
  states), `gx-calendar` (today, selection, ranges, events, daily-login stamps) and
  `gx-datepicker` (popover calendar for a date or a date range).
- Upload: `gx-dropzone` (works as a plain file picker, marching-ants border while dragging),
  `gx-file-list` / `gx-file` with progress and error states.
- Particles: `gx-burst` / `gx-particle` bursts and CSS-only `gx-ambient` snow, rain, embers and petals.
- Prebuilt CDN stylesheets in `dist/` (`gamifiedui.min.css`, `gamifiedui-core.min.css`) that
  need no Tailwind.
- All motion follows `prefers-reduced-motion` and `data-gx-motion="reduce"`.

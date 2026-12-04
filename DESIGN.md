---
name: Planlayıcı
description: Turkish daily planner and language program whose progress is built, cell by cell, on a visible construction grid.
colors:
  canvas: "#EDF2F3"
  card: "#FFFFFF"
  card-sunk: "#F1F6F7"
  ink: "#0F242B"
  mute: "#5B6F75"
  hairline: "#DCE6E8"
  cell-off: "#C9D5D8"
  accent: "#0E6E7A"
  on-accent: "#FFFFFF"
  hero-plane: "#123B4A"
  on-hero: "#FFFFFF"
  gold: "#E9A92E"
  coral: "#FF6B4A"
  signal-red: "#E0483A"
  signal-yellow: "#E9A92E"
  signal-yellow-text: "#8A5A00"
  signal-green: "#1E9460"
  canvas-dark: "#0A1A20"
  card-dark: "#10252D"
  ink-dark: "#E8F3F4"
  hairline-dark: "#1E3B45"
  accent-dark: "#56D0D6"
  hero-plane-dark: "#16404D"
  gold-dark: "#FFC857"
typography:
  headline:
    fontFamily: "System (Roboto on Android, system-ui on web)"
    fontSize: "22px"
    fontWeight: 800
  hero-title:
    fontFamily: "System (Roboto on Android, system-ui on web)"
    fontSize: "20px"
    fontWeight: 800
  title:
    fontFamily: "System (Roboto on Android, system-ui on web)"
    fontSize: "17px"
    fontWeight: 800
  body:
    fontFamily: "System (Roboto on Android, system-ui on web)"
    fontSize: "16px"
    fontWeight: 400
  row-title:
    fontFamily: "System (Roboto on Android, system-ui on web)"
    fontSize: "15.5px"
    fontWeight: 600
  secondary:
    fontFamily: "System (Roboto on Android, system-ui on web)"
    fontSize: "14px"
    fontWeight: 400
  label:
    fontFamily: "System (Roboto on Android, system-ui on web)"
    fontSize: "12.5px"
    fontWeight: 700
rounded:
  card: "22px"
  row: "16px"
  field: "14px"
  button: "14px"
  pill: "999px"
  cell: "18%"
spacing:
  hair: "1px"
  cell-gap: "3px"
  row: "8px"
  card-gap: "10px"
  inline: "12px"
  grid: "14px"
  card-pad: "18px"
  screen: "16px"
  construction: "24px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.button}"
    padding: "0 16px"
    height: "44px"
  button-default:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    padding: "0 16px"
    height: "44px"
  button-small:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    padding: "0 12px"
    height: "40px"
  chip:
    backgroundColor: "{colors.card-sunk}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 14px"
    height: "40px"
  chip-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.canvas}"
    rounded: "{rounded.pill}"
    padding: "0 14px"
    height: "40px"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "{spacing.card-pad}"
  card-hero:
    backgroundColor: "{colors.hero-plane}"
    textColor: "{colors.on-hero}"
    rounded: "{rounded.card}"
    padding: "{spacing.card-pad}"
  hero-next-step:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.row}"
    padding: "10px"
  input:
    backgroundColor: "{colors.card-sunk}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "0 12px"
    height: "44px"
  task-row:
    backgroundColor: "{colors.card-sunk}"
    textColor: "{colors.ink}"
    rounded: "{rounded.row}"
    height: "60px"
---

# Design System: Planlayıcı

## Overview

**Creative North Star: "The Construction Grid"**

Planlayıcı's progress is built on a visible construction grid, after Wim Crouwel's gridded type specimens. Every big figure the user tracks (today's plan count, the date, the pomodoro countdown, a routine streak, word counts) is a numeral assembled from square cells on a 5×7 matrix, with the unlit cells left faintly visible so the scaffolding always shows. Every sequence the user moves through (lessons in a level, cards in a deck, the last 14 days of a routine, today's tasks) is a track of cells: filled for done, outlined for current, faint for what remains. When a value changes, the numeral rebuilds column by column. The construction grid and its cell numerals are the identity; everything else stays plain so they carry the screen.

The system lives inside the user's theme. Themes and accent palettes are user choices (seven themes, fourteen palettes, light and dark), so no surface hardcodes a hue: colour, corner radius, border width and shadow all come from `buildTheme`. The frontmatter records the default Nişan light theme (dark counterparts suffixed `-dark`); treat them as role values, not as fixed brand colours. Density is moderate, phone-first but desktop-equal: single column on phones, a `Grid` of cards that reflows by measured width on wide screens, with a 240px sidebar from 900px.

The grid has a boundary. The daily verse and hadith card stays quiet: a plain card with a thin gold border, an outline icon, Arabic right-to-left at 21/38 and the Turkish translation at 16/24, and no cells, no construction lines, no motion. Playful devices never touch it.

**Key Characteristics:**
- 5×7 cell numerals for every headline figure; unlit cells shown at 6–8% ink (or 8% on the hero plane).
- Cell tracks for every sequence: done filled, current outlined at 1.5px, remaining faint.
- One construction-gridded card per screen: 1px lines every 24px at 5–6% opacity.
- Theme-owned colour, radius and shadow; never fixed per surface.
- System sans at heavy weights (700–800) for titles and labels; no display font.
- Outline stroke icons (Ionicons `-outline`) without tinted badges.
- Motion is small and native-driven; reduced motion swaps values instantly.

## Colors

A restrained neutral field with one theme accent, a dark hero plane for the dominant card, and gold reserved for achievement on that plane.

### Primary
- **Theme Accent** (`accent`): primary buttons, selected segments and day pickers, switches, the default cell colour in a CellTrack, the running pomodoro numeral, focus ring on web (via `accT`). The accent palettes (Pudra, Lavanta, Nane, Gökyüzü, Şeftali, Limon, Kobalt, Mor, Turkuaz, Yeşil, Turuncu, Pembe, Bordo, Grafit) replace it at the user's request; pastel palettes switch on-accent to a dark ink (#1A1A24) and route accent text to a darker `text` tone (`accT`) so labels stay legible.
- **Hero Plane** (`hero-plane`): the background of each screen's dominant card (Home hero, Language "Bugünkü planın"). In dark mode it falls back to the theme's `card2` unless the theme sets its own (Nişan does).

### Secondary
- **Gold** (`gold`): achievement on the hero plane only by default: lit cells of the Home date numeral, the A1–C2 level blocks, the plan count once complete, today's cell in the week strip, Home's daily-goal track. Text on a gold fill uses #2A1D00. Also the border tint (45%) and icon colour of the verse/hadith card, where light mode darkens it to #B07A0A for contrast.

### Tertiary
- **Module colours** (`modColor`): each section owns a fixed light/dark hue pair (Görevler red, Rutin violet, Takvim blue, İngilizce #2F63D9, Almanca #C0392B, and so on). Used for that section's icons, its cell tracks (FlashDeck, Quiz) and routine streak numerals. Routines carry their own user-picked colour the same way.
- **CEFR level ramp** (`LV_COLORS`, A1→C2: #1E9460, #2E8B57, #2F63D9, #4A55C8, #7A4FE0, #C8326E): level badges and each level's row in Seviyeler.

### Neutral
- **Canvas** (`canvas`): app background behind cards.
- **Card** (`card`) and **Sunk Card** (`card-sunk`): card surfaces, and the recessed surface for inputs, chips, task rows, progress-bar troughs.
- **Ink** (`ink`) and **Mute** (`mute`): primary and secondary text. Unlit numeral cells are ink at 6% (light) and track cells ink at 7% (light) / 10% (dark).
- **Hairline** (`hairline`): card borders where the theme has `bw: 1`, list dividers, the Araçlar table rules.
- **Cell Off** (`cell-off`): switch track when off, scrollbar thumb on web.
- **Signals** (`signal-red`, `signal-yellow`, `signal-yellow-text`, `signal-green`): task priority, calorie levels, battery fill, review grades. Yellow text always uses the darker `signal-yellow-text`.

### Named Rules
**The Theme Owns The Hue Rule.** Components read colour from the theme object (`t.acc`, `t.hero`, `t.gold`, `t.line`), from `modColor`, or from user-picked routine colours. A new surface never introduces a fixed hex of its own.

**The Gold Is Earned Rule.** Gold marks completion and today on the hero plane. A gold numeral means the plan is finished; do not use gold for neutral emphasis.

## Typography

**Display Font:** none; big figures are cell-built (see CellText)
**Body Font:** platform system sans (Roboto on Android, system-ui on web); no custom font is loaded
**Label/Mono Font:** same family; `tabular-nums` for small inline digits (week strip, battery)

**Character:** A plain neutral grotesk set heavy. The voice of a title comes from weight 800 and tight line counts, not from a typeface; the expressive "display" layer is the 5×7 cell matrix.

### Hierarchy
- **Cell numeral** (CellText; cell 8–9px for hero figures, 7px for completion figures, 4–5px for inline stats and routine streaks): today's plan count, the date, the pomodoro countdown, completion percentages, word counts. Scales with the system font scale up to 1.3×.
- **Headline** (800, 22px): screen-level H2.
- **Hero title** (800, 20px): the line beside the hero numeral ("Bugünkü planın"). Home's weekday name runs 800 at 24px with -0.5 tracking.
- **Title** (800, 17px): card titles (H3) and SectionHead titles.
- **Body** (400, 16px): default text, input text. Long help copy capped at 680px wide.
- **Row title** (600, 15.5px; 800 inside the hero): task and step rows.
- **Secondary** (400, 13–14px, mute): sublines, meta, explanations.
- **Label** (700–800, 12–13px): chip text, level-block captions, meta tags, section-group headings in the sidebar.

### Named Rules
**The Numbers Are Built Rule.** A figure that is the point of a card is a CellText, not large type. Plain text numerals are for inline counts ("11 / 240 ders").

**The No Eyebrow Rule.** Titles stand alone. Context lines sit below the title or numeral in secondary text, never as a small uppercase label above it.

## Layout

The screen is one scrolling column, 16px padding, max 1040px wide and centred, with 16px between cards. Cards stack by priority: the dominant gridded card first, then the next most useful card directly beneath (on Language: hero, ProgramCard, Seviyeler).

`Grid` reflows cards by the measured container width (`min` 250–330px per column, 12–14px gutter) and never opens more columns than it has children. Navigation: below 600px a floating bottom tab bar (24px radius, inset 12px, 4 tabs plus Menü); 600–899px an 88px left rail; 900px and up a 240px sidebar with grouped sections and search.

Inside a card: 10px default gap, 12px inside the hero, 8px row gaps, 12px between an icon and its text. Cell tracks use 1–4px gaps. The construction grid steps every 24px.

CellTrack with `cols` fits whole cells to the measured width: Seviyeler lays each level as rows of 20 (14px max cells, 3px gap); the hero's A1–C2 strip uses six equal blocks of 10 columns (6px cells, 1px gap). Without `cols` a track wraps at its given cell size.

### Named Rules
**The One Gridded Card Rule.** Only a screen's dominant card draws the construction grid (`Card grid` or `GridBg`). Every other card is plain.

**The Remaining Is Visible Rule.** A sequence shows all of its items, done and not, as cells. Do not collapse remaining work into a percentage bar when the count fits (Home switches to a bar only above 40 items).

## Elevation & Depth

Depth is theme-dependent. Nişan, Yumuşak and Orman have `shadow: true`: one soft ambient shadow on plain cards (web `0 6px 22px rgba(15,50,60,0.08)` light, `0 6px 20px rgba(0,0,0,0.35)` dark; native radius 14, offset 5, elevation 3/2). Sade, Klasik, Okyanus and Gece are flat and draw a 1px hairline border instead (`bw: 1`). Tinted cards (any card given a `bg`) never take a shadow. The floating tab bar carries the strongest shadow (`0 10px 30px rgba(15,50,60,0.16)` light). The hero plane is flat; it separates by tone alone.

### Named Rules
**The Theme Decides Depth Rule.** Never add a shadow or border a theme did not ask for; call `shadow(t)` and use `t.bw`.

## Shapes

Corners come from the theme's shape set: `r` (cards; 10–30px across themes, 22px in Nişan), `rm` (rows and step rows), `rs` (fields, segments), `rb` (buttons; 999 in Yumuşak makes them pills). The Home hero adds 4px to `r`. Chips, level badges and meta pills are always full pills. Inside the grammar, the cell is the unit: small squares with 18% corner rounding for glyph cells and 20% (min 2px) for track cells, with a 12px square at 3px radius as the priority marker on task rows. Switches are 50×30 tracks with a 24px knob.

## Components

### Buttons
- **Shape:** theme button radius (14px in Nişan), 1px border, min height 44px (40px small).
- **Primary (`kind="pri"`):** accent fill, on-accent text 700 15px, optional 18px icon at 6px gap.
- **Default:** card fill, hairline border, ink text. **Ok / Danger:** green at 16% fill with 40% border; red text with 50% red border. **Inverse (`inv`):** on-accent at 15% for use on accent planes.
- **Hero button:** on the hero plane, white at 16% with a 40% white border, or solid white with hero-coloured text.
- **Pressed:** opacity 0.9 and scale 0.96 in soft themes; opacity 0.75 otherwise. Disabled: opacity 0.45.

### Chips
- **Style:** full pill, 40px min height, 14px side padding, sunk-card fill with hairline border, 700 text.
- **State:** selected fills with ink (or a passed colour) and inverts text.

### Cards / Containers
- **Corner Style:** theme `r`.
- **Background:** `card`; tinted state cards use a signal or gold colour at 10–15% with a 40–50% border (level finished, monthly review due, deck finished).
- **Shadow Strategy:** see Elevation; tinted cards are flat.
- **Border:** theme `bw`, hairline colour.
- **Internal Padding:** 18px in soft themes, 16px otherwise; 10px gap.

### Inputs / Fields
- **Style:** 44px min height, 16px text, sunk-card fill, 1px hairline border, `rs` radius, 14px 700 mute label above.
- **Focus:** on web a 2px `accT` outline offset 2px; caret in `accT`.

### Navigation
- **Phone:** floating bottom bar; active tab shows a pill (accent at 16% / 22% dark) behind a filled icon, 800 accent-text label; inactive outline icons in mute. A running pomodoro takes a tab slot and shows its remaining time.
- **Desktop:** 240px sidebar on `card` with a right hairline; logo tile on the hero plane with a gold mark.

### Cell Numeral (signature)
`CellText`: each character drawn on a 5×7 matrix (digits, `/`, `:`, `%`, `-`), cell gap 22% of cell size, letter gap 3× that. Lit cells in the passed colour, unlit cells at 6% ink (or 8% white/on-hero on the hero plane), so the matrix reads as a scaffold. Animated glyphs rebuild column by column when the value changes: 160ms + 18ms per column, 50ms stagger per character, scale 0.2→1 with fade, native driver; the unlit cell always stays underneath so no hole opens. Values that tick (the pomodoro clock) and the static date use `anim={false}` memoised glyphs. Exposed to assistive tech as a single text label.

### Cell Track (signature)
`CellTrack`: one cell per item, wrapping; done = filled colour, current = colour at 12% with a 1.5px outline, remaining = ink at 7% (10% dark) or a passed off colour. Announced as a progressbar with `done / total`.

### Construction Grid (signature)
`GridBg` / `Card grid`: absolutely positioned 1px lines every 24px, ink at 5% on plain cards, white or on-hero at 6% on the hero plane. Hidden from accessibility, pointer-events off.

### Hero Plan Card (signature)
The dominant Language card on the hero plane: level pill and lesson line, an 8px-cell plan count beside the hero title, three step rows (done rows at white 12%, the next step a solid white row with the module-coloured action icon), then the six-block A1–C2 strip in gold and the total in secondary text.

### Section Head and Tool Table
`SectionHead`: a 21px outline icon in the section colour (no badge), 17/800 title, optional 12.5px subline and right slot. Araçlar is a two-column table ruled with hairlines that bleed to the card edge, each cell a 22px outline icon with a 14/800 label and a 12px subline; pressed cells tint with the module colour at 10%.

### Feedback motion
`useBump`: a correct answer scales the card to 1.04 over 240ms; a wrong one shakes it horizontally (-6, 5, -3, 2px) over 320ms. FlashDeck waits for the bump before advancing the queue. Answers reveal by fading up 10px over 200ms. Reduced motion disables both.

## Do's and Don'ts

### Do:
- **Do** build every headline figure with CellText and every countable sequence with CellTrack, in the theme accent, the module colour, or gold on the hero plane.
- **Do** keep exactly one construction-gridded card per screen, and put the screen's key figure on it.
- **Do** read all colour, radius, border and shadow from the theme object (`t.*`, `shadow(t)`, `modColor`), so every theme and palette still works in light and dark.
- **Do** use outline stroke icons at 21–24px in the section colour, standing alone without a tinted badge.
- **Do** use `anim={false}` for values that change every second, and respect reduced motion (instant swap).
- **Do** keep the verse and hadith card plain: thin gold border, outline icons, generous Arabic line height, no cells, grid or motion.
- **Do** keep touch targets at 44px minimum (40px for small buttons and chips with hitSlop).

### Don't:
- **Don't** use rounded progress rings or stacks of equal pastel cards to show progress; that is the category default this system replaces.
- **Don't** draw the construction grid on secondary cards.
- **Don't** hardcode hex colours in a surface; a fixed value breaks the user's theme choice.
- **Don't** put an eyebrow or small uppercase kicker above a title or numeral.
- **Don't** use emoji as interface icons or in completion copy.
- **Don't** animate ticking values or run decorative motion; the app runs on old phones and on battery.

## Verification gaps

This record is derived from the shipped code and browser renders at 390×844 and 1280×800 (light and dark, `.impeccable/review/`). Not yet verified on a device: no Android emulator capture, no capture at system font scale 1.3 (CellText scaling is verified in code only), and the FlashDeck, Quiz and all-done gold hero states are verified in code only.

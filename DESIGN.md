---
name: Gamify
description: A loyalty punch card for real-life effort; every day done lands a stamp.
colors:
  background: "#EFEDF8"
  surface: "#FFFFFF"
  surface-variant: "#E3E0F4"
  on-surface: "#1B1740"
  on-surface-variant: "#57527A"
  outline: "#7C77AA"
  primary: "#2B1FA0"
  on-primary: "#FFFFFF"
  flood: "#2B1FA0"
  on-flood: "#FFFFFF"
  on-flood-muted: "#CFCBF5"
  on-flood-faint: "#5247BD"
  primary-container: "#DAD5FA"
  on-primary-container: "#1F1680"
  error: "#B3261E"
  ripple: "rgba(27, 23, 64, 0.12)"
  on-ink: "#FFFFFF"
  ink-fitness: "#C8322B"
  ink-knowledge: "#1F5FBF"
  ink-creativity: "#9C2FB0"
  ink-wellbeing: "#1B7F52"
  ink-social: "#C84B0C"
  ink-overall: "#D99E00"
  on-ink-overall: "#1B1740"
  background-dark: "#121026"
  surface-dark: "#1D1A3A"
  surface-variant-dark: "#2A2652"
  on-surface-dark: "#ECEAFB"
  on-surface-variant-dark: "#B4AFD6"
  outline-dark: "#6F6A9C"
  primary-dark: "#B9B0FF"
  on-primary-dark: "#1A1266"
  flood-dark: "#3A2FB0"
  on-flood-dark: "#E4E0FF"
  on-flood-muted-dark: "#B4AFD6"
  on-flood-faint-dark: "#5A50CC"
  primary-container-dark: "#3A2FB0"
  on-primary-container-dark: "#E4E0FF"
  error-dark: "#FFB4AB"
  ripple-dark: "rgba(236, 234, 251, 0.16)"
  on-ink-dark: "#121026"
  ink-fitness-dark: "#FF8A80"
  ink-knowledge-dark: "#8FB4FF"
  ink-creativity-dark: "#E29BF2"
  ink-wellbeing-dark: "#6FD9A6"
  ink-social-dark: "#FFA24D"
  ink-overall-dark: "#F5C542"
  on-ink-overall-dark: "#121026"
typography:
  display:
    fontFamily: "sans-serif-condensed, Avenir Next Condensed"
    fontSize: "57px"
    fontWeight: 700
    lineHeight: "64px"
    fontFeature: "tnum"
  headline:
    fontFamily: "system-ui"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: "36px"
  title:
    fontFamily: "system-ui"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: "28px"
  subtitle:
    fontFamily: "system-ui"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: "24px"
  body:
    fontFamily: "system-ui"
    fontSize: "16px"
    lineHeight: "24px"
  small:
    fontFamily: "system-ui"
    fontSize: "14px"
    lineHeight: "20px"
  label:
    fontFamily: "system-ui"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: "20px"
  numeral:
    fontFamily: "sans-serif-condensed, Avenir Next Condensed"
    fontWeight: 700
    fontFeature: "tnum"
rounded:
  bar: "4px"
  field: "8px"
  card: "16px"
  pill: "24px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  xxl: "32px"
components:
  button-filled:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 24px"
    height: "48px"
  button-tonal:
    backgroundColor: "{colors.primary-container}"
    textColor: "{colors.on-primary-container}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 24px"
    height: "48px"
  button-text:
    textColor: "{colors.primary}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 12px"
    height: "48px"
  button-danger:
    textColor: "{colors.error}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 12px"
    height: "48px"
  button-inverse:
    backgroundColor: "{colors.on-flood}"
    textColor: "{colors.flood}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 24px"
    height: "48px"
  button-inverse-text:
    textColor: "{colors.on-flood}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 12px"
    height: "48px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body}"
    rounded: "{rounded.field}"
    padding: "8px 12px"
    height: "48px"
  chip:
    textColor: "{colors.on-surface}"
    typography: "{typography.small}"
    rounded: "{rounded.field}"
    padding: "0 12px"
    height: "40px"
  chip-selected:
    backgroundColor: "{colors.primary-container}"
    textColor: "{colors.on-primary-container}"
    typography: "{typography.label}"
    rounded: "{rounded.field}"
    padding: "0 12px"
    height: "40px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.card}"
    padding: "16px"
  card-flood:
    backgroundColor: "{colors.flood}"
    textColor: "{colors.on-flood}"
    rounded: "{rounded.card}"
    padding: "16px"
  bar-track:
    backgroundColor: "{colors.surface-variant}"
    rounded: "{rounded.bar}"
    height: "8px"
  bar-fill:
    backgroundColor: "{colors.primary}"
    rounded: "{rounded.bar}"
    height: "8px"
  nav-bar:
    backgroundColor: "{colors.surface-variant}"
    textColor: "{colors.on-surface-variant}"
    height: "80px"
  nav-pill-active:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.card}"
    width: "64px"
    height: "32px"
  stamp-done:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.numeral}"
    size: "28px"
  stamp-pale:
    backgroundColor: "{colors.primary-container}"
    textColor: "{colors.on-primary-container}"
    typography: "{typography.numeral}"
    size: "28px"
  stamp-open:
    textColor: "{colors.on-surface-variant}"
    typography: "{typography.numeral}"
    size: "28px"
---

# Design System: Gamify

## Overview

**Creative North Star: "The Punch Card"**

Gamify looks like a loyalty punch card: repeated real acts add up to a real treat. A Weekly target is a row of slots, and every day done lands a round ink stamp in one of them. The world refuses the streak flame and the progress ring of the usual habit tracker; progress here is counted in stamps and read in heavy condensed numerals.

The shell is ink-tinted paper in light and deep indigo in dark, following the phone's setting (`userInterfaceStyle: automatic`). One stamp-pad indigo carries the active navigation pill, the main actions and the running timer. Five Stat inks (Fitness red, Knowledge blue, Creativity violet, Wellbeing green, Social orange) and the overall Level's gold print the stamps, level bars and XP dots of whatever they belong to. Structure is plain Material: a flat top bar, cards on the ground colour, a bottom navigation bar, 48dp pill buttons. The one authored motion is the large stamp landing on the XP earned screen.

It is an Operate-mode tool used for a few seconds around a real activity, so density is low, the main action is always a filled pill at the right edge of its card, and nothing decorative competes with Start, Done and the stamp row. It should not read as childish, corporate, or too quiet to feel like winning, and it carries no medieval, fantasy or RPG framing.

**Key Characteristics:**
- Round stamps, each one solid disc of ink sitting upright, with dashed outlines for open slots.
- One indigo for action and the running timer; five Stat inks for what was earned.
- Flat tonal surfaces: no shadows, no elevation, no divider lines.
- Heavy condensed tabular numerals for minutes, XP and Levels; platform sans for everything else.
- Light and dark are both first-class and share every role name.

## Colors

Indigo-tinted paper and one stamp-pad indigo, with five saturated inks reserved for the five Stats. Every role exists in light and in dark; the frontmatter carries dark values under the same slug with a `-dark` suffix.

### Primary
- **Stamp-Pad Indigo** (`primary`, `flood`): filled buttons, the active navigation pill, focused field borders, the default stamp and bar ink, text buttons. In dark, `primary` lightens to a lavender for use on dark surfaces while `flood` stays a deep indigo that can hold a whole card.
- **Indigo Wash** (`primary-container` / `on-primary-container`): tonal buttons, selected chips and pale stamps.
- **Flood text set** (`on-flood`, `on-flood-muted`, `on-flood-faint`): primary text, secondary text and open slots, and bar tracks on a flooded card.

### Secondary
- **Fitness Red** (`ink-fitness`), **Knowledge Blue** (`ink-knowledge`), **Creativity Violet** (`ink-creativity`), **Wellbeing Green** (`ink-wellbeing`), **Social Orange** (`ink-social`): the ink of a Stat. A Habit prints in the ink of the Stat it feeds most; anything without a Stat prints in Stamp-Pad Indigo. Text and numerals on a Stat ink use `on-ink`.
- **Overall Gold** (`ink-overall`): the overall Level's stamp and bar, Rewards tied to the overall Level, and the Goal bonus dot on XP earned. It is too light for white, so text on it uses `on-ink-overall`.

### Neutral
- **Ink-Tinted Paper** (`background`): the ground of every screen and of the top bar.
- **Card Stock** (`surface`): cards and text fields.
- **Pad Tint** (`surface-variant`): the navigation bar and empty bar tracks.
- **Wet Ink** (`on-surface`) and **Dry Ink** (`on-surface-variant`): primary and secondary text.
- **Slot Line** (`outline`): field and chip borders, the dashed outline of an open slot, the edge of a pale stamp, the outline of an empty bar.
- **Error** (`error`): form error lines and the danger button label only.
- **Ripple** (`ripple`): the Android press ripple on buttons and chips.

### Named Rules
**The Ink Means Stat Rule.** A Stat ink appears only on something that belongs to that Stat: its stamps, its level bar, its XP dot. Never use an ink as decoration or to distinguish unrelated things.

**The Flood Rule.** A running timer floods its whole card in `flood`, and everything on it switches to the flood set: text `on-flood`, secondary text and open slots `on-flood-muted`, tracks `on-flood-faint`, stamps and the Stop/Save button filled `on-flood`. Stat inks do not print on a flood.

## Typography

**Display Font:** the platform's condensed sans (`sans-serif-condensed` on Android, Avenir Next Condensed on iOS), numerals only
**Body Font:** the platform sans (Roboto on Android, San Francisco on iOS); no family is set

**Character:** Plain system text with one loud voice: heavy, condensed, tabular numerals for the things that were earned. System faces are a constraint of the brief (Material structure, no new dependencies), not a taste default.

### Hierarchy
- **Display** (700, 57/64, condensed, tabular): large numerals. The XP earned total is the one enlargement (88/96, fitted to one line inside the stamp).
- **Headline** (700, 28/36): tab screen titles in the top bar; with `numeral`, the elapsed minutes of a running timer.
- **Title** (700, 22/28): card names, pushed-screen titles, the overall Level row.
- **Subtitle** (600, 16/24): Stat names in level rows.
- **Body** (400, 16/24): running text, field text.
- **Small** (400, 14/20): card meta lines, unselected chips, error lines.
- **Label** (600, 14/20): button labels, field labels, selected chips. Navigation bar labels use it at 12/16.
- **Numeral** (700, condensed, tabular; no size of its own): spread onto another step wherever minutes, XP or a Level number is printed.

### Named Rules
**The Counted Things Rule.** Minutes, XP and Levels are set in `numeral`; words never are.

**The Scaling Rule.** All text follows the phone's font-size setting. Only text printed inside a stamp is fixed, because the stamp does not grow with it.

## Layout

A single scrolling column per screen. Screens pad 16 on all sides with a 12 gap between cards and sections; the XP earned screen centres its content with 32 padding and 24 gaps. Inside cards: 16 padding, 4 between text lines, 8 above the action row, 12 between the stamp row and its button. Stamps sit 4 apart and wrap. Form fields sit 12 below the previous one; chips sit 8 apart and wrap. The spacing steps in use are 4, 8, 12, 16, 24 and 32.

A card's main action keeps to the right edge and drops onto its own line when a long stamp row pushes it; a running timer takes the full line. Text buttons at a card's foot are pulled 12 left so their labels align with the card's text. Every scroll container adds the bottom safe-area inset so the last control clears the Android navigation bar; a pinned footer takes that inset instead. Touch targets are 48 high for buttons and fields; chips are 40 with 4 of extra hit slop. The app is portrait only and has no breakpoints.

## Elevation & Depth

Flat. There are no shadows and no elevation anywhere: the top bar has its shadow removed and takes the ground colour, and the navigation bar has zero elevation and no top border. Depth is tonal only: card stock on tinted paper, the pad tint under the navigation, and the indigo flood for the one card that is live.

### Named Rules
**The Flat Paper Rule.** Surfaces separate by colour role, never by shadow or divider line.

## Shapes

Three radii and a circle. Cards are softly rounded (16), fields and chips are tighter (8), bars are fully rounded at their 8 height (4), and buttons and the navigation pill are full pills (24 on a 48 button, 16 on the 32 pill). Stamps are always circles. Borders are 1 on fields, chips and empty bar tracks, 2 on a focused field and on small stamp outlines; a stamp's outline grows with the stamp (size / 20, minimum 2). Dashed borders belong to open slots alone.

## Components

### Buttons
One button, six variants. Tactile and plain: a pill with a label.
- **Shape:** full pill (24 radius), 48 minimum height, label in `label`, centred.
- **Filled:** `primary` with `on-primary`, 24 horizontal padding. A screen's or card's main action.
- **Tonal:** `primary-container` with `on-primary-container`. Secondary actions.
- **Text:** no fill, `primary` label, 12 horizontal padding. Quiet actions such as Edit and Settings.
- **Danger:** no fill, `error` label. Remove and Delete.
- **Inverse / Inverse text:** on a flooded card only. Inverse is filled `on-flood` with a `flood` label (Stop, Save); inverse text is an `on-flood` label with no fill (Edit, Discard).
- **States:** pressed drops to 0.8 opacity with the Android ripple clipped to the pill; disabled is 0.38 opacity.

### Chips
- **Style:** 8 radius, 1 `outline` border, no fill, `small` text in `on-surface`, 40 minimum height and width, 12 horizontal padding.
- **Selected:** `primary` border, `primary-container` fill, `label` text in `on-primary-container`. Radio and checkbox chips announce their state; a button chip just acts.

### Cards / Containers
- **Corner Style:** 16 radius.
- **Background:** `surface` on the `background` ground; `flood` while its timer runs (see The Flood Rule).
- **Shadow Strategy:** none (see Elevation & Depth).
- **Border:** none.
- **Internal Padding:** 16, with 4 between lines. A Habit card holds name (`title`), meta lines (`small`, `on-surface-variant`), the stamp row with Start or Done at the right, then text buttons. A Goal card swaps the stamp row for a progress bar.

### Inputs / Fields
- **Style:** `surface` fill, 1 `outline` border, 8 radius, 48 minimum height, `body` text, 8 by 12 padding. Placeholder in `on-surface-variant`; cursor and selection in `primary`. Its label sits above in `label`.
- **Focus:** border thickens to 2 in `primary`; padding shrinks by 1 so the text does not move.
- **Error:** errors are listed in `small` `error` text between the last field and the Save button, in a polite live region. Fields themselves do not change colour.

### Progress bar
8 high, 4 radius. Empty track is `surface-variant` with a 1 `outline` border so it stays visible on paper in daylight; the fill is the Stat's ink or `primary`. On a flood the track is `on-flood-faint` with no border and the fill is `on-flood`.

### Navigation
- **Top bar:** flat on the ground colour, no shadow. Tab screens title left-aligned in `headline`; pushed screens title in `title` size and weight.
- **Navigation bar:** Material, 80 high plus the bottom inset, `surface-variant`, no border, no elevation. Three destinations: Habits, Goals, Profile. Icons are drawn in one 2 stroke (a ticked circle, a flag, a person) inside a 64 by 32 pill; the active pill fills `primary` and its icon turns `on-primary`. Labels are 12/16 weight 600, `on-surface` when active and `on-surface-variant` otherwise. Pressing a destination draws no ripple; the pill moving is the feedback.

### Stamps (signature)
A slot on a punch card, in three kinds. Default size 28; level rows use 40 and 56; the XP earned stamp is 232.
- **Done:** one solid disc of the ink, upright. The label (a weekday letter or a Level number) is in `numeral` at 0.46 of the size, coloured `on-ink` on a Stat ink or `on-primary` on indigo.
- **Pale:** a forgiven Miss or a Taken Reward. A `primary-container` disc with an `outline` edge and an `on-primary-container` label.
- **Open:** a dashed `outline` circle with no fill; any label in `on-surface-variant`.
- **On a flood:** done stamps print in `on-flood` with a `flood` label; open outlines and labels use `on-flood-muted`.
- Stamps always sit beside text that says the same thing, so they are hidden from screen readers.

### Level row
A done stamp carrying the Level number, then the name and Level (`subtitle`, or `title` for the overall Level), the XP count right-aligned in `small` plus `numeral`, and a bar in the same ink beneath.

### The stamp landing (motion)
The only authored motion, on XP earned. After a 150ms delay the large stamp comes down over 240ms (scale 1.5 to 1), then a 6-wide ring of the same ink presses outward over 300ms (scale 1 to 1.25, opacity 0.5 to 0). Both ease out exponentially. With reduce motion on, the stamp is simply there and the ring never shows. Everything else moves with platform defaults.

## Do's and Don'ts

### Do:
- **Do** read every colour through the theme roles so light and dark both work; build styles with `themed` and pick inks with `inkOf` and `habitInk`.
- **Do** show countable progress as a row of stamps: done, pale or open.
- **Do** give each card one filled button for its main action, at the right edge, 48 high.
- **Do** switch a card to the flood set as a whole when its timer runs, including its buttons (inverse, inverse text) and stamps.
- **Do** set minutes, XP and Level numbers in `numeral`, on top of a step from the type scale.
- **Do** keep stamps upright and solid: one circle each, never a ring around a disc, never rotated.
- **Do** honour reduce motion: show the end state, skip the travel.

### Don't:
- **Don't** add shadows, elevation or divider lines; separate surfaces by colour role.
- **Don't** use a Stat ink for anything that does not belong to that Stat.
- **Don't** print a Stat ink on a flooded card.
- **Don't** use streak flames or progress rings, or any medieval, fantasy or RPG framing.
- **Don't** add a second accent, a custom typeface or a type size outside the scale.
- **Don't** use dashed borders for anything but an open slot.
- **Don't** let text inside a stamp scale with the system font size, or let any other text ignore it.

## Open Items

Gaps in the build, recorded as they are. None of these is a rule to follow.

- The app icon and the adaptive-icon background (`#E6F4FE` in `app.json`) predate this world and were not redrawn.
- Level-up, Goal complete and Reward unlocked are still native Alert dialogs, not surfaces of this system.
- Nothing has been inspected on a real Android device or emulator. The renders in `.impeccable/review/` are react-native-web at phone size, so the condensed numeral face, ripples and safe-area insets are unverified on Android.

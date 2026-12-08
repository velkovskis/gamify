# Surface brief: the whole app

Scope: every screen under `src/app` (Habits, Goals, Profile tabs; Habit, Goal and Reward editors; onboarding; XP earned; Monday summary; Settings). Visitor mode: Operate. Build path: code-led.

## Audience and job

One person on an Android phone, a few seconds before a run or after a chapter, anywhere from a bright hallway to a bedside lamp. The job is one tap to Start or Done, then seeing the effort count. Light and dark follow the phone.

Constraints: function, copy and GLOSSARY vocabulary unchanged; standard Material structure and controls; system type faces; no new dependencies. A polished result is wrong if it looks childish, corporate, or too quiet to feel like winning.

## Direction contract

THESIS: A loyalty punch card: repeated real acts add up to a real treat. The Weekly target is a row of slots and every day done lands a stamp. Refuses the streak-flame, progress-ring habit tracker.

OWN-WORLD: Ink-tinted paper shell, deep indigo in dark; stamp-pad indigo carries the active navigation pill, the main actions and the running timer. Five Stat inks: Fitness red, Knowledge blue, Creativity violet, Wellbeing green, Social orange; the overall Level in gold. Round solid stamps, upright; dashed open slots; pill buttons; 16dp cards; heavy condensed numerals.

STORY: The user sees this week's slots, taps Start or Done, watches one large stamp land with the XP, and reads a Reward as the open slot of the Level it waits for.

FIRST VIEWPORT: Habits tab. Flat top bar titled Habits. One card per Habit: name, days this week, stamp row on the left, filled Start or Done on the right. A running timer floods its card indigo and shows elapsed minutes with Stop. Material navigation bar with Habits, Goals, Profile.

FORM: Punch card, fourth of seven on the ordered list; seed: none (unavailable).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Memorable moment

The XP-earned screen: one large stamp in the Stat's ink lands with the XP total.

## Unresolved

- App icon and adaptive-icon background predate this world and were not redrawn.
- No emulator, device or web runtime was available during the build, so nothing was inspected on a screen.

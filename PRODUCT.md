# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Users

One person: the author. Wants to read, work out, and keep up hobbies, but struggles to **start**, drops off after a few days (**consistency**), and feels effort is invisible because nothing shows it adding up (**visible progress**). Uses the app on an Android phone in short moments around the activity itself: starting a timer, tapping Done, checking progress.

The app is single-user today and may be published later; nothing is built for other users yet (no accounts, no social features).

## Product Purpose

Turns real-life effort into game progress so that starting is easy, consistency is rewarded, and progress is visible. Success: the user starts sessions more often, keeps Habits alive week over week, and reaches real-life Rewards.

## Positioning

- Effort, not ticking boxes: one XP per minute of real effort (Timed) or a fixed 15 XP (Action).
- Five fixed, plain-named Stats (*Fitness*, *Knowledge*, *Creativity*, *Wellbeing*, *Social*) with Levels, plus an overall Level.
- Forgiving Weekly targets (Monday to Sunday) instead of all-or-nothing daily streaks; the first Miss per Habit each week is forgiven.
- Levels unlock Rewards the user sets for real life ("Fitness level 5: new running shoes").
- No medieval or fantasy framing. Existing trackers that feel like a chore or lean on fantasy RPG framing are the anti-reference.

## Operating Context

- Tabs: **Habits** (opens here; timers and Done buttons), **Goals**, **Profile** (Levels, Stats, Rewards). Settings, Monday summary, XP-earned and Level-up moments, onboarding with Templates.
- One timer at a time; it survives closing the app; trim before saving; "Are you sure?" over 3 hours; small bonus for starting the timer.
- Monday summary the first time the app opens in a new week; per-Habit reminders.
- All data on the phone; manual Export/Import of one backup file, with a nag when the last Export is older than 2 weeks.

## Capabilities and Constraints

- Vocabulary is fixed in `GLOSSARY.md` (Habit, Goal, Measure, Timed, Action, Weekly target, Miss, Activity, Stat, XP, Level, Template, Reward) including words to avoid on screen; UI copy follows it.
- Phone-only storage, no accounts or server (`docs/adr/0001-phone-only-storage.md`); must work offline.
- Expo / React Native, expo-router, SQLite. Portrait only. Android first; iOS later from the same codebase, each following its own platform conventions.
- Stats are fixed: users cannot add or rename them. Goals are never missed and never penalised; overdue Goals stay open.
- Undecided: whether and when to publish publicly.

## Brand Commitments

- Name: Gamify.
- Plain language over game jargon: "Fitness", not "Strength"; "Habit", not "Quest".
- No medieval, fantasy, or RPG-lore framing.

## Evidence on Hand

- 10 Habit Templates in `src/core/templates.ts`; Reward suggestions in `src/core/rewards.ts`.
- App icon set in `assets/`.
- No testimonials, users, metrics, or store listing exist; do not fabricate any.

## Product Principles

1. Starting is one tap. The Habits tab opens first and puts Start/Done within reach.
2. Effort must show. Every Activity gives immediate feedback in XP, Stats, and Levels.
3. Fair, not punishing. Forgiveness and weekly targets beat streak anxiety; penalties stay small and explained.
4. Honest numbers. XP is never created or lost by mistake; guardrails (trim, 3-hour check) protect the record.
5. Plain over fantasy. Game mechanics without costume.

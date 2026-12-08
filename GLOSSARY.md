# Gamify

A personal app that turns real-life effort (reading, workouts, hobbies) into game progress to build motivation and consistency.

## Language

**Goal**:
A one-off target with a finish line and an optional deadline, e.g. "Play guitar 50 hours by March" or simply "Sign up for a 5k". Like a **Habit** it has a **Measure**, fixed when created: a **Timed** Goal has a target in hours and finishes by itself when its logged minutes reach it; an **Action** Goal finishes with a single "Done". A Goal can never be missed; past its deadline it shows "overdue" and simply stays open. A Timed Goal can be **linked** to one Timed **Habit**, so the Habit's **Activities** (from the moment of linking) also fill the Goal; a Habit feeds at most one open Goal, and Action Goals never link. A standalone Goal has its own 1–2 **Stats** and its own Start or Done button. **Activities** toward a Goal earn bonus **XP** toward the overall **Level**, and finishing it earns a one-time completion bonus. An open Goal can be edited (lowering a Timed target to its progress finishes it) or removed (the XP it already gave stays). A finished Goal can't be reopened or edited. There are no Goal **Templates** (v2).
_Avoid_: Quest, mission, task

**Habit**:
A recurring commitment with no finish line, e.g. "Read 20 minutes daily". Removing a Habit takes it off the **Habits tab** and stops its **Misses**; the **XP** it earned stays, and its name can be used again. A Goal linked to a removed Habit stays open as a standalone Goal with the Habit's Stats.
_Avoid_: Routine, daily, quest, archive (on screen)

**Habits tab**:
The tab the app opens on, listing the active **Habits** with their timers and "Done" buttons. The other tabs are Goals and Profile.
_Avoid_: Today, home

**Measure**:
How a **Habit** or **Goal** is done, which also fixes its **XP**: **Timed** or **Action**. Chosen when it is created and never changed.
_Avoid_: Unit, type, mode

**Timed**:
A **Measure**: the Habit or Goal is done for some minutes, timed with the timer. One **XP** per minute, plus a small bonus for starting the timer.
_Avoid_: Duration, minutes habit

**Action**:
A **Measure**: the Habit or Goal is done or not, with one tap "Done", e.g. "Reach out to a friend". A fixed 15 **XP** each time.
_Avoid_: Check, task, done habit

**Weekly target**:
How many times per week (Monday to Sunday) a **Habit** should be done, e.g. 3. A daily **Habit** has a target of 7.
_Avoid_: Frequency, schedule, quota

**Miss**:
A session by which a **Habit** fell short of its **Weekly target** when the week ended. The first Miss per **Habit** each week is forgiven; the rest pull down its **Stats**.
_Avoid_: Skip, failure, strike

**Activity**:
A single logged session of real-life effort with its minutes (**Timed**) or a plain "done" (**Action**), e.g. "Read 34 minutes on Tuesday". It is the evidence that earns progress, and can count toward at most one **Habit** and one **Goal** at the same time; its **Stat** XP is earned once, through the **Habit** (or a standalone **Goal**'s Stats). An Activity of a standalone Goal never counts toward any Habit's **Weekly target**.
_Avoid_: Session, entry, log, task

**Stat**:
A plain-named area of life that rises as **Activities** are logged in it and falls with each unforgiven **Miss**, and can drop whole levels. There are exactly five, fixed (users cannot add or rename them): *Fitness*, *Knowledge*, *Creativity*, *Wellbeing*, *Social*. A **Habit** feeds 1 or 2 Stats, split evenly (or by its **Template**'s percentages, e.g. *Fitness* 80%, *Wellbeing* 20%).
_Avoid_: Attribute, skill, Mind, Strength, Intelligence

**XP**:
The single currency of progress: one XP per minute of effort. A **Habit**'s XP follows from its **Measure** and is not editable.
_Avoid_: Points, score, experience

**Level**:
A rank reached by accumulating **XP**, each needing a bit more than the last. Every **Stat** has its own Level; the overall Level comes from total **Stat** XP plus the bonus **XP** earned from **Goals**. A **Reward** can be tied to either.
_Avoid_: Rank, tier

**Template**:
A ready-made **Habit** that ships with the app, including its **Stat** percentages, used as a starting point. Changing your own **Habit** never changes its Template. Goals have no Templates.
_Avoid_: Preset, default, catalog item

**Reward**:
A real-life treat, typed by the user or picked from the app's suggestions, tied to a **Stat**'s Level or the overall **Level**, e.g. "Fitness level 5: new running shoes". It is **Locked** until that Level is reached, then **Unlocked** (once: losing the Level and reaching it again does not unlock it a second time). Tapping its "Done" button ("Took your reward?") marks it **Taken**, which is final. Only a Locked Reward can be edited; any Reward can be deleted.
_Avoid_: Prize, loot, unlock

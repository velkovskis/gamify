# Gamify

A personal app that turns real-life effort (reading, workouts, hobbies) into game progress to build motivation and consistency.

## Language

**Goal**:
A one-off target with a finish line and an optional deadline, e.g. "Finish *Dune* (412 pages) by March" or simply "Sign up for a 5k". A Goal can never be missed; past its deadline it simply stays open. **Activities** that move a Goal forward earn bonus **XP** toward the overall **Level**, and finishing it earns a one-time completion bonus.
_Avoid_: Quest, mission, task

**Habit**:
A recurring commitment with no finish line, e.g. "Read 20 minutes daily". Removing a Habit takes it off Today and stops its **Misses**; the **XP** it earned stays, and its name can be used again.
_Avoid_: Routine, daily, quest, archive (on screen)

**Measure**:
How a **Habit** is done, which also fixes its **XP**: **Timed** or **Action**. Chosen when the Habit is created and never changed.
_Avoid_: Unit, type, mode

**Timed**:
A **Measure**: the Habit is done for some minutes, with the timer or entered by hand. One **XP** per minute, plus a small bonus for starting the timer.
_Avoid_: Duration, minutes habit

**Action**:
A **Measure**: the Habit is done or not, with one tap "Done", e.g. "Reach out to a friend". A fixed 15 **XP** each time.
_Avoid_: Check, task, done habit

**Weekly target**:
How many times per week (Monday to Sunday) a **Habit** should be done, e.g. 3. A daily **Habit** has a target of 7.
_Avoid_: Frequency, schedule, quota

**Miss**:
A session by which a **Habit** fell short of its **Weekly target** when the week ended. The first Miss per **Habit** each week is forgiven; the rest pull down its **Stats**.
_Avoid_: Skip, failure, strike

**Activity**:
A single logged session of real-life effort with its minutes (**Timed**) or a plain "done" (**Action**), e.g. "Read 34 minutes on Tuesday". It is the evidence that earns progress, and can count toward at most one **Habit** and one **Goal** at the same time; its **Stat** XP is earned once, through the **Habit**.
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
A ready-made **Habit** or **Goal** that ships with the app, including its **Stat** percentages, used as a starting point. Changing your own **Habit** or **Goal** never changes its Template.
_Avoid_: Preset, default, catalog item

**Reward**:
A real-life treat, chosen by the user or picked from the app's suggestions, unlocked once by reaching a level, e.g. "Fitness level 5: new running shoes". Losing the level and reaching it again does not unlock the Reward a second time.
_Avoid_: Prize, loot, unlock

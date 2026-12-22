# Game guidelines: Care and Play profiles

Status: v0.2, 2026-12-17 (hands-free walk: automatic throw with the head,
walk in short stretches, counter that only adds). Proposed design rules
based on published research on VR distraction for burn patients and on three University of Chile theses
done with a pediatric burn-care institution. **They are not clinically
validated rules.** The reasoning and sources behind each rule live in the
team's shared planning doc (link in `docs/CONTRIBUTING.md`); this file is the
short version used to review every pull request and every AI session.

> This project is an immersive **distraction** tool to explore. It is not a
> medical treatment, and nothing in this repo claims it reduces pain.

## 1. Core rule

In the **Care** profile the player never loses. Attention is held by things
to do and to discover, never by threat.

## 2. The 12 guidelines (Care profile)

1. **No defeat.** No lives, no game over, no timers that punish. Progress
   only adds up.
2. **Missing costs nothing.** A missed throw leaves its snowball in the snow
   and nothing else. A pain reflex, or a pause asked by the nurse, breaks
   nothing.
3. **Targets never threaten.** Nothing approaches to hurt. If something comes
   closer, it is to play: it hides, dances, waves.
4. **Always something new nearby.** A different event every 30 to 60 s (a new
   target, a bird, a landscape change).
5. **Adults choose the difficulty, and it adjusts itself.** If the player
   misses a lot in a row, the game slows down; if they hit a lot, it speeds
   up slowly. It also gives hints by itself (in the 2025 thesis, players who
   could not find a target got frustrated until an evaluator helped).
6. **Pause without loss.** If the game is paused or the headset is removed,
   everything is the same on return.
7. **Soft rewards.** Short celebrations, no flashes, no loud sounds.
   Gender-neutral messages.
8. **Numbers are optional.** The first Care version is a soft Challenge
   mode: one small counter that only adds ("Muñecos: 12"), shown only while
   walking between stops. No bonuses, no record, no floating points. Stroll
   mode (later) shows no numbers.
9. **No forced ending.** The game goes on until the adult decides to stop:
   after the last landscape it goes back to the first, with no end screen.
10. **Calm corner on demand.** The child can go there whenever they want,
    using only their gaze, to a calm spot with a slow breathing guide. On
    return, the game resumes where it was.
11. **The adult accompanies without breaking immersion.** The adult sees what
    the child sees, can pause and warn without the child removing the
    headset, and has few controls with visible help.
12. **Gentle start, safe theme.** Start in a quiet scene and let the action
    arrive little by little. Natural landscapes, nothing urban, nothing that
    recalls heat, fire or kitchens.

**Phase check** (self-determination theory, used in the 2023 thesis), asked
at the end of each phase:
- Does the child decide something?
- Can they do it well?
- Do they feel accompanied?

## 3. Physical and accessibility constraints

- **Play without hands.** Never assume the patient can hold or press a
  controller (bandages, injuries, IV lines). Main input in Care: aim with
  the head (the Quest 2 does not track the eyes). A snowflake outline stays
  in the center of view (ice blue with a white core, thin dark edge, open
  ring in the middle, about 5 degrees wide, semi-transparent, drawn at the
  distance of what is looked at). On a target it turns a deeper blue and
  grows slightly, without blinking. Snowballs leave on their own, one every
  0.75 s, and land where the outline points.
  They leave from low and to the side, never in front of the face. Missing
  costs nothing.
- **The automatic throw stops** while walking, during fades, during the
  posture recenter, and when the player looks more than 45 degrees away from
  the front (for example, to talk to someone). It also holds while the
  outline rests on the walk guide (a friend, never a target); looking at
  the guide makes it answer with a small gesture. The automatic throw makes no
  throw sound (it would repeat all the time); hits still sound.
- **Dwell select** (a ring that fills while the player keeps looking at
  something) is not used to throw. It stays an option for choices made with
  the gaze, such as the calm corner, and as a fallback if headset tests show
  the automatic throw tires or overstimulates.
- **Lying down or reclined.** A "look straight ahead" recenter at start
  (2 s), with the eyes placed at 1.3 m. Seated (gaze within 15 degrees of the
  horizontal): turn only left and right, so the floor never tilts. Reclined
  or lying down: full turn. Before the game starts, repeat the recenter if
  the player ends up looking more than 35 degrees away from the front (the
  headset went from the adult to the player). During the game only the adult
  recenters (button B, or after a Quest system recenter). Every target, text
  and menu stays within 25 degrees of each side of the front, so it can be
  reached without lifting the head from the pillow.
- **Moving through the landscape.** Short stretches between stops, never
  continuous: about 3 m in a straight line at 0.6 m/s, with a soft start and
  stop. Always toward the front, never toward where the head points. The
  far photo never moves; the ground, the snow and what stands on it pass
  by, with the edges of view slightly darkened while walking. If it causes
  motion sickness, a fade to the next stop replaces the movement.
- **Brightness and color.** Limit very saturated colors and strong
  brightness; avoid visual fatigue over repeated sessions.
- **Wide age range, no gaming experience assumed.** First minute guided
  without reading.
- **Long sessions.** A dressing change lasts about 20 minutes, sometimes
  much longer: the game loops without end (3 stops per landscape, 3
  landscapes, then back to the first).

## 4. Two profiles, one codebase

| | **Care** (default) | **Play** |
|---|---|---|
| For whom | Patients, with an adult beside them | Team, friends, tests |
| Rules | All 12 guidelines; soft Challenge mode first (counter that only adds), Stroll mode (no numbers) later | Free: score, rounds, bonuses, harder difficulty |
| Input | Head aim + automatic throw | Controllers and gaze |
| Effects | Soft profile (fewer particles, no flashes, no floating points, capped volume) | Full |
| Ending | No forced ending | 10 rounds + end screen, as today |

- In-game labels are in Spanish: Care = "Curación", Play = "Juego".
- **Switching:** in the headset, hold both grip buttons + Y (left
  controller) for 3 s; on desktop, `Shift+J` or `?perfil=juego` in the
  URL. The same combination switches back. **Every reload starts in
  Care.** Controller buttons: A = sound, B = adult recenter, both grips +
  Y = profile, X free.
- A discreet corner indicator always shows the active profile, so nobody
  uses Play with a patient by mistake.
- In code: `js/profiles.js` holds two sets of values on top of `CONFIG`;
  components read the active profile.
- **New features land in Play first** and move to Care only once they meet
  these guidelines. Exception: stages 2 to 8 of the hands-free walk (listed
  in `PROGRESS.md`) land directly in Care; Play stays as it is.
- **Order of work.** The first Care version (stages 2 to 8) covers the
  automatic throw, the snowflake start, the posture recenter, stops, walking
  and the counter. Stroll mode, the calm corner (10), automatic difficulty
  and hints (5) and the adult controls (11) come after it.

## 5. Measurable limits (to be checked by CI after the first Care version)

| Limit | Value | Status |
|---|---|---|
| Lives or end screen in Care | none | to automate |
| Triangles per model | max 6,000 | current snowman model is about 8,900: replaced in phase 3 |
| Frame rate on Quest 2 | steady 72 fps | measured by hand in the headset |
| Particles on screen in Care | **to be defined** | open question |
| Warm-colored flashes in Care | none | to automate |
| Targets inside the lying-down field of view | all, within 25 degrees of each side of the front | to automate |
| Every file in `assets/` listed in `ASSETS.md` | yes | to automate |

No automated test replaces the headset: comfort, motion sickness,
readability and real fps are checked by hand (see the PR template).

## 6. Privacy

- The game sends no data and uses no analytics.
- Nothing in this repo about real people: no test answers, no tester names,
  never patient data, no names or contacts of clinical staff.

## 7. Open questions for the clinical team (to review)

Reviewer with the clinical eye: mark anything above that does not fit a real
dressing change. Starting points:
- Which procedures, which posture, how long?
- Which age range? Do children usually have a free hand?
- How many patients cannot wear the headset strap (burns on face or head)?
- Who would operate the headset, and what hygiene protocol applies?
- How should the game coexist with music therapy?

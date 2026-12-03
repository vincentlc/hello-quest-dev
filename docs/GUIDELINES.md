# Game guidelines: Care and Play profiles

Status: v0.1, 2026-12-03. Proposed design rules based on published research
on VR distraction for burn patients and on three University of Chile theses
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
8. **Numbers are optional.** Score and bonuses only in Challenge mode. Stroll
   mode shows no numbers.
9. **No forced ending.** In Stroll mode the game goes on until the adult
   decides to stop.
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

- **Play without hands.** Main input in Care: aim with the head + dwell
  select (a ring that fills up). Never assume the patient can hold or press a
  controller (bandages, injuries, IV lines).
- **Lying down or reclined.** A "look straight ahead" recenter at start,
  with height correction. Every target, text and menu must stay inside the
  field of view of someone looking at the ceiling.
- **Brightness and color.** Limit very saturated colors and strong
  brightness; avoid visual fatigue over repeated sessions.
- **Wide age range, no gaming experience assumed.** First minute guided
  without reading.
- **Long sessions.** A dressing change lasts about 20 minutes, sometimes
  much longer: Stroll mode must loop without end.

## 4. Two profiles, one codebase

| | **Care** (default) | **Play** |
|---|---|---|
| For whom | Patients, with an adult beside them | Team, friends, tests |
| Rules | All 12 guidelines; Stroll mode and a soft Challenge mode | Free: score, rounds, bonuses, harder difficulty |
| Input | Gaze + dwell | Controllers and gaze |
| Effects | Soft profile (fewer particles, no flashes, capped volume) | Full |
| Ending | No forced ending | 10 rounds + end screen, as today |

- In-game labels are in Spanish: Care = "Curación", Play = "Juego".
- **Switching:** in the headset, hold both grip buttons + A for 3 s; on
  desktop, `Shift+J` or `?perfil=juego` in the URL. The same combination
  switches back. **Every reload starts in Care.**
- A discreet corner indicator always shows the active profile, so nobody
  uses Play with a patient by mistake.
- In code: `js/profiles.js` holds two sets of values on top of `CONFIG`;
  components read the active profile.
- **New features land in Play first** and move to Care only once they meet
  these guidelines.

## 5. Measurable limits (to be checked by CI from phase 0)

| Limit | Value | Status |
|---|---|---|
| Lives or end screen in Care | none | to automate |
| Triangles per model | max 6,000 | current snowman model is about 8,900: replaced in phase 3 |
| Frame rate on Quest 2 | steady 72 fps | measured by hand in the headset |
| Particles on screen in Care | **to be defined** | open question |
| Warm-colored flashes in Care | none | to automate |
| Targets inside the lying-down field of view | all | to automate |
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

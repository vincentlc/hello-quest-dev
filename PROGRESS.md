# Progress: Copito snowball demo, therapeutic version

Updated 2026-12-22 (PR 4). Read this file first in any new session, then
`docs/GUIDELINES.md`. Keep this file short (status, next step, lessons):
the full build log of steps 1 to 13 is archived, unchanged, in
`docs/history/progress_steps_1-13.md`. Read it only when touching an area it
documents (sky, ground and fog, the glTF snowman placement, waves, sound).

## Where we are

- The fun demo (steps 1 to 13) works on a real Quest 2 headset (tested by
  the team in early November 2026) and on desktop Chrome.
- New goal: a **Care** profile usable during a dressing change (no hands,
  lying down, no punishment), next to the existing game as the **Play**
  profile. Rules: `docs/GUIDELINES.md`. Plan, reasons and sources: the shared
  planning doc (see `docs/CONTRIBUTING.md`).
- Team: Vincent (code) and Alan (docs, sound, design, clinical contact), each
  with Claude. Workflow: `CLAUDE.md` and `docs/CONTRIBUTING.md`.
- 2026-12-03: Alan's Git setup tested (first branch and PR from Alan's
  computer).
- 2026-12-17: Alan can change any file on his branches and open any PR;
  only Vincent validates and merges into `main`.
- 2026-12-17: hands-free walk plan adopted (stages 1 to 8 below): head aim
  with automatic throw, stops, short walks, counter that only adds.
- 2026-12-22: hybrid backdrop chosen for the walk: the CC0 360 photo stays
  far and still, and a near 3D layer moves during the walk (falling snow,
  sliding ground, mounds, snowy trees and rocks in the fog band at 5 to
  8 m, steps and wind). 360 video dropped: no camera or snow to film, no
  CC0 snow footage, YouTube cannot be used, and an uncontrolled moving
  camera is riskier lying down. Old PR 4 split in two (stops, then walk).

## Old steps 1 to 13: final status

| Step | What | Status |
| --- | --- | --- |
| 1 to 5 bis, 7 | Scene, snowman, throwing, hits, explosion, waves, HUD | Done |
| 6 | Sound + haptics | Done (headset-tested) |
| 8 | Performance pass | Runs well on Quest 2; re-measure fps after every big change |
| 9 | Desktop turn controls | Done; desktop only |
| 10 | Difficulty textures, bigger type 7, fog spawns | Done (headset-tested) |
| 11 | Adaptive landscape progression | Done (headset-tested) |
| 12 | Lives / game over | **Dropped**: contradicts guidelines 1 to 3 |
| 13 | Accuracy bonus | Done; Challenge mode and Play profile only |

## Hands-free walk: stages 1 to 8 (first Care version)

These stages replace the order of steps 14 to 16. They are grouped in 6
PRs, one per headset test, one commit per stage inside each PR. Each PR
starts from an up-to-date `main` with the previous PR merged; the game must
work at the end of each stage. They land directly in Care (exception in
`CLAUDE.md`); Play stays as it is. Numbers are starting points, tuned in the
headset. Rules: `docs/GUIDELINES.md` v0.2. One AI session per PR.

| PR | Branch | Stages | Result | Test at the end |
| --- | --- | --- | --- | --- |
| 1 | `vincent/care-1-profiles` | 1, 2 | Care guidelines up to date; Care by default, switch to Play and back | Browser and headset |
| 2 | `vincent/care-2-aim-throw` | 3, 4 | Snowflake outline, automatic throw, start without controllers, no end screen | **Headset A: 10 min seated** |
| 3 | `vincent/care-3-posture` | 5 | Seated, reclined and lying down | **Headset B: 10 min lying down** |
| 4 | `vincent/care-4-stops` | 6 | Stops table, three sizes, mounds, fade between stops, backdrop turned a little at each stop | **Headset C: full loop, nothing hidden, 72 fps with 6 snowmen** |
| 5 | `vincent/care-5-walk` | 7 | 3 m walk with the near layer (snow, trees and rocks in the fog, steps, wind), 8K photos if memory allows, `advanceMode` glide or fade | **Headset D: motion sickness and 72 fps** |
| 6 | `vincent/care-6-counter-tuning` | 8 | Counter and adjustments from the tests | **Headset E: 20 min lying down** |

Later Care work keeps the same pattern (`vincent/care-7-<topic>`, ...).
Alan can prepare in parallel, no code: Poly Haven 8K versions of the 3
skies, CC0 snowy pines and rocks (Quaternius, OpenGameArt), a soft wind
sound; all listed in `ASSETS.md`.

When to stop and adjust:
- After A and B: if throwing with the head does not entertain for 10 min or
  tires the neck, adjust before PR 4 (slower rhythm, or dwell select).
- After D: if motion sickness is above 2 out of 10, keep the fade between
  stops (`advanceMode: 'fade'`) with the near layer; if fps drop, go back
  to 4K photos first, then fewer trees.

**Current: branch `vincent/care-4-stops` holds stages 6 and 7 (stops and
walk) together, in one PR (opened 2026-12-22 at Vincent's request); headset
tests C and D (stops, walk, penguin) still to report before merging.**
Reason (2026-12-22, Vincent's browser test of stage 6 alone): with only
fades between stops it felt like staying in the same place. PR 3 merged
(#20); headset test B passed (2026-12-22: lying down and the recenter
work well). Headset test A (10 min seated) still to report.
Done in the browser (no commit yet):
- Stage 6: stops table by hand, no randomness (`js/data/stop-table.js`);
  a stop's second group is a sub-stop (same place, no fade, no round
  message); three sizes; mounds; group of 6 = 9 degree separation wins
  (centers at 22.5, outer bodies to 28.6), every other group fits its
  bodies within 25 degrees; raycasts show at least 96% of every snowman
  visible, pines included.
- Stage 7 (first part): 3 m walk at 0.6 m/s with soft start and stop (6 s)
  between stops of a landscape (`js/components/stop-walk.js`: #travel
  carries the rig, the ground disc and the far photo follow it, so they
  never move relative to the eyes); dark vignette while walking; throw
  paused while walking; the next stop's snowmen appear once the walk is
  underway (30% of its time, Vincent's call), out of the fog; slow
  falling snow (`snowfall.js`); footsteps (existing) and a rising wind.
  Landscape changes: the player keeps walking through the fade (Vincent's
  idea, feels like arriving somewhere else); at black the new landscape
  is applied, the travel shifts so the walk ends at the origin, and the
  next snowmen are placed. Pines and rocks
  built in code were tried and removed: Vincent found them ugly next to
  the photo (do not retry low-poly shapes next to the 360 photos).
  `CONFIG.advanceMode = 'fade'` keeps the PR 4 behaviour. Snowballs and
  chunks sink into mounds (accepted).
- Walk guide (`walk-guide.js`): the CC-BY penguin approved by Vincent
  (`assets/models/penguin/`, in `ASSETS.md`, credit in the page's
  #credit). Walks ahead in the center while walking (Walk), waits 1.9 m
  away, 32 degrees to the right at a stop facing the player (Idle,
  closer at Vincent's request), never covers a snowman (raycasts: 0%
  covered by the penguin). It is a friend, never a target: the automatic
  throw holds while the outline rests on it, and looking at it for 1 s
  makes it answer with one of its own gestures (shake, preen, bray; no
  sound; at most every 6 s).
- Vincent's first test of the walk: a stop never started after a
  landscape fade (his browser ran an old cached `stop-walk.js`). Safety
  net added: if the black moment fails, the stop starts once the fade
  ends. 6 snowmen + penguin
  = 50 draw calls, 67,600 triangles per eye.
- Known gaps: the in-headset credits only show on Play's end screen
  (Care has none, already true for the snowman); the mirrored ground
  tile shows a kaleidoscope pattern near the feet; snowmen appear with
  no entry animation (the fog softens it).
- Next: Vincent tests in the headset (motion sickness out of 10, does it
  feel like walking, the penguin's stride against the walk speed,
  `guideWalkTimeScale`). 8K photos not started. When validated, split
  the branch into two PRs (stops, then walk) if it is too big to review.
Chosen in PR 3 with Vincent: Care only (Play keeps its real height and
facing); the head must stay still 2 s (5 degrees of tolerance); B during
a round keeps the snowmen where they are; R on desktop does what B does.
Chosen in PR 2: ice snowflake reticle, one throw every 0.75 s, no throw
sound for the automatic throw, no pile stacking in Care.

## Later steps (phases of the planning doc)

Estimates in AI sessions. Each cell is one GitHub issue, one branch, one PR.
Steps 14 to 16 are partly replaced by the stages above; Alan's tasks there
are paused for now.

| Step | Phase | Vincent | Alan | Done when | Sessions |
| --- | --- | --- | --- | --- | --- |
| 14 | 0. Setup | Done: team docs, LICENSE, protect `main`. `js/profiles.js` is now stage 2. After stage 8: GitHub Pages and CI (ESLint, Prettier, `node --test`, guideline tests, Playwright smoke test, asset/license check) | First PR: review `docs/GUIDELINES.md` with the clinical eye | CI green on `main` | 1 to 2 |
| 15 | 1. Accessible | Replaced by stages 2 to 5 (head aim with automatic throw instead of a dwell ring) | Paused: tutorial and messages in Spanish (`js/i18n.js`); lying-down test protocol (`docs/tests/`) | Covered by headset tests B and D | Done in stages |
| 16 | 2. Calm and duration | Gentle start, endless loop, soft effects: stages 2 to 4. After stage 8: Stroll mode (no numbers), automatic hints, calm corner logic | Paused: CC0 music and sounds for calm corner and Stroll mode; breathing guide design | 30 min of Stroll mode with no end screen; calm corner opens and closes by gaze and resumes | 2 to 3 |
| 17 | 3. 3D in parts | Snowman rebuilt in code by parts, expressive face (replaces the CC-BY model) | New target design (front drawing + parts list in `docs/targets/`), then its model with AI | Each part reacts to hits on its own; 72 fps with 10 targets | 3 to 5 |
| 18 | 4. Companion | Adult controls with visible help, surprise button, view cast to phone or PC, Quest 3 test | One-page nurse guide (`docs/NURSE_GUIDE.md`) | A person using only the guide recenters and changes mode without the player removing the headset | 1 to 2 |
| 18 bis | 4 bis. Adult test | Demo and headset ready | Consent and questionnaire templates (`docs/tests/`); pilot with 2 to 3 friends, then 5 to 8 adults lying down. Answers never go in the repo | List of problems before meeting the clinical team | 1 day |
| 19 | 5. Clinical review | Demo of the Care profile | Organize the meeting, bring the questions | List of changes asked by clinical staff | 1 meeting |
| 20 | 6. Optional | Slow rail, installable app (Bubblewrap), kiosk mode | More targets with the phase 3 method | Depends on step 19 | Open |

Start phase 3 (step 17) with fresh AI credits: it is the most expensive.

## Lessons learned (read before repeating a mistake)

General patterns that caused real back-and-forth. Check these *first* when
something looks visually wrong, before guessing at new
numbers:

1. **Flat (unlit) vs standard (lit) shader mismatch is the recurring bug
   class in this project.** `<a-sky>` uses `shader: flat` (shows the photo
   at its raw brightness, no lighting applied). Anything meant to visually
   continue that photo (the ground) needs to match, `standard` shader
   multiplies a texture by the scene lights, and lights tuned for general
   use will almost never match a specific photo's baked-in sun exposure. Two
   separate bugs in this build traced back to exactly this mismatch: (a) sky
   getting fully fogged out because its material defaults to `fog: true`
   like everything else, (b) the ground rendering darker than the sky
   because it used `standard` while the sky used `flat`. **When something's
   brightness or fog behavior looks wrong, check which shader it's on and
   whether it matches its visual neighbors before touching colors or
   numbers.**
2. **Don't trust a schema property exists from memory, grep the vendored
   source.** `emissive`/`emissiveIntensity` exist on the `standard` shader
   schema but not on `flat`; `fog` exists on both. Confirmed by searching
   `vendor/aframe.min.js` for `iC("standard",{schema:{...` /
   `iC("flat",{schema:{...` rather than guessing. Do this for any other
   shader/component property question that comes up later.
3. **Never guess a hex color for matching against a photo, sample it.**
   Every hand-guessed color used in this build (ground base color, fog
   color, twice) was visibly wrong on the first try. Use Python
   (PIL `Image.crop().getdata()` averaged, or similar) to sample the actual
   pixels from the relevant region of the source image instead, every time.
4. **A fade-based "hide the edge" trick needs real margin, not exact math.**
   Fog correctly reaches 100% blend exactly at its `far` distance, but
   leaving only ~0.1m between `far` and the ground's actual edge still
   looked like a hard border, because what's being hidden is a real photo
   with its own spatial color variation, not a flat color, so pixel-perfect
   math isn't enough. A generous buffer (several meters of "already 100%
   faded" ground before the real edge) hides it far more robustly than
   tight numbers do.
5. **Live `THREE.Box3` / transform measurements in the browser can be stale
   if the tab has prior manual history.** A tab that had earlier camera
   repositioning or live object pokes gave an inconsistent bounding-box
   reading once during this build. Always measure on a freshly opened tab,
   and do identity-reset → measure → compute → apply → re-measure-to-confirm
   as one atomic script, not as separate calls trusting an earlier read.
6. **General web access for Claude's own tools is narrow in this
   environment** (small CDN allowlist only, see "Environment facts" above)
  , don't assume a direct asset URL is fetchable; confirm or go straight to
   asking the user to download it themselves.
7. **WebXR secure-context nuance:** `localhost` (that exact hostname, not a
   LAN IP) counts as secure over plain HTTP, in both desktop Chrome and the
   Quest browser. Seeing "Access this site over HTTPS..." on desktop with no
   headset attached is expected/harmless (nothing to enter VR into anyway).
   Seeing it *on the Quest* means the URL typed wasn't literally
   `http://localhost:8080`.


8. **The snowman model is one fused CC-BY mesh (~8,900 triangles)** with a
   hand-solved scale/offset (`CONFIG.copitoScale`, `CONFIG.copitoOffset`).
   It is over the 6,000-triangle budget and its parts cannot react
   separately. Step 17 replaces it with a snowman built in code by parts. Until
   then, if the model file changes, re-measure placement as described in the
   history file ("Deviations", item 1).
9. **Color spaces:** color maps in sRGB, data maps (roughness, normal) in
   linear. Judge colors at play distance in the headset, not up close.
10. **Browser tests while the Claude window is hidden run at about 7 fps.**
   Timing checks then fail for no real reason: drive the game by calling
   the components' `tick` (or `scene.tick`) by hand with a fixed delta.
   After editing JS, refresh the module cache (`fetch(url, {cache:
   'reload'})` for each changed file) before reloading the page.
11. **The automatic throw is perfectly precise:** every ball lands on the
   same spot. Anything that reacts to "same spot" (pile stacking, decals)
   behaves very differently from hand throws; check it under auto-throw.

12. **In VR the head pose sits on the three.js camera** (`scene.camera`,
   inside the camera entity), not on the entity. To know where the head
   points relative to the posture rig, read world matrices (rig inverse
   times camera), as `posture-rig.js` does, never the entity's rotation.
13. **The snowman model is 1.7 m wide with its arms, about 1 m across the
   body** (at size 1). "Hidden" and "within 25 degrees" are judged on the
   body (`CONFIG.snowmanBodyHalfWidth`); check hiding with raycasts from
   the eyes to the model's vertices, not by eye on a desktop screenshot.
14. **Long browser checks (a full loop with walks) outlast one script
   call** while the pane is hidden. Start them as a background async
   function that writes results to `window`, then read them in later calls.
15. **A-Frame reserves some component names**: a method called `play`
   (or `pause`, `tick`, `update`, `init`, `remove`) is a lifecycle hook,
   and fields such as `state` may be overwritten. Use other names
   (`setAnimation`, `animState`); check animation times advance.

## Environment facts

- Plain A-Frame 1.7.0 (vendored in `vendor/`), ES modules, no build step.
  `index.html` is a thin shell; code lives in `js/` (`config.js`, `i18n.js`,
  `core/`, `data/`, `registry/`, `components/`, one component per file).
- Local server: `python3 -m http.server 8080` at the repo root (also
  `.claude/launch.json`, config `snowman-demo`). It lets the browser keep
  old copies of the JS files: after pulling changes, reload with
  Ctrl+Shift+R (or DevTools open with "Disable cache"), on desktop and in
  the Quest browser.
- Quest over USB: `adb reverse tcp:8080 tcp:8080`, then
  `http://localhost:8080` in the Quest browser (`localhost` is a secure
  origin, a LAN IP is not). Debug with `chrome://inspect/#devices`.
- `<a-sky>` needs `material="fog: false"`; unlit (`flat`) vs lit
  (`standard`) shader mismatch caused two bugs (lessons 1 and 2).
- Network access from AI tools is often restricted: binary assets from most
  sites must be downloaded by a person and saved at an exact path.
- Remote: `origin` = `https://github.com/vincentlc/hello-quest-dev` (public).
  Tags: `cube-demo-v1`, `snowman-demo-v1`, `snowman-demo-v2`.

## Open questions

- Max particles on screen in the Care profile: not decided.
- Answers from the clinical team (questions in `docs/GUIDELINES.md` section 7
  and in the planning doc) will change steps 15 to 18.

# Working conventions for this repo

Two people work here, each with their own AI assistant: Vincent (code owner)
and Alan (docs, sound, design, clinical review; does not program). Follow
these rules whoever you are working for.

## Read first, every session

1. `PROGRESS.md`: current status, next step, lessons learned. Keep it short:
   long step history goes to `docs/history/`, not back into this file.
2. `docs/GUIDELINES.md`: the 12 game guidelines and the two profiles
   (Care by default, Play). Check every change against them.

## Branch + PR for all new development

Every new task gets its own branch and pull request. Never commit straight
to `main` (it is protected).

- Branch names carry owner and topic: `vincent/<topic>`, `alan/<topic>`.
- Before creating a branch, refresh `main` from GitHub: `git fetch origin`,
  switch to `main`, `git pull --ff-only origin main`, then branch from it.
  Never branch from a stale local `main`.
- When resuming an existing branch, fetch first and integrate the latest
  `origin/main` if it has advanced.
- One task per branch, small PRs (reviewable in about 10 minutes).
- Commit prefixes: `feat:`, `fix:`, `docs:`, `test:`, `chore:`.
- Push the branch and open a PR against `main` (`gh pr create` if available;
  otherwise give the user the GitHub compare URL). Fill in
  `.github/pull_request_template.md`.
- **Never merge.** Only Vincent validates and merges every PR (on his own
  PRs he uses his admin exception). Alan can comment on any PR; his approval
  is not needed.
- Small fixes asked mid-session on an open branch go as extra commits on
  that branch.

## Who can change what

**Alan can change any file, on any branch of his, and open any PR.** The
only thing he cannot do is merge into `main`: only Vincent validates and
merges PRs. No AI assistant ever merges.

Main areas, to know who usually works where (not a limit): Vincent works on
`js/`, `index.html`, `css/`, CI; Alan on `docs/` guides and protocols,
`js/i18n.js` texts and new sound assets.

Ways to propose something:

1. **A change**: branch `<owner>/<topic>` and a PR. Vincent validates it.
2. **An idea to try** (for example a new color, speed or behavior in `js/`):
   branch `<owner>/idea-<topic>`, **draft PR** titled `Idea: <topic>`.
   Prefer `js/config.js` or `js/profiles.js` when possible. Vincent adopts
   it, reworks it or closes it; closing an idea PR is normal, not a failure.
3. **An idea without a change yet**: a GitHub issue with the "Idea"
   template, no branch.

## When working for Alan

Alan does not program, so his assistant also:

- Explains each step in plain Spanish, one short line, before running it
  (fetch, branch, commit, push, PR).
- Writes the PR description for a non-programmer reviewer: what the player
  will notice, and how to see it in the browser.
- Tests in the desktop browser and attaches a screenshot before opening the
  PR.
- Keeps git simple: no rebase, no force push, no history rewriting. If git
  gets stuck (conflict, rejected push), stop, say what happened in one line
  and ask Vincent.

## Game rules for code

- New features land in the **Play** profile first; move to **Care** only
  when they meet `docs/GUIDELINES.md`. Exception: stages 2 to 8 of the
  hands-free walk (listed in `PROGRESS.md`) land directly in Care; Play
  stays as it is.
- Profile values live in `js/profiles.js` on top of `js/config.js`;
  components read the active profile, never hardcode profile behavior.
- Visible text only in `js/i18n.js` (Spanish first, English second).
- Performance budget: steady 72 fps on Quest 2, max 6,000 triangles per
  model, pooled objects, no per-frame allocations.
- Follow the existing layout (`js/core`, `js/data`, `js/components`, one
  component per file). Do not grow `index.html` or `main.js`.

## Assets and privacy

- CC0 or own work by default; anything else needs Vincent's OK. Every file
  in `assets/` must be listed in `ASSETS.md` with source and license.
- No analytics, no network calls at runtime, no data collection.
- Never write personal data, tester answers, patient information, clinical
  staff names or contacts, keys or network addresses into the repo (it is
  public).
- Never describe the game as a treatment or claim pain reduction.

## Token hygiene

- One task per session; update `PROGRESS.md` at the end (status, next step,
  any new lesson).
- Test in the desktop browser (screenshots, console) before asking a human
  to put the headset on.
- Ask humans to paste error lines only, not full logs.

## Writing style

- Code, comments, `PROGRESS.md`, team docs: English.
- No em-dash character in any file; use commas, colons or parentheses.

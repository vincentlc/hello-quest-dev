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
- **Never merge.** The other person reviews and merges.
- Small fixes asked mid-session on an open branch go as extra commits on
  that branch.

## File ownership

Each person touches only the files of their column in the phase table
(planning doc, see `docs/CONTRIBUTING.md`). Typical split: Vincent owns
`js/`, `index.html`, `css/`, CI; Alan owns `docs/` guides and protocols,
`js/i18n.js` texts and new sound assets. If a task needs a file owned by the
other person, stop and say so before editing it.

## Game rules for code

- New features land in the **Play** profile first; move to **Care** only
  when they meet `docs/GUIDELINES.md`.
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

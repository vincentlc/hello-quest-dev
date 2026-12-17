# How we work together

For people. AI assistants follow `CLAUDE.md`, which says the same in rule form.

Two places, two jobs:
- **The shared planning doc** (Claude doc "SnowWorld: sources and Quest
  rebuild estimate", tab "Plan de trabajo"): research, reasons, decisions,
  answers from the clinical team. Ask Vincent for the link.
- **This repo**: what we build. The repo links to the doc instead of copying
  it, so nothing goes out of date in one of the two places.

## 1. Words you will see

| Word | Meaning |
|---|---|
| Repo (repository) | The project folder on GitHub: code, documents and their full history |
| `main` | The official version. Nobody writes on it directly |
| Branch | A working copy of `main` for one single task |
| PR (pull request) | A page that shows exactly what changed and why, and asks to add it to `main` |
| Review | Someone looks, comments, tests and asks for changes. Vincent approves |
| Merge | The change enters `main`. It can be undone later if something breaks |

In short: we propose changes instead of writing over each other. Nobody
breaks what works, and every decision leaves a trace.

## 2. How to make a PR without programming

**Documents (text, guides, protocols):**
1. Open the file on github.com and click the pencil icon (Edit).
2. Make the change.
3. Click "Commit changes", choose **"Create a new branch for this commit and
   start a pull request"**, name the branch `alan/<topic>` (example:
   `alan/guidelines-review`).
4. Write in the PR description what you changed and why, then "Create pull
   request".
5. Tell Vincent.

**Changes to the game (text in the game, sounds, small tweaks):** ask Claude
(Claude Code, opened in your copy of the repo): "Read CLAUDE.md. Create a branch `alan/<topic>`, make this change,
and open a pull request." Then tell Vincent.

**You can change any file**, game code included, on your own branches. The
only thing you cannot do is merge into `main`: Vincent validates and merges.

**An idea you want to try:** ask Claude: "Read CLAUDE.md. I have an idea:
<what the player should notice>. Make it as an idea PR." Claude creates a
branch `alan/idea-<topic>`, makes the change, tests it in the browser and
opens a **draft** PR titled `Idea: <topic>`. Vincent then adopts it, reworks
it or closes it. Closing is normal: the idea stays recorded in the PR.

**An idea you only want to write down:** on github.com, Issues, New issue,
choose "Idea". No branch needed.

## 3. Rules so we don't step on each other

1. **One task = one branch = one small PR**, reviewable in about 10 minutes.
2. **Anyone can change any file on their own branch.** Nobody writes
   directly on `main`, and only Vincent merges into it.
3. **Before starting, update from `main`** (your AI does it if you ask).
4. **Branch names have an owner and a topic**: `alan/nurse-guide`,
   `vincent/phase-1-gaze`.
5. **Who approves what:** only Vincent validates and merges PRs, his own
   included (he uses his admin exception for those). Alan can open PRs that
   change any file, and comment on Vincent's PRs after trying them in the
   browser or the headset, without reading code; his approval is not
   needed. AI assistants never merge.
6. **Commit messages** start with a prefix: `feat:` (new feature), `fix:`
   (bug fix), `docs:` (documents).
7. **Every PR is checked against `docs/GUIDELINES.md`.** The PR template
   asks the questions for you.

## 4. How to test a PR

- **Browser:** the published demo (GitHub Pages address in the README), or
  run it locally (README, "Run it on desktop").
- **Headset:** open the same https address in the Quest browser and press
  "Enter VR".
- **What to look at:** comfort (no dizziness after 5 minutes), can you read
  the text, is it smooth, does it work lying down if the PR touches the Care
  profile. Write what you saw as a comment on the PR.

## 5. What goes in the repo, and what never does

| Goes in | Where |
|---|---|
| Game guidelines and profiles | `docs/GUIDELINES.md` |
| Nurse guide, test protocol, consent and questionnaire templates | `docs/` |
| Status and lessons for AI sessions | `PROGRESS.md` |
| Source and license of every asset (image, sound, model) | `ASSETS.md` |
| Important decisions, one short note each | `docs/decisions/` |

**Never in the repo:** data about real people (test answers, names of
testers, and never anything about patients), names or contacts of clinical
staff, the thesis PDFs, passwords, keys or network addresses. The repo is
public.

**Assets:** only CC0 or your own work by default. Anything else (for example
CC-BY) needs Vincent's OK first and goes in `ASSETS.md` with its credit.

## 6. Language

- Team documents: English by default.
- Text the player sees: Spanish first, English second (`js/i18n.js`).
- Code, comments and `PROGRESS.md`: English.

## 7. Your GitHub account

- Turn on two-factor authentication (Settings, Password and authentication).
- Keep your email private: Settings, Emails, tick "Keep my email addresses
  private" and "Block command line pushes that expose my email". Your commits
  will then show an address ending in `@users.noreply.github.com`.
- If you use git on your own computer, set that same noreply address:
  `git config --global user.email "<id>+<username>@users.noreply.github.com"`.

## 8. Rhythm and roles

- One short conversation per week. Everything else happens in PR comments.
- Alan is the contact with the clinical team. Their answers go in the
  planning doc (no names or contacts in the repo); a change they ask for
  becomes a GitHub issue.
- License: MIT for code and documents written here (`LICENSE`). Assets keep
  their own licenses (`ASSETS.md`).

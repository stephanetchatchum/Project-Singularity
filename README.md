# Computational Science Academy

A personal, offline-first, audio-visual learning environment for eight computational
science projects. Listen → watch → experiment → try → feedback → repeat.

## Use it

**Link:** https://stephanetchatchum.github.io/Project-Singularity/

Open it once while online. After that it opens with no internet (lessons, audio,
progress). Chrome or Edge can also install it as an app from the address bar.

Every push to `main` re-records the lesson narration with Kokoro (on GitHub's
servers) and republishes the site. See `.github/workflows/deploy.yml`.

## How a session works

Mission → **Start session**. One session is 20 to 30 minutes, then it stops:

1. **Warm-up** (1 min): one question you met before; a missed one returns after 1, 3, then 7 days.
2. **Lesson** (about 4 min): one idea, narrated and animated; predict before you drag the dial.
   Stages without a lesson get a 20-second primer when they have one.
3. **Experiment** (3 to 5 min): one dial in your own code or a tiny script. Predict, run, compare.
4. **Build** (10 to 15 min): one step at a time. Paper first (answer hidden until you type yours),
   then the test (it must fail), then the function (paste pytest's line). Stuck? First "What did
   you try, and what did you see?", then four rungs: question, concept, structure, at most 3 lines.
5. **Check**: the stage's Done-when evidence, when the session reaches it.
6. **Commit**: (.venv), pytest, then the commit commands.
7. **Recap**: what you did (verified versus reported), what you understood, the next step, and a
   ledger block, saved to Progress → Notes.

Project 1 has hand-written steps for Stages 1 to 4 (`scripts/build/p1_guide.py` computes every
expected number). Other stages use paper → test → build steps made from the spec.

## Run locally (developers only)

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest
npm run lint       # oxlint
npm run build && npm run preview   # production build with offline support
```

Open the production build once while online; after that it works with no internet.
Chrome or Edge can install it as an app (address-bar install icon).

## Structure

```
src/
  app/        routing and the persistent shell
  pages/      one file per main section
  components/ shared UI
  design/     tokens and global styles (fonts bundled, no CDNs)
  data/       project catalogue, local database (IndexedDB via Dexie), spec issues
  audio/      narrators (recorded clips, browser voice, captions) and the lesson player
  lessons/    lesson format, registry, answer parsing
  content/    lesson scripts and extracted specs as JSON (also read by the narration recorder)
  specs/      spec loader; test proves every sentence matches the original
  scenes/     lesson scenes (drawn only from science/ results), one registry
  lab/        experiment lab: nine simulations
  review/     spaced review scheduling (ts-fsrs)
  knowledge/  concept map helpers
  progress/   evidence rules, ticking stages, backups
  science/    pure, tested numerical code, separate from the UI
docs/
  specs/          original specifications, never edited
  spec-issues.md  possible spec problems, awaiting Stephane's decision
scripts/
  audio-validation/  Kokoro check for the Windows machine
  narration/         records lesson and spec clips with Kokoro (run by CI)
  specs/             extracts docs/specs/* into src/content/specs/*.json
```

## Milestones

- [x] M0 Shell: navigation, design system, local data, offline install, voice check
- [x] M1 One complete audio-visual lesson
- [x] M2 Project Library with verbatim specs
- [x] M3 Dashboard, progress with evidence, notes, backups
- [x] M4 Experiment Lab
- [x] M5 Exercises and spaced review (FSRS)
- [x] M6 Knowledge Library (40 linked concepts)
- [x] M7 Lessons for every project (10 lessons; more can be added as JSON)

## Progress history

- 2026-11-24: at Stephane's request, all progress was reset to zero (P1 and P3 included).
  The System page has a **Reset everything** button for future resets.

## Learning order

Nothing is locked: any project, stage, lesson or experiment can be opened at any time.
Pick the project you are working on at the top of Mission (or "Work on this project" on its page);
the next session and next build step follow it. With no choice, the easiest unfinished project is
suggested. The suggested order is P1 → P2 → P3 → P4 → P5 → P6 → P7 → P8.
The original project numbers stay as labels. P4 stays before P5 because the P5 spec reuses
step_RK4 from the black hole project.

## Project numbers

Renumbered on 2026-12-01 so the numbers follow difficulty. Old numbers stay in the original
spec files in `docs/specs/` (and project ids in the code, like `p2-black-hole`, keep them too).

| New | Project | Old |
|---|---|---|
| 1 | 3D Gravitational Slingshot | 1 |
| 2 | Earth Observation Pipeline | 8 |
| 3 | 3D Electromagnetic Field Visualizer | 5 |
| 4 | Black Hole Ray Tracer | 2 |
| 5 | Rocket Launch to Orbit | 3 |
| 6 | AI Pilot: Rocket Landing | 4 |
| 7 | Heat and Wave Solver + Neural Surrogate | 7 |
| 8 | 3D Fluid Simulator in C++ | 6 |

## Rules this codebase follows

- Original specs are never modified. Possible corrections go to `docs/spec-issues.md` and need approval.
- A stage is never marked complete without the evidence that stage requires. A PR link alone is not enough.
- Statuses show where they came from: "you reported" or "verified".

# QuizAlem · Assignment 2

Advanced Frontend, Astana IT University. This project extends the QuizAlem study workspace with a Results screen containing 5,000 deterministic synthetic quiz attempts for 1,000 learners.

## Run

Requires Node.js 20.19+ or 22.12+.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open Vite's Local URL, pick **Student demo**, press **Sign in**, then open **Results**. Search by attempt ID, learner, or subject. Use the subject and score-sort controls, or scroll to attempt QA-5000. The existing catalog, study plan, and administrator account are also available.

## Compare versions

- Branch `baseline` renders all matching rows, recomputes selection after every parent render, and imports its screens eagerly.
- Branch `main` uses `memo`, `useMemo`, `useCallback`, a fixed-height row window, and lazy-loaded student, admin, and Results routes.

Use separate checkouts or Git worktrees if running both builds simultaneously. The downloadable package includes both sources. On Windows, run `START_OPTIMIZED.cmd` or `START_BASELINE.cmd` in the extracted package.

The package launchers use different hosts so both versions can be signed in at the same time. The baseline uses `127.0.0.1:5177` and the optimized version uses `localhost:5176`. For manual runs, use these hosts or separate browser profiles.

## Evidence and defense

- Technical report in [PDF](docs/QuizAlem-Assignment-2-Report.pdf) and [Word](docs/QuizAlem-Assignment-2-Report.docx)
- [Report figures and their source files](evidence/report-figures)
- [Measurement procedures and raw results](docs/MEASUREMENTS.md)
- [Defense walkthrough](docs/DEMO.md)

```powershell
npm.cmd test
npm.cmd run build
```

OpenAI Codex assisted with implementation, report drafting, and verification.

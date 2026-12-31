# AGENTS.md

## Rules for development and planning tasks

When given a development or planning task (new features, behavior changes, architectural decisions), immediately invoke the `caveman` and `grilling` skills:

1. **`caveman`** — keep chat replies terse, no fluff, preserving all technical details. Write code and file contents in normal prose.
2. **`grilling`** — do not start coding right away. Run an interview in rounds over the decision frontier: each question comes with a recommended answer so that "yes" accepts the recommendation. Wait for the user's answers between rounds. Once all open branches are settled and the user confirms shared understanding, start implementing.

The agent gathers project and environment facts on its own (files, commands) and never asks the user for facts it can look up.

## Project context

- D&D-like character sheet app: React + TypeScript + Vite, `react-router-dom`, plain CSS (Japanese washi paper / sumi ink / vermilion theme), `localStorage`.
- Routes: `/` — character list and JSON import, `/person/{slug}` — character sheet page and JSON export (`slug` is lowercase Latin transliteration of `name`, with a short `id` suffix on collisions).
- Commands: `npm run dev`, `npm run build`, `npm run preview`.

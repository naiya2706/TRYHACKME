# Testing and evaluation

## Local setup

Use Node.js 20 or newer. From a clean clone:

```sh
npm ci
npx playwright install chromium
```

Run all checks from the repository root:

```sh
npm run typecheck
npm test
npm run eval
npm run test:e2e
npm run build
```

`npm run test:e2e` builds the app, serves it with Vite Preview and drives it in Chromium.

## Current counts

| Check | Count |
|---|---:|
| Unit test files | 12 |
| Unit tests (Vitest) | 173 |
| End-to-end tests (Playwright) | 17 |
| Labelled corpus requests | 115 |

Counts change as tests are added. Run the commands above for current numbers.

## What the unit tests cover

- Analyzer rules: project type, pages, features, content, design, deadline, budget, platform, audience, devices, definition of done, maintenance, negation and Out of scope, relative dates, approximate budgets, and English and Hinglish vague terms.
- Grounding Guard: every confirmed, unclear and out-of-scope quote equals its source slice.
- Store: generate, edit, merge, conflict resolution, history limits, undo, and corrupted-storage recovery.
- Share links, reply format, backup restore and validation, exports, clipboard, and onboarding flags.
- Brief Saathi: the matcher, and the server function with a mocked `fetch` (success, refusal, upstream failure, wrong method, missing key, message bounds, history trimming, timeout, rate limit).

No test sends a request to Google Gemini.

## What the end-to-end tests cover

- Generating a quote-grounded brief and refreshing the page.
- Narrow mobile layout of question metadata.
- Merging a conflicting reply and resolving it explicitly.
- Share link, client answer page, copy reply, and merge.
- Backup export and import restore.
- Brief Saathi with a mocked endpoint (request body holds chat data only) and the offline fallback.
- Corrupted storage, empty, very long, emoji and script-like input, repeated actions and refresh.
- Landing screen: keyboard skip, progress bar and mobile layout, automatic open, layout on short screens.
- Guided tour: all eight steps, finish, skipping with Escape, and the stored done flag.
- The tests also assert that the app makes no external requests other than the helper endpoint.

## Corpus evaluation

`npm run eval` runs the labelled corpus in `src/engine/corpus/requests.json`. It checks exact quote slices for confirmed, unclear and out-of-scope items, measures precision and recall per category, requires at least 95% for each, and compares the rules engine with a keyword-only baseline.

| Category | True positives | False positives | False negatives |
|---|---:|---:|---:|
| Project type | 34 | 0 | 0 |
| Pages | 25 | 0 | 0 |
| Features | 24 | 0 | 0 |
| Content | 4 | 0 | 0 |
| Design | 3 | 0 | 0 |
| Deadline | 14 | 0 | 0 |
| Budget | 16 | 0 | 0 |
| Platform | 15 | 0 | 0 |
| Audience | 6 | 0 | 0 |
| Devices | 10 | 0 | 0 |
| Definition of done | 3 | 0 | 0 |
| Maintenance | 3 | 0 | 0 |
| **Overall** | **157** | **0** | **0** |

| Metric (micro, all categories) | Rules engine | Keyword baseline |
|---|---:|---:|
| Precision | 100% | 80.9% |
| Recall | 100% | 78.3% |

**How to read this:** the corpus was written by the team while building the engine, so these scores are optimistic. They show the rules do what the team intended and beat a naive keyword approach. They are not a measure of accuracy on unseen client requests.

### Unseen requests

[FILL IN after labelling: number of requests written by people outside the team, and the precision and recall measured on them. Report the real figures even if they are below 100%.]

## Accessibility check

[FILL IN after running the automated accessibility check: pages scanned and number of serious or critical violations.]

## Secret handling

- Keep `.env.local` and other `.env*` files out of commits. `.gitignore` ignores `.env*` and allows only `.env.example`.
- Set the real `GEMINI_API_KEY` in the Vercel project environment or in a local `.env.local` for `npx vercel dev`.
- Never use a `VITE_` prefix for the key, because Vite exposes those variables to browser code.

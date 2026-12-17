# Testing and evaluation

## Local setup

Use Node.js 20 or newer. From a clean clone:

```sh
npm ci
npx playwright install chromium
```

The Chromium install is needed for Playwright E2E tests. Run the checks from the repository root:

```sh
npm run typecheck
npm test
npm run eval
npm run test:e2e
npm run build
```

`npm run test:e2e` uses Playwright and the config builds and serves the production bundle through Vite Preview. The end-to-end tests cover brief creation and refresh, client reply merge/conflict resolution, share-answer-merge, PDF/DOCX/Markdown/JSON export and restore, Saathi success with a mocked same-origin endpoint, Saathi's offline fallback, storage recovery, long/script-like/non-English input, landing behavior, and the tutorial.

The Saathi unit tests mock `fetch`; they check success, refusal, upstream failure, invalid method, missing key, message bounds, history trimming, timeout, and rate limiting. No test sends a request to Google Gemini. The Saathi E2E test intercepts `/api/saathi` and verifies that the request body contains only `message` and chat `history`.

## Corpus evaluation

`npm run eval` runs the 100-request labeled corpus in `src/engine/corpus/requests.json`. The test checks exact source slices for confirmed, unclear, and out-of-scope quotes, measures category precision/recall, asserts at least 95% precision and recall overall and per category, and compares the rules engine with a simple keyword-only baseline.

Results from the currently committed corpus and analyzer:

| Category | Rule engine precision | Rule engine recall | Keyword baseline precision | Keyword baseline recall |
| --- | ---: | ---: | ---: | ---: |
| Project type | 100% | 100% | 92.6% | 67.6% |
| Pages | 100% | 100% | 100% | 69.6% |
| Features | 100% | 100% | 81.0% | 73.9% |
| Content | 100% | 100% | 100% | 100% |
| Design | 100% | 100% | 100% | 100% |
| Deadline | 100% | 100% | 100% | 61.5% |
| Budget | 100% | 100% | 78.6% | 84.6% |
| Platform | 100% | 100% | 100% | 92.9% |
| Audience | 100% | 100% | 100% | 83.3% |
| Devices | 100% | 100% | 69.2% | 100% |
| Definition of done | 100% | 100% | 66.7% | 66.7% |
| Maintenance | 100% | 100% | 100% | 66.7% |
| **Overall (micro)** | **100%** | **100%** | **89.1%** | **76.2%** |

These are measured results for this included corpus only. The perfect engine score means there were no category-level false positives or false negatives on these 100 labeled examples; it is not a guarantee of accuracy on unseen client requests.

## Latest verified counts

At Stage 6 documentation verification, the project has **148 passing unit tests** and **11 passing Playwright E2E tests**. The eval is one of the Vitest tests and is also runnable by itself with `npm run eval`. Counts can change as tests are added or removed.

## Secret handling

- Keep `.env.local` and other `.env*` files out of commits. `.gitignore` ignores `.env*` and explicitly allows only `.env.example`.
- Use placeholders in `.env.example`; set the real `GEMINI_API_KEY` in the Vercel project environment or in a local `.env.local` for `npx vercel dev`.
- Do not use a `VITE_` prefix for the Gemini key: Vite variables with that prefix are exposed to browser code.

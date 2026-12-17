# BriefReady

**Turn vague client requests into clear, quote-backed project briefs.**

Vague project requests lead to mismatched expectations, scope creep, and estimates built on assumptions. BriefReady helps freelancers and small teams turn the words a client actually sent into a draft brief they can review together.

## How it works

Paste a request. A deterministic, browser-only rules engine sorts the text into review sections:

- **Confirmed requirements** are detected only when the original request explicitly contains a matching phrase. Every generated confirmed item carries an exact quote and character offsets back to the source.
- **Unclear wording** calls out subjective or open-ended terms such as “modern” and “quickly,” with an explanation and a question to ask.
- **Missing decisions** highlights important scope details not stated in the request, such as pages, features, content ownership, a deadline, acceptance criteria, budget, and platform.
- **Out of scope** captures exact phrases where the client rejects a feature or page, keeping those items out of the deliverables checklist.

The brief also includes a deliverables checklist, prioritized client questions with Open, Answered, or Conflicting status, and a completeness score. The score reflects how many weighted decision areas have explicit coverage, with penalties for unclear wording and unresolved conflicts; it is a scoping aid, not a measure of project quality.

BriefReady never infers requirements: each automatically confirmed item must be backed by an exact source quote. Review and edit the draft with your client before treating it as agreed scope.

## Features

- Original request shown verbatim with inline confirmed and unclear highlights
- English and Hinglish vague-term detection with English explanations and questions
- Relative deadlines are marked unclear until the client provides a calendar date
- Firm budget amounts are separated from approximate budgets and caps
- Common feature lists are split into individually quoted requirements
- Explicit exclusions appear in an out-of-scope list and never become confirmed deliverables
- Editable title, notes, items, deliverables, and client questions
- Merge one or more client replies into the original brief, with quote-backed updates
- Map replies to question IDs or clearly stated categories; repeated identical replies are ignored
- Detect changed deadlines, budgets, page counts, and platform/device choices without silently replacing the old value
- Resolve conflicts by keeping the old value, using the new value, or leaving it to be confirmed
- Client-reply source badges and completeness changes after a merge
- Answered/open/conflicting question counts and a collapsible change log
- Out-of-scope items, question statuses, conflict quotes, and resolution history in exports
- Undo after deleting an item; move items between review sections
- Reorder questions with drag-and-drop or move-up/down controls
- Live analysis mode
- Local history for up to 20 briefs
- Copy as Markdown, plain text, client email, or questions only
- Share questions through a compressed client-answer link
- Copy answers in the versioned BriefReady reply format
- Export PDF and DOCX documents, plus Markdown and JSON
- Import and restore a validated JSON backup between browsers
- Download Markdown and JSON
- Light and dark themes
- Full-viewport palette-based backgrounds, softly animated bubbles, and a bubble cursor
- Once-per-session welcome screen and first-visit guided tour with replay controls
- English, Hinglish, and email-style sample requests for trying the analyzer
- Optional Brief Saathi chat helper for product help; the request and brief are never attached
- Responsive phone, tablet, and desktop layouts
- Keyboard focus indicators, semantic controls, reduced-motion support, and touch-friendly targets
- Text copied from the app cannot be pasted back into the request field; external clipboard text remains available
- Analysis and saved brief data stay in the browser; no account is required. Only Brief Saathi chat uses a server endpoint, and it never receives request or brief data.

## Worked example

**Request**

> Build a modern website quickly

**BriefReady identifies**

- **Confirmed:** Project type: website — quote: “website”
- **Unclear:** “modern” (subjective visual direction) and “quickly” (no date or timeline)
- **Missing:** Pages/screens, features, content ownership, deadline, definition of done, and other decisions not stated in the request
- **Deliverables:** A website build plus items pending client confirmation
- **Questions:** What pages and features are needed? Who provides content? What is the launch date and how will completion be approved?
- **Completeness:** Low (4% for this example); both vague terms reduce the score

The “modern” and “quickly” phrases are not converted into requirements. Their exact source spans remain available as highlights and are paired with clarification prompts.

## Hinglish and client replies

For example, `Bhai ek modern website jaldi chahiye, thoda simple rakhna` flags “modern” as English unclear wording and “jaldi” / “thoda simple” as Hinglish. Hinglish findings have an English explanation and clarification question, plus a language badge.

After the client replies with `Need 5 pages and a contact form. Launch by March 20, 2027. Budget $4,000. We will provide all copy and images.`, use **Merge reply** to analyze the reply together with the original. Newly confirmed details retain exact quotes from the combined source, are labeled “From client reply,” and resolved missing decisions leave the missing list. The score change and actions are recorded in the change log.

## Technology

- Vite 7, React 19, and strict TypeScript
- Tailwind CSS v4 through `@tailwindcss/vite`
- Lucide icons and Vitest
- A reducer-based state store and localStorage persistence

The interface uses modern browser features where available: the View Transitions API, Popover API, `@starting-style`, scroll-driven animations, container queries, `:has()`, `light-dark()`, and `field-sizing`. Unsupported features have CSS or JavaScript fallbacks where needed; reduced-motion preferences are respected.

The visual theme pairs warm cream and yellow with soft blue. Small background bubbles drift gently, and the custom cursor follows the same bubble motif. Both decorations are subtle and stop moving when reduced motion is enabled.

## Architecture

The main brief flow is **analyzer → store → UI → exporters**. The deterministic analyzer produces quote-backed findings; the reducer store manages edits, merged client replies, history, and the change log; React components display and edit the brief; exporters format the current record as Markdown, plain text, email, PDF, DOCX, or JSON.

The **client-answer flow** creates a compressed URL fragment containing the brief title and question IDs, text, and priorities—not the original request. The client answers in the hash-routed page and copies a structured reply. The main app parses that reply and merges it through the same analyzer and store as pasted replies.

The **Brief Saathi flow** sends only the current chat message and recent helper-chat messages from the browser to `/api/saathi`. That Vercel Node function adds the FAQ knowledge base as its system instruction and calls the Google Gemini REST API using a server-side environment key. When the endpoint is unavailable or unconfigured, the browser uses the local FAQ matcher. Neither flow passes the brief or original request to the helper.

More detail is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Three Round 3 improvements

1. **More careful extraction and conflict review.** Try `We do not need a contact form. Launch next week. Budget around $5k.` The explicit exclusion stays out of deliverables, the relative date and approximate budget need clarification, and a conflicting later answer is shown alongside the earlier quote for an explicit choice.
2. **A client answer loop with portable briefs.** Generate a brief, open **Copy / Export → Share questions**, answer questions on the client page, copy the structured reply, and merge it into the original app. Try the PDF/DOCX exports or download and import a JSON backup as well.
3. **Reliability and guided use.** On a first visit, follow or skip the landing screen and tutorial. Try empty, very long, emoji, or script-like input; refresh after generating a brief; or corrupt saved local data in DevTools to see the recovery notice. The app renders request text as text rather than executing it.

## Team contributions

- **Naiya Panchal:** Frontend and UI
- **Harsh Savalia:** Rule engine and Grounding Guard
- **Khush Patel:** Testing and QA

## Getting started

### Prerequisites

- Node.js 20 or newer
- npm

### Install and run

```sh
npm ci
npm run dev
```

### Run Brief Saathi locally (optional)

The Vite development server does not serve the Vercel function. To test live Gemini chat locally, create `.env.local` from `.env.example`, set `GEMINI_API_KEY` there, and run:

```sh
npx vercel dev
```

Alternatively, configure `GEMINI_API_KEY` in Vercel under **Settings → Environment Variables** for a deployment. `GEMINI_MODEL` is optional and defaults to `gemini-2.5-flash`. Never add the real key to source code or a `VITE_` variable. Without the function/key, the local FAQ matcher still responds.

## AI and external services disclosure

The brief analysis is deterministic and rule-based and runs locally; the only AI is Brief Saathi, which uses Google Gemini through a server function and receives only the chat messages; AI coding assistants were used for drafting and review and the team reviewed everything.

Using live Brief Saathi sends the chat you type (and recent helper-chat turns) to this project's server function, which forwards those messages to Google Gemini along with the app's fixed BriefReady FAQ instruction. That instruction contains no user brief or request. The original request and generated brief are not included. This is a privacy trade-off: chat content leaves the browser and is processed by an external provider, so do not enter sensitive or confidential information. The local FAQ fallback makes no Gemini call.

## Testing and evaluation

Install the project's dependencies with `npm ci`. For browser tests, install Chromium once with `npx playwright install chromium`. Run:

```sh
npm run typecheck
npm test
npm run eval
npm run test:e2e
npm run build
```

`npm run eval` evaluates a curated corpus of 100 labeled requests against 12 categories. It checks quote integrity and reports precision/recall against a simple keyword-only baseline. The measured results for the current corpus are:

| Category | Rule engine P/R | Keyword baseline P/R |
| --- | ---: | ---: |
| Project type | 100% / 100% | 92.6% / 67.6% |
| Pages | 100% / 100% | 100% / 69.6% |
| Features | 100% / 100% | 81.0% / 73.9% |
| Content | 100% / 100% | 100% / 100% |
| Design | 100% / 100% | 100% / 100% |
| Deadline | 100% / 100% | 100% / 61.5% |
| Budget | 100% / 100% | 78.6% / 84.6% |
| Platform | 100% / 100% | 100% / 92.9% |
| Audience | 100% / 100% | 100% / 83.3% |
| Devices | 100% / 100% | 69.2% / 100% |
| Definition of done | 100% / 100% | 66.7% / 66.7% |
| Maintenance | 100% / 100% | 100% / 66.7% |
| **Overall (micro)** | **100% / 100%** | **89.1% / 76.2%** |

These are results on the included labeled corpus, not a guarantee of accuracy on every client request. The current suite has 148 unit tests and 11 Playwright E2E tests. See [docs/TESTING.md](docs/TESTING.md) for what they cover.

## Project structure

```text
.
├── api/                    Vercel server function for Brief Saathi
├── docs/                   Architecture and testing notes
│   └── screenshots/        Optional project screenshots
├── e2e/                    Playwright browser journeys
├── public/                 Static assets
├── src/
│   ├── assistant/          Saathi knowledge base, matcher, and tests
│   ├── components/         Brief editor, answer page, menus, and UI
│   ├── engine/             Analyzer, rules, unit tests, and labeled corpus
│   ├── hooks/              Reducer store and localStorage helpers
│   └── lib/                Share links, restore, clipboard, and exporters
├── .env.example            Safe environment-variable template
├── index.html              HTML shell and viewport metadata
├── package.json            Dependencies and npm scripts
└── vite.config.ts          Vite and Vitest configuration
```

## Design decisions and limitations

- **Deterministic, rule-based analysis:** the engine does not call an AI API and will not infer unstated requirements. Rule coverage is intentionally transparent and may miss phrasing it does not recognize.
- **Language coverage:** English is the primary language. Common Hinglish vague phrases are detected, with explanations and questions in English; other Hinglish phrasing and other languages may not be recognized consistently.
- **Browser-only storage:** briefs are saved in localStorage on the current browser and device. They are not synced, backed up, or shared automatically.
- **Recovery and security:** invalid saved data is reset safely with an in-app notice, and render errors are contained by a reload screen. The deployed app uses same-origin security headers and system fonts. Analysis and document generation run locally; only live Brief Saathi chat contacts the app's server function and Google Gemini.
- **Reply interpretation:** a client reply is analyzed by the same deterministic rules. It updates matching categories, but the client must still review every resulting item and quote.
- **Conflict matching:** conflict checks are limited to detected deadline, budget, page-count, platform, and device values. They are deterministic rules, not a substitute for reviewing the quoted client statements.
- **Draft, not contract:** clients should confirm every requirement, estimate, and decision before work begins.

## Screenshots

Add current screenshots to [`docs/screenshots/`](docs/screenshots/) to document the phone, tablet, and desktop layouts.

## Round 3 roadmap

- Expand English and Hinglish rule coverage with quote-integrity tests
- Improve review of successive client replies and their changes
- Add batch export and user-controlled history backup
- Add current screenshots for phone, tablet, and desktop layouts

## Project links

- Live demo: <https://tryhackme-five.vercel.app/>
- Repository: <https://github.com/naiya2706/TRYHACKME>

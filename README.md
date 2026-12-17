# BriefReady

**Turn vague client requests into clear, quote-backed project briefs.**

Vague project requests lead to mismatched expectations, scope creep, and estimates built on assumptions. BriefReady helps freelancers and small teams turn the words a client actually sent into a draft brief they can review together.

## How it works

Paste a request. A deterministic, browser-only rules engine sorts the text into three buckets:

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
- Share questions as a compressed, read-only answer link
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

The app follows a client-only flow: **analyzer → store → UI → exporters**. The rule-based analyzer produces quote-backed findings; the reducer store manages edits, merged client replies, history, and the change log; React components display and edit the brief; exporters format the current record as Markdown, plain text, email, or JSON.

When a client reply is merged, its text is appended to the source with a labeled separator and analyzed together with the original. Quote offsets remain indexes into that combined source, and confirmed items originating in a reply are labeled in the brief. Replies can also use `question-id: answer` lines; otherwise clearly detected fields map to questions by category. If a changed deadline, budget, page count, or platform/device value conflicts with an earlier quote, both quotes remain visible until the user resolves the conflict.

## Tools, libraries and AI disclosure

BriefReady uses React, TypeScript, Vite, Tailwind CSS, Lucide icons, and Vitest. Brief analysis is deterministic and does not use AI at runtime or send request text to a server. Brief Saathi is the only AI-powered runtime feature; it sends only the chat message and recent helper-chat turns to the server function. AI coding assistants were used only to help draft and review code; the team reviewed and tested the project.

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
npm install
npm run dev
```

### Brief Saathi (optional)

Brief Saathi is a separate chat-only helper. Brief analysis remains deterministic and rule-based; the helper receives only the chat message and recent chat turns, never the request, brief, or analysis state. If the server endpoint is unavailable or unconfigured, it uses the local FAQ matcher.

Set `GEMINI_API_KEY` in the Vercel dashboard under **Settings > Environment Variables**. For local serverless development with `vercel dev`, create `.env.local` using `.env.example` as a template. Never use a `VITE_` prefix or place the real key in client code. `GEMINI_MODEL` is optional and defaults to `gemini-2.5-flash`.

The `/api/saathi` Node server function uses a 300-character message limit, a ten-second upstream timeout, a best-effort per-IP rate limit, and at most six prior chat turns. It sends the product FAQ as the model's system instruction and uses no Gemini SDK.

### Build, preview, and test

```sh
npm run typecheck
npm run build
npm run preview
npm test
npm run eval
npm run test:e2e
```

`npm run eval` runs the 100-request labeled corpus, checks exact quote integrity, and reports category-level and overall precision/recall alongside a simple keyword-only baseline.
`npm run test:e2e` builds and serves the production bundle, then runs the browser journeys with Playwright. Install its browser once with `npx playwright install chromium`.

## Project structure

```text
.
├── public/                 Static assets
├── src/
│   ├── components/         Brief editor, panels, menus, and UI controls
│   ├── engine/             Deterministic analyzer, categories, rules, tests, and labeled corpus
│   ├── hooks/              Reducer store and storage helpers
│   ├── lib/                Clipboard handling and export formats
│   ├── App.tsx              Application layout and feature orchestration
│   ├── index.css            Design tokens, layout, and browser-feature fallbacks
│   └── main.tsx             React entry point
├── docs/
│   └── screenshots/        Placeholder for project screenshots
├── index.html              HTML shell and viewport metadata
├── package.json            Dependencies and npm scripts
└── vite.config.ts          Vite and Vitest configuration
```

## Design decisions and limitations

- **Deterministic, rule-based analysis:** the engine does not call an AI API and will not infer unstated requirements. Rule coverage is intentionally transparent and may miss phrasing it does not recognize.
- **Language coverage:** English is the primary language. Common Hinglish vague phrases are detected, with explanations and questions in English; other Hinglish phrasing and other languages may not be recognized consistently.
- **Browser-only storage:** briefs are saved in localStorage on the current browser and device. They are not synced, backed up, or shared automatically.
- **Recovery and security:** invalid saved data is reset safely with an in-app notice, and render errors are contained by a reload screen. The deployed app uses a same-origin Content Security Policy and system fonts; analysis and export features make no external service calls.
- **Reply interpretation:** a client reply is analyzed by the same deterministic rules. It updates matching categories, but the client must still review every resulting item and quote.
- **Conflict matching:** conflict checks are limited to detected deadline, budget, page-count, platform, and device values. They are deterministic rules, not a substitute for reviewing the quoted client statements.
- **Draft, not contract:** clients should confirm every requirement, estimate, and decision before work begins.

## Screenshots

Add current screenshots to [`docs/screenshots/`](docs/screenshots/) to document the phone, tablet, and desktop layouts.

## Round 3 roadmap

- Expand English and Hinglish rule coverage with quote-integrity tests
- Improve review of successive client replies and their changes
- Add more export options and user-controlled history backup
- Add screenshots and a guided first-run walkthrough

## Project links

- Live demo: <https://tryhackme-five.vercel.app/>
- Repository: <https://github.com/naiya2706/TRYHACKME>
